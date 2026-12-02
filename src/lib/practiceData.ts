// Datos ficticios que ya vienen escritos. La persona nunca escribe datos reales.

/** Dirección de la tienda de práctica que muestra la barra simulada. */
export const REAL_DOMAIN = 'tiendaescuela.cl';

export const PRACTICE_PERSON = {
  name: 'Rosa Práctica',
  address: 'Calle Los Aromos 123, Comuna de Ejemplo',
  phone: '9 0000 0000',
} as const;

export const PRACTICE_CARD = {
  number: '0000 0000 0000 0000',
  holder: 'TARJETA DE PRÁCTICA',
  expires: '00/00',
  code: '000',
} as const;

/**
 * Número de pedido ficticio de cada compra. El correo de confirmación real de
 * moments.json usa el mismo número: así se enseña a compararlo.
 */
const ORDER_NUMBERS: Record<string, string> = {
  'pre-1': 'TE-20417',
  'practice-1': 'TE-20452',
  'practice-2': 'TE-20498',
  'post-1': 'TE-20583',
};

export function orderNumberFor(taskId: string): string {
  return ORDER_NUMBERS[taskId] ?? 'TE-20000';
}

/** Ícono de cada categoría. Si falta una, se usa un carro. */
export const CATEGORY_ICONS: Record<string, string> = {
  Cocina: '🍳',
  Dormitorio: '🛏️',
  'Calor y frío': '🌡️',
  'Música y sonido': '🎵',
};
