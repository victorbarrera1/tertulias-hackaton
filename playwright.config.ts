import { defineConfig } from '@playwright/test'

// Pruebas de punta a punta. Corren contra la app compilada (npm run build),
// en una pantalla de celular de 360 px de ancho.
// Uso: npm run test:e2e
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 360, height: 740 },
    locale: 'es-CL',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
