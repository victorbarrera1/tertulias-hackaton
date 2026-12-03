/** Tipos de la función de servidor, para que vite.config.ts la pueda usar en desarrollo. */
export function handlePermission(
  request: Request,
  env?: { ELEVENLABS_API_KEY?: string; ELEVENLABS_AGENT_ID?: string },
): Promise<Response>;
export function GET(request: Request): Promise<Response>;
