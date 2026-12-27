import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { StoreContext } from './state/context'
import { createStore } from './state/store'

// Ein Dienstag.
const start = new Date(2026, 4, 12, 9)
const MINUTE = 60_000

function setup() {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  const store = createStore(localStorage)
  const view = render(
    <StoreContext value={store}>
      <App />
    </StoreContext>,
  )
  return { user, store, ...view }
}

type User = ReturnType<typeof userEvent.setup>

const newTask = () => within(screen.getByRole('form', { name: 'Neue Aufgabe' }))
const addTask = async (user: User, title: string, priority = 'Mittel') => {
  await user.type(newTask().getByLabelText('Aufgabe'), title)
  await user.click(newTask().getByRole('radio', { name: priority }))
  await user.click(newTask().getByRole('button', { name: 'Hinzufügen' }))
}
const top = () => within(screen.getByRole('region', { name: 'Die drei wichtigsten' }))
const topTitles = () =>
  top()
    .getAllByRole('checkbox')
    .map((box) => box.closest('label')?.textContent)
const timer = () => within(screen.getByRole('region', { name: 'Fokus-Timer' }))
const pass = (minutes: number) => act(() => vi.advanceTimersByTimeAsync(minutes * MINUTE + 1000))

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(start)
})
afterEach(() => vi.useRealTimers())

