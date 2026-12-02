// Contenido de la app. Los mismos archivos JSON los leen los scripts de Node.
import type { GuideHint, Product, StoreStep } from '../types.ts';
import guideJson from './guide.json';
import productsJson from './products.json';

export const products = productsJson as Product[];
export const guide = guideJson as GuideHint[];

export function findProduct(id: string | null): Product | undefined {
  return id === null ? undefined : products.find((product) => product.id === id);
}

export function guideHintFor(step: StoreStep): GuideHint | undefined {
  return guide.find((hint) => hint.step === step);
}

/** Categorías en el orden en que aparecen en products.json. */
export const categories: string[] = [...new Set(products.map((product) => product.category))];
