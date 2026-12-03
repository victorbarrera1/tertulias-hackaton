// Función de servidor: entrega el permiso temporal para hablar con la asistente de voz.
//
// El navegador nunca ve la clave de ElevenLabs. Pide aquí un permiso que dura poco, y con ese
// permiso se conecta al agente. La clave vive solo en las variables de entorno del servidor
// (ELEVENLABS_API_KEY y ELEVENLABS_AGENT_ID): en Vercel, o en .env cuando se corre «npm run dev».
//
// Esta función no recibe ni guarda ningún dato de la persona.

const API = 'https://api.elevenlabs.io';
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 12;

/** Límite simple de pedidos por minuto, para cuidar los créditos. */
const recent = [];

function tooMany(now) {
  while (recent.length > 0 && now - recent[0] > WINDOW_MS) recent.shift();
  if (recent.length >= MAX_PER_WINDOW) return true;
  recent.push(now);
  return false;
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

/** Solo se atienden pedidos que vienen de la misma página. */
function sameSite(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true; // Pedido del mismo origen sin cabecera Origin.
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

/**
 * @param {Request} request
 * @param {{ ELEVENLABS_API_KEY?: string, ELEVENLABS_AGENT_ID?: string }} [env]
 */
export async function handlePermission(request, env = process.env) {
  if (request.method !== 'GET') return json(405, { error: 'metodo-no-permitido' });
  if (!sameSite(request)) return json(403, { error: 'origen-no-permitido' });

  const key = env.ELEVENLABS_API_KEY?.trim();
  const agentId = env.ELEVENLABS_AGENT_ID?.trim();
  if (!key || !agentId) return json(503, { error: 'sin-configurar' });
  if (tooMany(Date.now())) return json(429, { error: 'demasiados-pedidos' });

  // «websocket» es el respaldo si la red no deja pasar la conexión principal (WebRTC).
  const websocket = new URL(request.url).searchParams.get('modo') === 'websocket';
  const path = websocket ? '/v1/convai/conversation/get-signed-url' : '/v1/convai/conversation/token';

  try {
    const response = await fetch(`${API}${path}?agent_id=${encodeURIComponent(agentId)}`, {
      headers: { 'xi-api-key': key },
    });
    if (!response.ok) return json(502, { error: 'proveedor-no-disponible' });
    const body = await response.json();
    if (websocket && typeof body.signed_url === 'string') return json(200, { signedUrl: body.signed_url });
    if (!websocket && typeof body.token === 'string') return json(200, { token: body.token });
    return json(502, { error: 'respuesta-inesperada' });
  } catch {
    return json(502, { error: 'proveedor-no-disponible' });
  }
}

export function GET(request) {
  return handlePermission(request);
}
