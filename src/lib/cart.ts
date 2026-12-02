import type { Product } from '../types.ts';

export interface CartLine {
  productId: string;
  quantity: number;
}

export type Delivery = 'home' | 'pickup';

/** Costo de práctica del despacho a domicilio. */
export const HOME_DELIVERY_COST = 2990;

export function addToCart(lines: CartLine[], productId: string): CartLine[] {
  const found = lines.some((line) => line.productId === productId);
  if (!found) return [...lines, { productId, quantity: 1 }];
  return lines.map((line) =>
    line.productId === productId ? { ...line, quantity: line.quantity + 1 } : line,
  );
}

export function removeFromCart(lines: CartLine[], productId: string): CartLine[] {
  return lines.filter((line) => line.productId !== productId);
}

export function countItems(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

function priceOf(products: Product[], productId: string): number {
  return products.find((product) => product.id === productId)?.price ?? 0;
}

export function subtotal(lines: CartLine[], products: Product[]): number {
  return lines.reduce((sum, line) => sum + priceOf(products, line.productId) * line.quantity, 0);
}

export function deliveryCost(delivery: Delivery): number {
  return delivery === 'home' ? HOME_DELIVERY_COST : 0;
}

export function total(lines: CartLine[], products: Product[], delivery: Delivery): number {
  return subtotal(lines, products) + deliveryCost(delivery);
}

/** Días de despacho del pedido: los del producto que más demora. */
export function shippingDays(lines: CartLine[], products: Product[]): number {
  const days = lines.map(
    (line) => products.find((product) => product.id === line.productId)?.shippingDays ?? 0,
  );
  return days.length > 0 ? Math.max(...days) : 0;
}

export function cartHas(lines: CartLine[], productId: string): boolean {
  return lines.some((line) => line.productId === productId);
}
