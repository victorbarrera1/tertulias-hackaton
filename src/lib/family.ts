import type { RankedOffer } from '../types.ts';
import { formatPrice } from './format.ts';
import { priceInWords } from './priceWords.ts';

// Compra en familia: la familia pone las reglas y la persona mayor solo conversa.
//
// La familia (por ejemplo, una hija) crea un «permiso de compras»: cuánto se puede gastar en el
// mes, el máximo por compra, en qué tiendas y con qué tarjeta. La persona mayor elige con Javiera
// y dice «sí». La compra se hace aquí mismo: nadie sale a otra página.
//
// Las reglas las aplica este código, no la inteligencia artificial. Javiera solo puede pedir una
// propuesta (proposePurchase) y confirmarla (confirmPurchase). Si la compra no cumple una regla,
// no hay forma de pagarla: la familia tiene que cambiar la regla.
//
// Esta versión es una prueba: no se cobra dinero real ni se hace el pedido en la tienda.

/** Despacho a domicilio del servicio, tarifa fija de la prueba. Las tiendas no publican el suyo. */
export const SERVICE_SHIPPING = 3990;
/** Una propuesta vale 5 minutos. Después hay que pedir otra. */
export const QUOTE_TTL_MS = 5 * 60_000;
/** Plazo de entrega que se informa. Es de la prueba: no viene de la tienda. */
export const DELIVERY_TEXT = 'de 3 a 5 días hábiles';
/** Tarjeta de prueba con la que paga la familia. No se escribe ni se guarda una tarjeta real. */
export const TEST_CARD = { brand: 'Visa', last4: '6623' } as const;
const MAX_ORDERS = 100;

export interface FamilyPlan {
  /** Cómo le dice Javiera a la persona mayor, por ejemplo «Rosa». */
  personName: string;
  /** Quién pone las reglas y paga, por ejemplo «Camila». */
  familyName: string;
  /** Qué es de la persona: «su hija», «su nieto». */
  relation: string;
  /** WhatsApp de la familia, solo dígitos y con el 56. Opcional. Se guarda solo en este aparato. */
  familyPhone: string | null;
  monthlyBudget: number;
  perPurchaseCap: number;
  /** Tiendas permitidas (ids de la revisión de precios). */
  stores: string[];
  paused: boolean;
}

export interface Order {
  id: string;
  product: string;
  title: string;
  store: string;
  storeName: string;
  price: number;
  shipping: number;
  total: number;
  /** Fecha ISO de la compra. */
  at: string;
}

export interface Quote {
  id: string;
  offerId: string;
  productId: string;
  product: string;
  title: string;
  store: string;
  storeName: string;
  price: number;
  shipping: number;
  /** true si el despacho es la tarifa fija del servicio. */
  serviceShipping: boolean;
  total: number;
  expiresAt: number;
  used: boolean;
}

export type Refusal = 'sin-permiso' | 'pausado' | 'tienda' | 'tope' | 'presupuesto' | 'monto';

export interface Check {
  ok: boolean;
  refusal: Refusal | null;
  /** Lo gastado este mes, antes de esta compra. */
  spent: number;
  /** Lo que queda este mes, antes de esta compra. */
  available: number;
}

/** Mes de la compra en hora de Chile: «2026-12». */
export function monthOf(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit' }).formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value ?? '0000';
  const month = parts.find((part) => part.type === 'month')?.value ?? '00';
  return `${year}-${month}`;
}

export function spentThisMonth(orders: Order[], now: Date): number {
  const month = monthOf(now);
  return orders.filter((order) => monthOf(new Date(order.at)) === month).reduce((sum, order) => sum + order.total, 0);
}

/** Precio y despacho que se cobran. Si la tienda no publica el despacho, se usa la tarifa fija del servicio. */
export function chargeFor(offer: Pick<RankedOffer, 'price' | 'shipping'>): { price: number; shipping: number; serviceShipping: boolean; total: number } {
  const serviceShipping = offer.shipping === null;
  const shipping = offer.shipping ?? SERVICE_SHIPPING;
  return { price: offer.price, shipping, serviceShipping, total: offer.price + shipping };
}

