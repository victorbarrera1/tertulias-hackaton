// Voz de la app. Orden de intentos para leer un texto:
//   1. Un MP3 ya generado con ElevenLabs. Se busca por el texto exacto en
//      src/data/audio-manifest.json ({ "texto": "/audio/archivo.mp3" }).
//   2. Si no existe ese audio, o play() falla: la voz del navegador
//      (speechSynthesis) en es-CL o, si no hay, cualquier voz es-*, a velocidad 0,9.
//   3. Si no hay ninguna voz: no se lee nada y los botones «Escuchar» se ocultan.
// La voz nunca reemplaza al texto: todo lo que se lee también está escrito.
// Nada de esto usa claves ni llama a un servidor de IA desde el navegador.

import manifestJson from '../data/audio-manifest.json';

const manifest: Record<string, string> = manifestJson;

type Listener = () => void;

const listeners = new Set<Listener>();
let speakingId: string | null = null;
let voiceVersion = 0;
/** Sube cada vez que empieza o se detiene una lectura. Sirve para cancelar las anteriores. */
let run = 0;
/** Termina la espera de la lectura actual cuando alguien la detiene. */
let settleCurrent: (() => void) | null = null;
let audioElement: HTMLAudioElement | null = null;
/** Se guarda la frase actual para que el navegador no la descarte antes de terminar. */
let currentUtterance: SpeechSynthesisUtterance | null = null;
let voicesHooked = false;

function emit(): void {
  for (const listener of listeners) listener();
}

function getSynth(): SpeechSynthesis | null {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    return window.speechSynthesis ?? null;
  } catch {
    return null;
  }
}

function hookVoices(): void {
  if (voicesHooked) return;
  voicesHooked = true;
  try {
    // Muchos navegadores cargan la lista de voces un momento después de abrir la página.
    getSynth()?.addEventListener('voiceschanged', () => {
      voiceVersion += 1;
      emit();
    });
  } catch {
    // Sin este aviso la app funciona igual.
  }
}

/** Para que React se entere cuando cambia la lectura o la lista de voces. */
export function subscribe(listener: Listener): () => void {
  hookVoices();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSpeakingId(): string | null {
  return speakingId;
}

export function getVoiceVersion(): number {
  return voiceVersion;
}

function languageOf(voice: SpeechSynthesisVoice): string {
  return voice.lang.replace('_', '-').toLowerCase();
}

const LATIN_AMERICAN = ['es-419', 'es-mx', 'es-us', 'es-ar', 'es-co', 'es-pe', 'es-uy'];

/** Voz del navegador: es-CL si existe; si no, otra voz en español. */
function pickVoice(): SpeechSynthesisVoice | null {
  const synth = getSynth();
  if (!synth) return null;
  let voices: SpeechSynthesisVoice[];
  try {
    voices = synth.getVoices();
  } catch {
    return null;
  }
  return (
    voices.find((voice) => languageOf(voice) === 'es-cl') ??
    voices.find((voice) => LATIN_AMERICAN.includes(languageOf(voice))) ??
    voices.find((voice) => /^es(-|$)/.test(languageOf(voice))) ??
    null
  );
}

export function hasRecordedAudio(text: string): boolean {
  return typeof manifest[text] === 'string';
}

export function hasBrowserVoice(): boolean {
  return pickVoice() !== null;
}

/** ¿Hay alguna forma de leer este texto en voz alta? */
export function canSpeak(text: string): boolean {
  return text.trim().length > 0 && (hasRecordedAudio(text) || hasBrowserVoice());
}

function recordedUrl(text: string): string | null {
  const path = manifest[text];
  if (typeof path !== 'string') return null;
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

function playRecorded(url: string, myRun: number): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      // Se usa siempre el mismo elemento: así el celular lo mantiene "desbloqueado".
      audioElement ??= new Audio();
      const element = audioElement;
      const finish = (action: () => void) => {
        element.onended = null;
        element.onerror = null;
        settleCurrent = null;
        action();
      };
      element.onended = () => finish(resolve);
      element.onerror = () => finish(() => reject(new Error('No se pudo cargar el audio.')));
      settleCurrent = () => finish(resolve);
      element.src = url;
      const playing = element.play();
      if (playing && typeof playing.catch === 'function') {
        playing.catch((error: unknown) => {
          // Si la lectura se detuvo a propósito, no es un error.
          if (myRun !== run) finish(resolve);
          else finish(() => reject(error instanceof Error ? error : new Error('play() falló.')));
        });
      }
    } catch (error) {
      reject(error instanceof Error ? error : new Error('No se pudo reproducir el audio.'));
    }
  });
}

function speakWithBrowser(text: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const synth = getSynth();
    const voice = pickVoice();
    if (!synth || !voice) {
      reject(new Error('No hay voz en español en este navegador.'));
      return;
    }
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = 0.9;
      const finish = () => {
        if (currentUtterance === utterance) currentUtterance = null;
        settleCurrent = null;
        resolve();
      };
      utterance.onend = finish;
      utterance.onerror = finish;
      currentUtterance = utterance;
      settleCurrent = finish;
      synth.cancel();
      synth.speak(utterance);
    } catch (error) {
      reject(error instanceof Error ? error : new Error('La voz del navegador falló.'));
    }
  });
}

async function speakOne(text: string, myRun: number): Promise<void> {
  const url = recordedUrl(text);
  if (url) {
    try {
      await playRecorded(url, myRun);
      return;
    } catch {
      // Sigue con la voz del navegador.
    }
  }
  if (myRun !== run) return;
  try {
    await speakWithBrowser(text);
  } catch {
    // Sin voz: el texto sigue en pantalla y la app no se rompe.
  }
}

/** Detiene cualquier lectura en curso. Nunca lanza errores. */
export function stopSpeaking(): void {
  run += 1;
  try {
    audioElement?.pause();
  } catch {
    // Nada que hacer.
  }
  try {
    getSynth()?.cancel();
  } catch {
    // Nada que hacer.
  }
  const settle = settleCurrent;
  settleCurrent = null;
  settle?.();
  if (speakingId !== null) {
    speakingId = null;
    emit();
  }
}

/**
 * Lee varios textos seguidos. El `id` identifica quién pidió la lectura, para
 * que su botón pueda mostrar «Detener».
 */
export async function speakAll(texts: string[], id: string): Promise<void> {
  stopSpeaking();
  const myRun = run;
  const readable = texts.filter((text) => text.trim().length > 0);
  if (readable.length === 0) return;
  speakingId = id;
  emit();
  for (const text of readable) {
    if (myRun !== run) return;
    await speakOne(text, myRun);
  }
  if (myRun === run) {
    speakingId = null;
    emit();
  }
}

/** Lee un texto en voz alta. */
export function speak(text: string): Promise<void> {
  return speakAll([text], 'speak');
}
