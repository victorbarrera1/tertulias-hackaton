import { useSyncExternalStore } from 'react';
import type { CatalogProduct, RankedOffer } from '../types.ts';
import {
  approvalFor,
  chargeFor,
  checkPurchase,
  orderNumber,
  parseFamily,
  QUOTE_TTL_MS,
  type Check,
  type FamilyPlan,
  type FamilyState,
  type Order,
  type PermissionRequest,
  type Quote,
  type Receipt,
} from './family.ts';

// El permiso de compras, los pedidos y las solicitudes de permiso viven en este aparato
// (localStorage). Así la pestaña de la familia y la de la persona mayor ven lo mismo al instante,
// también en la demo con un notebook. Las propuestas (quotes) viven solo en memoria: valen
// 5 minutos y se usan una sola vez.

export const FAMILY_KEY = 'compra-en-familia:v1';

/** Lo mínimo de localStorage que se usa. En las pruebas se reemplaza por un objeto en memoria. */
export interface KeyValue {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type ProposeResult =
  | { ok: true; quote: Quote; check: Check; approved: boolean }
  | { ok: false; quote: Quote | null; check: Check; approved: boolean };

export type ConfirmError = 'no-existe' | 'vencida' | 'usada' | 'cadena';

export type ConfirmResult =
  | { ok: true; order: Order }
  | { ok: false; error: Exclude<ConfirmError, 'cadena'>; check?: undefined }
  | { ok: false; error: 'regla'; check: Check }
  | { ok: false; error: 'cadena'; chainError: string; check?: undefined };

/**
 * Lo que responde el pago en la cadena:
 *   pagado: el programa de Solana aceptó y movió el dinero de prueba; trae el comprobante.
 *   rechazado: el programa revisó sus reglas y no pagó (por ejemplo, OverPurchaseCap).
 *   sin-cadena: el pago en la cadena no está disponible (sin configurar o sin red): la compra
 *     sigue como pago de prueba, sin comprobante, y así se rotula.
 */
export type ChainOutcome = { status: 'pagado'; receipt: Receipt } | { status: 'rechazado'; error: string } | { status: 'sin-cadena' };

export type ChainPayer = (quote: Quote) => Promise<ChainOutcome>;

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
      return { plan: null, orders: [], requests: [] };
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

  /** ¿Ya hay algo guardado en este aparato? (aunque sea un permiso borrado). */
  hasSaved(): boolean {
    try {
      return this.storage?.getItem(FAMILY_KEY) != null;
    } catch {
      return false;
    }
  }

  /** Otra pestaña cambió el permiso (por ejemplo, la familia aprobó una compra): se vuelve a leer. */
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

  /** Borra el permiso, los pedidos y las solicitudes de este aparato. */
  clear() {
    this.quotes.clear();
    try {
      this.storage?.removeItem(FAMILY_KEY);
    } catch {
      // Nada que borrar.
    }
    this.state = { plan: null, orders: [], requests: [] };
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
    this.state = this.read();
    const approved = approvalFor(this.state.requests, offer.id, charge.total, new Date(now)) !== undefined;
    const check = checkPurchase(this.state.plan, this.state.orders, offer.store, charge.total, new Date(now), approved);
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
    return check.ok ? { ok: true, quote, check, approved } : { ok: false, quote, check, approved };
  }

  /** Revisa una propuesta antes de pagar: existe, no venció, no se usó y cumple las reglas de hoy. */
  private validate(quoteId: string): { ok: true; quote: Quote; approval: PermissionRequest | undefined } | Exclude<ConfirmResult, { ok: true }> {
    const quote = this.quotes.get(quoteId);
    if (!quote) return { ok: false, error: 'no-existe' };
    if (quote.used) return { ok: false, error: 'usada' };
    const now = this.now();
    if (now > quote.expiresAt) return { ok: false, error: 'vencida' };
    // Puede que la familia haya cambiado las reglas o aprobado la compra en otra pestaña.
    this.state = this.read();
    const approval = approvalFor(this.state.requests, quote.offerId, quote.total, new Date(now));
    const check = checkPurchase(this.state.plan, this.state.orders, quote.store, quote.total, new Date(now), approval !== undefined);
    if (!check.ok) return { ok: false, error: 'regla', check };
    return { ok: true, quote, approval };
  }

  private record(quote: Quote, approval: PermissionRequest | undefined, receipt: Receipt | null): Order {
    const now = this.now();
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
      receipt,
    };
    const requests = approval
      ? this.state.requests.map((request) => (request.id === approval.id ? { ...request, status: 'usada' as const } : request))
      : this.state.requests;
    this.write({ ...this.state, orders: [...this.state.orders, order], requests });
    return order;
  }

  /**
   * Confirma una propuesta sin pasar por la cadena: existe, no venció y no se usó. Se marca usada
   * antes de registrar el pedido, y las reglas se revisan otra vez.
   */
  confirm(quoteId: string): ConfirmResult {
    const valid = this.validate(quoteId);
    if (!valid.ok) return valid;
    valid.quote.used = true;
    return { ok: true, order: this.record(valid.quote, valid.approval, null) };
  }

  /**
   * Confirma y paga en la cadena. La propuesta se marca usada antes de pagar, así un segundo «sí»
   * no paga dos veces. Si la cadena rechaza el pago, la propuesta queda usada y no hay pedido.
   */
  async confirmAndPay(quoteId: string, pay: ChainPayer): Promise<ConfirmResult> {
    const valid = this.validate(quoteId);
    if (!valid.ok) return valid;
    valid.quote.used = true;
    const outcome = await pay(valid.quote).catch((): ChainOutcome => ({ status: 'sin-cadena' }));
    if (outcome.status === 'rechazado') return { ok: false, error: 'cadena', chainError: outcome.error };
    return { ok: true, order: this.record(valid.quote, valid.approval, outcome.status === 'pagado' ? outcome.receipt : null) };
  }

  /** La persona pide permiso para una propuesta que no cumple el máximo o el presupuesto. */
  requestPermission(quoteId: string, reason: string): PermissionRequest | null {
    const quote = this.quotes.get(quoteId);
    if (!quote) return null;
    this.state = this.read();
    const existing = this.state.requests.find(
      (request) => request.status === 'pendiente' && request.offerId === quote.offerId && request.total === quote.total,
    );
    if (existing) return existing;
    this.counter += 1;
    const request: PermissionRequest = {
      id: `p${this.now().toString(36)}${this.counter}`,
      offerId: quote.offerId,
      productId: quote.productId,
      product: quote.product,
      store: quote.store,
      storeName: quote.storeName,
      total: quote.total,
      reason,
      at: new Date(this.now()).toISOString(),
      status: 'pendiente',
    };
    this.write({ ...this.state, requests: [...this.state.requests, request] });
    return request;
  }

  /** La familia responde una solicitud, desde su pantalla. */
  answerRequest(requestId: string, approve: boolean) {
    this.state = this.read();
    const requests = this.state.requests.map((request) =>
      request.id === requestId && request.status === 'pendiente'
        ? { ...request, status: approve ? ('aprobada' as const) : ('rechazada' as const), at: new Date(this.now()).toISOString() }
        : request,
    );
    this.write({ ...this.state, requests });
  }

  /** Solicitud pendiente o respondida para esta oferta y este total, la más nueva. */
  requestFor(offerId: string, total: number): PermissionRequest | undefined {
    return [...this.state.requests].reverse().find((request) => request.offerId === offerId && request.total === total && request.status !== 'usada');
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
