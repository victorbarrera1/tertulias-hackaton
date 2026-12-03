import { describe, expect, it } from 'vitest';
import { products, snapshot, stores } from '../src/data/index.ts';
import { rankOffers } from '../src/lib/compare.ts';
import {
  chargeFor,
  checkPurchase,
  examplePlan,
  monthOf,
  parseAmount,
  parseFamily,
  QUOTE_TTL_MS,
  PAYMENT_WORDS,
  SERVICE_SHIPPING,
  spentThisMonth,
  type FamilyPlan,
  type Order,
} from '../src/lib/family.ts';
import { readPayReply, readStatusReply, rejectionText } from '../src/lib/chainPay.ts';
import { FamilyStore, FAMILY_KEY, localOnlyPayer, type ChainPayer, type KeyValue, type PayOutcome, type StatusOutcome } from '../src/lib/familyStore.ts';
import { runAnyTool, type Catalog, type ToolName } from '../src/lib/voiceTools.ts';

const catalog: Catalog = { products, stores, capturedAt: snapshot.capturedAt };
const storeIds = Object.keys(stores);

function memory(): KeyValue & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

/** Un almacén con reloj controlado. */
function setup(plan: FamilyPlan | null = examplePlan(storeIds)) {
  const storage = memory();
  let now = Date.parse('2026-12-03T15:00:00Z');
  const store = new FamilyStore(storage, () => now);
  if (plan) store.savePlan(plan);
  return { store, storage, advance: (ms: number) => (now += ms) };
}

function offerOf(productId: string, storeId: string) {
  const product = products.find((item) => item.id === productId)!;
  const offer = rankOffers(product, stores).find((item) => item.store === storeId)!;
  return { product, offer };
}

const RECEIPT = { signature: 'firma123', explorer: 'https://explorer.solana.com/tx/firma123?cluster=devnet' };

/**
 * Un servidor de pagos falso, en la prueba: nunca sale a la red. Cuenta cuántas veces se le pidió
 * pagar y recuerda qué operaciones pagó, como la cadena.
 */
function fakeServer(reply: (attempt: number) => PayOutcome = () => ({ status: 'confirmado', receipt: RECEIPT })) {
  const server = {
    quotes: 0,
    pays: 0,
    /** Operaciones que el servidor sí pagó, aunque la respuesta se haya perdido. */
    paidOnChain: new Set<string>(),
    /** true: el servidor paga, pero la respuesta no llega a la página. */
    loseReply: false,
    payer: null as unknown as ChainPayer,
  };
  server.payer = {
    quote: async (quote) => {
      server.quotes += 1;
      return { id: `srv-${quote.id}`, token: `token-${quote.id}` };
    },
    pay: async (operation) => {
      // El servidor no paga dos veces la misma operación.
      if (server.paidOnChain.has(operation.id)) return { status: 'confirmado', receipt: RECEIPT };
      server.pays += 1;
      const outcome = reply(server.pays);
      if (outcome.status === 'confirmado') server.paidOnChain.add(operation.id);
      if (server.loseReply) throw new Error('la respuesta se perdió');
      return outcome;
    },
    status: async (operation): Promise<StatusOutcome> =>
      server.paidOnChain.has(operation.id) ? { status: 'confirmado', receipt: RECEIPT } : { status: 'no-pagado' },
  };
  return server;
}

async function call(store: FamilyStore, name: ToolName, params: unknown, payer: ChainPayer = fakeServer().payer) {
  const outcome = await runAnyTool(name, catalog, params, store, payer);
  return { data: JSON.parse(outcome.result) as Record<string, unknown>, effect: outcome.effect, raw: outcome.result };
}

const order = (total: number, at: string): Order => ({
  id: `DC-${total}`,
  product: 'x',
  title: 'x',
  store: 'paris',
  storeName: 'Paris',
  price: total,
  shipping: 0,
  total,
  at,
  payment: 'simulado',
});

