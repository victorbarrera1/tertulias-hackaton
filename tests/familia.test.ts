import { describe, expect, it } from 'vitest';
import { products, snapshot, stores } from '../src/data/index.ts';
import { rankOffers } from '../src/lib/compare.ts';
import {
  chargeFor,
  checkPurchase,
  examplePlan,
  monthOf,
  normalizePhone,
  parseAmount,
  parseFamily,
  QUOTE_TTL_MS,
  SERVICE_SHIPPING,
  spentThisMonth,
  whatsappLink,
  type FamilyPlan,
  type Order,
} from '../src/lib/family.ts';
import { FamilyStore, FAMILY_KEY, type KeyValue } from '../src/lib/familyStore.ts';
import { runTool, type Catalog } from '../src/lib/voiceTools.ts';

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

function call(store: FamilyStore, name: 'proposePurchase' | 'confirmPurchase', params: unknown) {
  const outcome = runTool(name, catalog, params, store);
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
    expect(parseFamily('no es json')).toEqual({ plan: null, orders: [] });
    expect(parseFamily(JSON.stringify({ plan: { personName: '' }, orders: [{ id: 1 }] }))).toEqual({ plan: null, orders: [] });
  });
});

describe('herramientas de compra de Javiera', () => {
  it('proposePurchase propone y confirmPurchase compra después del sí', () => {
    const { store } = setup();
    const { offer } = offerOf('tostador', 'paris');
    const proposed = call(store, 'proposePurchase', { offerId: offer.id });
    expect(proposed.data.sePuedeComprar).toBe(true);
    expect(proposed.effect.kind).toBe('purchase');
    expect(String(proposed.data.siguiente)).toContain('sí');
    const bought = call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId });
    expect(bought.data.comprado).toBe(true);
    expect(bought.effect.kind).toBe('order');
    // Repetir el sí no compra dos veces.
    expect(call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId }).data.comprado).toBe(false);
    expect(store.getState().orders).toHaveLength(1);
  });

  it('sobre el tope, dice el motivo y no deja confirmar', () => {
    const { store } = setup();
    const { offer } = offerOf('estufa', 'falabella');
    const proposed = call(store, 'proposePurchase', { offerId: offer.id });
    expect(proposed.data.sePuedeComprar).toBe(false);
    expect(String(proposed.data.motivo)).toContain('máximo por compra');
    expect(call(store, 'confirmPurchase', { quoteId: proposed.data.quoteId }).data.comprado).toBe(false);
    expect(store.getState().orders).toHaveLength(0);
  });

  it('sin permiso de compras ofrece la guía para comprar en la tienda', () => {
    const { store } = setup(null);
    const { offer } = offerOf('tostador', 'paris');
    const proposed = call(store, 'proposePurchase', { offerId: offer.id });
    expect(proposed.data.sePuedeComprar).toBe(false);
    expect(String(proposed.data.siguiente)).toContain('guia');
    expect(proposed.effect.kind).toBe('none');
  });

  it('confirmPurchase no acepta un quoteId inventado ni vacío', () => {
    const { store } = setup();
    for (const quoteId of ['', 'q123', undefined]) expect(call(store, 'confirmPurchase', { quoteId }).data.comprado).toBe(false);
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

  it('normaliza el WhatsApp chileno', () => {
    expect(normalizePhone('9 1234 5678')).toBe('56912345678');
    expect(normalizePhone('+56 9 1234 5678')).toBe('56912345678');
    expect(normalizePhone('')).toBeNull();
    expect(normalizePhone('123')).toBeNull();
    expect(whatsappLink('56912345678', 'hola')).toBe('https://wa.me/56912345678?text=hola');
  });
});
