import type { CatalogProduct, Offer, RankedOffer, StoreInfo } from '../types.ts';
import { formatPrice } from './format.ts';
import { priceInWords } from './priceWords.ts';

// Lógica del comparador. Todo se calcula con código a partir de la revisión guardada:
// ningún precio, tienda ni descuento se inventa.

/** Máximo de opciones en pantalla. Más de 3 cuesta comparar. */
export const MAX_OPTIONS = 3;

const ZONE = 'America/Santiago';

/** Ofertas de un producto, de menor a mayor total. Solo tiendas conocidas. */
export function rankOffers(
  product: CatalogProduct,
  stores: Record<string, StoreInfo>,
  max: number = MAX_OPTIONS,
): RankedOffer[] {
  return product.offers
    .filter((offer) => stores[offer.store] !== undefined && isStoreUrl(offer.url, stores[offer.store].domain))
    .map((offer, index) => ({
      ...offer,
      storeName: stores[offer.store].name,
      domain: stores[offer.store].domain,
      total: offer.price + (offer.shipping ?? 0),
      shippingKnown: offer.shipping !== null,
      index,
    }))
    .sort((a, b) => a.total - b.total || a.price - b.price || a.index - b.index)
    .slice(0, max)
    .map(({ index: _index, ...offer }) => offer);
}

/** true si el enlace es https y pertenece al dominio de la tienda. */
export function isStoreUrl(url: string, domain: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && (parsed.hostname === domain || parsed.hostname.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

/** ¿Se conoce el despacho de todas las opciones? Solo así el total es comparable. */
export function allShippingKnown(offers: RankedOffer[]): boolean {
  return offers.length > 0 && offers.every((offer) => offer.shippingKnown);
}

export function shippingText(offer: Pick<RankedOffer, 'shipping'>): string {
  if (offer.shipping === null) return 'Lo calcula la tienda según su comuna';
  return offer.shipping === 0 ? 'Gratis' : formatPrice(offer.shipping);
}

/**
 * La frase que enseña: por qué conviene la primera opción.
 * Va siempre junto a la comparación.
 */
export function explain(offers: RankedOffer[]): string {
  if (offers.length === 0) return '';
  const [best, second] = offers;
  if (!second) return `Es la única opción que tenemos de este producto. Está en ${best.storeName}.`;

  if (allShippingKnown(offers)) {
    const difference = second.total - best.total;
    if (difference === 0) {
      return `Las dos primeras opciones tienen el mismo total. Elija la tienda que le acomode más.`;
    }
    if (best.shipping === 0 && (second.shipping ?? 0) > 0) {
      return `La opción de ${best.storeName} sale más barata porque el despacho es gratis. El total suma el precio y el despacho.`;
    }
    return `La opción de ${best.storeName} sale ${formatPrice(difference)} más barata que la segunda. El total suma el precio y el despacho.`;
  }

  const difference = second.price - best.price;
  const shippingNote = 'El despacho se suma en la tienda: revise el total antes de pagar.';
  if (difference === 0) {
    return `Las dos primeras opciones tienen el mismo precio. ${shippingNote}`;
  }
  return `La opción de ${best.storeName} cuesta ${formatPrice(difference)} menos que la segunda. ${shippingNote}`;
}

/** Consejo corto para la próxima compra. */
export const TIP = 'Consejo para la próxima vez: fíjese siempre en el total con despacho, no solo en el precio.';

/** «2 de diciembre de 2026». */
export function formatDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'fecha desconocida';
  return new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: ZONE }).format(date);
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
  total: number;
  totalIsFinal: boolean;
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
    totalIsFinal: offer.shippingKnown,
    reviewed: reviewedText(offer.capturedAt),
  };
}

/** El resumen, escrito para ser leído en voz alta. Los precios van en palabras. */
export function spokenSummary(summary: CostSummary): string {
  const shipping =
    summary.shipping === null
      ? 'El despacho lo calcula la tienda según su comuna. Se suma al final.'
      : summary.shipping === 0
        ? `El despacho es gratis. El total es ${priceInWords(summary.total)}.`
        : `El despacho cuesta ${priceInWords(summary.shipping)}. El total es ${priceInWords(summary.total)}.`;
  return `${summary.product}, en ${summary.store}. El precio es ${priceInWords(summary.price)}. ${shipping}`;
}

/** Las opciones, escritas para ser leídas en voz alta. */
export function spokenOptions(product: CatalogProduct, offers: RankedOffer[]): string[] {
  if (offers.length === 0) return [];
  const lines = offers.map(
    (offer, index) => `Opción ${index + 1}: ${offer.storeName}, ${priceInWords(offer.shippingKnown ? offer.total : offer.price)}.`,
  );
  return [`${product.name}.`, ...lines, explain(offers)];
}

/** Dominio escrito para la voz: «falabella punto com». */
export function spokenDomain(domain: string): string {
  return domain.replace(/\./g, ' punto ');
}

/** Mensaje para enviar el resumen a alguien de confianza. Sin datos personales. */
export function shareMessage(summary: CostSummary, url: string): string {
  const total = summary.totalIsFinal
    ? `Total con despacho: ${formatPrice(summary.total)}.`
    : `Precio: ${formatPrice(summary.price)}, más el despacho que calcula la tienda.`;
  return `Hola. Quiero comprar esto por internet: ${summary.title}, en ${summary.store}. ${total} ¿Me ayudas a revisarlo? ${url}`;
}

/** Enlace sin número de teléfono: WhatsApp pregunta a quién enviar el mensaje. */
export function shareLink(summary: CostSummary, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(shareMessage(summary, url))}`;
}

export function findOffer(product: CatalogProduct | undefined, offerId: string | null): Offer | undefined {
  return product?.offers.find((offer) => offer.id === offerId);
}
