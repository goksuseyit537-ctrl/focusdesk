import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

async function addTask(page: Page, title: string, priority = 'Mittel') {
  const form = page.getByRole('form', { name: 'Neue Aufgabe' })
  await form.getByLabel('Aufgabe').fill(title)
  await form.getByRole('radio', { name: priority }).check()
  await form.getByRole('button', { name: 'Hinzufügen' }).click()
}

const top = (page: Page) => page.getByRole('region', { name: 'Die drei wichtigsten' })

test.beforeEach(async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(String(error)))
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()))
  page.on('response', (response) => response.status() >= 400 && problems.push(`${response.status()} ${response.url()}`))
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Guten')
  expect(problems).toEqual([])
})

test('Aufgaben, Notizen und Design überstehen das Neuladen', async ({ page }) => {
  await addTask(page, 'Ablage', 'Niedrig')
  await addTask(page, 'Bericht', 'Hoch')
  await expect(top(page).getByRole('checkbox').first()).toHaveAccessibleName(/Bericht/)
  await top(page).getByRole('checkbox', { name: /Bericht/ }).click()
  await page.getByRole('textbox', { name: /Notizen für/ }).fill('Idee für morgen')
  await page.getByRole('button', { name: 'Dunkles Design' }).click()

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(top(page).getByText('Ablage')).toBeVisible()
  await expect(top(page).getByText('Bericht')).toBeHidden()
  await expect(page.getByRole('textbox', { name: /Notizen für/ })).toHaveValue('Idee für morgen')
  await expect(page.getByRole('definition').filter({ hasText: '1 Aufgabe' })).toBeVisible()
})

test('Aufgaben lassen sich bearbeiten, anheften, löschen und zurückholen', async ({ page }) => {
  for (const title of ['Eins', 'Zwei', 'Drei']) await addTask(page, title, 'Hoch')
  await addTask(page, 'Vier', 'Niedrig')
  await expect(top(page).getByText('Vier')).toBeHidden()

  await page.getByRole('button', { name: '„Vier“ oben anheften' }).click()
  await expect(top(page).getByRole('checkbox').first()).toHaveAccessibleName(/Vier/)

  await page.getByRole('button', { name: '„Vier“ bearbeiten' }).click()
  const edit = page.getByRole('form', { name: 'Aufgabe bearbeiten' })
  await edit.getByLabel('Aufgabe').fill('Vier neu')
  await edit.getByRole('button', { name: 'Speichern' }).click()

  await page.getByRole('button', { name: '„Vier neu“ löschen' }).click()
  await expect(page.getByRole('checkbox', { name: /Vier neu/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Rückgängig' }).click()
  await expect(page.getByRole('checkbox', { name: /Vier neu/ })).toBeVisible()
})

test('eine Fokusrunde läuft über das Neuladen hinweg und wird gezählt', async ({ page }) => {
  await page.clock.install()
  await page.reload()
  const timer = page.getByRole('region', { name: 'Fokus-Timer' })
  await timer.getByRole('button', { name: 'Start' }).click()
  await page.clock.runFor('10:00')
  await expect(timer.getByRole('timer')).toHaveText(/^(15:00|14:5\d) verbleiben$/)

  await page.reload()
  await expect(timer.getByRole('button', { name: 'Pause', exact: true })).toBeVisible()
  await expect(timer.getByRole('timer')).toHaveText(/^14:\d\d|15:00/)

  await page.clock.runFor('15:02')
  await expect(page.getByText('Fokusrunde geschafft. Zeit für eine Pause.')).toBeVisible()
  await expect(page.getByRole('progressbar', { name: 'Tagesziel' })).toHaveAttribute('aria-valuenow', '25')
})

test('eine Sicherung lässt sich speichern, löschen und wieder laden', async ({ page }) => {
  await addTask(page, 'Wichtig bleibt')
  await page.getByRole('button', { name: 'Einstellungen' }).click()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Sicherung speichern' }).click()
  const backup = await (await downloading).path()

  await page.getByRole('button', { name: 'Alles löschen' }).click()
  await page.getByRole('button', { name: 'Ja, alles löschen' }).click()
  await expect(page.getByText('Wichtig bleibt')).toHaveCount(0)

  await page.getByRole('button', { name: 'Einstellungen' }).click()
  await page.getByLabel('Sicherungsdatei').setInputFiles(backup)
  await expect(top(page).getByText('Wichtig bleibt')).toBeVisible()
  await page.getByRole('button', { name: 'Rückgängig' }).click()
  await expect(page.getByText('Wichtig bleibt')).toHaveCount(0)
})

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`nichts ragt bei ${width} Pixeln über den Rand`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await addTask(page, 'Eine Aufgabe mit einem sehr langen Titel und einemsehrlangenwortohneleerzeichen'.repeat(2), 'Hoch')
    await page.getByRole('button', { name: 'Start' }).click()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBe(0)
  })
}

for (const scheme of ['light', 'dark'] as const) {
  test(`keine Hürden bei der Bedienung, ${scheme === 'light' ? 'hell' : 'dunkel'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await addTask(page, 'Bericht', 'Hoch')
    await addTask(page, 'Ablage', 'Niedrig')
    await top(page).getByRole('checkbox', { name: /Ablage/ }).click()
    await page.getByRole('radio', { name: 'Erledigt (1)' }).check()
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

    await page.getByRole('button', { name: 'Einstellungen' }).click()
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })
}