describe('reglas de la familia', () => {
  const plan = examplePlan(['falabella', 'paris']);
  const now = new Date('2026-12-03T15:00:00Z');

  it('sin permiso de compras no se puede comprar', () => {
    expect(checkPurchase(null, [], 'paris', 10_000, now).refusal).toBe('sin-permiso');
  });

  it('revisa pausa, tienda, tope por compra y presupuesto del mes, en ese orden', () => {
    expect(checkPurchase({ ...plan, paused: true }, [], 'paris', 10_000, now).refusal).toBe('pausado');
    expect(checkPurchase(plan, [], 'sodimac', 10_000, now).refusal).toBe('tienda');
    expect(checkPurchase(plan, [], 'paris', 30_001, now).refusal).toBe('tope');
    expect(checkPurchase(plan, [], 'paris', 30_000, now).ok).toBe(true);
    const spent = [order(25_000, '2026-12-01T12:00:00Z'), order(20_000, '2026-12-02T12:00:00Z')];
    expect(checkPurchase(plan, spent, 'paris', 15_000, now).ok).toBe(true);
    const check = checkPurchase(plan, spent, 'paris', 15_001, now);
    expect(check.refusal).toBe('presupuesto');
    expect(check.available).toBe(15_000);
  });

  it('rechaza montos cero, negativos o no numéricos', () => {
    for (const total of [0, -1, Number.NaN]) expect(checkPurchase(plan, [], 'paris', total, now).refusal).toBe('monto');
  });

  it('cuenta solo las compras del mes, en hora de Chile', () => {
    // Las 02:30 UTC del 1 de diciembre son las 23:30 del 30 de noviembre en Chile (verano, UTC-3).
    expect(monthOf(new Date('2026-12-01T02:30:00Z'))).toBe('2026-11');
    expect(monthOf(new Date('2026-12-01T04:00:00Z'))).toBe('2026-12');
    const orders = [order(10_000, '2026-11-20T12:00:00Z'), order(5_000, '2026-12-02T12:00:00Z')];
    expect(spentThisMonth(orders, now)).toBe(5_000);
  });

  it('cobra la tarifa fija del servicio cuando la tienda no publica el despacho', () => {
    expect(chargeFor({ price: 19_990, shipping: null })).toEqual({
      price: 19_990,
      shipping: SERVICE_SHIPPING,
      serviceShipping: true,
      total: 19_990 + SERVICE_SHIPPING,
    });
    expect(chargeFor({ price: 19_990, shipping: 0 }).total).toBe(19_990);
  });
});

describe('propuestas y pedidos', () => {
  it('una propuesta se confirma una sola vez y queda el pedido', () => {
    const { store } = setup();
    const { product, offer } = offerOf('tostador', 'paris');
    const proposed = store.propose(product, offer);
    expect(proposed.ok).toBe(true);
    const first = store.confirm(proposed.quote!.id);
    expect(first.ok).toBe(true);
    expect(store.confirm(proposed.quote!.id)).toEqual({ ok: false, error: 'usada' });
    expect(store.getState().orders).toHaveLength(1);
    expect(store.getState().orders[0].total).toBe(offer.price + SERVICE_SHIPPING);
  });

  it('una propuesta vencida o inventada no se puede confirmar', () => {
    const { store, advance } = setup();
    const { product, offer } = offerOf('tostador', 'paris');
    const proposed = store.propose(product, offer);
    advance(QUOTE_TTL_MS + 1);
    expect(store.confirm(proposed.quote!.id)).toEqual({ ok: false, error: 'vencida' });
    expect(store.confirm('q-inventada')).toEqual({ ok: false, error: 'no-existe' });
    expect(store.getState().orders).toHaveLength(0);
  });

  it('si la familia pausa entre la propuesta y el sí, no se compra', () => {
    const { store } = setup();
    const { product, offer } = offerOf('tostador', 'paris');
    const proposed = store.propose(product, offer);
    store.setPaused(true);
    const result = store.confirm(proposed.quote!.id);
    expect(result.ok).toBe(false);
    expect(result.ok === false && result.error === 'regla' && result.check.refusal).toBe('pausado');
    expect(store.getState().orders).toHaveLength(0);
  });

  it('lee el cambio que hizo la familia en otra pestaña antes de confirmar', () => {
    const { store, storage } = setup();
    const { product, offer } = offerOf('estufa', 'falabella');
    const proposed = store.propose(product, offer);
    expect(proposed.ok).toBe(false); // 29.990 + 3.990 pasa del tope de 30.000.
    // La familia sube el tope en otra pestaña: solo cambia lo guardado.
    const saved = JSON.parse(storage.data.get(FAMILY_KEY)!);
    saved.plan.perPurchaseCap = 40_000;
    storage.setItem(FAMILY_KEY, JSON.stringify(saved));
    expect(store.confirm(proposed.quote!.id).ok).toBe(true);
  });

  it('lo guardado dañado no rompe la app', () => {
    expect(parseFamily('no es json')).toEqual({ plan: null, orders: [], requests: [] });
    expect(parseFamily(JSON.stringify({ plan: { personName: '' }, orders: [{ id: 1 }], requests: [{ id: 2 }] }))).toEqual({ plan: null, orders: [], requests: [] });
  });
});

