import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'
import { home, isProgram, test } from './fixtures'

const newTask = (page: Page) => page.getByRole('form', { name: 'Neue Aufgabe' })
const top = (page: Page) => page.getByRole('region', { name: 'Die drei wichtigsten' })
const timer = (page: Page) => page.getByRole('region', { name: 'Fokus-Timer' })

async function addTask(page: Page, title: string, priority = 'Mittel') {
  await newTask(page).getByLabel('Aufgabe', { exact: true }).fill(title)
  await newTask(page).getByRole('radio', { name: priority }).check()
  await newTask(page).getByRole('button', { name: 'Hinzufügen' }).click()
  await expect(page.getByRole('checkbox', { name: title })).toBeVisible()
}

/** Am Handy liegen Anheften, Bearbeiten und Löschen hinter „Mehr“. */
async function useTool(page: Page, title: string, tool: string) {
  await expect(page.getByRole('checkbox', { name: title, exact: true })).toBeVisible()
  const more = page.getByRole('button', { name: `Mehr zu „${title}“` })
  if (await more.isVisible()) await more.click()
  await page.getByRole('button', { name: `„${title}“ ${tool}` }).click()
}

test.beforeEach(async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(String(error)))
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()))
  page.on('response', (response) => response.status() >= 400 && problems.push(`${response.status()} ${response.url()}`))
  await page.goto(home)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Guten')
  expect(problems).toEqual([])
})

test('Aufgaben, Notizen und Design überstehen das Neuladen', async ({ page }) => {
  await addTask(page, 'Ablage', 'Niedrig')
  await addTask(page, 'Bericht', 'Hoch')
  await expect(top(page).getByRole('checkbox').first()).toHaveAccessibleName('Bericht')
  await top(page).getByRole('checkbox', { name: 'Bericht' }).click()
  await page.getByRole('textbox', { name: /Notizen für/ }).fill('Idee für morgen')
  await page.getByRole('button', { name: 'Dunkles Design' }).click()

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(top(page).getByText('Ablage')).toBeVisible()
  await expect(top(page).getByText('Bericht')).toBeHidden()
  await expect(page.getByRole('textbox', { name: /Notizen für/ })).toHaveValue('Idee für morgen')
  await expect(page.getByRole('radio', { name: 'Erledigt (1)' })).toBeVisible()
})