/**
 * Las reglas de la familia, en orden. Se revisan al proponer y otra vez al confirmar.
 * Mismo espíritu que un contrato: si una regla no se cumple, no hay pago.
 */
export function checkPurchase(plan: FamilyPlan | null, orders: Order[], store: string, total: number, now: Date): Check {
  if (!plan) return { ok: false, refusal: 'sin-permiso', spent: 0, available: 0 };
  const spent = spentThisMonth(orders, now);
  const available = Math.max(0, plan.monthlyBudget - spent);
  const refuse = (refusal: Refusal): Check => ({ ok: false, refusal, spent, available });
  if (plan.paused) return refuse('pausado');
  if (!Number.isFinite(total) || total <= 0) return refuse('monto');
  if (!plan.stores.includes(store)) return refuse('tienda');
  if (total > plan.perPurchaseCap) return refuse('tope');
  if (spent + total > plan.monthlyBudget) return refuse('presupuesto');
  return { ok: true, refusal: null, spent, available };
}

/** Una frase, sin culpas, que explica por qué no se puede comprar. */
export function refusalText(refusal: Refusal, plan: FamilyPlan | null, check: Pick<Check, 'available'>, storeName = 'esa tienda'): string {
  const who = plan ? plan.familyName : 'su familia';
  switch (refusal) {
    case 'sin-permiso':
      return 'Todavía no hay un permiso de compras de su familia en este teléfono.';
    case 'pausado':
      return `${who} dejó las compras en pausa por ahora.`;
    case 'tienda':
      return `${who} no dejó comprar en ${storeName}.`;
    case 'tope':
      return `Pasa del máximo por compra que puso ${who}: ${plan ? formatPrice(plan.perPurchaseCap) : ''}.`;
    case 'presupuesto':
      return `No alcanza con lo que queda este mes: ${formatPrice(check.available)}.`;
    case 'monto':
      return 'Ese precio no es válido.';
  }
}

/** Lo mismo, con los montos en palabras, para que Javiera lo diga. */
export function refusalSpoken(refusal: Refusal, plan: FamilyPlan | null, check: Pick<Check, 'available'>, storeName = 'esa tienda'): string {
  const who = plan ? plan.familyName : 'su familia';
  if (refusal === 'tope' && plan) return `Pasa del máximo por compra que puso ${who}: ${priceInWords(plan.perPurchaseCap)}.`;
  if (refusal === 'presupuesto') return `No alcanza con lo que queda este mes: ${priceInWords(check.available)}.`;
  return refusalText(refusal, plan, check, storeName);
}

/** Número de pedido corto, fácil de dictar: «DC-4821». */
export function orderNumber(seed: number): string {
  return `DC-${String(1000 + (Math.abs(Math.floor(seed)) % 9000))}`;
}

/** Mensaje de WhatsApp para pedir permiso a la familia. La persona elige si lo envía. */
export function permissionMessage(plan: FamilyPlan, quote: Pick<Quote, 'product' | 'storeName' | 'total'>, reason: string): string {
  return (
    `Hola ${plan.familyName}, soy ${plan.personName}. Quiero comprar ${quote.product} en ${quote.storeName} ` +
    `por ${formatPrice(quote.total)}. ${reason} ¿Me das permiso? Lo puedes cambiar en Dónde Conviene, en Compras en familia.`
  );
}

/** Mensaje de WhatsApp para avisar una compra hecha. */
export function orderMessage(plan: FamilyPlan, order: Order): string {
  return (
    `Hola ${plan.familyName}, soy ${plan.personName}. Compré ${order.product} en ${order.storeName} por ${formatPrice(order.total)}, ` +
    `con el permiso de compras. Pedido ${order.id}. Llega ${DELIVERY_TEXT}.`
  );
}

