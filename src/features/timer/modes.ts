import type { TimerMode, TimerState } from '../../state/types'

export const MODE_LABEL: Record<TimerMode, string> = {
  focus: 'Fokus',
  short: 'Kurze Pause',
  long: 'Lange Pause',
}

export const MODES: ReadonlyArray<{ value: TimerMode; label: string }> = [
  { value: 'focus', label: 'Fokus' },
  { value: 'short', label: 'Pause' },
  { value: 'long', label: 'Lange Pause' },
]

export function remainingMs(timer: TimerState, now: number): number {
  const left = timer.status === 'running' && timer.endsAt !== null ? timer.endsAt - now : timer.remainingMs
  return Math.min(timer.durationMs, Math.max(0, left))
}

/** Aufgerundet: Direkt nach dem Start steht noch die volle Zeit da, bei 00:00 ist wirklich Schluss. */
export function formatRemaining(ms: number): string {
  const seconds = Math.ceil(ms / 1000)
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}
