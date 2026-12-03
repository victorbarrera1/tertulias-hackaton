import anchor from '@anchor-lang/core';
import { describe, expect, it } from 'vitest';
import { handlePay, QUOTE_TTL_MS, signingEnabled, type PayDeps } from '../api/pagar.js';
import { PROGRAM_ERRORS, priceOf, productHash, readHistory, SERVICE_SHIPPING, type HistoryView } from '../api/_cadena/pago.js';
import { snapshot } from '../src/data/index.ts';
import { QUOTE_TTL_MS as APP_TTL, SERVICE_SHIPPING as APP_SHIPPING } from '../src/lib/family.ts';

// El pago de prueba en la cadena, sin salir a la red: el pago y la lectura de la cadena se
// reemplazan por unos falsos. Ninguna prueba firma ni paga nada real.

const SITE = 'https://tertulias-hackaton.vercel.app';
const config = { policy: '11111111111111111111111111111111', stores: { falabella: '11111111111111111111111111111111', paris: '11111111111111111111111111111111', sodimac: '11111111111111111111111111111111' } };
// Una clave nueva, generada en la prueba: nunca firma nada real.
const KEY = JSON.stringify([...anchor.web3.Keypair.generate().secretKey]);
const on = { AGENTE_SOLANA_CLAVE: KEY, PAGO_DEVNET: 'habilitado' };
const SESSION = 'sesion-de-prueba-0001';
const OTHER_SESSION = 'sesion-de-prueba-0002';

let caller = 0;
/** Cada prueba llama desde una dirección distinta, para no chocar con el límite de pedidos. */
function request(body: unknown, { origin = SITE as string | null, ip = `10.0.0.${(caller += 1)}` } = {}) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', 'x-forwarded-for': ip };
  if (origin) headers.origin = origin;
  return new Request(`${SITE}/api/pagar`, { method: 'POST', headers, body: JSON.stringify(body) });
}

/** Una cadena falsa: recuerda los hashes pagados, como el historial del permiso. */
function fakeChain(start = Date.parse('2026-12-03T15:00:00Z')) {
  const chain = {
    time: start,
    pays: 0,
    amounts: [] as number[],
    products: [] as number[][],
    paid: new Set<string>(),
    /** Qué responde el programa al pagar. */
    program: 'ok' as 'ok' | 'OverPurchaseCap' | 'cae-antes-de-pagar' | 'paga-y-se-pierde-la-respuesta',
    /** La lectura de la cadena falla. */
    readDown: false,
    deps: null as unknown as PayDeps,
  };
  chain.deps = {
    now: () => chain.time,
    find: async ({ quote }): Promise<HistoryView> => {
      if (chain.readDown) throw new Error('sin red');
      return { found: chain.paid.has(quote.join(',')), full: false, oldest: 0 };
    },
    pay: async ({ amount, product, quote }) => {
      chain.pays += 1;
      chain.amounts.push(amount);
      chain.products.push(product);
      if (chain.program === 'OverPurchaseCap') return { ok: false as const, error: 'OverPurchaseCap' };
      if (chain.program === 'cae-antes-de-pagar') throw new Error('sin red');
      chain.paid.add(quote.join(','));
      if (chain.program === 'paga-y-se-pierde-la-respuesta') throw new Error('se cortó');
      return { ok: true as const, signature: 'firma' };
    },
  };
  return chain;
}

async function post(body: unknown, deps: PayDeps, env: Record<string, string> = on, options = {}) {
  const response = await handlePay(request(body, options), env, deps, config);
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
}

async function quoteFor(deps: PayDeps, productId = 'tostador', offerId = 'tostador-paris', sesion = SESSION) {
  const reply = await post({ accion: 'cotizar', productId, offerId, sesion }, deps);
  expect(reply.status).toBe(200);
  return String(reply.body.operacion);
}

