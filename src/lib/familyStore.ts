import { useSyncExternalStore } from 'react';
import type { CatalogProduct, RankedOffer } from '../types.ts';
import {
  chargeFor,
  checkPurchase,
  orderNumber,
  parseFamily,
  QUOTE_TTL_MS,
  type Check,
  type FamilyPlan,
  type FamilyState,
  type Order,
  type Quote,
} from './family.ts';

// El permiso de compras y los pedidos viven en este aparato (localStorage). Así la pestaña de la
// familia y la de la persona mayor ven lo mismo al instante, también en la demo con un notebook.
// Las propuestas (quotes) viven solo en memoria: valen 5 minutos y se usan una sola vez.

export const FAMILY_KEY = 'compra-en-familia:v1';

/** Lo mínimo de localStorage que se usa. En las pruebas se reemplaza por un objeto en memoria. */
export interface KeyValue {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type ProposeResult =
  | { ok: true; quote: Quote; check: Check }
  | { ok: false; quote: Quote | null; check: Check };

export type ConfirmResult =
  | { ok: true; order: Order }
  | { ok: false; error: 'no-existe' | 'vencida' | 'usada'; check?: undefined }
  | { ok: false; error: 'regla'; check: Check };

export class FamilyStore {
  private state: FamilyState;
  private quotes = new Map<string, Quote>();
  private listeners = new Set<() => void>();
  private counter = 0;

  private readonly storage: KeyValue | null;
  private readonly now: () => number;

  constructor(storage: KeyValue | null, now: () => number = () => Date.now()) {
    this.storage = storage;
    this.now = now;
    this.state = this.read();
  }

  private read(): FamilyState {
    try {
      return parseFamily(this.storage?.getItem(FAMILY_KEY) ?? null);
    } catch {
      return { plan: null, orders: [] };
    }
  }

  private write(next: FamilyState) {
    this.state = next;
    try {
      this.storage?.setItem(FAMILY_KEY, JSON.stringify(next));
    } catch {
      // Sin almacenamiento la demo sigue funcionando en esta pestaña.
    }
    this.emit();
  }

  private emit() {
    for (const listener of this.listeners) listener();
  }

  /** Otra pestaña cambió el permiso (por ejemplo, la familia subió el tope): se vuelve a leer. */
  reload() {
    this.state = this.read();
    this.emit();
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getState = (): FamilyState => this.state;

  savePlan(plan: FamilyPlan) {
    this.write({ ...this.state, plan });
  }

  setPaused(paused: boolean) {
    if (!this.state.plan) return;
    this.write({ ...this.state, plan: { ...this.state.plan, paused } });
  }

  /** Borra el permiso y los pedidos de este aparato. */
  clear() {
    this.quotes.clear();
    try {
      this.storage?.removeItem(FAMILY_KEY);
    } catch {
      // Nada que borrar.
    }
    this.state = { plan: null, orders: [] };
    this.emit();
  }

  getQuote(id: string): Quote | undefined {
    return this.quotes.get(id);
  }

  getOrder(id: string): Order | undefined {
    return this.state.orders.find((order) => order.id === id);
  }

  /** Revisa las reglas para una oferta y, si se puede, deja una propuesta que vale 5 minutos. */
  propose(product: CatalogProduct, offer: RankedOffer): ProposeResult {
    const charge = chargeFor(offer);
    const now = this.now();
    const check = checkPurchase(this.state.plan, this.state.orders, offer.store, charge.total, new Date(now));
    this.counter += 1;
    const quote: Quote = {
      id: `q${now.toString(36)}${this.counter}`,
      offerId: offer.id,
      productId: product.id,
      product: product.name,
      title: offer.title,
      store: offer.store,
      storeName: offer.storeName,
      price: charge.price,
      shipping: charge.shipping,
      serviceShipping: charge.serviceShipping,
      total: charge.total,
      expiresAt: now + QUOTE_TTL_MS,
      used: false,
    };
    // También se guarda la propuesta rechazada: la pantalla la muestra con el motivo.
    this.quotes.set(quote.id, quote);
    return check.ok ? { ok: true, quote, check } : { ok: false, quote, check };
  }

  /**
   * Confirma una propuesta: existe, no venció y no se usó. Se marca usada antes de registrar el
   * pedido, y las reglas se revisan otra vez, porque la familia pudo cambiarlas entre medio.
   */
  confirm(quoteId: string): ConfirmResult {
    const quote = this.quotes.get(quoteId);
    if (!quote) return { ok: false, error: 'no-existe' };
    if (quote.used) return { ok: false, error: 'usada' };
    const now = this.now();
    if (now > quote.expiresAt) return { ok: false, error: 'vencida' };
    // Puede que la familia haya cambiado las reglas en otra pestaña.
    this.state = this.read();
    const check = checkPurchase(this.state.plan, this.state.orders, quote.store, quote.total, new Date(now));
    if (!check.ok) return { ok: false, error: 'regla', check };
    quote.used = true;
    let id = orderNumber(now / 1000 + this.counter);
    while (this.state.orders.some((order) => order.id === id)) id = orderNumber(Math.random() * 1e6);
    const order: Order = {
      id,
      product: quote.product,
      title: quote.title,
      store: quote.store,
      storeName: quote.storeName,
      price: quote.price,
      shipping: quote.shipping,
      total: quote.total,
      at: new Date(now).toISOString(),
    };
    this.write({ ...this.state, orders: [...this.state.orders, order] });
    return { ok: true, order };
  }
}

function browserStorage(): KeyValue | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** El almacén de la app. La voz y las pantallas usan el mismo. */
export const familyStore = new FamilyStore(browserStorage());

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === FAMILY_KEY || event.key === null) familyStore.reload();
  });
}

export function useFamily(): FamilyState {
  return useSyncExternalStore(familyStore.subscribe, familyStore.getState, familyStore.getState);
}
