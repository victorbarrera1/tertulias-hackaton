import type { AgeRange, Attempt, AttemptMode } from '../types.ts';
import type { Declared, GuideState, GuideStep, PurchaseRecord } from './guide.ts';

// Lo único que se guarda queda en este aparato, con localStorage: la hoja de la prueba
// (sin nombres) y dónde va la compra guiada (producto, tienda y paso). No hay datos
// personales ni de pago. Nada se envía a un servidor. Si el navegador no deja guardar,
// la app sigue sin romperse.

const KEY = 'comparador-voz:v1';
/** Clave de la versión anterior de la app. «Borrar mis datos» también la limpia. */
const OLD_KEYS = ['tienda-escuela:v1'];
const MAX_PURCHASES = 50;

export interface SavedState {
  /** La app lee sola los textos. */
  voiceAuto: boolean;
  attempts: Attempt[];
  /** Compra guiada en curso. Sirve para retomar al volver de la tienda. */
  guide: GuideState | null;
  purchases: PurchaseRecord[];
}

export function defaultState(): SavedState {
  return { voiceAuto: false, attempts: [], guide: null, purchases: [] };
}

const AGE_RANGES: AgeRange[] = ['60 a 69', '70 a 79', '80 o más'];
const MODES: AttemptMode[] = ['texto', 'voz'];
const STEPS: GuideStep[] = ['antes', 'volver', 'carro', 'despacho', 'pago', 'despues', 'fin'];
const DECLARED: Declared[] = ['vio-confirmacion', 'pendiente', 'necesita-ayuda', 'dejo-la-compra'];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length < 300;
}

function isDeclared(value: unknown): value is Declared | null {
  return value === null || (typeof value === 'string' && (DECLARED as string[]).includes(value));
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

function isGuide(value: unknown): value is GuideState {
  return (
    isObject(value) &&
    isText(value.product) &&
    isText(value.title) &&
    isText(value.store) &&
    isText(value.domain) &&
    isText(value.url) &&
    value.url.startsWith('https://') &&
    isCount(value.price) &&
    typeof value.step === 'string' &&
    (STEPS as string[]).includes(value.step) &&
    typeof value.clickedOut === 'boolean' &&
    isDeclared(value.declared)
  );
}

function isPurchase(value: unknown): value is PurchaseRecord {
  return (
    isObject(value) &&
    isText(value.product) &&
    isText(value.store) &&
    typeof value.test === 'boolean' &&
    typeof value.clickedOut === 'boolean' &&
    isDeclared(value.declared) &&
    (value.confirmedByStore === null || typeof value.confirmedByStore === 'boolean')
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
    if (isGuide(data.guide)) {
      // Solo se conservan los campos conocidos: cualquier otro dato guardado se descarta.
      const { product, title, store, domain, url, price, step, clickedOut, declared } = data.guide;
      state.guide = { product, title, store, domain, url, price, step, clickedOut, declared };
    }
    if (Array.isArray(data.purchases)) state.purchases = data.purchases.filter(isPurchase).slice(-MAX_PURCHASES);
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
    window.localStorage.setItem(KEY, JSON.stringify({ ...state, purchases: state.purchases.slice(-MAX_PURCHASES) }));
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
