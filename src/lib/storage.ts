import type { AgeRange, Attempt, AttemptMode } from '../types.ts';

// Lo único que se guarda queda en este aparato, con localStorage: la preferencia de
// voz y la hoja de la prueba (sin nombres). Nada se envía a un servidor. Si el
// navegador no deja guardar, la app sigue sin romperse.

const KEY = 'comparador-voz:v1';
/** Clave de la versión anterior de la app. «Borrar mis datos» también la limpia. */
const OLD_KEYS = ['tienda-escuela:v1'];

export interface SavedState {
  /** La app lee sola los textos. */
  voiceAuto: boolean;
  attempts: Attempt[];
}

export function defaultState(): SavedState {
  return { voiceAuto: false, attempts: [] };
}

const AGE_RANGES: AgeRange[] = ['60 a 69', '70 a 79', '80 o más'];
const MODES: AttemptMode[] = ['texto', 'voz'];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isAttempt(value: unknown): value is Attempt {
  return (
    isObject(value) &&
    isCount(value.person) &&
    isCount(value.attempt) &&
    typeof value.ageRange === 'string' &&
    (AGE_RANGES as string[]).includes(value.ageRange) &&
    isCount(value.seconds) &&
    isCount(value.helpUsed) &&
    isCount(value.humanHelp) &&
    typeof value.completed === 'boolean' &&
    typeof value.choseCheapest === 'boolean' &&
    typeof value.mode === 'string' &&
    (MODES as string[]).includes(value.mode)
  );
}

/** Lee el texto guardado. Si está dañado o le falta algo, usa los valores iniciales. */
export function parseState(raw: string | null): SavedState {
  const state = defaultState();
  if (!raw) return state;
  try {
    const data: unknown = JSON.parse(raw);
    if (!isObject(data)) return state;
    if (typeof data.voiceAuto === 'boolean') state.voiceAuto = data.voiceAuto;
    if (Array.isArray(data.attempts)) state.attempts = data.attempts.filter(isAttempt);
    return state;
  } catch {
    return defaultState();
  }
}

export function loadState(): SavedState {
  try {
    return parseState(window.localStorage.getItem(KEY));
  } catch {
    return defaultState();
  }
}

export function saveState(state: SavedState): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Sin almacenamiento (modo privado, espacio lleno): la app funciona igual.
  }
}

/** «Borrar mis datos»: quita todo lo que esta página guardó en el aparato. */
export function clearState(): void {
  try {
    window.localStorage.removeItem(KEY);
    for (const key of OLD_KEYS) window.localStorage.removeItem(key);
  } catch {
    // Nada que borrar.
  }
}
