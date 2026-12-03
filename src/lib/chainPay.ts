import type { Operation, Quote } from './family.ts';
import type { ChainPayer, PayOutcome, StatusOutcome } from './familyStore.ts';

// Pago de prueba en la cadena de bloques (Solana, red de prueba «devnet»), a través del servidor
// (api/pagar.js). La página nunca elige el monto: pide una cotización y el servidor la calcula con
// su propia lista de precios y la firma. Solo esa cotización se puede pagar, una vez.
//
// Por defecto el servidor NO firma pagos: responde «firma-deshabilitada» y la operación queda como
// una simulación en este aparato. Ver docs/blockchain.md.
//
// La página solo envía qué se compra y dónde. Ningún dato de la persona viaja ni queda en la cadena.

const QUOTE_TIMEOUT_MS = 8_000;
const PAY_TIMEOUT_MS = 25_000;
const STATUS_TIMEOUT_MS = 12_000;
const SESSION_KEY = 'nieto-app:sesion';

/**
 * Identificador al azar de este navegador, para que una cotización solo se pueda pagar desde donde
 * se pidió. No identifica a la persona: es un número al azar que se borra con «Borrar mis datos».
 */
export function sessionId(): string {
  try {
    const saved = window.localStorage.getItem(SESSION_KEY);
    if (saved && /^[a-zA-Z0-9-]{16,64}$/.test(saved)) return saved;
    const fresh = crypto.randomUUID();
    window.localStorage.setItem(SESSION_KEY, fresh);
    return fresh;
  } catch {
    return crypto.randomUUID();
  }
}

export function forgetSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Nada que borrar.
  }
}

type Reply = { status: number; data: Record<string, unknown> } | null;

/** Un pedido al servidor. null: no hubo respuesta (demora, sin red). */
async function post(body: Record<string, unknown>, timeoutMs: number): Promise<Reply> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch('/api/pagar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const parsed: unknown = await response.json().catch(() => null);
    return { status: response.status, data: parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {} };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function receiptOf(data: Record<string, unknown>) {
  return typeof data.signature === 'string' && typeof data.explorer === 'string' ? { signature: data.signature, explorer: data.explorer } : null;
}

/** Lee la respuesta de «pagar». Exportada para probarla sin red. */
export function readPayReply(reply: Reply): PayOutcome {
  // Sin respuesta: el servidor pudo haber pagado. No se repite: se consulta.
  if (!reply) return { status: 'sin-confirmar' };
  const { status, data } = reply;
  const receipt = receiptOf(data);
  if (status === 200 && data.estado === 'confirmado' && receipt) return { status: 'confirmado', receipt };
  // El servidor respondió que no pagó: es definitivo.
  if (status >= 400 && status < 500) return { status: 'rechazado', error: typeof data.error === 'string' ? data.error : 'PedidoInvalido' };
  if (status === 503) return { status: 'rechazado', error: 'FirmaDeshabilitada' };
  // Cualquier otra falla del servidor o de la cadena: no se sabe.
  return { status: 'sin-confirmar' };
}

/** Lee la respuesta de «estado». Exportada para probarla sin red. */
export function readStatusReply(reply: Reply): StatusOutcome {
  if (!reply || reply.status !== 200) return { status: 'sin-confirmar' };
  if (reply.data.estado === 'confirmado') return { status: 'confirmado', receipt: receiptOf(reply.data) };
  if (reply.data.estado === 'no-pagado') return { status: 'no-pagado' };
  return { status: 'sin-confirmar' };
}

/** El pago a través del servidor de la página. */
export const chainPayer: ChainPayer = {
  async quote(quote: Quote): Promise<Operation | null> {
    const reply = await post({ accion: 'cotizar', productId: quote.productId, offerId: quote.offerId, sesion: sessionId() }, QUOTE_TIMEOUT_MS);
    // Sin cotización no hay pago posible: la operación es una simulación en este aparato.
    if (!reply || reply.status !== 200) return null;
    const { operacion, quoteId, total } = reply.data;
    if (typeof operacion !== 'string' || typeof quoteId !== 'string' || total !== quote.total) return null;
    return { id: quoteId, token: operacion };
  },
  async pay(operation: Operation): Promise<PayOutcome> {
    return readPayReply(await post({ accion: 'pagar', operacion: operation.token, sesion: sessionId(), confirmado: true }, PAY_TIMEOUT_MS));
  },
  async status(operation: Operation): Promise<StatusOutcome> {
    return readStatusReply(await post({ accion: 'estado', operacion: operation.token, sesion: sessionId() }, STATUS_TIMEOUT_MS));
  },
};

/**
 * Por qué no se pagó, en una frase sencilla. Los nombres vienen del programa de Solana y del
 * servidor. `who` es quién puso las reglas: el nombre en pantalla, «su familiar» para la voz.
 */
export function rejectionText(error: string, who: string): string {
  const family = who.charAt(0).toUpperCase() + who.slice(1);
  switch (error) {
    case 'Paused':
      return `${family} dejó las compras en pausa. No se cobró nada.`;
    case 'PharmacyNotAllowed':
      return 'Esa tienda no está permitida en el permiso. No se cobró nada.';
    case 'ProductNotAllowed':
      return 'Ese producto no está permitido en el permiso. No se cobró nada.';
    case 'OverPurchaseCap':
      return 'Pasa del máximo por compra del permiso. No se cobró nada.';
    case 'OverPeriodBudget':
      return 'No alcanza con lo que queda del permiso por ahora. No se cobró nada.';
    case 'InsufficientVault':
      return `El permiso no tiene saldo de prueba suficiente. Hay que avisarle a ${who}. No se cobró nada.`;
    case 'cotizacion-vencida':
      return 'Pasaron más de 5 minutos y la propuesta venció. No se cobró nada. Puede pedirla de nuevo.';
    case 'demasiados-pedidos':
      return 'Hay muchos pedidos en este momento. No se cobró nada. Puede intentarlo en un minuto.';
    default:
      return 'El pago de prueba no se hizo. No se cobró nada.';
  }
}
