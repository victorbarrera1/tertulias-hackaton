import { useSyncExternalStore } from 'react';
import type { CatalogProduct, RankedOffer } from '../types.ts';
import {
  APPROVAL_TTL_MS,
  approvalFor,
  chargeFor,
  checkPurchase,
  orderNumber,
  parseFamily,
  QUOTE_TTL_MS,
  type Check,
  type FamilyPlan,
  type FamilyState,
  type Operation,
  type Order,
  type PermissionRequest,
  type Quote,
  type Receipt,
} from './family.ts';

// El permiso de compras, las operaciones y las solicitudes de permiso viven en este aparato
// (localStorage): es una «familia de ejemplo en este aparato». Así la pestaña de la familia y la de
// la persona mayor ven lo mismo al instante, en el mismo navegador. No funciona entre dos teléfonos.
// Las propuestas (quotes) viven solo en memoria: valen 5 minutos y se usan una sola vez.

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

export type ConfirmResult =
  /** Hay una operación. `order.payment` dice qué se sabe del pago. `repeated`: ya existía. */
  | { ok: true; order: Order; repeated: boolean }
  | { ok: false; error: 'no-existe' | 'vencida' | 'usada'; check?: undefined }
  | { ok: false; error: 'regla'; check: Check }
  /** El pago se rechazó de forma definitiva. No se cobró nada y no queda operación. */
  | { ok: false; error: 'rechazado'; reason: string; check?: undefined };

/** Lo que responde el servidor al pedirle que pague una operación. */
export type PayOutcome =
  /** La red de prueba confirmó la transferencia. */
  | { status: 'confirmado'; receipt: Receipt }
  /** Rechazo definitivo: no se pagó. `error` es el nombre del motivo. */
  | { status: 'rechazado'; error: string }
  /** Se pidió el pago y no se supo la respuesta (demora o red caída). No se repite: se consulta. */
  | { status: 'sin-confirmar' };

/** Lo que responde el servidor al consultar una operación. Consultar nunca paga. */
export type StatusOutcome =
  | { status: 'confirmado'; receipt: Receipt | null }
  /** Ya no puede pagarse y no está en la cadena: no se cobró. */
  | { status: 'no-pagado' }
  | { status: 'sin-confirmar' };

/**
 * El pago en la cadena, en tres pasos separados para que nunca se pague dos veces:
 *   quote: el servidor emite la cotización firmada. null: el servidor no firma pagos
 *          (simulación en este aparato). En este paso todavía no se mueve nada.
 *   pay: paga esa cotización. Repetirlo con la misma cotización no paga de nuevo.
 *   status: consulta qué pasó, sin pagar.
 */
export interface ChainPayer {
  quote(quote: Quote): Promise<Operation | null>;
  pay(operation: Operation): Promise<PayOutcome>;
  status(operation: Operation): Promise<StatusOutcome>;
}

/** Sin servidor que firme: toda operación es una simulación en este aparato. */
export const localOnlyPayer: ChainPayer = {
  quote: async () => null,
  pay: async () => ({ status: 'rechazado', error: 'FirmaDeshabilitada' }),
  status: async () => ({ status: 'sin-confirmar' }),
};

export type RecheckResult = 'confirmado' | 'no-pagado' | 'sin-confirmar' | 'no-existe';

export class FamilyStore {
  private state: FamilyState;
  private quotes = new Map<string, Quote>();
  /** Pagos en curso, por propuesta: un segundo «sí» espera el mismo pago en vez de pedir otro. */
  private inFlight = new Map<string, Promise<ConfirmResult>>();
  /** Pagos en curso, por oferta: dos propuestas de lo mismo no pagan a la vez. */
  private inFlightOffer = new Map<string, Promise<ConfirmResult>>();
  /** El navegador no deja guardar: se trabaja con lo que hay en la memoria de la pestaña. */
  private memoryOnly = false;
  private listeners = new Set<() => void>();
  private counter = 0;
  private readonly storage: KeyValue | null;
  private readonly now: () => number;

  constructor(storage: KeyValue | null, now: () => number = () => Date.now()) {
    this.storage = storage;
    this.now = now;
    this.state = { plan: null, orders: [], requests: [] };
    this.state = this.read();
  }