test('Aufgaben lassen sich bearbeiten, anheften, löschen und zurückholen', async ({ page }) => {
  for (const title of ['Eins', 'Zwei', 'Drei']) await addTask(page, title, 'Hoch')
  await addTask(page, 'Vier', 'Niedrig')
  await expect(top(page).getByText('Vier')).toBeHidden()

  await useTool(page, 'Vier', 'oben anheften')
  await expect(top(page).getByRole('checkbox').first()).toHaveAccessibleName('Vier')

  await useTool(page, 'Vier', 'bearbeiten')
  const edit = page.getByRole('form', { name: 'Aufgabe bearbeiten' })
  await edit.getByLabel('Aufgabe', { exact: true }).fill('Vier neu')
  await edit.getByRole('button', { name: 'Speichern' }).click()

  await useTool(page, 'Vier neu', 'löschen')
  await expect(page.getByRole('checkbox', { name: 'Vier neu' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Rückgängig' }).click()
  await expect(page.getByRole('checkbox', { name: 'Vier neu' })).toBeVisible()
})

test('die Schnelleingabe versteht Fälligkeit, Priorität und Runden', async ({ page }) => {
  await newTask(page).getByLabel('Aufgabe', { exact: true }).fill('Angebot schreiben morgen !hoch 2 Runden')
  await expect(newTask(page).getByRole('radio', { name: 'Hoch' })).toBeChecked()
  await page.keyboard.press('Enter')
  const card = top(page).getByRole('listitem').first()
  await expect(card).toContainText('Angebot schreiben')
  await expect(card).toContainText('Hoch')
  await expect(card).toContainText('Morgen')
  await expect(card).toContainText('0 von 2 Runden')
})

test('eine Fokusrunde läuft über das Neuladen hinweg und wird gezählt', async ({ page }) => {
  await page.clock.install()
  await page.reload()
  await timer(page).getByRole('button', { name: 'Start' }).click()
  await page.clock.runFor('10:00')
  await expect(timer(page).getByRole('timer')).toHaveText(/^(15:00|14:5\d) verbleiben$/)

  await page.reload()
  await expect(timer(page).getByRole('button', { name: 'Pause', exact: true })).toBeVisible()
  await expect(timer(page).getByRole('timer')).toHaveText(/^14:\d\d|15:00/)

  await page.clock.runFor('15:02')
  await expect(page.getByText('Fokusrunde geschafft. Zeit für eine Pause.')).toBeVisible()
  await expect(page.getByRole('progressbar', { name: 'Tagesziel' })).toHaveAttribute('aria-valuenow', '25')
})

test('die Fokusansicht zeigt dieselbe Uhr und schließt sich mit Escape', async ({ page }) => {
  await addTask(page, 'Bericht', 'Hoch')
  await top(page).getByRole('button', { name: 'Fokus starten: Bericht' }).click()
  await page.getByRole('button', { name: 'Fokusansicht öffnen' }).click()
  const view = page.getByRole('dialog', { name: 'Fokusansicht' })
  await expect(view.getByText('Bericht')).toBeVisible()
  const toggle = view.getByRole('button', { name: 'Pause', exact: true })
  await expect(toggle).toBeFocused()
  await toggle.click()
  await expect(view.getByRole('button', { name: 'Weiter' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(view).toBeHidden()
  await expect(timer(page).getByRole('button', { name: 'Weiter' })).toBeVisible()
})

test('eine Sicherung lässt sich speichern, löschen und wieder laden', async ({ page }) => {
  await addTask(page, 'Wichtig bleibt')
  await page.getByRole('button', { name: 'Einstellungen' }).click()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Sicherung speichern' }).click()
  const backup = await (await downloading).path()

  await page.getByRole('button', { name: 'Alles löschen' }).click()
  await page.getByRole('button', { name: 'Ja, alles löschen' }).click()
  await expect(page.getByRole('checkbox', { name: 'Wichtig bleibt' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Einstellungen' }).click()
  await page.getByLabel('Sicherungsdatei').setInputFiles(backup)
  await expect(top(page).getByText('Wichtig bleibt')).toBeVisible()
  await page.getByRole('button', { name: 'Rückgängig' }).click()
  await expect(page.getByRole('checkbox', { name: 'Wichtig bleibt' })).toHaveCount(0)
})

test('läuft nach dem ersten Besuch auch ohne Netz', async ({ page, context }) => {
  test.skip(isProgram, 'das Programm bringt alle Dateien mit')
  await addTask(page, 'Offline lesen')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve) => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }))
    }
  })
  await context.setOffline(true)
  await page.reload()
  await expect(top(page).getByText('Offline lesen')).toBeVisible()
  await expect(timer(page).getByRole('button', { name: 'Start', exact: true })).toBeVisible()
  // Auch die Schrift kommt aus dem Speicher.
  expect(await page.evaluate(async () => (await document.fonts.load('16px "Mona Sans Variable"', 'Guten')).length)).toBe(1)
})

for (const width of [320, 390, 768, 1024, 1240, 1440]) {
  test(`nichts ragt bei ${width} Pixeln über den Rand`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await addTask(page, 'Eine Aufgabe mit einem sehr langen Titel und einemsehrlangenwortohneleerzeichen'.repeat(2), 'Hoch')
    await timer(page).getByRole('button', { name: 'Start' }).click()
    await newTask(page).getByLabel('Aufgabe', { exact: true }).fill('Noch eine bis Freitag')
    const hidden = await page.evaluate(() => {
      const wide = document.documentElement.scrollWidth - document.documentElement.clientWidth
      const cut = [...document.querySelectorAll('button, input:not([type=radio], [type=file]), select, h1, h2')].filter((element) => {
        const box = element.getBoundingClientRect()
        return box.width > 1 && (box.left < 0 || box.right > innerWidth)
      })
      return { wide, cut: cut.map((element) => element.outerHTML.slice(0, 80)) }
    })
    expect(hidden).toEqual({ wide: 0, cut: [] })
  })
}

for (const scheme of ['light', 'dark'] as const) {
  test(`keine Hürden bei der Bedienung, ${scheme === 'light' ? 'hell' : 'dunkel'}`, async ({ page }) => {
    const check = async () => expect((await new AxeBuilder({ page }).setLegacyMode(isProgram).analyze()).violations).toEqual([])
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    for (const title of ['Bericht', 'Vertrag', 'Mails', 'Ablage']) await addTask(page, title, 'Hoch')
    await top(page).getByRole('checkbox', { name: 'Bericht' }).click()
    await check()
    await page.getByRole('radio', { name: 'Erledigt (1)' }).check()
    await page.getByRole('button', { name: 'Klang beim Fokus' }).click()
    await check()
    await page.keyboard.press('Escape')

    await page.getByRole('button', { name: 'Einstellungen' }).click()
    await check()
    await page.keyboard.press('Escape')

    await page.keyboard.press('Control+k')
    await check()
    await page.keyboard.press('Escape')

    await page.getByRole('button', { name: 'Fokusansicht öffnen' }).click()
    await check()
  })
}
