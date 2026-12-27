import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { StoreContext } from './state/context'
import { createStore } from './state/store'

const start = new Date(2026, 4, 12, 9)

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

const addTask = async (user: ReturnType<typeof userEvent.setup>, title: string, priority = 'Mittel') => {
  const form = within(screen.getByRole('form', { name: 'Neue Aufgabe' }))
  await user.type(form.getByLabelText('Aufgabe'), title)
  await user.click(form.getByRole('radio', { name: priority }))
  await user.click(form.getByRole('button', { name: 'Hinzufügen' }))
}
const top = () => within(screen.getByRole('region', { name: 'Die drei wichtigsten' }))
const topTitles = () =>
  top()
    .getAllByRole('checkbox')
    .map((box) => box.closest('label')?.querySelector('span > span')?.textContent)

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(start)
})
afterEach(() => vi.useRealTimers())

describe('FocusDesk', () => {
  it('begrüßt mit Tageszeit und Datum', () => {
    setup()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Guten MorgenDienstag, 12. Mai')
  })

  it('hebt die drei wichtigsten hervor und rückt nach', async () => {
    const { user } = setup()
    await addTask(user, 'Ablage', 'Niedrig')
    await addTask(user, 'Bericht', 'Hoch')
    await addTask(user, 'Mails')
    await addTask(user, 'Vertrag', 'Hoch')
    expect(topTitles()).toEqual(['Bericht', 'Vertrag', 'Mails'])

    await user.click(top().getByRole('checkbox', { name: /Bericht/ }))
    expect(topTitles()).toEqual(['Vertrag', 'Mails', 'Ablage'])
    expect(screen.getByText('1 Aufgabe')).toBeInTheDocument()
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
    const timer = within(screen.getByRole('region', { name: 'Fokus-Timer' }))

    await user.click(timer.getByRole('button', { name: 'Start' }))
    await act(() => vi.advanceTimersByTimeAsync(5 * 60_000))
    expect(timer.getByRole('timer')).toHaveTextContent(/^(20:00|19:59)/)

    await user.click(timer.getByRole('button', { name: 'Pause' }))
    const stopped = timer.getByRole('timer').textContent
    await act(() => vi.advanceTimersByTimeAsync(60_000))
    expect(timer.getByRole('timer')).toHaveTextContent(stopped ?? '')

    await user.click(timer.getByRole('button', { name: 'Zurücksetzen' }))
    expect(timer.getByRole('timer')).toHaveTextContent('25:00')

    await user.click(timer.getByRole('button', { name: 'Start' }))
    await act(() => vi.advanceTimersByTimeAsync(25 * 60_000 + 1000))
    expect(screen.getByRole('progressbar', { name: 'Tagesziel' })).toHaveAttribute('aria-valuenow', '25')
    expect(timer.getByRole('radio', { name: 'Pause' })).toBeChecked()
    expect(screen.getByText('Fokusrunde geschafft. Zeit für eine Pause.')).toBeInTheDocument()
  })

  it('speichert Notizen beim Tippen und trennt sie nach Tagen', async () => {
    const { user, unmount } = setup()
    await user.type(screen.getByRole('textbox', { name: /Notizen für Dienstag/ }), 'Idee')
    await user.click(screen.getByRole('button', { name: 'Vorheriger Tag' }))
    expect(screen.getByRole('textbox', { name: /Notizen für Montag/ })).toHaveValue('')
    unmount()

    setup()
    expect(screen.getByRole('textbox', { name: /Notizen für Dienstag/ })).toHaveValue('Idee')
  })

  it('merkt sich Name, Design und Zeiten', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Einstellungen' }))
    const dialog = within(screen.getByRole('dialog', { name: 'Einstellungen' }))
    await user.type(dialog.getByLabelText('Dein Name'), 'Ada')
    await user.click(dialog.getByRole('radio', { name: 'Dunkel' }))
    await user.clear(dialog.getByLabelText('Fokusrunde'))
    await user.type(dialog.getByLabelText('Fokusrunde'), '50')
    await user.click(dialog.getByRole('button', { name: 'Schließen' }))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Guten Morgen, Ada')
    expect(document.documentElement.dataset.theme).toBe('dark')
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
})
