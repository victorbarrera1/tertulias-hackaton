import type { CatalogProduct, Offer, RankedOffer, StoreInfo } from '../types.ts';
import { formatPrice } from './format.ts';
import { priceInWords } from './priceWords.ts';

// Lógica del comparador. Todo se calcula con código a partir de la revisión guardada:
// ningún precio, tienda ni descuento se inventa.
//
// Criterio de orden, el mismo en la pantalla, en la voz y en la hoja de prueba:
//   - Si se conoce el despacho de TODAS las opciones, se ordena por total (precio más despacho).
//   - Si falta el despacho de alguna, se ordena por el precio del producto, y se dice.
// Un total que no se conoce es null: nunca se muestra el precio como si fuera el total.

/** Máximo de opciones en pantalla. Más de 3 cuesta comparar. */
export const MAX_OPTIONS = 3;

const ZONE = 'America/Santiago';

export type Basis = 'total' | 'precio';

/** true si el enlace es https y pertenece al dominio de la tienda. */
export function isStoreUrl(url: string, domain: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && (parsed.hostname === domain || parsed.hostname.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

/** Ofertas de un producto, ordenadas según el criterio de arriba. Solo tiendas conocidas. */
export function rankOffers(
  product: CatalogProduct,
  stores: Record<string, StoreInfo>,
  max: number = MAX_OPTIONS,
): RankedOffer[] {
  const valid = product.offers
    .filter((offer) => stores[offer.store] !== undefined && isStoreUrl(offer.url, stores[offer.store].domain))
    .map((offer, index) => ({
      ...offer,
      storeName: stores[offer.store].name,
      domain: stores[offer.store].domain,
      total: offer.shipping === null ? null : offer.price + offer.shipping,
      shippingKnown: offer.shipping !== null,
      index,
    }));
  const byTotal = valid.length > 0 && valid.every((offer) => offer.total !== null);
  const amount = (offer: (typeof valid)[number]) => (byTotal ? (offer.total as number) : offer.price);
  return valid
    .sort((a, b) => amount(a) - amount(b) || a.price - b.price || a.index - b.index)
    .slice(0, max)
    .map(({ index: _index, ...offer }) => offer);
}

/** ¿Se conoce el despacho de todas las opciones? Solo así el total es comparable. */
export function allShippingKnown(offers: RankedOffer[]): boolean {
  return offers.length > 0 && offers.every((offer) => offer.shippingKnown);
}

/** Con qué se comparan estas opciones: con el total, o solo con el precio del producto. */
export function basisOf(offers: RankedOffer[]): Basis {
  return allShippingKnown(offers) ? 'total' : 'precio';
}

/** El monto que se compara de una opción, según el criterio. */
export function comparedAmount(offer: RankedOffer, basis: Basis): number {
  return basis === 'total' && offer.total !== null ? offer.total : offer.price;
}

/** Opciones empatadas en el primer lugar. Con empate, todas cuentan como «la de menor precio». */
export function cheapestIds(offers: RankedOffer[]): string[] {
  if (offers.length === 0) return [];
  const basis = basisOf(offers);
  const lowest = Math.min(...offers.map((offer) => comparedAmount(offer, basis)));
  return offers.filter((offer) => comparedAmount(offer, basis) === lowest).map((offer) => offer.id);
}

export function shippingText(offer: Pick<RankedOffer, 'shipping'>): string {
  if (offer.shipping === null) return 'La tienda no lo publica: falta confirmarlo';
  return offer.shipping === 0 ? 'Gratis' : formatPrice(offer.shipping);
}

/** La tienda no publica el despacho: se dice, y nunca se promete «el mejor precio». */
const SHIPPING_NOTE = 'Falta confirmar el despacho.';

/**
 * La frase que enseña: por qué conviene la primera opción.
 * Va siempre junto a la comparación.
 */
export function explain(offers: RankedOffer[]): string {
  if (offers.length === 0) return '';
  const [best, second] = offers;
  const basis = basisOf(offers);
  if (!second) {
    const only = `Es la única opción que tenemos de este producto. Está en ${best.storeName}.`;
    return basis === 'total' ? only : `${only} ${SHIPPING_NOTE}`;
  }
  const tied = offers.filter((offer) => cheapestIds(offers).includes(offer.id));
  const difference = comparedAmount(second, basis) - comparedAmount(best, basis);

  if (basis === 'total') {
    if (tied.length > 1) {
      return `Hay ${tied.length} opciones con el mismo total. Elija la tienda que le acomode más.`;
    }
    if (best.shipping === 0 && (second.shipping ?? 0) > 0) {
      return `La opción de ${best.storeName} sale más barata porque el despacho es gratis. El total suma el precio y el despacho.`;
    }
    return `La opción de ${best.storeName} sale ${formatPrice(difference)} más barata que la segunda. El total suma el precio y el despacho.`;
  }

  if (tied.length > 1) {
    const names = tied.map((offer) => offer.storeName);
    const list = `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
    return `${list} tienen el mismo precio publicado. Todavía no se sabe cuál sale más barata: falta el despacho. ${SHIPPING_NOTE}`;
  }
  return `La opción de ${best.storeName} tiene el menor precio publicado entre las opciones que tengo: ${formatPrice(difference)} menos que la segunda. ${SHIPPING_NOTE}`;
}

/**
 * Por qué mirar esta opción, en una frase corta. Va dentro de la tarjeta de la opción.
 */
export function shortReason(offers: RankedOffer[], offerId: string): string {
  const offer = offers.find((item) => item.id === offerId);
  if (!offer) return '';
  if (offers.length === 1) return 'Es la única opción que tenemos.';
  const basis = basisOf(offers);
  const what = basis === 'total' ? 'total' : 'precio';
  const cheapest = cheapestIds(offers);
  const lowest = comparedAmount(offers[0], basis);
  if (cheapest.includes(offer.id)) {
    const others = offers.filter((item) => cheapest.includes(item.id) && item.id !== offer.id).map((item) => item.storeName);
    if (others.length > 0) return `Mismo ${what} que ${others.join(' y ')}.`;
    const second = offers.find((item) => !cheapest.includes(item.id));
    const difference = second ? comparedAmount(second, basis) - lowest : 0;
    return basis === 'total'
      ? `La de menor total: ${formatPrice(difference)} menos que la siguiente.`
      : 'El menor precio publicado entre estas opciones.';
  }
  return `Cuesta ${formatPrice(comparedAmount(offer, basis) - lowest)} más que la de menor ${what}.`;
}

/**
 * Qué se puede decir de un presupuesto. Si falta el despacho, no se afirma que alcanza.
 */
export function budgetText(offers: RankedOffer[], budget: number): string {
  if (offers.length === 0) return '';
  const basis = basisOf(offers);
  const lowest = comparedAmount(offers[0], basis);
  if (basis === 'total') {
    return lowest <= budget
      ? `Usted dijo ${formatPrice(budget)}. Hay opciones dentro de ese monto, con el despacho incluido.`
      : `Usted dijo ${formatPrice(budget)}. No tenemos opciones dentro de ese monto. La más barata sale ${formatPrice(lowest)} con despacho.`;
  }
  return lowest <= budget
    ? `El producto cuesta ${formatPrice(lowest)}. Para saber si le alcanza con ${formatPrice(budget)}, falta el despacho.`
    : `Usted dijo ${formatPrice(budget)}. El más barato que revisamos cuesta ${formatPrice(lowest)}, y falta sumar el despacho.`;
}

/** Consejo corto para la próxima compra. */
export const TIP = 'Consejo para la próxima vez: fíjese siempre en el total con despacho, no solo en el precio.';

/** «2 de diciembre de 2026». */
export function formatDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'fecha desconocida';
  return new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: ZONE }).format(date);
}

/** «2 de diciembre», sin el año: para textos cortos. */
export function shortDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'fecha desconocida';
  return new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'long', timeZone: ZONE }).format(date);
}

/** «22:31». */
export function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: ZONE }).format(date);
}

/** «el 2 de diciembre de 2026 a las 22:31». */
export function reviewedText(iso: string): string {
  const time = formatTime(iso);
  return time ? `el ${formatDay(iso)} a las ${time}` : `el ${formatDay(iso)}`;
}

export interface CostSummary {
  product: string;
  title: string;
  store: string;
  domain: string;
  price: number;
  shipping: number | null;
  /** null si falta el despacho. */
  total: number | null;
  reviewed: string;
}

export function costSummary(product: CatalogProduct, offer: RankedOffer): CostSummary {
  return {
    product: product.name,
    title: offer.title,
    store: offer.storeName,
    domain: offer.domain,
    price: offer.price,
    shipping: offer.shipping,
    total: offer.total,
    reviewed: reviewedText(offer.capturedAt),
  };
}

/** El resumen, escrito para ser leído en voz alta. Los precios van en palabras. */
export function spokenSummary(summary: CostSummary): string {
  let shipping = 'La tienda no publica el despacho: falta confirmarlo.';
  if (summary.shipping !== null && summary.total !== null) {
    shipping =
      summary.shipping === 0
        ? `El despacho es gratis. El total es ${priceInWords(summary.total)}.`
        : `El despacho cuesta ${priceInWords(summary.shipping)}. El total es ${priceInWords(summary.total)}.`;
  }
  return `${summary.product}, en ${summary.store}. El precio es ${priceInWords(summary.price)}. ${shipping}`;
}

/** Las opciones, escritas para ser leídas en voz alta. */
export function spokenOptions(product: CatalogProduct, offers: RankedOffer[]): string[] {
  if (offers.length === 0) return [];
  const basis = basisOf(offers);
  const lines = offers.map(
    (offer, index) => `Opción ${index + 1}: ${offer.storeName}, ${priceInWords(comparedAmount(offer, basis))}.`,
  );
  return [`${product.name}.`, ...lines, explain(offers)];
}

/** Dominio escrito para la voz: «falabella punto com». */
export function spokenDomain(domain: string): string {
  return domain.replace(/\./g, ' punto ');
}

/**
 * ¿Las opciones son el mismo modelo en todas las tiendas, o modelos parecidos? Se compara el
 * nombre que publica cada tienda. Con una sola opción no hay con qué comparar.
 */
export function sameModel(offers: Pick<RankedOffer, 'title'>[]): boolean {
  if (offers.length < 2) return true;
  const normal = (title: string) => title.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim();
  const first = normal(offers[0].title);
  return offers.every((offer) => normal(offer.title) === first);
}

/** Lo que se dice cuando los modelos no son el mismo. */
export const SIMILAR_NOTE = 'Son modelos parecidos, no el mismo producto: cada tienda publica el suyo.';

export function findOffer(product: CatalogProduct | undefined, offerId: string | null): Offer | undefined {
  return product?.offers.find((offer) => offer.id === offerId);
}