describe('herramientas de compra de Javiera', () => {
  it('antes del sí, Javiera recibe producto, tienda, total y que es una prueba, sin nombres', async () => {
    const { store } = setup();
    const { offer } = offerOf('tostador', 'paris');
    const proposed = await call(store, 'proposePurchase', { offerId: offer.id });
    expect(proposed.data.sePuedeComprar).toBe(true);
    expect(proposed.effect.kind).toBe('purchase');
    const summary = String(proposed.data.resumenParaLeer);
    expect(summary).toContain('Tostador');
    expect(summary).toContain('Paris');
    expect(summary).toContain('Total: veintitrés mil novecientos ochenta pesos');
    expect(summary).toContain('Es una compra de prueba');
    // Los $3.990 no se presentan como tarifa de la tienda.
    expect(summary).toContain('despacho de prueba, que no es la tarifa de la tienda');
    expect(String(proposed.data.siguiente)).toContain('sí');
    // Nada de lo que viaja al proveedor de voz lleva los nombres del permiso.
    expect(proposed.raw).not.toMatch(/Camila|Rosa/);
  });

  it('pago confirmado: Javiera dice que el pago de prueba quedó registrado y que no hay pedido a la tienda', async () => {
    const { store } = setup();
    const server = fakeServer();
    const { offer } = offerOf('tostador', 'paris');
    const proposed = await call(store, 'proposePurchase', { offerId: offer.id });
    const done = await call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId }, server.payer);
    expect(done.data.estado).toBe('pago-de-prueba-registrado');
    expect(done.data.paraDecir).toBe('El pago de prueba quedó registrado. Esta demostración no envía un pedido a la tienda.');
    expect(done.effect.kind).toBe('order');
    const [order] = store.getState().orders;
    expect(order.payment).toBe('confirmado');
    expect(order.receipt?.signature).toBe('firma123');
    // Lo que dice no afirma «comprado», «pagado» ni una fecha de entrega. Y nada lleva nombres.
    expect(String(done.data.paraDecir)).not.toMatch(/comprado|pagado|llega|días hábiles/i);
    expect(done.data).not.toHaveProperty('llega');
    expect(done.raw).not.toMatch(/Camila|Rosa/);
  });

  it('confirmación duplicada: un segundo sí recupera la misma operación y no paga de nuevo', async () => {
    const { store } = setup();
    const server = fakeServer();
    const { offer } = offerOf('tostador', 'paris');
    const proposed = await call(store, 'proposePurchase', { offerId: offer.id });
    // Dos «sí» a la vez (la voz y el botón) y uno más después.
    const [first, second] = await Promise.all([
      call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId }, server.payer),
      call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId }, server.payer),
    ]);
    const third = await call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId }, server.payer);
    expect(server.pays).toBe(1);
    expect(store.getState().orders).toHaveLength(1);
    expect(second.data.referencia).toBe(first.data.referencia);
    expect(third.data.referencia).toBe(first.data.referencia);
    expect(third.data.yaExistia).toBe(true);
    expect(third.data.estado).toBe('pago-de-prueba-registrado');
    expect(String(third.data.nota)).toContain('no se pagó de nuevo');
  });

  it('pago rechazado: no queda operación y Javiera recibe el motivo en una frase sencilla', async () => {
    const { store } = setup();
    const server = fakeServer(() => ({ status: 'rechazado', error: 'OverPeriodBudget' }));
    const { offer } = offerOf('tostador', 'paris');
    const proposed = await call(store, 'proposePurchase', { offerId: offer.id });
    const refused = await call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId }, server.payer);
    expect(refused.data.estado).toBe('pago-rechazado');
    expect(refused.data.paraDecir).toBe('No alcanza con lo que queda del permiso por ahora. No se cobró nada.');
    expect(refused.effect.kind).toBe('none');
    expect(store.getState().orders).toHaveLength(0);
  });

  it('pago incierto: el servidor paga, la respuesta se pierde, y nada se cobra dos veces', async () => {
    const { store, storage } = setup();
    const server = fakeServer();
    server.loseReply = true;
    const { offer } = offerOf('tostador', 'paris');
    const proposed = await call(store, 'proposePurchase', { offerId: offer.id });
    const lost = await call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId }, server.payer);
    expect(lost.data.estado).toBe('pago-sin-confirmar');
    expect(lost.data.paraDecir).toBe('Todavía no pude confirmar el pago. No hace falta que lo repita.');
    expect(String(lost.data.siguiente)).toContain('No llame confirmPurchase de nuevo');
    expect(String(lost.data.paraDecir)).not.toMatch(/comprado|pagado|quedó registrado/i);
    expect(server.pays).toBe(1);
    // La referencia quedó guardada en el aparato antes de pedir el pago.
    const [pending] = store.getState().orders;
    expect(pending.payment).toBe('sin-confirmar');
    expect(pending.operation?.token).toContain('token-');

    // Un segundo «sí» recupera la misma operación: no se le pide otro pago al servidor.
    server.loseReply = false;
    const again = await call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId }, server.payer);
    expect(again.data.referencia).toBe(lost.data.referencia);
    expect(again.data.estado).toBe('pago-sin-confirmar');
    expect(server.pays).toBe(1);

    // Una recarga: otra página lee lo guardado y consulta el estado, sin pagar.
    const reloaded = new FamilyStore(storage, () => Date.parse('2026-12-03T15:01:00Z'));
    expect(reloaded.pendingOrders()).toHaveLength(1);
    const repeated = await reloaded.confirmAndPay(String(proposed.data.quoteId), server.payer);
    expect(repeated.ok && repeated.repeated && repeated.order.id).toBe(pending.id);
    expect(await reloaded.recheck(pending.id, server.payer)).toBe('confirmado');
    expect(server.pays).toBe(1);
    expect(reloaded.getState().orders).toHaveLength(1);
    expect(reloaded.getState().orders[0].payment).toBe('confirmado');
  });

  it('pago incierto que al final no se hizo: se quita la operación y vuelve la aprobación de la familia', async () => {
    const { store } = setup();
    const server = fakeServer(() => ({ status: 'sin-confirmar' }));
    const { offer } = offerOf('estufa', 'falabella');
    const first = await call(store, 'proposePurchase', { offerId: offer.id });
    await call(store, 'askFamilyPermission', { quoteId: first.data.quoteId });
    store.answerRequest(store.getState().requests[0].id, true);
    const approved = await call(store, 'proposePurchase', { offerId: offer.id });
    const lost = await call(store, 'confirmPurchase', { quoteId: approved.data.quoteId }, server.payer);
    expect(lost.data.estado).toBe('pago-sin-confirmar');
    expect(store.getState().requests[0].status).toBe('usada');
    // Mientras no se sabe, el monto cuenta en el mes: no se gasta dos veces.
    expect(spentThisMonth(store.getState().orders, new Date('2026-12-03T15:00:00Z'))).toBe(offer.price + SERVICE_SHIPPING);
    expect(await store.recheck(store.getState().orders[0].id, server.payer)).toBe('no-pagado');
    expect(store.getState().orders).toHaveLength(0);
    expect(store.getState().requests[0].status).toBe('aprobada');
  });

  it('modo local: sin servidor que firme, es una simulación y así se dice', async () => {
    const { store } = setup();
    const { offer } = offerOf('tostador', 'paris');
    const proposed = await call(store, 'proposePurchase', { offerId: offer.id });
    const done = await call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId }, localOnlyPayer);
    expect(done.data.estado).toBe('simulacion');
    expect(done.data.paraDecir).toBe(PAYMENT_WORDS.simulado);
    expect(String(done.data.paraDecir)).toContain('simulación en este aparato');
    expect(store.getState().orders[0].payment).toBe('simulado');
    expect(store.getState().orders[0].receipt).toBeNull();
    expect(String(done.data.paraDecir)).not.toMatch(/comprado|pagado|quedó registrado|llega/i);
  });

  it('cotización vencida: pasados 5 minutos no se paga y Javiera debe proponer de nuevo', async () => {
    const { store, advance } = setup();
    const server = fakeServer();
    const { offer } = offerOf('tostador', 'paris');
    const proposed = await call(store, 'proposePurchase', { offerId: offer.id });
    advance(QUOTE_TTL_MS + 1);
    const late = await call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId }, server.payer);
    expect(late.data.estado).toBe('no-se-hizo');
    expect(String(late.data.motivo)).toContain('venció');
    expect(server.quotes).toBe(0);
    expect(server.pays).toBe(0);
    expect(store.getState().orders).toHaveLength(0);
  });

  it('permiso pausado: ni la propuesta ni el sí pagan, y el motivo no lleva nombres', async () => {
    const { store } = setup();
    const server = fakeServer();
    const { offer } = offerOf('tostador', 'paris');
    const proposed = await call(store, 'proposePurchase', { offerId: offer.id });
    store.setPaused(true);
    const stopped = await call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId }, server.payer);
    expect(stopped.data.estado).toBe('no-se-hizo');
    expect(stopped.data.motivo).toBe('Su familiar dejó las compras en pausa por ahora.');
    expect(server.pays).toBe(0);
    const blocked = await call(store, 'proposePurchase', { offerId: offer.id });
    expect(blocked.data.sePuedeComprar).toBe(false);
    expect(blocked.raw).not.toMatch(/Camila|Rosa/);
  });

  it('la respuesta del servidor se lee sin suponer: sin respuesta es «sin confirmar», un rechazo es definitivo', () => {
    expect(readPayReply(null)).toEqual({ status: 'sin-confirmar' });
    expect(readPayReply({ status: 502, data: { estado: 'sin-confirmar' } })).toEqual({ status: 'sin-confirmar' });
    expect(readPayReply({ status: 504, data: {} })).toEqual({ status: 'sin-confirmar' });
    expect(readPayReply({ status: 200, data: { estado: 'confirmado', signature: 'f', explorer: 'https://explorer.solana.com/tx/f?cluster=devnet' } }).status).toBe('confirmado');
    // Un 200 sin comprobante no se da por pagado.
    expect(readPayReply({ status: 200, data: {} })).toEqual({ status: 'sin-confirmar' });
    expect(readPayReply({ status: 409, data: { error: 'OverPurchaseCap' } })).toEqual({ status: 'rechazado', error: 'OverPurchaseCap' });
    expect(readPayReply({ status: 410, data: { error: 'cotizacion-vencida' } })).toEqual({ status: 'rechazado', error: 'cotizacion-vencida' });
    expect(readPayReply({ status: 503, data: { error: 'firma-deshabilitada' } })).toEqual({ status: 'rechazado', error: 'FirmaDeshabilitada' });
    expect(readStatusReply(null)).toEqual({ status: 'sin-confirmar' });
    expect(readStatusReply({ status: 200, data: { estado: 'no-pagado' } })).toEqual({ status: 'no-pagado' });
    expect(rejectionText('Paused', 'su familiar')).toBe('Su familiar dejó las compras en pausa. No se cobró nada.');
    expect(rejectionText('algo-nuevo', 'su familiar')).toBe('El pago de prueba no se hizo. No se cobró nada.');
  });

  it('sobre el tope, dice el motivo, no deja confirmar y ofrece pedir permiso', async () => {
    const { store } = setup();
    const { offer } = offerOf('estufa', 'falabella');
    const proposed = await call(store, 'proposePurchase', { offerId: offer.id });
    expect(proposed.data.sePuedeComprar).toBe(false);
    expect(String(proposed.data.motivo)).toContain('máximo por compra');
    expect(String(proposed.data.siguiente)).toContain('askFamilyPermission');
    expect((await call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId })).data.estado).toBe('no-se-hizo');
    expect(store.getState().orders).toHaveLength(0);
  });

  it('sin permiso de compras nunca manda a la tienda', async () => {
    const { store } = setup(null);
    const { offer } = offerOf('tostador', 'paris');
    const proposed = await call(store, 'proposePurchase', { offerId: offer.id });
    expect(proposed.data.sePuedeComprar).toBe(false);
    expect(String(proposed.data.siguiente)).toContain('Familia');
    expect(String(proposed.data.siguiente)).not.toContain('navigateTo');
    expect(proposed.effect.kind).toBe('none');
  });

  it('confirmPurchase no acepta un quoteId inventado ni vacío', async () => {
    const { store } = setup();
    for (const quoteId of ['', 'q123', undefined]) expect((await call(store, 'confirmPurchase', { quoteId })).data.estado).toBe('no-se-hizo');
  });
});

