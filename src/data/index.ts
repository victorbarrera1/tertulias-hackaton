// Contenido de la app. Los mismos archivos JSON los leen los scripts de Node.
import type { CatalogProduct, PriceSnapshot, Screen } from '../types.ts';
import cadenaJson from './cadena.json';
import preciosJson from './precios.json';
import uiTextsJson from './ui-texts.json';

/** Textos fijos que se muestran y se leen en voz alta. */
export interface UiTexts {
  home: { tap: string; ask: string; local: string; notFound: string };
  mic: { notice: string; writeNote: string; revoke: string; allow: string };
  voice: { failed: string; micBlocked: string; ended: string };
  help: Record<Screen, string>;
  ai: string;
}

/** La «foto de precios»: la crea scripts/capture-prices.mjs. No son precios en vivo. */
export const snapshot = preciosJson as PriceSnapshot;
export const products: CatalogProduct[] = snapshot.products;
export const stores = snapshot.stores;
export const uiTexts = uiTextsJson as UiTexts;

/** Direcciones públicas del permiso en la cadena (Solana devnet). Nunca una clave. */
export interface ChainConfig {
  cluster: string;
  programId: string;
  policy: string | null;
  agent: string | null;
  stores: Record<string, string>;
}
export const chain = cadenaJson as unknown as ChainConfig;

/** Nombre de la app. Es provisorio: el equipo puede cambiarlo aquí. */
export const APP_NAME = 'Nieto App';

export function findProduct(id: string | null): CatalogProduct | undefined {
  return id === null ? undefined : products.find((product) => product.id === id);
}

/** Producto al que pertenece una oferta. */
export function productOfOffer(offerId: string): CatalogProduct | undefined {
  return products.find((product) => product.offers.some((offer) => offer.id === offerId));
}

/** Nombres de las tiendas revisadas: «Falabella, Paris y Sodimac». */
export function storeNames(): string {
  const names = Object.values(stores).map((store) => store.name);
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}
