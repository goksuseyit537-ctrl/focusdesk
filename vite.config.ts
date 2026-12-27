import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { offline, preloadFont } from './pwa/plugin.ts'

// GitHub Pages liefert die Seite unter https://<name>.github.io/focusdesk/ aus.
// Heißt das Repository anders, reicht es, BASE_PATH beim Build zu setzen.
// `--mode windows` baut die Oberfläche für das Windows-Programm in src-tauri.
export default defineConfig(({ mode }) => ({
  base: mode === 'windows' ? '/' : (process.env.BASE_PATH ?? '/focusdesk/'),
  build: { outDir: mode === 'windows' ? 'dist-windows' : 'dist' },
  plugins: [react(), preloadFont('mona-sans-latin-wdth'), mode !== 'windows' && offline()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
    // Manche Tests spielen ganze Fokusrunden durch, auf langsamen Rechnern dauert das.
    testTimeout: 20_000,
  },
}))
