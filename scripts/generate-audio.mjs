// Voz pregenerada con ElevenLabs.
//
// Uso:  npm run audio                 genera los audios que faltan
//       npm run audio -- --dry-run    solo muestra qué se generaría y cuántos caracteres
//       npm run audio -- --force      genera todo de nuevo (gasta créditos otra vez)
//       npm run audio -- --prune      borra de public/audio los MP3 que ya no se usan
//
// Qué hace:
//   1. Junta los textos que la app lee en voz alta: summary y whatToDo de cada momento,
//      las instrucciones del guía y todo ui-texts.json.
//   2. Por cada texto pide un MP3 a ElevenLabs y lo guarda en public/audio/, con un
//      nombre que sale de un hash del texto.
//   3. Actualiza src/data/audio-manifest.json: { "texto": "/audio/archivo.mp3" }.
//
// No genera de nuevo un audio que ya existe, para no gastar créditos.
// Si una llamada falla, sigue con las demás y al final dice cuáles fallaron.
//
// La clave ELEVENLABS_API_KEY vive solo en .env. Este script corre en su computador:
// la clave nunca llega al navegador ni al repositorio. La app solo usa los MP3.

import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const API = 'https://api.elevenlabs.io';
const MODEL_ID = 'eleven_multilingual_v2';
const OUTPUT_FORMAT = 'mp3_44100_128';
const REQUEST_TIMEOUT_MS = 120_000;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'src', 'data');
const AUDIO_DIR = path.join(ROOT, 'public', 'audio');
const MANIFEST_FILE = path.join(DATA_DIR, 'audio-manifest.json');

const KEY = process.env.ELEVENLABS_API_KEY?.trim();
const VOICE_ID = process.env.ELEVENLABS_VOICE_ID?.trim();

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has('--dry-run');
const FORCE = args.has('--force');
const PRUNE = args.has('--prune');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function readJson(file) {
  return JSON.parse(await readFile(file, 'utf8'));
}

