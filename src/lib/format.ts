/** Precio en pesos chilenos: 19990 se escribe "$19.990". */
export function formatPrice(amount: number): string {
  const rounded = Math.round(amount);
  const digits = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${rounded < 0 ? '-' : ''}$${digits}`;
}

/** Valoración con coma decimal: 4.6 se escribe "4,6". */
export function formatRating(rating: number): string {
  return rating.toFixed(1).replace('.', ',');
}

export function shippingText(days: number): string {
  return days === 1 ? 'Llega en 1 día hábil' : `Llega en ${days} días hábiles`;
}

/** "1 producto" o "3 productos". */
export function countText(count: number, singular: string, plural: string): string {
  return count === 1 ? `1 ${singular}` : `${count} ${plural}`;
}

/** Nombre corto de un producto: «Tostador de pan de 2 rebanadas» se dice «Tostador». */
export function shortName(name: string): string {
  return name.split(/ de | \(/)[0].trim();
}

/**
 * Los productos del catálogo, en una frase para decirla: «tostador, hervidor eléctrico y frazada».
 * Javiera la usa en su saludo, así que si el catálogo cambia, el saludo cambia solo.
 */
export function catalogPhrase(names: string[]): string {
  const items = names.map((name) => {
    const short = shortName(name);
    return short.charAt(0).toLowerCase() + short.slice(1);
  });
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
}
