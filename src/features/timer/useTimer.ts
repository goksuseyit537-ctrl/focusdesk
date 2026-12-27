import { useMemo } from 'react'
import { prepareAudio } from '../../lib/audio'
import { useMinute, useTicking } from '../../lib/clock'
import { createId } from '../../lib/id'
import { useAppData, useStore } from '../../state/context'
import type { TimerMode } from '../../state/types'
import { formatRemaining, remainingMs } from './modes'

export function useTimer() {
  const { timer } = useAppData()
  const running = timer.status === 'running'
  // In vollen Sekunden, damit die Seite einmal pro Sekunde neu zeichnet und nicht bei jedem Takt.
  const left = useTicking(running, () => Math.ceil(remainingMs(timer, Date.now()) / 1000)) * 1000
  const minute = useMinute()
  return {
    timer,
    running,
    text: formatRemaining(left),
    progress: 1 - left / timer.durationMs,
    /** Uhrzeit, zu der die Runde endet, wenn sie jetzt läuft oder gleich gestartet wird. */
    endsAt: timer.endsAt ?? minute + left,
  }
}

export function useTimerActions() {
  const store = useStore()
  return useMemo(
    () => ({
      toggle() {
        if (store.getData().timer.status === 'running') {
          store.dispatch({ type: 'timer/pause', now: Date.now() })
          return
        }
        prepareAudio()
        store.dispatch({ type: 'timer/start', now: Date.now(), sessionId: createId() })
      },
      /** Aufgabe wählen und sofort loslegen. */
      focusOn(taskId: string) {
        prepareAudio()
        store.dispatch({ type: 'timer/focus', taskId, now: Date.now(), sessionId: createId() })
      },
      reset: () => store.dispatch({ type: 'timer/reset' }),
      skip: () => store.dispatch({ type: 'timer/skip' }),
      setMode: (mode: TimerMode) => store.dispatch({ type: 'timer/mode', mode }),
    }),
    [store],
  )
}
