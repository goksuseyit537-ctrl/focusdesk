import { useEffect } from 'react'
import { isProgram } from '../../lib/program'
import { useStore } from '../../state/context'
import { useIsDark } from '../settings/useTheme'
import { NEW_TASK_INPUT } from '../tasks/TaskForm'
import { useTimerActions } from '../timer/useTimer'

export type Overlay = 'settings' | 'commands' | 'focus'

export const SHORTCUTS: ReadonlyArray<{ keys: string; label: string }> = [
  { keys: 'Leertaste', label: 'Timer starten oder anhalten' },
  { keys: 'N', label: 'Neue Aufgabe' },
  { keys: 'F', label: 'Fokusansicht' },
  { keys: 'D', label: 'Hell oder dunkel' },
  { keys: 'Strg K', label: 'Suchen' },
  ...(isProgram ? [{ keys: 'F11', label: 'Vollbild' }] : []),
]

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable]') !== null
const isControl = (target: EventTarget | null) =>
  target instanceof HTMLElement && target.closest('button, a, summary') !== null

export function useShortcuts(overlay: Overlay | null, open: (overlay: Overlay | null) => void): void {
  const store = useStore()
  const dark = useIsDark()
  const { toggle } = useTimerActions()

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      if ((event.ctrlKey || event.metaKey) && !event.altKey && key === 'k') {
        event.preventDefault()
        open(overlay === 'commands' ? null : 'commands')
        return
      }
      if (!store.getData().settings.shortcuts) return
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || isTyping(event.target)) return
      if (overlay === 'settings' || overlay === 'commands') return

      const actions: Record<string, (() => void) | undefined> = {
        // Auf einem Knopf löst die Leertaste schon den Knopf aus.
        ' ': isControl(event.target) ? undefined : toggle,
        f: () => open(overlay === 'focus' ? null : 'focus'),
        d: () => store.dispatch({ type: 'settings/update', patch: { theme: dark ? 'light' : 'dark' } }),
        n: overlay === null ? () => document.getElementById(NEW_TASK_INPUT)?.focus() : undefined,
      }
      const action = actions[key]
      if (!action) return
      event.preventDefault()
      action()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [store, dark, toggle, overlay, open])
}
