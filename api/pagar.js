// Función de servidor: paga una compra en la cadena (Solana devnet), desde el permiso de la familia.
//
// La página envía solo qué se compra (productId, offerId) y el id de la propuesta. El monto lo
// calcula este servidor con su propia lista de precios. La clave del agente vive solo en las
// variables de entorno del servidor (AGENTE_SOLANA_CLAVE): nunca llega al navegador.
//
// Respuestas:
//   200 { signature, explorer }  el programa aceptó y pagó.
//   409 { error }                el programa revisó sus reglas y no pagó (por ejemplo, OverPurchaseCap).
//   503 { error: 'sin-configurar' } sin clave o sin permiso en la cadena: la página sigue con un
//                                   pago de prueba sin comprobante, y así lo rotula.

import cadena from '../src/data/cadena.json' with { type: 'json' };
import precios from '../src/data/precios.json' with { type: 'json' };
import { explorerTxUrl, parseKeypair, payOnChain, priceOf, productHash, quoteHash } from './_cadena/pago.js';

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 10;
const DEFAULT_RPC = 'https://api.devnet.solana.com';

/** Límite simple de pagos por minuto, para cuidar el saldo de prueba del permiso. */
const recent = [];

function tooMany(now) {
  while (recent.length > 0 && now - recent[0] > WINDOW_MS) recent.shift();
  if (recent.length >= MAX_PER_WINDOW) return true;
  recent.push(now);
  return false;
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

/** Solo se atienden pedidos que vienen de la misma página. */
function sameSite(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

function text(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 100 ? value : null;
}

/**
 * @param {Request} request
 * @param {{ AGENTE_SOLANA_CLAVE?: string, SOLANA_RPC_URL?: string }} [env]
 * @param {typeof payOnChain} [pay] Se reemplaza en las pruebas: nunca salen a la red.
 * @param {{ policy: string | null, stores: Record<string, string> }} [config] Direcciones públicas del permiso.
 */
export async function handlePay(request, env = process.env, pay = payOnChain, config = cadena) {
  if (request.method !== 'POST') return json(405, { error: 'metodo-no-permitido' });
  if (!sameSite(request)) return json(403, { error: 'origen-no-permitido' });

  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: 'pedido-invalido' });
  }
  const quoteId = text(body?.quoteId);
  const productId = text(body?.productId);
  const offerId = text(body?.offerId);
  if (!quoteId || !productId || !offerId) return json(400, { error: 'pedido-invalido' });

  const priced = priceOf(precios, productId, offerId);
  if (!priced) return json(400, { error: 'oferta-desconocida' });

  const secret = env.AGENTE_SOLANA_CLAVE?.trim();
  const store = config.stores?.[priced.offer.store];
  if (!secret || !config.policy || !store) return json(503, { error: 'sin-configurar' });
  if (tooMany(Date.now())) return json(429, { error: 'demasiados-pedidos' });

  try {
    const result = await pay({
      rpcUrl: env.SOLANA_RPC_URL?.trim() || DEFAULT_RPC,
      agent: parseKeypair(secret),
      policy: config.policy,
      store,
      amount: priced.total,
      product: productHash(productId),
      quote: quoteHash(quoteId, productId, priced.offer.store, priced.total, priced.offer.capturedAt),
    });
    if (!result.ok) return json(409, { error: result.error });
    return json(200, { signature: result.signature, explorer: explorerTxUrl(result.signature), total: priced.total });
  } catch {
    return json(502, { error: 'cadena-no-disponible' });
  }
}

export function POST(request) {
  return handlePay(request);
}