  /**
   * Lee lo guardado. Si el navegador no deja guardar (cookies bloqueadas, almacenamiento lleno),
   * vale lo que está en la memoria de esta pestaña: la demo sigue, solo que no se comparte con
   * otra pestaña.
   */
  private read(): FamilyState {
    if (!this.storage || this.memoryOnly) return this.state ?? { plan: null, orders: [], requests: [] };
    try {
      return parseFamily(this.storage.getItem(FAMILY_KEY));
    } catch {
      this.memoryOnly = true;
      return this.state ?? { plan: null, orders: [], requests: [] };
    }
  }

  private write(next: FamilyState) {
    this.state = next;
    try {
      this.storage?.setItem(FAMILY_KEY, JSON.stringify(next));
    } catch {
      // Sin almacenamiento la demo sigue funcionando en esta pestaña, con lo que hay en memoria.
      this.memoryOnly = true;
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
    this.state = this.read();
    this.write({ ...this.state, plan });
  }

  setPaused(paused: boolean) {
    this.state = this.read();
    if (!this.state.plan) return;
    this.write({ ...this.state, plan: { ...this.state.plan, paused } });
  }

  /** Borra el permiso, las operaciones y las solicitudes de este aparato. */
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

  /** Anota la operación en el aparato y deja usada la aprobación de la familia, si usó una. */
  private record(quote: Quote, approval: PermissionRequest | undefined, payment: Order['payment'], operation: Operation | null): Order {
    const now = this.now();
    this.state = this.read();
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
      payment,
      receipt: null,
      quoteId: quote.id,
      operation,
      approvalId: approval?.id ?? null,
    };
    const requests = approval
      ? this.state.requests.map((request) => (request.id === approval.id ? { ...request, status: 'usada' as const } : request))
      : this.state.requests;
    this.write({ ...this.state, orders: [...this.state.orders, order], requests });
    return order;
  }

  private update(orderId: string, change: Partial<Order>): Order | undefined {
    this.state = this.read();
    let updated: Order | undefined;
    const orders = this.state.orders.map((order) => {
      if (order.id !== orderId) return order;
      updated = { ...order, ...change };
      return updated;
    });
    if (updated) this.write({ ...this.state, orders });
    return updated;
  }

  /** Quita una operación que no se pagó y devuelve la aprobación de la familia que había usado. */
  private drop(orderId: string) {
    this.state = this.read();
    const order = this.state.orders.find((item) => item.id === orderId);
    if (!order) return;
    const requests = order.approvalId
      ? this.state.requests.map((request) => (request.id === order.approvalId && request.status === 'usada' ? { ...request, status: 'aprobada' as const } : request))
      : this.state.requests;
    this.write({ ...this.state, orders: this.state.orders.filter((item) => item.id !== orderId), requests });
  }

  /**
   * Confirma una propuesta como simulación en este aparato, sin servidor. La propuesta se marca
   * usada antes de anotar la operación, y las reglas se revisan otra vez.
   */
  confirm(quoteId: string): ConfirmResult {
    const valid = this.validate(quoteId);
    if (!valid.ok) return valid;
    valid.quote.used = true;
    return { ok: true, order: this.record(valid.quote, valid.approval, 'simulado', null), repeated: false };
  }

  /**
   * Confirma y paga. Es la misma operación aunque se pida dos veces:
   *   - Si ese pago está en curso, el segundo «sí» espera el mismo resultado.
   *   - Si la propuesta ya dejó una operación (también después de recargar la página), se responde
   *     esa operación, sin pagar de nuevo.
   * La referencia del servidor se guarda en el aparato ANTES de pedir el pago: si la respuesta se
   * pierde, la operación queda «sin confirmar» y se puede consultar sin volver a cobrar.
   */
  confirmAndPay(quoteId: string, payer: ChainPayer): Promise<ConfirmResult> {
    const running = this.inFlight.get(quoteId);
    if (running) return running.then((result) => (result.ok ? { ...result, repeated: true } : result));
    this.state = this.read();
    const existing = this.state.orders.find((order) => order.quoteId === quoteId);
    if (existing) return Promise.resolve({ ok: true, order: existing, repeated: true });

    // Otra propuesta de la misma oferta se está pagando: se espera ese mismo pago.
    const sameOffer = this.quotes.get(quoteId);
    const busy = sameOffer ? this.inFlightOffer.get(sameOffer.offerId) : undefined;
    if (busy) return busy.then((result) => (result.ok ? { ...result, repeated: true } : result));

    const valid = this.validate(quoteId);
    if (!valid.ok) return Promise.resolve(valid);
    valid.quote.used = true;
    const offerId = valid.quote.offerId;
    const promise = this.pay(valid.quote, valid.approval, payer).finally(() => {
      this.inFlight.delete(quoteId);
      this.inFlightOffer.delete(offerId);
    });
    this.inFlight.set(quoteId, promise);
    this.inFlightOffer.set(offerId, promise);
    return promise;
  }

