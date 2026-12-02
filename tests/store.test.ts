import { describe, expect, it } from 'vitest';
import { products } from '../src/data/index.ts';
import {
  addToCart,
  cartHas,
  countItems,
  deliveryCost,
  HOME_DELIVERY_COST,
  removeFromCart,
  shippingDays,
  subtotal,
  total,
} from '../src/lib/cart.ts';
import { countText, formatPrice, formatRating, shippingText } from '../src/lib/format.ts';
import { editDistance, normalize, searchProducts, searchTokens } from '../src/lib/search.ts';
import { STEP_ORDER, stepNumber } from '../src/lib/steps.ts';

const ids = (query: string) => searchProducts(products, query).map((product) => product.id);

describe('formato', () => {
  it('escribe los precios en pesos chilenos', () => {
    expect(formatPrice(990)).toBe('$990');
    expect(formatPrice(19990)).toBe('$19.990');
    expect(formatPrice(1250000)).toBe('$1.250.000');
    expect(formatPrice(0)).toBe('$0');
  });

  it('escribe la valoración con coma', () => {
    expect(formatRating(4.6)).toBe('4,6');
    expect(formatRating(5)).toBe('5,0');
  });

  it('usa singular y plural', () => {
    expect(shippingText(1)).toBe('Llega en 1 día hábil');
    expect(shippingText(3)).toBe('Llega en 3 días hábiles');
    expect(countText(1, 'producto', 'productos')).toBe('1 producto');
    expect(countText(8, 'producto', 'productos')).toBe('8 productos');
  });
});

describe('buscador', () => {
  it('ignora tildes, mayúsculas y signos', () => {
    expect(normalize('  ¡Lámpara de VELADOR! ')).toBe('lampara de velador');
    expect(ids('lampara')).toEqual(['lampara']);
    expect(ids('LÁMPARA')).toEqual(['lampara']);
  });

  it('encuentra el producto por su nombre', () => {
    expect(ids('frazada')[0]).toBe('frazada');
    expect(ids('hervidor')[0]).toBe('hervidor');
    expect(ids('ventilador')[0]).toBe('ventilador');
    expect(ids('radio')[0]).toBe('radio');
  });

  it('acepta plurales', () => {
    expect(ids('frazadas')[0]).toBe('frazada');
    expect(ids('audifono')[0]).toBe('audifonos');
  });

  it('perdona un error de tipeo', () => {
    expect(ids('frasada')[0]).toBe('frazada');
    expect(ids('ervidor')[0]).toBe('hervidor');
    expect(ids('bentilador')[0]).toBe('ventilador');
  });

  it('entiende otras formas de llamar al producto', () => {
    expect(ids('manta')[0]).toBe('frazada');
    expect(ids('tetera')[0]).toBe('hervidor');
    expect(ids('calefactor')[0]).toBe('estufa');
    expect(ids('auriculares')[0]).toBe('audifonos');
  });

  it('ignora palabras de relleno', () => {
    expect(searchTokens('quiero comprar una frazada')).toEqual(['frazada']);
    expect(ids('quiero comprar una frazada')[0]).toBe('frazada');
  });

  it('busca por categoría', () => {
    expect(ids('cocina').sort()).toEqual(['hervidor', 'olla']);
  });

  it('devuelve todos los productos si no se escribe nada', () => {
    expect(ids('')).toHaveLength(products.length);
    expect(ids('   ')).toHaveLength(products.length);
  });

  it('no devuelve nada si no hay coincidencias', () => {
    expect(ids('bicicleta')).toEqual([]);
    expect(ids('xyz')).toEqual([]);
  });

  it('calcula la distancia entre palabras', () => {
    expect(editDistance('frazada', 'frazada')).toBe(0);
    expect(editDistance('frasada', 'frazada')).toBe(1);
    expect(editDistance('', 'olla')).toBe(4);
  });
});

describe('carro', () => {
  it('agrega productos y suma cantidades', () => {
    let lines = addToCart([], 'frazada');
    lines = addToCart(lines, 'frazada');
    lines = addToCart(lines, 'radio');
    expect(lines).toEqual([
      { productId: 'frazada', quantity: 2 },
      { productId: 'radio', quantity: 1 },
    ]);
    expect(countItems(lines)).toBe(3);
    expect(cartHas(lines, 'radio')).toBe(true);
    expect(cartHas(lines, 'olla')).toBe(false);
  });

  it('no cambia el carro original', () => {
    const original = [{ productId: 'frazada', quantity: 1 }];
    addToCart(original, 'frazada');
    removeFromCart(original, 'frazada');
    expect(original).toEqual([{ productId: 'frazada', quantity: 1 }]);
  });

  it('quita un producto', () => {
    const lines = removeFromCart(addToCart(addToCart([], 'frazada'), 'radio'), 'frazada');
    expect(lines).toEqual([{ productId: 'radio', quantity: 1 }]);
  });

  it('calcula subtotal, despacho y total', () => {
    const lines = addToCart(addToCart([], 'frazada'), 'radio');
    expect(subtotal(lines, products)).toBe(19990 + 14990);
    expect(deliveryCost('home')).toBe(HOME_DELIVERY_COST);
    expect(deliveryCost('pickup')).toBe(0);
    expect(total(lines, products, 'home')).toBe(19990 + 14990 + HOME_DELIVERY_COST);
    expect(total(lines, products, 'pickup')).toBe(19990 + 14990);
  });

  it('usa los días del producto que más demora', () => {
    expect(shippingDays(addToCart(addToCart([], 'lampara'), 'estufa'), products)).toBe(5);
    expect(shippingDays([], products)).toBe(0);
  });
});

describe('pasos de la compra', () => {
  it('tiene 7 pasos en orden', () => {
    expect(STEP_ORDER).toEqual(['home', 'results', 'product', 'cart', 'shipping', 'payment', 'done']);
    expect(stepNumber('home')).toBe(1);
    expect(stepNumber('done')).toBe(7);
  });
});
