import type { HistoryView, PayArgs, PayResult } from './_cadena/pago.js';

export const QUOTE_TTL_MS: number;

export interface PayEnv {
  AGENTE_SOLANA_CLAVE?: string;
  SOLANA_RPC_URL?: string;
  /** «habilitado» enciende la firma en devnet. Por defecto el servidor no firma. */
  PAGO_DEVNET?: string;
}

export interface PayDeps {
  pay?: (args: PayArgs) => Promise<PayResult>;
  find?: (args: { rpcUrl: string; policy: string; quote: number[] }) => Promise<HistoryView>;
  now?: () => number;
}

export function signingEnabled(env: PayEnv): boolean;
export function issueQuote(key: Uint8Array, data: Record<string, unknown>): string;
export function readQuote(key: Uint8Array, token: unknown): Record<string, unknown> | null;
export function handlePay(
  request: Request,
  env?: PayEnv,
  deps?: PayDeps,
  config?: { policy: string | null; stores: Record<string, string> },
): Promise<Response>;
export function POST(request: Request): Promise<Response>;
