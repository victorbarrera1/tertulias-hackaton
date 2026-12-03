// Buscador simple y tolerante: ignora tildes y mayúsculas, acepta plurales y
// perdona un error de tipeo («tostadro» encuentra «tostador»).

const STOPWORDS = new Set([
  'de', 'del', 'la', 'el', 'los', 'las', 'un', 'una', 'unos', 'unas', 'para', 'con', 'sin',
  'y', 'o', 'en', 'a', 'mi', 'me', 'por', 'favor', 'que', 'mas', 'menos', 'muy',
  'quiero', 'comprar', 'compra', 'busco', 'buscar', 'necesito', 'ando', 'buscando', 'quisiera',
  'barato', 'barata', 'baratos', 'baratas', 'economico', 'economica', 'conveniente',
  'donde', 'esta', 'cual', 'cuanto', 'cuesta', 'vale', 'precio', 'precios', 'mejor',
  'lucas', 'luca', 'pesos', 'mil', 'hasta', 'maximo',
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

/** Palabras útiles de la búsqueda (sin «quiero», «de», «barato», números, etc.). */
export function searchTokens(query: string): string[] {
  return words(query).filter((word) => word.length >= 2 && !STOPWORDS.has(word) && !/^\d+$/.test(word));
}

export interface Searchable {
  name: string;
  keywords: string[];
}

/**
 * Busca productos por su nombre o por otras formas de llamarlos.
 * Si no se escribe nada útil o nada coincide, devuelve una lista vacía: no se adivina.
 * El orden va del más parecido al menos parecido.
 */
export function searchCatalog<T extends Searchable>(items: T[], query: string): T[] {
  const tokens = searchTokens(query);
  if (tokens.length === 0) return [];
  return items
    .map((item, index) => {
      const keywords = item.keywords.flatMap(words);
      const name = words(item.name);
      const score = tokens.reduce(
        (sum, token) => sum + Math.max(bestScore(token, keywords) * 3, bestScore(token, name) * 2),
        0,
      );
      return { item, index, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((entry) => entry.item);
}

/**
 * Presupuesto que la persona dice en su búsqueda, en pesos.
 * Entiende «20 lucas», «una luca», «15 mil» y «$19.990». Si no hay monto, null.
 */
export function parseBudget(query: string): number | null {
  const text = query.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const slang = /(\d+(?:[.,]\d+)?|una?)\s*(lucas?|mil)\b/.exec(text);
  if (slang) {
    const amount = /^una?$/.test(slang[1]) ? 1 : Number(slang[1].replace(',', '.'));
    return Number.isFinite(amount) && amount > 0 ? Math.round(amount * 1000) : null;
  }
  // Un número suelto no es plata: «estufa de 2000 watts» no es un presupuesto.
  // Se exige el signo peso, la palabra «pesos» o una frase como «tengo» o «hasta».
  const number = '(\\d{1,3}(?:\\.\\d{3})+|\\d{4,})';
  const plain =
    new RegExp(`\\$\\s*${number}`).exec(text) ??
    new RegExp(`${number}\\s*pesos\\b`).exec(text) ??
    new RegExp(`\\b(?:tengo|hasta|maximo|presupuesto(?: de)?|menos de|por)\\s+${number}(?!\\s*[a-z])`).exec(text);
  if (plain) {
    const amount = Number(plain[1].replace(/\./g, ''));
    return Number.isFinite(amount) && amount > 0 ? amount : null;
  }
  return null;
}

const CATALOG_PHRASES = [
  'catalogo', 'que tienen', 'que tiene', 'que hay', 'que venden', 'que productos', 'cuales productos',
  'que puedo comparar', 'que puedo buscar', 'que puede comparar', 'que se puede comparar', 'que ofrecen',
  'lista de productos', 'todos los productos', 'ver productos',
];

/**
 * ¿La persona pregunta qué hay en el catálogo? («¿Qué tienen?», «¿Qué puedo comparar?»).
 * La usan la búsqueda escrita y la asistente de voz, con la misma lista de productos.
 */
export function isCatalogQuestion(query: string): boolean {
  const text = normalize(query);
  if (text === '') return false;
  return text === 'productos' || CATALOG_PHRASES.some((phrase) => text.includes(phrase));
}
