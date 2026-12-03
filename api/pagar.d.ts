import type { PayArgs, PayResult } from './_cadena/pago.js';

export function handlePay(
  request: Request,
  env?: { AGENTE_SOLANA_CLAVE?: string; SOLANA_RPC_URL?: string },
  pay?: (args: PayArgs) => Promise<PayResult>,
  config?: { policy: string | null; stores: Record<string, string> },
): Promise<Response>;
export function POST(request: Request): Promise<Response>;
