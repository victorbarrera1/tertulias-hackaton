import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Sin backend y sin claves: nada con prefijo VITE_ llega al navegador.
export default defineConfig({
  plugins: [react()],
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
})
