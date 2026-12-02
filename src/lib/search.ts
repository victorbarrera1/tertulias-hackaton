import type { Product } from '../types.ts';

// Buscador simple y tolerante: ignora tildes y mayúsculas, acepta plurales y
// perdona un error de tipeo ("frasada" encuentra "frazada").

const STOPWORDS = new Set([
  'de', 'del', 'la', 'el', 'los', 'las', 'un', 'una', 'unos', 'unas', 'para', 'con', 'sin',
  'y', 'o', 'en', 'a', 'mi', 'me', 'por', 'favor', 'que', 'mas', 'menos',
  'quiero', 'comprar', 'compra', 'busco', 'buscar', 'necesito',
]);

/** Minúsculas, sin tildes y sin signos. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9ñ\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function words(text: string): string[] {
  return normalize(text).split(' ').filter(Boolean);
}

/** Cantidad de cambios de letras para pasar de una palabra a otra. */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
    }
    previous = current;
  }
  return previous[b.length];
}

function wordScore(token: string, word: string): number {
  if (word === token) return 3;
  if (token.length >= 3 && word.startsWith(token)) return 2;
  if (word.length >= 4 && token.startsWith(word)) return 2;
  const allowed = token.length >= 7 ? 2 : token.length >= 4 ? 1 : 0;
  if (allowed > 0 && Math.abs(word.length - token.length) <= allowed && editDistance(token, word) <= allowed) {
    return 1;
  }
  return 0;
}

function bestScore(token: string, candidates: string[]): number {
  return candidates.reduce((best, word) => Math.max(best, wordScore(token, word)), 0);
}

function productScore(product: Product, tokens: string[]): number {
  const name = words(product.name);
  const category = words(product.category);
  const description = words(product.description);
  return tokens.reduce(
    (sum, token) =>
      sum +
      Math.max(
        bestScore(token, name) * 3,
        bestScore(token, category) * 2,
        bestScore(token, description),
      ),
    0,
  );
}

/** Palabras útiles de la búsqueda (sin "quiero", "de", "una", etc.). */
export function searchTokens(query: string): string[] {
  return words(query).filter((word) => word.length >= 2 && !STOPWORDS.has(word));
}

/**
 * Busca productos. Si no se escribe nada útil, devuelve todos.
 * El orden va del más parecido al menos parecido.
 */
export function searchProducts(products: Product[], query: string): Product[] {
  const tokens = searchTokens(query);
  if (tokens.length === 0) return products;
  return products
    .map((product, index) => ({ product, index, score: productScore(product, tokens) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((entry) => entry.product);
}
