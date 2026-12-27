import { expect } from '@playwright/test'
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { PROGRAM, home, openProgram, powershell, programTest as test } from './fixtures'

// Was nur das Windows-Programm kann. Alles andere prüft focusdesk.spec.ts auch hier.

const APP_ID = 'io.github.goksuseyit537-ctrl.focusdesk'

test.beforeEach(async ({ program }) => {
  await expect(program.page.getByRole('heading', { level: 1 })).toContainText('Guten')
})

test('die Restzeit steht im Titel des Fensters', async ({ program }) => {
  const title = () => powershell(`(Get-Process -Id ${program.pid}).MainWindowTitle`)
  expect(title()).toBe('FocusDesk')
  await program.page.getByRole('region', { name: 'Fokus-Timer' }).getByRole('button', { name: 'Start' }).click()
  await expect.poll(title).toMatch(/^2[45]:\d\d Fokus · FocusDesk$/)
})

test('ein zweiter Start öffnet kein zweites Fenster', async ({ program }) => {
  const second = spawn(PROGRAM)
  expect(await new Promise((resolve) => second.once('exit', resolve))).toBe(0)
  expect(powershell("(Get-Process FocusDesk).Id -join ','")).toBe(String(program.pid))
})

test('Aufgaben sind nach dem Schließen und Öffnen noch da', async ({ dataDir, program }) => {
  await program.page.getByLabel('Aufgabe', { exact: true }).fill('Morgen weitermachen')
  await program.page.keyboard.press('Enter')
  await expect(program.page.getByRole('checkbox', { name: 'Morgen weitermachen' })).toBeVisible()
  powershell(`(Get-Process -Id ${program.pid}).CloseMainWindow()`)
  expect(await program.exited).toBe(0)

  const again = await openProgram(dataDir)
  await expect(again.page.getByRole('checkbox', { name: 'Morgen weitermachen' })).toBeVisible()
  await again.quit()
})

test('die Sicherung landet im Ordner Downloads', async ({ program }) => {
  await program.page.getByLabel('Aufgabe', { exact: true }).fill('In der Sicherung')
  await program.page.keyboard.press('Enter')
  const today = await program.page.evaluate(() => new Date().toLocaleDateString('sv'))
  const file = join(homedir(), 'Downloads', `focusdesk-${today}.json`)
  rmSync(file, { force: true })
  // Playwright leitet Downloads sonst in einen eigenen Ordner um.
  const session = await program.page.context().browser()!.newBrowserCDPSession()
  await session.send('Browser.setDownloadBehavior', { behavior: 'default' })
  await program.page.getByRole('button', { name: 'Einstellungen' }).click()
  await program.page.getByRole('button', { name: 'Sicherung speichern' }).click()
  await expect.poll(() => existsSync(file)).toBe(true)
  expect(readFileSync(file, 'utf8')).toContain('In der Sicherung')
})

test('fremde Seiten öffnen sich nicht im Fenster', async ({ program }) => {
  await program.page.getByRole('link', { name: 'Quelltext auf GitHub' }).click()
  await program.page.waitForTimeout(1000)
  expect(program.page.url()).toBe(home)
  await expect(program.page.getByRole('heading', { level: 1 })).toContainText('Guten')
})

test('das Ende einer Runde meldet Windows, wenn FocusDesk nicht vorne ist', async ({ program }) => {
  const { page } = program
  await page.getByRole('region', { name: 'Fokus-Timer' }).getByRole('button', { name: 'Start' }).click()
  await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('focusdesk:v1')!)
    data.timer.endsAt = Date.now() + 8000
    localStorage.setItem('focusdesk:v1', JSON.stringify(data))
  })
  await page.reload()
  const minimize = "Add-Type -Name W -Namespace N -MemberDefinition '[DllImport(\"user32.dll\")] public static extern bool ShowWindow(IntPtr h, int c);'"
  powershell(`${minimize}; [N.W]::ShowWindow((Get-Process -Id ${program.pid}).MainWindowHandle, 6)`)
  // Solange Playwright verbunden ist, gilt das Fenster immer als aktiv.
  await page.context().browser()!.close()
  const toasts = () =>
    powershell(
      `[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
       [Windows.UI.Notifications.ToastNotificationManager]::History.GetHistory('${APP_ID}') | ForEach-Object { $_.Content.GetXml() }`,
    )
  await expect.poll(toasts, { timeout: 20_000 }).toContain('Fokusrunde geschafft. Zeit für eine Pause.')
})
