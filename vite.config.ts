import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// GitHub Pages liefert die Seite unter https://<name>.github.io/focusdesk/ aus.
// Heißt das Repository anders, reicht es, BASE_PATH beim Build zu setzen.
export default defineConfig({
  base: process.env.BASE_PATH ?? '/focusdesk/',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
  },
})
