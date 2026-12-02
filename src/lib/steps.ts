import type { StoreStep } from '../types.ts';

export const STEP_ORDER: StoreStep[] = ['home', 'results', 'product', 'cart', 'shipping', 'payment', 'done'];

export const STEP_NAMES: Record<StoreStep, string> = {
  home: 'Inicio',
  results: 'Resultados',
  product: 'Producto',
  cart: 'Carro',
  shipping: 'Despacho',
  payment: 'Pago',
  done: 'Compra lista',
};

/** Número del paso, de 1 a 7. */
export function stepNumber(step: StoreStep): number {
  return STEP_ORDER.indexOf(step) + 1;
}