/** Enlace de WhatsApp con el mensaje escrito. Sin número, WhatsApp deja elegir el contacto. */
export function whatsappLink(phone: string | null, message: string): string {
  const base = phone ? `https://wa.me/${phone}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(message)}`;
}

/** Deja solo los dígitos de un número chileno y le agrega el 56 si falta. Vacío: null. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits === '') return null;
  if (digits.startsWith('56') && digits.length === 11) return digits;
  if (digits.length === 9) return `56${digits}`;
  return digits.length >= 8 && digits.length <= 15 ? digits : null;
}

/** Lee un monto escrito como «60.000», «$60000» o «60 mil». */
export function parseAmount(raw: string): number | null {
  const text = raw.toLowerCase().trim();
  const mil = /^(\d+(?:[.,]\d+)?)\s*(mil|lucas?)$/.exec(text);
  if (mil) return Math.round(Number(mil[1].replace(',', '.')) * 1000);
  const digits = text.replace(/[$.\s]/g, '');
  if (!/^\d+$/.test(digits)) return null;
  const value = Number(digits);
  return value > 0 && value < 100_000_000 ? value : null;
}

// ----- Guardar y leer -----

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value < 100_000_000;
}

function isName(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 40;
}

export function parsePlan(value: unknown): FamilyPlan | null {
  if (!isObject(value)) return null;
  const { personName, familyName, relation, familyPhone, monthlyBudget, perPurchaseCap, stores, paused } = value;
  if (!isName(personName) || !isName(familyName) || typeof relation !== 'string' || relation.length > 40) return null;
  if (!isAmount(monthlyBudget) || !isAmount(perPurchaseCap) || typeof paused !== 'boolean') return null;
  if (!Array.isArray(stores) || !stores.every((store) => typeof store === 'string')) return null;
  const phone = typeof familyPhone === 'string' ? normalizePhone(familyPhone) : null;
  return {
    personName: personName.trim(),
    familyName: familyName.trim(),
    relation: relation.trim(),
    familyPhone: phone,
    monthlyBudget,
    perPurchaseCap,
    stores: stores.slice(0, 20),
    paused,
  };
}

export function parseOrder(value: unknown): Order | null {
  if (!isObject(value)) return null;
  const { id, product, title, store, storeName, price, shipping, total, at } = value;
  if (![id, product, title, store, storeName, at].every((text) => typeof text === 'string' && text.length > 0 && text.length < 300)) return null;
  if (!isAmount(price) || !isAmount(shipping) || !isAmount(total)) return null;
  if (Number.isNaN(Date.parse(at as string))) return null;
  return {
    id: id as string,
    product: product as string,
    title: title as string,
    store: store as string,
    storeName: storeName as string,
    price,
    shipping,
    total,
    at: at as string,
  };
}

export interface FamilyState {
  plan: FamilyPlan | null;
  orders: Order[];
}

export function parseFamily(raw: string | null): FamilyState {
  if (!raw) return { plan: null, orders: [] };
  try {
    const data: unknown = JSON.parse(raw);
    if (!isObject(data)) return { plan: null, orders: [] };
    const plan = parsePlan(data.plan);
    const orders = Array.isArray(data.orders)
      ? data.orders.map(parseOrder).filter((order): order is Order => order !== null).slice(-MAX_ORDERS)
      : [];
    return { plan, orders };
  } catch {
    return { plan: null, orders: [] };
  }
}

/** Plan de ejemplo para la demo y para el formulario: la familia lo cambia a su gusto. */
export function examplePlan(storeIds: string[]): FamilyPlan {
  return {
    personName: 'Rosa',
    familyName: 'Camila',
    relation: 'su hija',
    familyPhone: null,
    monthlyBudget: 60_000,
    perPurchaseCap: 30_000,
    stores: storeIds,
    paused: false,
  };
}
