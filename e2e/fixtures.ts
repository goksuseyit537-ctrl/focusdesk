import { chromium, test as browserTest, type Page } from '@playwright/test'
import { execFileSync, spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'

/** Pfad zum Windows-Programm. Ist er gesetzt, laufen dieselben Tests darin statt im Browser. */
export const PROGRAM = process.env.FOCUSDESK_EXE ?? ''
export const isProgram = PROGRAM !== ''
export const home = isProgram ? 'http://tauri.localhost/' : './'

const PORT = 9333

export const powershell = (script: string) =>
  execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8' }).trim()

export interface Program {
  page: Page
  pid: number
  exited: Promise<number | null>
  quit: () => Promise<void>
}

/**
 * Datenordner und Anschluss für den Test. Bei GitHub läuft alles als Administrator, und dann liest
 * WebView2 keine Umgebungsvariablen, sondern nur die Richtlinien in der Registry.
 */
function webviewSettings(dataDir: string) {
  const browserArguments = `--remote-debugging-port=${PORT}`
  if (!process.env.CI) return { WEBVIEW2_USER_DATA_FOLDER: dataDir, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: browserArguments }

  const policy = (name: string, value: string) => {
    const key = `HKLM\\Software\\Policies\\Microsoft\\Edge\\WebView2\\${name}`
    execFileSync('reg', ['add', key, '/v', basename(PROGRAM), '/d', value, '/f'], { stdio: 'ignore' })
  }
  policy('UserDataFolder', dataDir)
  policy('AdditionalBrowserArguments', browserArguments)
  return {}
}

/** Startet das Programm mit eigenem Datenordner und verbindet sich mit der Oberfläche darin. */
export async function openProgram(dataDir: string): Promise<Program> {
  const child = spawn(PROGRAM, { env: { ...process.env, ...webviewSettings(dataDir) } })
  const exited = new Promise<number | null>((resolve) => child.once('exit', resolve))
  const browser = await connect(Date.now() + 30_000)
  const context = browser.contexts()[0]!
  const page = context.pages()[0] ?? (await context.waitForEvent('page'))
  await page.waitForURL(home)
  return {
    page,
    pid: child.pid!,
    exited,
    async quit() {
      await browser.close()
      if (child.exitCode === null) execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
      await exited
    },
  }
}

async function connect(deadline: number) {
  for (;;) {
    try {
      return await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`)
    } catch (error) {
      if (Date.now() > deadline) throw error
      await new Promise((resolve) => setTimeout(resolve, 200))
    }
  }
}

const programTest = browserTest.extend<{ dataDir: string; program: Program }>({
  // eslint-disable-next-line no-empty-pattern
  dataDir: async ({}, provide) => {
    const dir = mkdtempSync(join(tmpdir(), 'focusdesk-'))
    await provide(dir)
    // Die Prozesse von WebView2 geben ihre Dateien erst kurz nach dem Ende frei.
    rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 })
  },
  program: async ({ dataDir }, provide) => {
    const program = await openProgram(dataDir)
    await provide(program)
    await program.quit()
  },
})

export { programTest }

export const test = isProgram
  ? programTest.extend({ page: async ({ program }, provide) => provide(program.page) })
  : browserTest
