import type { Quote } from './family.ts';
import type { ChainOutcome } from './familyStore.ts';

// Pago en la cadena de bloques: la página le pide al servidor (api/pagar.js) que pague la
// propuesta en Solana, red de prueba (devnet), desde el permiso de la familia. El servidor calcula
// el monto con su propia lista de precios: la página no puede elegir cuánto se paga.
//
// La página solo envía qué se compra y dónde. Ningún dato de la persona viaja ni queda en la cadena.

const TIMEOUT_MS = 25_000;

export async function payOnChain(quote: Quote): Promise<ChainOutcome> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch('/api/pagar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ quoteId: quote.id, productId: quote.productId, offerId: quote.offerId }),
      signal: controller.signal,
    });
    const body: unknown = await response.json().catch(() => null);
    const data = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
    if (response.ok && typeof data.signature === 'string' && typeof data.explorer === 'string') {
      return { status: 'pagado', receipt: { signature: data.signature, explorer: data.explorer } };
    }
    // El programa revisó sus reglas y no pagó: es una respuesta, no una falla.
    if (response.status === 409 && typeof data.error === 'string') return { status: 'rechazado', error: data.error };
    return { status: 'sin-cadena' };
  } catch {
    return { status: 'sin-cadena' };
  } finally {
    clearTimeout(timer);
  }
}

/** El error del programa, en una frase para la persona. Los nombres vienen del programa de Solana. */
export function chainErrorText(error: string, familyName: string): string {
  switch (error) {
    case 'Paused':
      return `${familyName} dejó las compras en pausa.`;
    case 'PharmacyNotAllowed':
      return 'Esa tienda no está permitida en el permiso.';
    case 'ProductNotAllowed':
      return 'Ese producto no está permitido en el permiso.';
    case 'OverPurchaseCap':
      return 'Pasa del máximo por compra del permiso.';
    case 'OverPeriodBudget':
      return 'No alcanza con lo que queda del permiso en este período.';
    case 'InsufficientVault':
      return 'El permiso no tiene saldo suficiente. Hay que avisarle a la familia.';
    default:
      return 'El pago no se pudo hacer. No se cobró nada.';
  }
}
