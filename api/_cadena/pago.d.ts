import type anchor from '@anchor-lang/core';

export const SERVICE_SHIPPING: number;
export const PROGRAM_ERRORS: string[];
export function productHash(productId: string): number[];
export function quoteHash(quoteId: string, productId: string, store: string, total: number, capturedAt: string): number[];
export function explorerTxUrl(signature: string): string;
export function explorerAddressUrl(address: string): string;
export function parseKeypair(secret: string): InstanceType<typeof anchor.web3.Keypair>;

interface PricedOffer {
  product: { id: string };
  offer: { id: string; store: string; price: number; shipping: number | null; capturedAt: string };
  total: number;
}
export function priceOf(precios: { products: { id: string; offers: { id: string; store: string; price: number; shipping: number | null; capturedAt: string }[] }[] }, productId: string, offerId: string): PricedOffer | null;

export interface PayArgs {
  rpcUrl: string;
  agent: InstanceType<typeof anchor.web3.Keypair>;
  policy: string;
  store: string;
  amount: number;
  product: number[];
  quote: number[];
}
export type PayResult = { ok: true; signature: string } | { ok: false; error: string };
export function payOnChain(args: PayArgs): Promise<PayResult>;

export interface HistoryView {
  /** El hash de la propuesta está en el historial del permiso: esa operación ya se pagó. */
  found: boolean;
  /** El historial está lleno: guarda solo las últimas compras. */
  full: boolean;
  /** Hora (en segundos) de la compra más antigua que conserva el historial. */
  oldest: number;
}
export function findPurchase(args: { rpcUrl: string; policy: string; quote: number[] }): Promise<HistoryView>;
export function readHistory(history: { timestamp: unknown; quoteHash: ArrayLike<number> }[], quote: number[]): HistoryView;