/** Todos los textos de un objeto, sin importar la profundidad. */
function allStrings(value) {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(allStrings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(allStrings);
  return [];
}

/** Textos que la app lee en voz alta, sin repetir y en un orden estable. */
async function collectTexts() {
  const moments = await readJson(path.join(DATA_DIR, 'moments.json'));
  const guide = await readJson(path.join(DATA_DIR, 'guide.json'));
  const uiTexts = await readJson(path.join(DATA_DIR, 'ui-texts.json'));

  const texts = [
    ...moments.flatMap((moment) => [moment.summary, moment.whatToDo]),
    ...guide.map((hint) => hint.instruction),
    ...allStrings(uiTexts),
  ]
    .filter((text) => typeof text === 'string')
    .map((text) => text.trim())
    .filter((text) => text.length > 0);

  return [...new Set(texts)];
}

function fileNameFor(text) {
  return `${createHash('sha256').update(text, 'utf8').digest('hex').slice(0, 16)}.mp3`;
}

async function exists(file) {
  try {
    return (await stat(file)).size > 0;
  } catch {
    return false;
  }
}

async function readManifest() {
  try {
    const data = await readJson(MANIFEST_FILE);
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch {
    return {};
  }
}

async function writeManifest(manifest, order) {
  // Mismo orden que los textos, para que los cambios en git sean fáciles de leer.
  const sorted = Object.fromEntries(order.filter((text) => text in manifest).map((text) => [text, manifest[text]]));
  await writeFile(MANIFEST_FILE, `${JSON.stringify(sorted, null, 2)}\n`, 'utf8');
}

async function api(pathname, options = {}) {
  return fetch(`${API}${pathname}`, {
    ...options,
    headers: { 'xi-api-key': KEY, ...options.headers },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}

async function errorDetail(response) {
  try {
    const body = await response.json();
    const detail = body?.detail;
    if (typeof detail === 'string') return { status: '', message: detail };
    return { status: detail?.status ?? '', message: detail?.message ?? JSON.stringify(body).slice(0, 200) };
  } catch {
    return { status: '', message: `HTTP ${response.status}` };
  }
}

function plain(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
}

/** Qué tan buena es una voz para leer en español de Chile. Más puntos es mejor. */
function scoreVoice(voice) {
  const labels = voice.labels ?? {};
  const verified = Array.isArray(voice.verified_languages) ? voice.verified_languages : [];
  const text = plain(
    [
      labels.language, labels.accent, labels.locale, labels.description,
      voice.fine_tuning?.language, voice.description,
      ...verified.flatMap((item) => [item.language, item.locale, item.accent]),
    ].join(' '),
  );

  let score = 0;
  if (/\bes\b|spanish|espanol|\bes-/.test(text)) score += 10;
  if (/es-cl|chile/.test(text)) score += 8;
  else if (/latin|es-419|es-mx|mexic|colombia|argentin|peru|es-us/.test(text)) score += 4;
  if (verified.some((item) => plain(item.language) === 'es' && item.model_id === MODEL_ID)) score += 3;
  return score;
}

/** Usa ELEVENLABS_VOICE_ID si existe. Si no, elige una voz de la cuenta y dice cuál. */
async function chooseVoice() {
  if (VOICE_ID) {
    return { id: VOICE_ID, name: 'la voz de ELEVENLABS_VOICE_ID', reason: 'definida en .env' };
  }

  let voices = null;
  for (const pathname of ['/v1/voices', '/v2/voices?page_size=100']) {
    const response = await api(pathname);
    if (response.status === 401) {
      const detail = await errorDetail(response);
      throw new Error(`ElevenLabs rechazó la clave (401): ${detail.message}`);
    }
    if (!response.ok) continue;
    const body = await response.json();
    if (Array.isArray(body?.voices)) {
      voices = body.voices;
      break;
    }
  }
  if (!voices || voices.length === 0) {
    throw new Error(
      'No se pudo leer la lista de voces. Escriba ELEVENLABS_VOICE_ID en .env, o revise https://elevenlabs.io/docs y adapte chooseVoice().',
    );
  }

  const ranked = voices
    .map((voice, index) => ({ voice, index, score: scoreVoice(voice) }))
    .sort((a, b) => b.score - a.score || a.index - b.index);
  const best = ranked[0];
  const reason =
    best.score >= 18
      ? 'tiene acento de Chile'
      : best.score >= 10
        ? 'está marcada como voz en español'
        : 'ninguna voz de la cuenta está marcada como español; el modelo multilingüe igual lee en español';
  return { id: best.voice.voice_id, name: best.voice.name ?? best.voice.voice_id, reason };
}

/** Pide un MP3. Devuelve los bytes, o lanza un error con una explicación. */
async function synthesize(text, voiceId) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    let response;
    try {
      response = await api(`/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=${OUTPUT_FORMAT}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({ text, model_id: MODEL_ID }),
      });
    } catch (error) {
      if (attempt === 3) throw new Error(`sin conexión con ElevenLabs (${error.message})`);
      await sleep(2000 * attempt);
      continue;
    }

    if (response.ok) {
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length < 500) throw new Error('ElevenLabs devolvió un audio vacío');
      return bytes;
    }

    const detail = await errorDetail(response);
    if (response.status === 429 || response.status >= 500) {
      if (attempt === 3) throw new Error(`ElevenLabs respondió ${response.status} tres veces: ${detail.message}`);
      const wait = Number(response.headers.get('retry-after')) || 5 * attempt;
      console.log(`    ElevenLabs respondió ${response.status}. Espero ${wait} s y reintento.`);
      await sleep(wait * 1000);
      continue;
    }

    const error = new Error(`ElevenLabs respondió ${response.status}: ${detail.message}`);
    // Con estos errores, las demás llamadas también van a fallar: no vale la pena seguir.
    error.fatal =
      response.status === 401 || response.status === 403 || /quota|invalid_api_key|voice_not_found/.test(detail.status);
    if (response.status === 404 || response.status === 422) {
      error.message += ' Si la API cambió, revise https://elevenlabs.io/docs y adapte synthesize().';
    }
    throw error;
  }
  throw new Error('no se pudo generar el audio');
}

async function main() {
  const texts = await collectTexts();
  const manifest = FORCE ? {} : await readManifest();
  await mkdir(AUDIO_DIR, { recursive: true });

  // Un audio se da por hecho si está en el manifiesto y su archivo existe.
  const pending = [];
  for (const text of texts) {
    const expected = `/audio/${fileNameFor(text)}`;
    const ready = !FORCE && manifest[text] === expected && (await exists(path.join(AUDIO_DIR, fileNameFor(text))));
    if (!ready) pending.push(text);
  }

  const pendingChars = pending.reduce((sum, text) => sum + text.length, 0);
  console.log(`Textos que la app lee en voz alta: ${texts.length}`);
  console.log(`Audios que ya existen: ${texts.length - pending.length}`);
  console.log(`Audios por generar: ${pending.length} (${pendingChars} caracteres)`);

  if (DRY_RUN) {
    for (const text of pending) console.log(`  [${String(text.length).padStart(3)}] ${text.slice(0, 90)}`);
    console.log('\nModo de prueba: no se llamó a ElevenLabs y no se gastaron créditos.');
    return;
  }

  let sentChars = 0;
  let generated = 0;
  const failures = [];

  if (pending.length > 0) {
    if (!KEY) {
      console.error('\nFalta ELEVENLABS_API_KEY.');
      console.error('Cree el archivo .env (puede copiar .env.example), escriba su clave y vuelva a correr: npm run audio');
      console.error('Mientras tanto la app funciona igual: usa la voz del navegador.');
      process.exit(1);
    }

    const voice = await chooseVoice();
    console.log(`\nVoz elegida: ${voice.name} (${voice.id}), porque ${voice.reason}.`);
    console.log(`Modelo: ${MODEL_ID}. Formato: ${OUTPUT_FORMAT}.\n`);

    for (const [index, text] of pending.entries()) {
      const name = fileNameFor(text);
      process.stdout.write(`  ${String(index + 1).padStart(2)}/${pending.length}  ${text.slice(0, 60)}… `);
      try {
        sentChars += text.length;
        const bytes = await synthesize(text, voice.id);
        await writeFile(path.join(AUDIO_DIR, name), bytes);
        manifest[text] = `/audio/${name}`;
        await writeManifest(manifest, texts);
        generated += 1;
        console.log(`listo (${Math.round(bytes.length / 1024)} KB)`);
      } catch (error) {
        console.log('FALLÓ');
        console.log(`      ${error.message}`);
        failures.push({ text, error: error.message });
        if (error.fatal) {
          console.log('      Este error afecta a todos los audios. Se detiene aquí.');
          break;
        }
      }
    }
  }

  // El manifiesto solo conserva los textos que la app todavía usa.
  for (const text of Object.keys(manifest)) {
    if (!texts.includes(text)) delete manifest[text];
  }
  await writeManifest(manifest, texts);

  // Archivos que quedaron sin uso porque un texto cambió.
  const used = new Set(Object.values(manifest).map((value) => path.basename(value)));
  const orphans = (await readdir(AUDIO_DIR)).filter((file) => file.endsWith('.mp3') && !used.has(file));
  if (PRUNE) {
    for (const file of orphans) await unlink(path.join(AUDIO_DIR, file));
  }

  console.log('\n--------------------------------------------');
  console.log(`Audios generados ahora: ${generated}`);
  console.log(`Caracteres enviados a ElevenLabs: ${sentChars}`);
  console.log(`Audios en el manifiesto: ${Object.keys(manifest).length} de ${texts.length}`);
  if (orphans.length > 0) {
    console.log(
      PRUNE
        ? `MP3 sin uso que se borraron: ${orphans.length}`
        : `MP3 sin uso en public/audio: ${orphans.length}. Para borrarlos: npm run audio -- --prune`,
    );
  }
  if (failures.length > 0) {
    console.log(`\nAudios que fallaron: ${failures.length}`);
    for (const failure of failures) console.log(`  - ${failure.text.slice(0, 70)}… → ${failure.error}`);
    console.log('Para esos textos la app usa la voz del navegador. Puede volver a correr: npm run audio');
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(`\nError: ${error.message}`);
  process.exit(1);
});
