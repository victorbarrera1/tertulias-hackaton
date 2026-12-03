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
  SERVICE_SHIPPING,
  spentThisMonth,
  type FamilyPlan,
  type Order,
} from '../src/lib/family.ts';
import { FamilyStore, FAMILY_KEY, type ChainOutcome, type KeyValue } from '../src/lib/familyStore.ts';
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

/** Pago en la cadena simulado en la prueba: nunca sale a la red. */
const paid = async (): Promise<ChainOutcome> => ({ status: 'pagado', receipt: { signature: 'firma123', explorer: 'https://explorer.solana.com/tx/firma123?cluster=devnet' } });
const noChain = async (): Promise<ChainOutcome> => ({ status: 'sin-cadena' });

async function call(store: FamilyStore, name: ToolName, params: unknown, pay = paid) {
  const outcome = await runAnyTool(name, catalog, params, store, pay);
  return { data: JSON.parse(outcome.result) as Record<string, unknown>, effect: outcome.effect };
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
  it('proposePurchase propone y confirmPurchase compra y paga en la cadena después del sí', async () => {
    const { store } = setup();
    const { offer } = offerOf('tostador', 'paris');
    const proposed = await call(store, 'proposePurchase', { offerId: offer.id });
    expect(proposed.data.sePuedeComprar).toBe(true);
    expect(proposed.effect.kind).toBe('purchase');
    expect(String(proposed.data.siguiente)).toContain('sí');
    const bought = await call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId });
    expect(bought.data.comprado).toBe(true);
    expect(bought.effect.kind).toBe('order');
    expect(store.getState().orders[0].receipt?.signature).toBe('firma123');
    // Repetir el sí no compra dos veces.
    expect((await call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId })).data.comprado).toBe(false);
    expect(store.getState().orders).toHaveLength(1);
  });

  it('sin la cadena disponible, compra como pago de prueba sin comprobante', async () => {
    const { store } = setup();
    const { offer } = offerOf('tostador', 'paris');
    const proposed = await call(store, 'proposePurchase', { offerId: offer.id });
    const bought = await call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId }, noChain);
    expect(bought.data.comprado).toBe(true);
    expect(store.getState().orders[0].receipt).toBeNull();
  });

  it('si el programa de la cadena rechaza, no hay pedido y lo dice en una frase', async () => {
    const { store } = setup();
    const { offer } = offerOf('tostador', 'paris');
    const proposed = await call(store, 'proposePurchase', { offerId: offer.id });
    const refused = async (): Promise<ChainOutcome> => ({ status: 'rechazado', error: 'OverPeriodBudget' });
    const bought = await call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId }, refused);
    expect(bought.data.comprado).toBe(false);
    expect(String(bought.data.motivo)).toContain('No alcanza');
    expect(store.getState().orders).toHaveLength(0);
  });

  it('sobre el tope, dice el motivo, no deja confirmar y ofrece pedir permiso', async () => {
    const { store } = setup();
    const { offer } = offerOf('estufa', 'falabella');
    const proposed = await call(store, 'proposePurchase', { offerId: offer.id });
    expect(proposed.data.sePuedeComprar).toBe(false);
    expect(String(proposed.data.motivo)).toContain('máximo por compra');
    expect(String(proposed.data.siguiente)).toContain('askFamilyPermission');
    expect((await call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId })).data.comprado).toBe(false);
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
    for (const quoteId of ['', 'q123', undefined]) expect((await call(store, 'confirmPurchase', { quoteId })).data.comprado).toBe(false);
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
    expect((await call(store, 'confirmPurchase', { quoteId: again.data.quoteId })).data.comprado).toBe(true);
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