describe('FocusDesk', () => {
  it('begrüßt mit Tageszeit und Datum und wählt den passenden Himmel', () => {
    setup()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Guten MorgenDienstag, 12. Mai')
    expect(document.documentElement.dataset.mood).toBe('morning')
  })

  it('hebt die drei wichtigsten hervor und rückt nach', async () => {
    const { user } = setup()
    await addTask(user, 'Ablage', 'Niedrig')
    await addTask(user, 'Bericht', 'Hoch')
    await addTask(user, 'Mails')
    await addTask(user, 'Vertrag', 'Hoch')
    expect(topTitles()).toEqual(['Bericht', 'Vertrag', 'Mails'])

    await user.click(top().getByRole('checkbox', { name: 'Bericht' }))
    expect(topTitles()).toEqual(['Vertrag', 'Mails', 'Ablage'])
    expect(screen.getByRole('radio', { name: 'Erledigt (1)' })).toBeInTheDocument()
  })

  it('liest Fälligkeit, Priorität und Runden aus dem Text, wenn man will', async () => {
    const { user, store } = setup()
    const text = 'Angebot bis Freitag !hoch 2 Runden'
    await user.type(newTask().getByLabelText('Aufgabe'), text)
    expect(newTask().getByRole('radio', { name: 'Hoch' })).toBeChecked()
    expect(newTask().getByLabelText('Fällig')).toHaveValue('2026-05-15')
    await user.keyboard('{Enter}')
    expect(store.getData().tasks[0]).toMatchObject({
      title: 'Angebot',
      priority: 'high',
      due: '2026-05-15',
      rounds: 2,
    })

    await user.type(newTask().getByLabelText('Aufgabe'), text)
    await user.click(newTask().getByRole('button', { name: 'Nur als Text nehmen' }))
    await user.click(newTask().getByRole('button', { name: 'Hinzufügen' }))
    expect(store.getData().tasks[1]).toMatchObject({ title: text, priority: 'medium', due: null, rounds: 0 })
  })

  it('bearbeitet, bricht mit Escape ab und holt Gelöschtes zurück', async () => {
    const { user } = setup()
    await addTask(user, 'Berciht')

    await user.click(screen.getByRole('button', { name: '„Berciht“ bearbeiten' }))
    let edit = within(screen.getByRole('form', { name: 'Aufgabe bearbeiten' }))
    await user.type(edit.getByLabelText('Aufgabe'), ' weg{Escape}')
    expect(top().getByText('Berciht')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '„Berciht“ bearbeiten' }))
    edit = within(screen.getByRole('form', { name: 'Aufgabe bearbeiten' }))
    await user.clear(edit.getByLabelText('Aufgabe'))
    await user.type(edit.getByLabelText('Aufgabe'), 'Bericht{Enter}')
    expect(top().getByText('Bericht')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '„Bericht“ löschen' }))
    expect(top().queryByText('Bericht')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Rückgängig' }))
    expect(top().getByText('Bericht')).toBeInTheDocument()
  })

  it('startet, pausiert, setzt zurück und zählt eine volle Runde', async () => {
    const { user } = setup()
    await user.click(timer().getByRole('button', { name: 'Start' }))
    await pass(5)
    expect(timer().getByRole('timer')).toHaveTextContent(/^(20:00|19:5\d)/)

    await user.click(timer().getByRole('button', { name: 'Pause' }))
    const stopped = timer().getByRole('timer').textContent
    await pass(1)
    expect(timer().getByRole('timer')).toHaveTextContent(stopped ?? '')

    await user.click(timer().getByRole('button', { name: 'Zurücksetzen' }))
    expect(timer().getByRole('timer')).toHaveTextContent('25:00')

    await user.click(timer().getByRole('button', { name: 'Start' }))
    await pass(25)
    expect(screen.getByRole('progressbar', { name: 'Tagesziel' })).toHaveAttribute('aria-valuenow', '25')
    expect(timer().getByRole('radio', { name: 'Pause' })).toBeChecked()
    expect(timer().getByRole('button', { name: 'Start' })).toBeInTheDocument()
    expect(screen.getByText('Fokusrunde geschafft. Zeit für eine Pause.')).toBeInTheDocument()
  })

  it('beginnt Pausen und Runden auf Wunsch von selbst', async () => {
    const { user, store } = setup()
    act(() => store.dispatch({ type: 'settings/update', patch: { autoStart: true } }))
    await user.click(timer().getByRole('button', { name: 'Start' }))
    await pass(25)
    expect(store.getData().timer).toMatchObject({ mode: 'short', status: 'running' })
    await pass(5)
    expect(store.getData().timer).toMatchObject({ mode: 'focus', status: 'running', round: 1 })
  })

  it('startet den Timer direkt an einer Aufgabe und zählt ihre Runden', async () => {
    const { user } = setup()
    await user.type(newTask().getByLabelText('Aufgabe'), 'Bericht 2 Runden{Enter}')
    await user.click(top().getByRole('button', { name: 'Fokus starten: Bericht' }))
    expect(top().getByRole('button', { name: 'Läuft: Bericht' })).toBeDisabled()
    expect(timer().getByLabelText('Aufgabe')).toHaveDisplayValue('Bericht')
    await pass(25)
    expect(top().getByText('1 von 2 Runden')).toBeInTheDocument()
  })

  it('speichert Notizen beim Tippen und trennt sie nach Tagen', async () => {
    const { user, unmount } = setup()
    await user.type(screen.getByRole('textbox', { name: /Notizen für Dienstag/ }), 'Idee')
    await user.click(screen.getByRole('button', { name: /^Montag, 11/ }))
    expect(screen.getByRole('textbox', { name: /Notizen für Montag/ })).toHaveValue('')
    await user.click(screen.getByRole('button', { name: 'Frühere Woche' }))
    expect(screen.getByRole('textbox', { name: /Notizen für Dienstag, 5/ })).toHaveValue('')
    unmount()

    setup()
    expect(screen.getByRole('textbox', { name: /Notizen für Dienstag/ })).toHaveValue('Idee')
    expect(screen.getByRole('button', { name: /^Dienstag, 12.*mit Notiz/ })).toBeInTheDocument()
  })

  it('merkt sich Name, Design, Himmel und Zeiten', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Wie heißt du?' }))
    const dialog = within(screen.getByRole('dialog', { name: 'Einstellungen' }))
    await user.type(dialog.getByLabelText('Dein Name'), 'Ada')
    await user.click(dialog.getByRole('radio', { name: 'Dunkel' }))
    await user.click(dialog.getByRole('radio', { name: 'Abend' }))
    await user.clear(dialog.getByLabelText('Fokusrunde'))
    await user.type(dialog.getByLabelText('Fokusrunde'), '50')
    await user.click(dialog.getByRole('button', { name: 'Schließen' }))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Guten Morgen, Ada')
    expect(document.documentElement.dataset).toMatchObject({ theme: 'dark', mood: 'evening' })
    expect(screen.getByRole('timer')).toHaveTextContent('50:00')
  })

  it('lädt eine Sicherung und lehnt fremde Dateien ab', async () => {
    const { user, store } = setup()
    await addTask(user, 'Bleibt')
    const backup = JSON.stringify({ ...store.getData(), notes: { '2026-05-12': 'Aus der Sicherung' } })
    await user.click(screen.getByRole('button', { name: 'Einstellungen' }))
    const file = screen.getByLabelText('Sicherungsdatei')

    await user.upload(file, new File(['{"a":1}'], 'fremd.json', { type: 'application/json' }))
    expect(await screen.findByText(/keine Sicherung aus FocusDesk/)).toBeInTheDocument()
    expect(store.getData().tasks).toHaveLength(1)

    await user.upload(file, new File([backup], 'focusdesk.json', { type: 'application/json' }))
    expect(await screen.findByText('Sicherung geladen')).toBeInTheDocument()
    expect(store.getData().notes['2026-05-12']).toBe('Aus der Sicherung')
  })

  it('findet Aufgaben über die Suche und legt neue an', async () => {
    const { user, store } = setup()
    await addTask(user, 'Steuer machen')
    const search = () => screen.getByRole('combobox', { name: 'Aufgabe oder Befehl suchen' })
    await user.keyboard('{Control>}k{/Control}')
    await user.type(search(), 'steuer{Enter}')
    expect(store.getData().timer).toMatchObject({ status: 'running', taskId: store.getData().tasks[0]?.id })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Suchen/ }))
    await user.type(search(), 'Kuchen backen morgen')
    await user.click(screen.getByRole('option', { name: 'Aufgabe anlegen: Kuchen backen' }))
    expect(store.getData().tasks.at(-1)).toMatchObject({ title: 'Kuchen backen', due: '2026-05-13' })
  })

  it('hört auf Tastenkürzel, aber nicht beim Tippen und nur, wenn sie an sind', async () => {
    const { user, store } = setup()
    await user.keyboard(' ')
    expect(store.getData().timer.status).toBe('running')
    await user.keyboard('n')
    expect(newTask().getByLabelText('Aufgabe')).toHaveFocus()
    await user.keyboard('fad ')
    expect(newTask().getByLabelText('Aufgabe')).toHaveValue('fad ')
    expect(store.getData().timer.status).toBe('running')

    act(() => (document.activeElement as HTMLElement).blur())
    await user.keyboard('f')
    expect(screen.getByRole('dialog', { name: 'Fokusansicht' })).toBeInTheDocument()
    await user.keyboard('f')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    act(() => store.dispatch({ type: 'settings/update', patch: { shortcuts: false } }))
    await user.keyboard(' ')
    expect(store.getData().timer.status).toBe('running')
  })

  it('bietet das Windows-Programm nur unter Windows an', () => {
    const { unmount } = setup()
    expect(screen.queryByRole('link', { name: 'Als Windows-Programm laden' })).not.toBeInTheDocument()
    unmount()
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')
    setup()
    expect(screen.getByRole('link', { name: 'Als Windows-Programm laden' })).toHaveAttribute(
      'href',
      'https://github.com/goksuseyit537-ctrl/focusdesk/releases/latest/download/FocusDesk-Setup.exe',
    )
  })
})
