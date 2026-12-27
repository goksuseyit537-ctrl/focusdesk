import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { announce, paintTitleBar, showProgress } from './lib/program'
import { StoreContext } from './state/context'
import { createStore } from './state/store'

vi.mock('./lib/program', async (original) => ({
  ...(await original<typeof import('./lib/program')>()),
  isProgram: true,
  announce: vi.fn(),
  paintTitleBar: vi.fn(),
  showProgress: vi.fn(),
}))

const pass = (minutes: number) => act(() => vi.advanceTimersByTimeAsync(minutes * 60_000 + 1000))
const button = (name: string) =>
  within(screen.getByRole('region', { name: 'Fokus-Timer' })).getByRole('button', { name })

function setup() {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  render(
    <StoreContext value={createStore(localStorage)}>
      <App />
    </StoreContext>,
  )
  return user
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date(2026, 4, 12, 9))
})
afterEach(() => vi.useRealTimers())

describe('Windows-Programm', () => {
  it('meldet das Ende einer Runde an Windows', async () => {
    const user = setup()
    await user.click(button('Start'))
    await pass(24)
    expect(announce).not.toHaveBeenCalled()
    await pass(1)
    expect(announce).toHaveBeenCalledExactlyOnceWith('Fokusrunde geschafft. Zeit für eine Pause.')
  })

  it('zeigt den Fortschritt der Runde in der Taskleiste', async () => {
    const user = setup()
    expect(showProgress).toHaveBeenLastCalledWith(null, false)
    await user.click(button('Start'))
    await pass(5)
    expect(showProgress).toHaveBeenLastCalledWith(20, false)
    await user.click(button('Pause'))
    expect(showProgress).toHaveBeenLastCalledWith(20, true)
    await user.click(button('Zurücksetzen'))
    expect(showProgress).toHaveBeenLastCalledWith(null, false)
  })

  it('sagt, ob die Sicherung gespeichert ist', async () => {
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Einstellungen' }))
    act(() => void window.dispatchEvent(new CustomEvent('download', { detail: false })))
    expect(screen.getByText('Die Sicherung ließ sich nicht speichern.')).toBeInTheDocument()
    act(() => void window.dispatchEvent(new CustomEvent('download', { detail: true })))
    expect(screen.getByText('Die Sicherung liegt im Ordner Downloads.')).toBeInTheDocument()
  })

  it('spricht vom Computer statt vom Browser und bietet sich nicht selbst zum Laden an', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')
    const user = setup()
    await user.click(screen.getByRole('button', { name: 'Einstellungen' }))
    expect(document.body).toHaveTextContent('Deine Daten bleiben auf diesem Computer.')
    expect(document.body).toHaveTextContent('Alles liegt nur auf diesem Computer.')
    expect(document.body).toHaveTextContent('F11: Vollbild')
    expect(document.body).not.toHaveTextContent(/Browser|Tab /)
    expect(screen.queryByRole('link', { name: 'Als Windows-Programm laden' })).not.toBeInTheDocument()
  })

  it('gibt Farbschema und Himmel an die Titelleiste weiter', async () => {
    document.documentElement.style.setProperty('--sky-1', '#a7cfe2')
    const user = setup()
    expect(paintTitleBar).toHaveBeenLastCalledWith(null, '#a7cfe2')
    await user.click(screen.getByRole('button', { name: 'Dunkles Design' }))
    expect(paintTitleBar).toHaveBeenLastCalledWith('dark', '#a7cfe2')
    document.documentElement.style.removeProperty('--sky-1')
  })
})