describe('pedir permiso dentro de la app', () => {
  it('la persona pide permiso, la familia aprueba y entonces se puede comprar', async () => {
    const { store } = setup();
    const { offer } = offerOf('estufa', 'falabella');
    const proposed = await call(store, 'proposePurchase', { offerId: offer.id });
    const asked = await call(store, 'askFamilyPermission', { quoteId: proposed.data.quoteId });
    expect(asked.data.pedido).toBe('enviado');
    const [request] = store.getState().requests;
    expect(request.status).toBe('pendiente');
    // Pedir dos veces no duplica la solicitud.
    await call(store, 'askFamilyPermission', { quoteId: proposed.data.quoteId });
    expect(store.getState().requests).toHaveLength(1);
    // Antes de aprobar, sigue sin poder comprar.
    expect((await call(store, 'proposePurchase', { offerId: offer.id })).data.sePuedeComprar).toBe(false);
    store.answerRequest(request.id, true);
    const again = await call(store, 'proposePurchase', { offerId: offer.id });
    expect(again.data.sePuedeComprar).toBe(true);
    expect(again.data.aprobadaPorLaFamilia).toBe(true);
    expect((await call(store, 'confirmPurchase', { quoteId: again.data.quoteId })).data.estado).toBe('pago-de-prueba-registrado');
    // La aprobación se usa una sola vez.
    expect(store.getState().requests[0].status).toBe('usada');
    expect((await call(store, 'proposePurchase', { offerId: offer.id })).data.sePuedeComprar).toBe(false);
  });

  it('si la familia no aprueba, no se compra', async () => {
    const { store } = setup();
    const { offer } = offerOf('estufa', 'falabella');
    const proposed = await call(store, 'proposePurchase', { offerId: offer.id });
    await call(store, 'askFamilyPermission', { quoteId: proposed.data.quoteId });
    store.answerRequest(store.getState().requests[0].id, false);
    expect((await call(store, 'proposePurchase', { offerId: offer.id })).data.sePuedeComprar).toBe(false);
  });

  it('una pausa gana aunque la familia haya aprobado', async () => {
    const { store } = setup();
    const { offer } = offerOf('estufa', 'falabella');
    const proposed = await call(store, 'proposePurchase', { offerId: offer.id });
    await call(store, 'askFamilyPermission', { quoteId: proposed.data.quoteId });
    store.answerRequest(store.getState().requests[0].id, true);
    store.setPaused(true);
    expect((await call(store, 'proposePurchase', { offerId: offer.id })).data.sePuedeComprar).toBe(false);
  });
});

describe('formulario de la familia', () => {
  it('entiende montos como los escribe una persona', () => {
    expect(parseAmount('60.000')).toBe(60_000);
    expect(parseAmount('$30000')).toBe(30_000);
    expect(parseAmount('60 mil')).toBe(60_000);
    expect(parseAmount('25 lucas')).toBe(25_000);
    expect(parseAmount('cero')).toBeNull();
    expect(parseAmount('0')).toBeNull();
  });

});
