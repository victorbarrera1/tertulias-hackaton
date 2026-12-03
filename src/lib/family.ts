import type { RankedOffer } from '../types.ts';
import { formatPrice } from './format.ts';
import { priceInWords } from './priceWords.ts';

// Compra en familia: la familia pone las reglas y la persona mayor solo conversa.
//
// La familia (por ejemplo, una hija) crea un «permiso de compras»: cuánto se puede gastar en el
// mes, el máximo por compra y en qué tiendas. La persona mayor elige con Javiera
// y dice «sí». La compra se hace aquí mismo: nadie sale a otra página.
//
// Las reglas las aplica este código, no la inteligencia artificial. Javiera solo puede pedir una
// propuesta (proposePurchase) y confirmarla (confirmPurchase). Si la compra no cumple una regla,
// no hay forma de pagarla: la familia tiene que cambiar la regla.
//
// Esta versión es una prueba: no se cobra dinero real ni se hace el pedido en la tienda.
// Por eso nunca se dice «comprado», «pagado» ni una fecha de entrega: esas palabras quedan para
// una orden confirmada por el comercio, que esta demostración no tiene.

/** Despacho de prueba, tarifa fija de la demostración. No es la tarifa de ninguna tienda. */
export const SERVICE_SHIPPING = 3990;
/** Una propuesta vale 5 minutos. Después hay que pedir otra. */
export const QUOTE_TTL_MS = 5 * 60_000;
/** Cómo se nombra a la familia ante el proveedor de voz: sin nombres. */
export const FAMILY_SPOKEN = 'su familiar';
const MAX_ORDERS = 100;

export interface FamilyPlan {
  /** Cómo le dice Javiera a la persona mayor, por ejemplo «Rosa». */
  personName: string;
  /** Quién pone las reglas y paga, por ejemplo «Camila». */
  familyName: string;
  /** Qué es de la persona: «su hija», «su nieto». */
  relation: string;
  monthlyBudget: number;
  perPurchaseCap: number;
  /** Tiendas permitidas (ids de la revisión de precios). */
  stores: string[];
  paused: boolean;
}

/** Comprobante del pago en la cadena de bloques (Solana, red de prueba). Sin datos personales. */
export interface Receipt {
  signature: string;
  explorer: string;
}

/**
 * Referencia de una operación de pago que emitió el servidor. Con ella se consulta el estado
 * sin volver a pagar. No lleva datos de la persona.
 */
export interface Operation {
  /** Id de la cotización que emitió el servidor. */
  id: string;
  /** La cotización firmada por el servidor, tal como llegó. */
  token: string;
}

/**
 * Qué se sabe del pago de una operación. La pantalla, Javiera y el panel de la familia leen esto:
 *   confirmado: la red de prueba (Solana devnet) confirmó la transferencia. Hay comprobante.
 *   sin-confirmar: se pidió el pago y no llegó la respuesta. No se repite: se consulta.
 *   simulado: el servidor no firma pagos. Fue una simulación en este aparato.
 */
export type PaymentState = 'confirmado' | 'sin-confirmar' | 'simulado';

/** Lo que se dice de cada estado. La pantalla lo muestra y Javiera lo dice con las mismas palabras. */
export const PAYMENT_WORDS: Record<PaymentState, string> = {
  confirmado: 'El pago de prueba quedó registrado. Esta demostración no envía un pedido a la tienda.',
  'sin-confirmar': 'Todavía no pude confirmar el pago. No hace falta que lo repita.',
  simulado: 'Fue una simulación en este aparato. No se pagó nada y no se envió un pedido a la tienda.',
};

/** El título de la pantalla para cada estado. */
export const PAYMENT_TITLES: Record<PaymentState, string> = {
  confirmado: 'El pago de prueba quedó registrado',
  'sin-confirmar': 'Todavía no pude confirmar el pago',
  simulado: 'Simulación lista',
};

/** Cómo lo ve la familia en su lista, en pocas palabras. */
export const PAYMENT_LABELS: Record<PaymentState, string> = {
  confirmado: 'Pago de prueba registrado',
  'sin-confirmar': 'Pago por confirmar',
  simulado: 'Simulación en este aparato',
};

/** Lo que se avisa antes de pedir el «sí». */
export const TEST_NOTE = 'Es una compra de prueba: no se cobra dinero real ni se envía un pedido a la tienda.';

