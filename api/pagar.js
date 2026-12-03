// Función de servidor: el pago de prueba en la cadena (Solana devnet), desde el permiso de demostración.
//
// POR DEFECTO ESTA FUNCIÓN NO FIRMA NADA. Al cotizar responde «firma: deshabilitada», sin cotización, y la página sigue como una
// simulación en el aparato, y así lo rotula. La razón: el permiso de la familia (presupuesto, máximo
// por compra, tiendas, pausa) vive hoy en el navegador, y este servidor no lo puede comprobar. Tampoco
// tiene una base de datos para garantizar, entre varias copias del servidor, que una misma operación
// se pague una sola vez. Mientras eso falte, firmar desde el flujo público sería prometer más de lo
// que se protege. El equipo puede encender la firma para una demostración (PAGO_DEVNET=habilitado),
// siempre en devnet. Ver docs/blockchain.md.
//
// Con la firma encendida, antes de firmar se comprueba:
//   - que la cotización la emitió este servidor (firma HMAC) y sigue vigente (5 minutos);
//   - que se paga desde la misma sesión que la pidió;
//   - que conserva producto, tienda y monto, y que el precio guardado no cambió;
//   - que el pedido trae la confirmación explícita de esa operación;
//   - que esa operación no está ya pagada: se mira la memoria de este proceso y el historial del
//     permiso en la cadena. Un pedido repetido responde el mismo resultado, sin pagar de nuevo.
// Un `Origin` correcto, un identificador inventado por la página o un «sí» que interpreta el modelo
// no bastan por sí solos.
//
// Un solo punto de entrada, POST, con tres acciones:
//   cotizar  { productId, offerId, sesion }          → 200 { operacion, quoteId, total, vence }
//   pagar    { operacion, sesion, confirmado: true } → 200 { estado: 'confirmado', signature, explorer, repetida }
//                                                      409 { estado: 'rechazado', error }   el programa no pagó
//                                                      4xx { error }                        no se pagó
//                                                      502 { estado: 'sin-confirmar' }      no se sabe: consultar
//   estado   { operacion, sesion }                   → 200 { estado: 'confirmado' | 'no-pagado' | 'sin-confirmar' }
//
// La clave del agente vive solo en las variables de entorno del servidor (AGENTE_SOLANA_CLAVE).

import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import cadena from '../src/data/cadena.json' with { type: 'json' };
import precios from '../src/data/precios.json' with { type: 'json' };
import { explorerAddressUrl, explorerTxUrl, findPurchase, parseKeypair, payOnChain, priceOf, productHash, quoteHash } from './_cadena/pago.js';

const WINDOW_MS = 60_000;
/** Pedidos por minuto de una misma dirección. */
const MAX_PER_CLIENT = 12;
/** Pagos por minuto en total, para cuidar el saldo de prueba del permiso. */
const MAX_PAYMENTS = 10;
const DEFAULT_RPC = 'https://api.devnet.solana.com';
/** Una cotización vale 5 minutos. Igual que QUOTE_TTL_MS en src/lib/family.ts. */
export const QUOTE_TTL_MS = 5 * 60_000;
/** Pasado este margen desde el vencimiento, un pago que no aparece en la cadena ya no puede llegar. */
const SETTLE_MS = 2 * 60_000;
/** Cuánto recuerda este proceso el resultado de una operación. */
const REMEMBER_MS = 15 * 60_000;
const MAX_BODY = 4000;

const byClient = new Map();
const payments = [];
/** Operaciones en curso o resueltas en este proceso: quoteId → { promise, at }. */
const operations = new Map();

function prune(list, now) {
  while (list.length > 0 && now - list[0] > WINDOW_MS) list.shift();
}

function tooManyFrom(client, now) {
  const list = byClient.get(client) ?? [];
  prune(list, now);
  if (list.length >= MAX_PER_CLIENT) return true;
  list.push(now);
  byClient.set(client, list);
  if (byClient.size > 5000) byClient.clear();
  return false;
}

