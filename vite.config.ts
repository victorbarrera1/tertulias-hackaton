import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/**
 * En desarrollo («npm run dev» y «vite preview»), atiende /api/permiso-voz con la misma
 * función que usa Vercel. Las claves se leen de .env y se quedan en este proceso de Node:
 * nunca se escriben en el código que va al navegador.
 */
function localApi(env: Record<string, string>): Plugin {
  const handle = async (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => {
    try {
      const headers = new Headers()
      for (const [name, value] of Object.entries(req.headers)) {
        if (typeof value === 'string') headers.set(name, value)
      }
      // Connect guarda la dirección completa en originalUrl; req.url viene sin el prefijo.
      const fullPath = (req as { originalUrl?: string }).originalUrl ?? req.url ?? '/'
      const chunks: Buffer[] = []
      if (req.method === 'POST') for await (const chunk of req) chunks.push(chunk as Buffer)
      const request = new Request(`http://${req.headers.host ?? 'localhost'}${fullPath}`, {
        method: req.method,
        headers,
        body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
      })
      const response: Response = fullPath.startsWith('/api/pagar')
        ? await (await import('./api/pagar.js')).handlePay(request, env)
        : await (await import('./api/permiso-voz.js')).handlePermission(request, env)
      res.statusCode = response.status
      response.headers.forEach((value, name) => res.setHeader(name, value))
      res.end(await response.text())
    } catch {
      res.statusCode = 500
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify({ error: 'error-local' }))
    }
  }
  return {
    name: 'api-local',
    configureServer(server) {
      server.middlewares.use('/api/permiso-voz', (req, res) => void handle(req, res))
      server.middlewares.use('/api/pagar', (req, res) => void handle(req, res))
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/permiso-voz', (req, res) => void handle(req, res))
      server.middlewares.use('/api/pagar', (req, res) => void handle(req, res))
    },
  }
}

// Nada con prefijo VITE_ llega al navegador: las claves no llevan ese prefijo.
export default defineConfig(({ mode }) => {
  // El tercer argumento '' lee todas las variables de .env, solo para este proceso de Node.
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [
      react(),
      localApi({
        ELEVENLABS_API_KEY: env.ELEVENLABS_API_KEY ?? '',
        ELEVENLABS_AGENT_ID: env.ELEVENLABS_AGENT_ID ?? '',
        AGENTE_SOLANA_CLAVE: env.AGENTE_SOLANA_CLAVE ?? '',
        SOLANA_RPC_URL: env.SOLANA_RPC_URL ?? '',
        PAGO_DEVNET: env.PAGO_DEVNET ?? '',
      }),
    ],
    build: {
      // La asistente de voz va en un archivo aparte, que se carga solo si la persona la usa.
      // Ese archivo trae la librería de audio en tiempo real y pesa cerca de 650 kB.
      chunkSizeWarningLimit: 700,
    },
    test: {
      include: ['tests/**/*.test.ts'],
      environment: 'node',
    },
  }
})