export interface Order {
  id: string;
  product: string;
  title: string;
  store: string;
  storeName: string;
  price: number;
  shipping: number;
  total: number;
  /** Fecha ISO de la operación. */
  at: string;
  /** Qué se sabe del pago de prueba. */
  payment: PaymentState;
  /** Comprobante en Solana devnet, solo si el pago quedó confirmado. */
  receipt?: Receipt | null;
  /** Propuesta de la que salió esta operación: un segundo «sí» recupera la misma. */
  quoteId?: string | null;
  /** Referencia del servidor, para consultar un pago sin confirmar. */
  operation?: Operation | null;
  /** Aprobación de la familia que usó esta operación, si usó una. */
  approvalId?: string | null;
}

export type RequestStatus = 'pendiente' | 'aprobada' | 'rechazada' | 'usada';

/** La persona pide permiso a la familia, dentro de la app: nadie sale a WhatsApp. */
export interface PermissionRequest {
  id: string;
  offerId: string;
  productId: string;
  product: string;
  store: string;
  storeName: string;
  total: number;
  /** Por qué no se podía comprar, en una frase. */
  reason: string;
  /** Fecha ISO del pedido. */
  at: string;
  status: RequestStatus;
}

/** Una aprobación vale 24 horas, para esa oferta y ese total. */
export const APPROVAL_TTL_MS = 24 * 60 * 60_000;

