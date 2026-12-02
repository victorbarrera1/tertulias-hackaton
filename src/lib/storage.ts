import type { MomentAnswer, TaskRecord } from '../types.ts';

// El avance se guarda solo en este aparato, con localStorage. No hay datos
// personales: solo qué compras hizo la persona y qué respondió. Nada se envía
// a un servidor. Si el navegador no deja guardar, la app sigue sin romperse.

const KEY = 'tienda-escuela:v1';

export interface SavedState {
  /** La persona tocó «Sí, quiero practicar». */
  consent: boolean;
  /** La app lee sola las instrucciones. */
  voiceAuto: boolean;
  records: TaskRecord[];
}

export function defaultState(): SavedState {
  return { consent: false, voiceAuto: true, records: [] };
}

const PHASES = ['pre', 'practice', 'post'];
const ANSWERS = ['continue', 'suspicious', 'unsure'];
const VERDICTS = ['scam', 'legit'];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isMomentAnswer(value: unknown): value is MomentAnswer {
  return (
    isObject(value) &&
    typeof value.momentId === 'string' &&
    typeof value.answer === 'string' &&
    ANSWERS.includes(value.answer) &&
    typeof value.verdict === 'string' &&
    VERDICTS.includes(value.verdict)
  );
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isTaskRecord(value: unknown): value is TaskRecord {
  return (
    isObject(value) &&
    typeof value.taskId === 'string' &&
    typeof value.phase === 'string' &&
    PHASES.includes(value.phase) &&
    typeof value.completed === 'boolean' &&
    isCount(value.helpUsed) &&
    isCount(value.steps) &&
    Array.isArray(value.answers) &&
    value.answers.every(isMomentAnswer)
  );
}

/** Lee el texto guardado. Si está dañado o le falta algo, usa los valores iniciales. */
export function parseState(raw: string | null): SavedState {
  const state = defaultState();
  if (!raw) return state;
  try {
    const data: unknown = JSON.parse(raw);
    if (!isObject(data)) return state;
    if (typeof data.consent === 'boolean') state.consent = data.consent;
    if (typeof data.voiceAuto === 'boolean') state.voiceAuto = data.voiceAuto;
    if (Array.isArray(data.records)) state.records = data.records.filter(isTaskRecord);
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

export function clearState(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nada que borrar.
  }
}
