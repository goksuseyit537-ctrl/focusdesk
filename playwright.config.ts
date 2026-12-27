import { defineConfig, devices } from '@playwright/test'

// Ohne BASE_URL wird der fertige Build geprüft, mit BASE_URL die veröffentlichte Seite.
const liveUrl = process.env.BASE_URL
const localUrl = 'http://localhost:4173/focusdesk/'
// Mit FOCUSDESK_EXE läuft alles im Windows-Programm. Davon gibt es nur ein Fenster, also ein Test nach dem anderen.
const program = Boolean(process.env.FOCUSDESK_EXE)

export default defineConfig({
  testDir: './e2e',
  testIgnore: program ? [] : 'windows.spec.ts',
  fullyParallel: true,
  workers: program ? 1 : undefined,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: liveUrl ?? localUrl,
    locale: 'de-DE',
    timezoneId: 'Europe/Berlin',
    trace: 'retain-on-failure',
  },
  projects: program ? [{ name: 'windows' }] : [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'handy', use: { ...devices['Pixel 7'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'safari', use: { ...devices['Desktop Safari'] } },
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
  ],
  webServer: liveUrl || program
    ? undefined
    : { command: 'npm run preview -- --port 4173 --strictPort', url: localUrl, reuseExistingServer: !process.env.CI },
})
