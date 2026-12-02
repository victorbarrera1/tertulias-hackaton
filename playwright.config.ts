import { defineConfig } from '@playwright/test'

// Pruebas de punta a punta, en una pantalla de celular de 360 px de ancho.
//
//   npm run test:e2e
//     Compila la app y la prueba en este computador.
//
//   E2E_BASE_URL=https://su-sitio.vercel.app npm run test:e2e
//     Prueba un sitio ya publicado, sin compilar nada aquí.
const publishedUrl = process.env.E2E_BASE_URL?.trim() || null

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: publishedUrl ?? 'http://localhost:4173',
    viewport: { width: 360, height: 740 },
    locale: 'es-CL',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer: publishedUrl
    ? undefined
    : {
        command: 'npm run build && npx vite preview --port 4173 --strictPort',
        url: 'http://localhost:4173',
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
})
