import anchor from '@anchor-lang/core';
import { describe, expect, it } from 'vitest';
import { handlePay } from '../api/pagar.js';
import { PROGRAM_ERRORS, priceOf, productHash, SERVICE_SHIPPING } from '../api/_cadena/pago.js';
import { snapshot } from '../src/data/index.ts';
import { SERVICE_SHIPPING as APP_SHIPPING } from '../src/lib/family.ts';

// El pago en la cadena, sin salir a la red: el pago se reemplaza por uno falso.

const config = { policy: '11111111111111111111111111111111', stores: { falabella: '11111111111111111111111111111111', paris: '11111111111111111111111111111111', sodimac: '11111111111111111111111111111111' } };
// Una clave nueva, generada en la prueba: nunca firma nada real.
const env = { AGENTE_SOLANA_CLAVE: JSON.stringify([...anchor.web3.Keypair.generate().secretKey]) };

function request(body: unknown, origin = 'https://tertulias-hackaton.vercel.app') {
  return new Request('https://tertulias-hackaton.vercel.app/api/pagar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', origin },
    body: JSON.stringify(body),
  });
}

describe('pago en la cadena (api/pagar.js)', () => {
  it('cobra el despacho del servicio igual que la página', () => {
    expect(SERVICE_SHIPPING).toBe(APP_SHIPPING);
  });

  it('calcula el monto con su propia lista de precios: la página no lo elige', async () => {
    let paid = 0;
    const fake = async (args: { amount: number }) => {
      paid = args.amount;
      return { ok: true as const, signature: 'firma' };
    };
    const response = await handlePay(request({ quoteId: 'q1', productId: 'tostador', offerId: 'tostador-paris', total: 1 }), env, fake, config);
    expect(response.status).toBe(200);
    const expected = priceOf(snapshot, 'tostador', 'tostador-paris')!.total;
    expect(paid).toBe(expected);
    expect(expected).toBe(19_990 + SERVICE_SHIPPING);
    const body = await response.json();
    expect(body.explorer).toBe('https://explorer.solana.com/tx/firma?cluster=devnet');
  });

  it('manda el hash del producto, nunca su nombre ni datos de la persona', async () => {
    let product: number[] = [];
    const fake = async (args: { product: number[] }) => {
      product = args.product;
      return { ok: true as const, signature: 'firma' };
    };
    await handlePay(request({ quoteId: 'q1', productId: 'hervidor', offerId: 'hervidor-falabella' }), env, fake, config);
    expect(product).toEqual(productHash('hervidor'));
    expect(product).toHaveLength(32);
  });

  it('un rechazo del programa vuelve como 409 con su nombre', async () => {
    const fake = async () => ({ ok: false as const, error: 'OverPurchaseCap' });
    const response = await handlePay(request({ quoteId: 'q1', productId: 'estufa', offerId: 'estufa-falabella' }), env, fake, config);
    expect(response.status).toBe(409);
    expect((await response.json()).error).toBe('OverPurchaseCap');
    expect(PROGRAM_ERRORS).toContain('OverPurchaseCap');
  });

  it('sin clave o sin permiso en la cadena responde 503, y la página sigue con un pago de prueba', async () => {
    const never = async () => {
      throw new Error('no debía pagar');
    };
    expect((await handlePay(request({ quoteId: 'q1', productId: 'tostador', offerId: 'tostador-paris' }), {}, never, config)).status).toBe(503);
    expect((await handlePay(request({ quoteId: 'q1', productId: 'tostador', offerId: 'tostador-paris' }), env, never, { policy: null, stores: {} })).status).toBe(503);
  });

  it('rechaza ofertas desconocidas, pedidos mal formados y otros orígenes', async () => {
    const never = async () => {
      throw new Error('no debía pagar');
    };
    expect((await handlePay(request({ quoteId: 'q1', productId: 'tostador', offerId: 'otra' }), env, never, config)).status).toBe(400);
    expect((await handlePay(request({ quoteId: 'q1' }), env, never, config)).status).toBe(400);
    expect((await handlePay(request({ quoteId: 'q1', productId: 'tostador', offerId: 'tostador-paris' }, 'https://otro.cl'), env, never, config)).status).toBe(403);
  });

  it('si la cadena no responde, contesta 502 sin inventar un pago', async () => {
    const down = async () => {
      throw new Error('sin red');
    };
    expect((await handlePay(request({ quoteId: 'q1', productId: 'tostador', offerId: 'tostador-paris' }), env, down, config)).status).toBe(502);
  });
});