describe('la firma está deshabilitada por defecto', () => {
  it('sin PAGO_DEVNET el servidor no cotiza ni paga, aunque tenga la clave', async () => {
    const chain = fakeChain();
    const off = { AGENTE_SOLANA_CLAVE: KEY };
    expect(signingEnabled(off)).toBe(false);
    expect(signingEnabled({ ...off, PAGO_DEVNET: 'no' })).toBe(false);
    const quote = await post({ accion: 'cotizar', productId: 'tostador', offerId: 'tostador-paris', sesion: SESSION }, chain.deps, off);
    // Responde sin cotización: sin ella no hay nada que pagar.
    expect(quote).toEqual({ status: 200, body: { firma: 'deshabilitada' } });
    const pay = await post({ accion: 'pagar', operacion: 'x.y', sesion: SESSION, confirmado: true }, chain.deps, off);
    expect(pay.status).toBe(503);
    expect(chain.pays).toBe(0);
  });

  it('con la firma encendida pero sin clave o sin permiso, responde «sin configurar»', async () => {
    const chain = fakeChain();
    expect((await post({ accion: 'cotizar', productId: 'tostador', offerId: 'tostador-paris', sesion: SESSION }, chain.deps, { PAGO_DEVNET: 'habilitado' })).status).toBe(503);
    const response = await handlePay(request({ accion: 'cotizar', productId: 'tostador', offerId: 'tostador-paris', sesion: SESSION }), on, chain.deps, { policy: null, stores: {} });
    expect(response.status).toBe(503);
  });
});

describe('cotización emitida por el servidor', () => {
  it('cobra el despacho de prueba y la vigencia igual que la página', () => {
    expect(SERVICE_SHIPPING).toBe(APP_SHIPPING);
    expect(QUOTE_TTL_MS).toBe(APP_TTL);
  });

  it('calcula el monto con su propia lista de precios: la página no lo elige', async () => {
    const chain = fakeChain();
    const reply = await post({ accion: 'cotizar', productId: 'tostador', offerId: 'tostador-paris', sesion: SESSION, total: 1 }, chain.deps);
    const expected = priceOf(snapshot, 'tostador', 'tostador-paris')!.total;
    expect(reply.body.total).toBe(expected);
    expect(expected).toBe(19_990 + SERVICE_SHIPPING);
    const paid = await post({ accion: 'pagar', operacion: reply.body.operacion, sesion: SESSION, confirmado: true, total: 1 }, chain.deps);
    expect(paid.status).toBe(200);
    expect(paid.body.estado).toBe('confirmado');
    expect(paid.body.explorer).toBe('https://explorer.solana.com/tx/firma?cluster=devnet');
    expect(chain.amounts).toEqual([expected]);
  });

  it('manda el hash del producto, nunca su nombre ni datos de la persona', async () => {
    const chain = fakeChain();
    const token = await quoteFor(chain.deps, 'hervidor', 'hervidor-falabella');
    await post({ accion: 'pagar', operacion: token, sesion: SESSION, confirmado: true }, chain.deps);
    expect(chain.products[0]).toEqual(productHash('hervidor'));
    expect(chain.products[0]).toHaveLength(32);
  });

  it('una cotización inventada o alterada no se paga', async () => {
    const chain = fakeChain();
    const token = await quoteFor(chain.deps);
    const [payload, signature] = token.split('.');
    // La página cambia el monto dentro de la cotización: la firma ya no calza.
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    const forged = `${Buffer.from(JSON.stringify({ ...data, t: 1 })).toString('base64url')}.${signature}`;
    for (const operacion of [forged, 'inventada', `${payload}.firma-falsa`, '', 42, null]) {
      const reply = await post({ accion: 'pagar', operacion, sesion: SESSION, confirmado: true }, chain.deps);
      expect(reply.status).toBe(400);
    }
    expect(chain.pays).toBe(0);
  });

  it('solo se paga desde la sesión que pidió la cotización', async () => {
    const chain = fakeChain();
    const token = await quoteFor(chain.deps);
    const other = await post({ accion: 'pagar', operacion: token, sesion: OTHER_SESSION, confirmado: true }, chain.deps);
    expect(other).toEqual({ status: 403, body: { error: 'sesion-distinta' } });
    expect(chain.pays).toBe(0);
  });

  it('sin la confirmación explícita de esa operación no se paga', async () => {
    const chain = fakeChain();
    const token = await quoteFor(chain.deps);
    for (const confirmado of [undefined, false, 'sí', 1]) {
      expect((await post({ accion: 'pagar', operacion: token, sesion: SESSION, confirmado }, chain.deps)).status).toBe(400);
    }
    expect(chain.pays).toBe(0);
  });

  it('cotización vencida: pasados 5 minutos no se paga', async () => {
    const chain = fakeChain();
    const token = await quoteFor(chain.deps);
    chain.time += QUOTE_TTL_MS + 1;
    const late = await post({ accion: 'pagar', operacion: token, sesion: SESSION, confirmado: true }, chain.deps);
    expect(late).toEqual({ status: 410, body: { error: 'cotizacion-vencida' } });
    expect(chain.pays).toBe(0);
  });

  it('rechaza ofertas desconocidas, pedidos mal formados, otros orígenes y pedidos sin Origin', async () => {
    const chain = fakeChain();
    expect((await post({ accion: 'cotizar', productId: 'tostador', offerId: 'otra', sesion: SESSION }, chain.deps)).status).toBe(400);
    expect((await post({ accion: 'cotizar', sesion: SESSION }, chain.deps)).status).toBe(400);
    expect((await post({ accion: 'cotizar', productId: 'tostador', offerId: 'tostador-paris' }, chain.deps)).status).toBe(400);
    expect((await post({ accion: 'regalar', sesion: SESSION }, chain.deps)).status).toBe(400);
    // El formato anterior (quoteId elegido por la página) ya no paga.
    expect((await post({ quoteId: 'q1', productId: 'tostador', offerId: 'tostador-paris' }, chain.deps)).status).toBe(400);
    expect((await post({ accion: 'cotizar', productId: 'tostador', offerId: 'tostador-paris', sesion: SESSION }, chain.deps, on, { origin: 'https://otro.cl' })).status).toBe(403);
    expect((await post({ accion: 'cotizar', productId: 'tostador', offerId: 'tostador-paris', sesion: SESSION }, chain.deps, on, { origin: null })).status).toBe(403);
    expect(chain.pays).toBe(0);
  });

  it('limita los pedidos por minuto de una misma dirección', async () => {
    const chain = fakeChain();
    const statuses: number[] = [];
    for (let i = 0; i < 14; i += 1) {
      statuses.push((await post({ accion: 'cotizar', productId: 'tostador', offerId: 'tostador-paris', sesion: SESSION }, chain.deps, on, { ip: '10.9.9.9' })).status);
    }
    expect(statuses.filter((status) => status === 200)).toHaveLength(12);
    expect(statuses.slice(12)).toEqual([429, 429]);
  });
});