  /** ¿Se está pagando esta propuesta (por el botón o por Javiera)? */
  isPaying(quoteId: string): boolean {
    const quote = this.quotes.get(quoteId);
    return this.inFlight.has(quoteId) || (quote !== undefined && this.inFlightOffer.has(quote.offerId));
  }

  private async pay(quote: Quote, approval: PermissionRequest | undefined, payer: ChainPayer): Promise<ConfirmResult> {
    // 1. La cotización del servidor. Aquí no se mueve nada: si falla, es una simulación local.
    const operation = await payer.quote(quote).catch(() => null);
    if (!operation) return { ok: true, order: this.record(quote, approval, 'simulado', null), repeated: false };

    // 2. La referencia queda guardada antes de pagar.
    const pending = this.record(quote, approval, 'sin-confirmar', operation);

    // 3. El pago. Si no se sabe qué pasó, la operación queda sin confirmar.
    const outcome = await payer.pay(operation).catch((): PayOutcome => ({ status: 'sin-confirmar' }));
    if (outcome.status === 'rechazado') {
      this.drop(pending.id);
      return { ok: false, error: 'rechazado', reason: outcome.error };
    }
    if (outcome.status === 'confirmado') {
      const order = this.update(pending.id, { payment: 'confirmado', receipt: outcome.receipt }) ?? pending;
      return { ok: true, order, repeated: false };
    }
    return { ok: true, order: this.getOrder(pending.id) ?? pending, repeated: false };
  }

  /** Consulta una operación sin confirmar. Nunca paga. */
  async recheck(orderId: string, payer: ChainPayer): Promise<RecheckResult> {
    const order = this.getOrder(orderId);
    if (!order) return 'no-existe';
    if (order.payment !== 'sin-confirmar' || !order.operation) return order.payment === 'confirmado' ? 'confirmado' : 'no-existe';
    const outcome = await payer.status(order.operation).catch((): StatusOutcome => ({ status: 'sin-confirmar' }));
    if (outcome.status === 'confirmado') {
      this.update(orderId, { payment: 'confirmado', receipt: outcome.receipt });
      return 'confirmado';
    }
    if (outcome.status === 'no-pagado') {
      this.drop(orderId);
      return 'no-pagado';
    }
    return 'sin-confirmar';
  }

  /** Operaciones sin confirmar guardadas en el aparato (por ejemplo, después de recargar la página). */
  pendingOrders(): Order[] {
    return this.state.orders.filter((order) => order.payment === 'sin-confirmar');
  }

  /**
   * La persona pide permiso para una propuesta que no cumple el máximo o el presupuesto. Una
   * aprobación no levanta una pausa ni una tienda no permitida: por esas reglas no se pide permiso.
   */
  requestPermission(quoteId: string, reason: string): PermissionRequest | null {
    const quote = this.quotes.get(quoteId);
    if (!quote) return null;
    this.state = this.read();
    const check = checkPurchase(this.state.plan, this.state.orders, quote.store, quote.total, new Date(this.now()));
    if (check.refusal !== 'tope' && check.refusal !== 'presupuesto') return null;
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
    return latestRequest(this.state.requests, offerId, total, new Date(this.now()));
  }
}

/**
 * La solicitud más nueva para esta oferta y este total que todavía cuenta: ni usada ni con una
 * aprobación vencida (una aprobación vale 24 horas).
 */
export function latestRequest(requests: PermissionRequest[], offerId: string, total: number, now: Date): PermissionRequest | undefined {
  return [...requests]
    .reverse()
    .find(
      (request) =>
        request.offerId === offerId &&
        request.total === total &&
        request.status !== 'usada' &&
        !(request.status === 'aprobada' && now.getTime() - Date.parse(request.at) >= APPROVAL_TTL_MS),
    );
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
