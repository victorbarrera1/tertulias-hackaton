// Pago en la cadena de bloques (Solana, red de prueba «devnet»).
//
// Usa el programa remedio_seguro, ya desplegado en devnet y con código abierto (MIT), que guarda el
// permiso de compras de la familia y revisa sus reglas en cada pago: pausa, agente autorizado,
// tienda permitida, producto permitido, monto mayor que cero, máximo por compra, presupuesto del
// período y saldo. Si una regla no se cumple, el programa no paga, diga lo que diga la IA.
//
// En la cadena no va ningún dato personal: solo el monto en pesos, la dirección de la tienda, un
// hash del producto y un hash de la propuesta. La cadena es pública y no se puede borrar: por eso
// los nombres y todo lo demás quedan fuera de ella.

import { createHash } from 'node:crypto';
import anchor from '@anchor-lang/core';
import idl from './remedio_seguro.json' with { type: 'json' };

const { AnchorError, AnchorProvider, BN, Program, Wallet, web3 } = anchor;

/** Despacho a domicilio del servicio cuando la tienda no publica el suyo. Igual que src/lib/family.ts. */
export const SERVICE_SHIPPING = 3990;

/** Errores del programa que se le pueden explicar a la persona. */
export const PROGRAM_ERRORS = [
  'Paused',
  'UnauthorizedAgent',
  'PharmacyNotAllowed',
  'ProductNotAllowed',
  'ZeroAmount',
  'OverPurchaseCap',
  'OverPeriodBudget',
  'InsufficientVault',
];

function sha256(text) {
  return [...createHash('sha256').update(text, 'utf8').digest()];
}

/** Hash del producto, como lo guarda el permiso: sha256 del id del producto. Ofusca, no protege. */
export function productHash(productId) {
  return sha256(productId);
}

/** Hash de la propuesta: deja en la cadena qué se aceptó, sin decir quién. */
export function quoteHash(quoteId, productId, store, total, capturedAt) {
  return sha256(`${quoteId}|${productId}|${store}|${total}|${new Date(capturedAt).toISOString()}`);
}

export function explorerTxUrl(signature) {
  return `https://explorer.solana.com/tx/${signature}?cluster=devnet`;
}

/** La clave del agente: el arreglo JSON de solana-keygen, o base58. Vive solo en el servidor. */
export function parseKeypair(secret) {
  const text = String(secret).trim();
  const bytes = text.startsWith('[') ? Uint8Array.from(JSON.parse(text)) : anchor.utils.bytes.bs58.decode(text);
  if (bytes.length !== 64) throw new Error('La clave del agente debe tener 64 bytes');
  return web3.Keypair.fromSecretKey(bytes);
}

/**
 * Busca la oferta en la lista de precios del servidor y calcula el total. La página no elige el
 * monto: solo dice qué producto y qué oferta.
 */
export function priceOf(precios, productId, offerId) {
  const product = precios.products.find((item) => item.id === productId);
  const offer = product?.offers.find((item) => item.id === offerId);
  if (!product || !offer) return null;
  const shipping = offer.shipping ?? SERVICE_SHIPPING;
  return { product, offer, total: offer.price + shipping };
}

/** Firma agent_pay con la clave del agente. Responde la firma o el nombre del error del programa. */
export async function payOnChain({ rpcUrl, agent, policy, store, amount, product, quote }) {
  const connection = new web3.Connection(rpcUrl, 'confirmed');
  const provider = new AnchorProvider(connection, new Wallet(agent), { commitment: 'confirmed' });
  const program = new Program(idl, provider);
  try {
    const signature = await program.methods
      .agentPay(new BN(amount), product, quote)
      .accountsPartial({ agent: agent.publicKey, policy: new web3.PublicKey(policy), pharmacy: new web3.PublicKey(store) })
      .rpc({ commitment: 'confirmed' });
    return { ok: true, signature };
  } catch (err) {
    const logs = err && typeof err === 'object' ? err.logs : undefined;
    const parsed = err instanceof AnchorError ? err : logs ? AnchorError.parse(logs) : null;
    const code = parsed?.error?.errorCode?.code;
    if (code && PROGRAM_ERRORS.includes(code)) return { ok: false, error: code };
    throw err;
  }
}