describe('una operación se paga una sola vez', () => {
  it('pago rechazado por el programa: vuelve como 409 con su nombre, y repetirlo no paga', async () => {
    const chain = fakeChain();
    chain.program = 'OverPurchaseCap';
    const token = await quoteFor(chain.deps, 'estufa', 'estufa-falabella');
    const refused = await post({ accion: 'pagar', operacion: token, sesion: SESSION, confirmado: true }, chain.deps);
    expect(refused).toEqual({ status: 409, body: { estado: 'rechazado', error: 'OverPurchaseCap' } });
    expect(PROGRAM_ERRORS).toContain('OverPurchaseCap');
    expect((await post({ accion: 'pagar', operacion: token, sesion: SESSION, confirmado: true }, chain.deps)).status).toBe(409);
    expect(chain.pays).toBe(1);
  });

  it('confirmación duplicada: dos pedidos a la vez y uno después pagan una sola vez', async () => {
    const chain = fakeChain();
    const token = await quoteFor(chain.deps);
    const body = { accion: 'pagar', operacion: token, sesion: SESSION, confirmado: true };
    const [first, second] = await Promise.all([post(body, chain.deps), post(body, chain.deps)]);
    const third = await post(body, chain.deps);
    expect(chain.pays).toBe(1);
    expect([first.status, second.status, third.status]).toEqual([200, 200, 200]);
    expect([first.body.repetida, second.body.repetida, third.body.repetida].filter(Boolean)).toHaveLength(2);
    expect(third.body.signature).toBe('firma');
  });

  it('pago incierto: el servidor paga, la respuesta se pierde, y el reintento no cobra de nuevo', async () => {
    const chain = fakeChain();
    chain.program = 'paga-y-se-pierde-la-respuesta';
    const token = await quoteFor(chain.deps);
    const body = { accion: 'pagar', operacion: token, sesion: SESSION, confirmado: true };
    const lost = await post(body, chain.deps);
    expect(lost).toEqual({ status: 502, body: { estado: 'sin-confirmar' } });
    chain.program = 'ok';
    // Un reintento del mismo pago, y una consulta: los dos encuentran el pago en la cadena.
    const retry = await post(body, chain.deps);
    expect(retry.status).toBe(200);
    expect(retry.body.estado).toBe('confirmado');
    expect(retry.body.repetida).toBe(true);
    const status = await post({ accion: 'estado', operacion: token, sesion: SESSION }, chain.deps);
    expect(status.body.estado).toBe('confirmado');
    expect(String(status.body.explorer)).toContain('https://explorer.solana.com/address/');
    expect(chain.pays).toBe(1);
  });

  it('otra copia del servidor ya pagó: se mira la cadena antes de firmar y no se paga de nuevo', async () => {
    const first = fakeChain();
    const token = await quoteFor(first.deps);
    await post({ accion: 'pagar', operacion: token, sesion: SESSION, confirmado: true }, first.deps);
    // La «otra copia» comparte la cadena, no la memoria: aquí se simula con la consulta de estado,
    // que solo mira la cadena cuando no recuerda la operación.
    const status = await post({ accion: 'estado', operacion: token, sesion: SESSION }, first.deps);
    expect(status.body.estado).toBe('confirmado');
    expect(first.pays).toBe(1);
  });

  it('pago incierto que no llegó: mientras puede llegar es «sin confirmar»; después, «no pagado»', async () => {
    const chain = fakeChain();
    chain.program = 'cae-antes-de-pagar';
    const token = await quoteFor(chain.deps);
    const body = { accion: 'pagar', operacion: token, sesion: SESSION, confirmado: true };
    expect((await post(body, chain.deps)).status).toBe(502);
    // Reintentar no firma otra vez en este proceso: solo mira la cadena.
    chain.program = 'ok';
    expect((await post(body, chain.deps)).status).toBe(502);
    expect(chain.pays).toBe(1);
    expect((await post({ accion: 'estado', operacion: token, sesion: SESSION }, chain.deps)).body.estado).toBe('sin-confirmar');
    chain.time += QUOTE_TTL_MS + 2 * 60_000 + 1;
    expect((await post({ accion: 'estado', operacion: token, sesion: SESSION }, chain.deps)).body.estado).toBe('no-pagado');
  });

  it('si no se puede leer la cadena, no firma a ciegas y la consulta dice «sin confirmar»', async () => {
    const chain = fakeChain();
    const token = await quoteFor(chain.deps);
    chain.readDown = true;
    const blind = await post({ accion: 'pagar', operacion: token, sesion: SESSION, confirmado: true }, chain.deps);
    expect(blind).toEqual({ status: 503, body: { error: 'cadena-no-disponible' } });
    expect(chain.pays).toBe(0);
    expect((await post({ accion: 'estado', operacion: token, sesion: SESSION }, chain.deps)).body.estado).toBe('sin-confirmar');
  });

  it('la consulta de estado nunca paga y exige la misma sesión', async () => {
    const chain = fakeChain();
    const token = await quoteFor(chain.deps);
    expect((await post({ accion: 'estado', operacion: token, sesion: OTHER_SESSION }, chain.deps)).status).toBe(403);
    expect((await post({ accion: 'estado', operacion: token, sesion: SESSION }, chain.deps)).body.estado).toBe('sin-confirmar');
    expect(chain.pays).toBe(0);
  });

  it('lee el historial del permiso: encuentra el hash y sabe si el historial está lleno', () => {
    const hash = Array.from({ length: 32 }, (_, index) => index);
    const empty = { timestamp: 0, quoteHash: new Array(32).fill(0) };
    const history = [{ timestamp: 1_800_000_000, quoteHash: hash }, { timestamp: 1_800_000_100, quoteHash: new Array(32).fill(7) }, empty];
    expect(readHistory(history, hash)).toEqual({ found: true, full: false, oldest: 1_800_000_000 });
    expect(readHistory(history, new Array(32).fill(9)).found).toBe(false);
    expect(readHistory(history.slice(0, 2), hash).full).toBe(true);
    expect(readHistory([empty], hash)).toEqual({ found: false, full: false, oldest: 0 });
  });
});
