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
