import { createContext, useContext, useEffect, useSyncExternalStore } from 'react';
import { canSpeak, getSpeakingId, getVoiceVersion, speakAll, stopSpeaking, subscribe } from './speech.ts';

/** ¿La app lee sola las instrucciones? La persona lo decide en el menú. */
export const VoiceAutoContext = createContext(true);

/** Identificador de la lectura en curso, o null si no se está leyendo nada. */
export function useSpeakingId(): string | null {
  return useSyncExternalStore(subscribe, getSpeakingId, () => null);
}

/** ¿Se pueden leer todos estos textos? Se actualiza cuando el navegador carga sus voces. */
export function useCanSpeak(texts: string[]): boolean {
  useSyncExternalStore(subscribe, getVoiceVersion, () => 0);
  return texts.length > 0 && texts.every(canSpeak);
}

const SEPARATOR = '\u0001';

/**
 * Lee los textos al entrar, si la persona dejó la voz automática activada.
 * Si el navegador bloquea el sonido, no pasa nada: queda el botón «Escuchar».
 */
export function useAutoSpeak(texts: string[], id: string, enabled = true): void {
  const auto = useContext(VoiceAutoContext);
  const key = texts.join(SEPARATOR);

  useEffect(() => {
    if (!auto || !enabled || key.length === 0) return;
    const list = key.split(SEPARATOR);
    if (!list.every(canSpeak)) return;
    void speakAll(list, id);
    return () => {
      if (getSpeakingId() === id) stopSpeaking();
    };
  }, [auto, enabled, key, id]);
}