function tooManyPayments(now) {
  prune(payments, now);
  if (payments.length >= MAX_PAYMENTS) return true;
  payments.push(now);
  return false;
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

/**
 * Solo se atienden pedidos hechos por la misma página. Un navegador siempre manda `Origin` en un
 * POST: si falta, el pedido no viene de la página. Esto evita que otro sitio use la sesión de la
 * persona; no acredita por sí solo que el pedido esté autorizado.
 */
function sameSite(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return false;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

function clientOf(request) {
  return (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim().slice(0, 60) || 'local';
}

function text(value, max = 100) {
  return typeof value === 'string' && value.length > 0 && value.length <= max ? value : null;
}

function sha256Hex(value) {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

/** ¿El equipo encendió la firma en devnet? Por defecto, no. */
export function signingEnabled(env) {
  return /^(habilitado|habilitada|si|sí|true|1)$/i.test(String(env.PAGO_DEVNET ?? '').trim());
}

/** La clave con que el servidor firma sus cotizaciones. Sale de la clave del agente: no es otra variable. */
function quoteKey(secret) {
  return createHmac('sha256', secret).update('nieto-app:cotizacion:v1').digest();
}

function sign(key, payload) {
  return createHmac('sha256', key).update(payload).digest('base64url');
}

/** Cotización firmada: «datos.firma». Solo este servidor puede emitirla. */
export function issueQuote(key, data) {
  const payload = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  return `${payload}.${sign(key, payload)}`;
}

/** Lee una cotización. null si no la firmó este servidor o si está mal formada. */
export function readQuote(key, token) {
  if (typeof token !== 'string' || token.length > 2000) return null;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra !== undefined) return null;
  const expected = Buffer.from(sign(key, payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    const ok =
      data && data.v === 1 && typeof data.q === 'string' && typeof data.p === 'string' && typeof data.o === 'string' &&
      typeof data.s === 'string' && Number.isSafeInteger(data.t) && data.t > 0 && typeof data.c === 'string' &&
      Number.isSafeInteger(data.e) && typeof data.n === 'string';
    return ok ? data : null;
  } catch {
    return null;
  }
}

/**
 * @param {Request} request
 * @param {{ AGENTE_SOLANA_CLAVE?: string, SOLANA_RPC_URL?: string, PAGO_DEVNET?: string }} [env]
 * @param {{ pay?: typeof payOnChain, find?: typeof findPurchase, now?: () => number }} [deps]
 *   Se reemplazan en las pruebas: nunca salen a la red.
 * @param {{ policy: string | null, stores: Record<string, string> }} [config] Direcciones públicas del permiso.
 */
export async function handlePay(request, env = process.env, deps = {}, config = cadena) {
  const pay = deps.pay ?? payOnChain;
  const find = deps.find ?? findPurchase;
  const now = deps.now ?? (() => Date.now());

  if (request.method !== 'POST') return json(405, { error: 'metodo-no-permitido' });
  if (!sameSite(request)) return json(403, { error: 'origen-no-permitido' });

  let body;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY) return json(413, { error: 'pedido-muy-grande' });
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: 'pedido-invalido' });
  }
  const action = text(body?.accion, 20);
  const session = text(body?.sesion, 64);
  if (!action || !session || !/^[a-zA-Z0-9-]{16,64}$/.test(session)) return json(400, { error: 'pedido-invalido' });
  if (!['cotizar', 'pagar', 'estado'].includes(action)) return json(400, { error: 'accion-desconocida' });

  // Sin la firma encendida no se emite ni se paga nada: la página sigue como simulación local.
  // Al cotizar se responde 200 sin cotización: es el modo normal de la demostración, no una falla.
  if (!signingEnabled(env)) return action === 'cotizar' ? json(200, { firma: 'deshabilitada' }) : json(503, { error: 'firma-deshabilitada' });
  const secret = env.AGENTE_SOLANA_CLAVE?.trim();
  if (!secret || !config.policy) return json(503, { error: 'sin-configurar' });
  if (tooManyFrom(clientOf(request), now())) return json(429, { error: 'demasiados-pedidos' });

  const key = quoteKey(secret);
  const rpcUrl = env.SOLANA_RPC_URL?.trim() || DEFAULT_RPC;

  if (action === 'cotizar') {
    const productId = text(body.productId);
    const offerId = text(body.offerId);
    if (!productId || !offerId) return json(400, { error: 'pedido-invalido' });
    const priced = priceOf(precios, productId, offerId);
    if (!priced) return json(400, { error: 'oferta-desconocida' });
    if (!config.stores?.[priced.offer.store]) return json(503, { error: 'sin-configurar' });
    const quoteId = randomBytes(12).toString('hex');
    const expires = now() + QUOTE_TTL_MS;
    const token = issueQuote(key, {
      v: 1,
      q: quoteId,
      p: productId,
      o: offerId,
      s: priced.offer.store,
      t: priced.total,
      c: priced.offer.capturedAt,
      e: expires,
      n: sha256Hex(session).slice(0, 32),
    });
    return json(200, { operacion: token, quoteId, total: priced.total, vence: expires });
  }

  // «pagar» y «estado» trabajan sobre una cotización que emitió este servidor, para esta sesión.
  const quote = readQuote(key, body.operacion);
  if (!quote) return json(400, { error: 'cotizacion-invalida' });
  if (quote.n !== sha256Hex(session).slice(0, 32)) return json(403, { error: 'sesion-distinta' });
  const store = config.stores?.[quote.s];
  if (!store) return json(503, { error: 'sin-configurar' });
  const hash = quoteHash(quote.q, quote.p, quote.s, quote.t, quote.c);
  const issuedAt = quote.e - QUOTE_TTL_MS;

  /** Mira el historial del permiso en la cadena. No paga. */
  const onChain = async () => {
    const seen = await find({ rpcUrl, policy: config.policy, quote: hash });
    if (seen.found) return 'confirmado';
    // Si el historial ya no cubre el momento de la cotización, no se puede afirmar que no se pagó.
    const covers = !seen.full || seen.oldest * 1000 <= issuedAt;
    return covers && now() > quote.e + SETTLE_MS ? 'no-pagado' : 'sin-confirmar';
  };
  const confirmedByHistory = (repeated) => ({
    status: 200,
    body: { estado: 'confirmado', signature: `historial:${Buffer.from(hash).toString('hex').slice(0, 16)}`, explorer: explorerAddressUrl(config.policy), repetida: repeated },
  });

  for (const [id, entry] of operations) if (now() - entry.at > REMEMBER_MS) operations.delete(id);

  if (action === 'estado') {
    const known = operations.get(quote.q);
    if (known) {
      const result = await known.promise;
      if (result.status === 200) return json(200, { ...result.body, repetida: true });
      if (result.status !== 502) return json(200, { estado: 'no-pagado' });
    }
    try {
      const state = await onChain();
      return state === 'confirmado' ? json(200, confirmedByHistory(true).body) : json(200, { estado: state });
    } catch {
      return json(200, { estado: 'sin-confirmar' });
    }
  }

  // action === 'pagar'
  if (body.confirmado !== true) return json(400, { error: 'falta-confirmacion' });

  // La misma operación pedida otra vez: se responde el mismo resultado. Nunca se paga de nuevo.
  const running = operations.get(quote.q);
  if (running) {
    const result = await running.promise;
    if (result.status === 200) return json(200, { ...result.body, repetida: true });
    if (result.status !== 502) return json(result.status, result.body);
    // El primer intento quedó incierto: aquí nunca se firma otra vez. Solo se mira la cadena.
    try {
      if ((await onChain()) === 'confirmado') return json(200, confirmedByHistory(true).body);
    } catch {
      // Sin respuesta de la cadena, sigue sin saberse.
    }
    return json(502, { estado: 'sin-confirmar' });
  }

  const settle = async () => {
    if (now() > quote.e) return { status: 410, body: { error: 'cotizacion-vencida' } };
    // El precio guardado debe ser el mismo que cuando se cotizó.
    const priced = priceOf(precios, quote.p, quote.o);
    if (!priced || priced.total !== quote.t || priced.offer.store !== quote.s || priced.offer.capturedAt !== quote.c) {
      return { status: 409, body: { estado: 'rechazado', error: 'precio-cambio' } };
    }
    // Otra copia del servidor pudo haber pagado esta operación: se mira la cadena antes de firmar.
    let before;
    try {
      before = await find({ rpcUrl, policy: config.policy, quote: hash });
    } catch {
      // Sin poder mirar la cadena no se firma a ciegas. No se intentó pagar: es definitivo.
      return { status: 503, body: { error: 'cadena-no-disponible' } };
    }
    if (before.found) return confirmedByHistory(true);
    if (tooManyPayments(now())) return { status: 429, body: { error: 'demasiados-pedidos' } };
    try {
      const result = await pay({ rpcUrl, agent: parseKeypair(secret), policy: config.policy, store, amount: quote.t, product: productHash(quote.p), quote: hash });
      if (!result.ok) return { status: 409, body: { estado: 'rechazado', error: result.error } };
      return { status: 200, body: { estado: 'confirmado', signature: result.signature, explorer: explorerTxUrl(result.signature), total: quote.t, repetida: false } };
    } catch {
      // Se intentó pagar y no se supo el resultado: no se inventa ni un pago ni un rechazo.
      return { status: 502, body: { estado: 'sin-confirmar' } };
    }
  };

  const entry = { promise: settle(), at: now() };
  operations.set(quote.q, entry);
  const result = await entry.promise;
  // Un «no se intentó pagar» no se recuerda: se puede pedir de nuevo. Un resultado incierto sí se
  // recuerda, para que este proceso no firme dos veces la misma operación.
  if (result.status === 503 || result.status === 429) operations.delete(quote.q);
  return json(result.status, result.body);
}

export function POST(request) {
  return handlePay(request);
}