/** Aprobación vigente de la familia para esta oferta y este total, si existe. */
export function approvalFor(requests: PermissionRequest[], offerId: string, total: number, now: Date): PermissionRequest | undefined {
  return requests.find(
    (request) =>
      request.status === 'aprobada' &&
      request.offerId === offerId &&
      request.total === total &&
      now.getTime() - Date.parse(request.at) < APPROVAL_TTL_MS,
  );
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
export function checkPurchase(
  plan: FamilyPlan | null,
  orders: Order[],
  store: string,
  total: number,
  now: Date,
  /** La familia aprobó esta compra: no se aplican el máximo por compra ni el presupuesto del mes. */
  approved = false,
): Check {
  if (!plan) return { ok: false, refusal: 'sin-permiso', spent: 0, available: 0 };
  const spent = spentThisMonth(orders, now);
  const available = Math.max(0, plan.monthlyBudget - spent);
  const refuse = (refusal: Refusal): Check => ({ ok: false, refusal, spent, available });
  if (plan.paused) return refuse('pausado');
  if (!Number.isFinite(total) || total <= 0) return refuse('monto');
  if (!plan.stores.includes(store)) return refuse('tienda');
  if (!approved && total > plan.perPurchaseCap) return refuse('tope');
  if (!approved && spent + total > plan.monthlyBudget) return refuse('presupuesto');
  return { ok: true, refusal: null, spent, available };
}

/** Una frase, sin culpas, que explica por qué no se puede comprar. */
export function refusalText(refusal: Refusal, plan: FamilyPlan | null, check: Pick<Check, 'available'>, storeName = 'esa tienda'): string {
  const who = plan ? plan.familyName : 'su familia';
  switch (refusal) {
    case 'sin-permiso':
      return 'Todavía no hay un permiso de compras de su familia en este aparato.';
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

/**
 * Lo mismo, con los montos en palabras, para que Javiera lo diga. Este texto viaja al proveedor de
 * voz: por eso no lleva nombres. La familia es siempre «su familiar».
 */
export function refusalSpoken(refusal: Refusal, plan: FamilyPlan | null, check: Pick<Check, 'available'>, storeName = 'esa tienda'): string {
  const who = 'Su familiar';
  switch (refusal) {
    case 'sin-permiso':
      return 'Todavía no hay un permiso de compras de su familia en este aparato.';
    case 'pausado':
      return `${who} dejó las compras en pausa por ahora.`;
    case 'tienda':
      return `${who} no dejó comprar en ${storeName}.`;
    case 'tope':
      return plan ? `Pasa del máximo por compra que puso ${FAMILY_SPOKEN}: ${priceInWords(plan.perPurchaseCap)}.` : 'Pasa del máximo por compra.';
    case 'presupuesto':
      return `No alcanza con lo que queda este mes: ${priceInWords(check.available)}.`;
    case 'monto':
      return 'Ese precio no es válido.';
  }
}

/** Número de pedido corto, fácil de dictar: «DC-4821». */
export function orderNumber(seed: number): string {
  return `DC-${String(1000 + (Math.abs(Math.floor(seed)) % 9000))}`;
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
  const { personName, familyName, relation, monthlyBudget, perPurchaseCap, stores, paused } = value;
  if (!isName(personName) || !isName(familyName) || typeof relation !== 'string' || relation.length > 40) return null;
  if (!isAmount(monthlyBudget) || !isAmount(perPurchaseCap) || typeof paused !== 'boolean') return null;
  if (!Array.isArray(stores) || !stores.every((store) => typeof store === 'string')) return null;
  return {
    personName: personName.trim(),
    familyName: familyName.trim(),
    relation: relation.trim(),
    monthlyBudget,
    perPurchaseCap,
    stores: stores.slice(0, 20),
    paused,
  };
}

const PAYMENTS: PaymentState[] = ['confirmado', 'sin-confirmar', 'simulado'];

function shortText(value: unknown, max: number): string | null {
  return typeof value === 'string' && value.length > 0 && value.length <= max ? value : null;
}

export function parseOrder(value: unknown): Order | null {
  if (!isObject(value)) return null;
  const { id, product, title, store, storeName, price, shipping, total, at } = value;
  if (![id, product, title, store, storeName, at].every((text) => typeof text === 'string' && text.length > 0 && text.length < 300)) return null;
  if (!isAmount(price) || !isAmount(shipping) || !isAmount(total)) return null;
  if (Number.isNaN(Date.parse(at as string))) return null;
  const raw = value.receipt;
  const receipt =
    isObject(raw) && typeof raw.signature === 'string' && typeof raw.explorer === 'string' && raw.explorer.startsWith('https://explorer.solana.com/')
      ? { signature: raw.signature.slice(0, 120), explorer: raw.explorer.slice(0, 300) }
      : null;
  const rawOperation = value.operation;
  const operationId = isObject(rawOperation) ? shortText(rawOperation.id, 100) : null;
  const operationToken = isObject(rawOperation) ? shortText(rawOperation.token, 2000) : null;
  const operation = operationId && operationToken ? { id: operationId, token: operationToken } : null;
  // Los datos guardados por la versión anterior no traían el estado: se deduce del comprobante.
  let payment: PaymentState = PAYMENTS.includes(value.payment as PaymentState) ? (value.payment as PaymentState) : receipt ? 'confirmado' : 'simulado';
  // Sin referencia no hay cómo consultar: un «sin confirmar» así no se puede sostener.
  if (payment === 'sin-confirmar' && !operation) payment = 'simulado';
  if (payment === 'confirmado' && !receipt && !operation) payment = 'simulado';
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
    payment,
    receipt,
    quoteId: shortText(value.quoteId, 100),
    operation,
    approvalId: shortText(value.approvalId, 100),
  };
}

const STATUSES: RequestStatus[] = ['pendiente', 'aprobada', 'rechazada', 'usada'];

export function parseRequest(value: unknown): PermissionRequest | null {
  if (!isObject(value)) return null;
  const { id, offerId, productId, product, store, storeName, total, reason, at, status } = value;
  const texts = [id, offerId, productId, product, store, storeName, reason, at];
  if (!texts.every((text) => typeof text === 'string' && text.length > 0 && text.length < 300)) return null;
  if (!isAmount(total) || typeof status !== 'string' || !(STATUSES as string[]).includes(status)) return null;
  if (Number.isNaN(Date.parse(at as string))) return null;
  return {
    id: id as string,
    offerId: offerId as string,
    productId: productId as string,
    product: product as string,
    store: store as string,
    storeName: storeName as string,
    total,
    reason: reason as string,
    at: at as string,
    status: status as RequestStatus,
  };
}

export interface FamilyState {
  plan: FamilyPlan | null;
  orders: Order[];
  requests: PermissionRequest[];
}

export function parseFamily(raw: string | null): FamilyState {
  if (!raw) return { plan: null, orders: [], requests: [] };
  try {
    const data: unknown = JSON.parse(raw);
    if (!isObject(data)) return { plan: null, orders: [], requests: [] };
    const plan = parsePlan(data.plan);
    const orders = Array.isArray(data.orders)
      ? data.orders.map(parseOrder).filter((order): order is Order => order !== null).slice(-MAX_ORDERS)
      : [];
    const requests = Array.isArray(data.requests)
      ? data.requests.map(parseRequest).filter((request): request is PermissionRequest => request !== null).slice(-MAX_ORDERS)
      : [];
    return { plan, orders, requests };
  } catch {
    return { plan: null, orders: [], requests: [] };
  }
}

/** Plan de ejemplo para la demo y para el formulario: la familia lo cambia a su gusto. */
export function examplePlan(storeIds: string[]): FamilyPlan {
  return {
    personName: 'Rosa',
    familyName: 'Camila',
    relation: 'su hija',
    monthlyBudget: 60_000,
    perPurchaseCap: 30_000,
    stores: storeIds,
    paused: false,
  };
}
