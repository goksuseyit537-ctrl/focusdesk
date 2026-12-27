import type { AppData, Settings, TimerMode, TimerState } from './types'

export const ROUNDS_PER_CYCLE = 4
export const MAX_TITLE_LENGTH = 200
export const MAX_PLANNED_ROUNDS = 8

export const DEFAULT_SETTINGS: Settings = {
  name: '',
  theme: 'system',
  taskSort: 'priority',
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  dailyGoalMinutes: 100,
  sound: true,
  sky: 'auto',
  autoStart: false,
  shortcuts: true,
  ambient: 'off',
  ambientVolume: 50,
}

/** Erlaubte Bereiche in Minuten, für die Eingabefelder und beim Laden gespeicherter Daten. */
export const MINUTE_LIMITS = {
  focusMinutes: [1, 120],
  shortBreakMinutes: [1, 60],
  longBreakMinutes: [1, 90],
  dailyGoalMinutes: [5, 720],
} as const

export function modeDurationMs(mode: TimerMode, settings: Settings): number {
  const minutes = {
    focus: settings.focusMinutes,
    short: settings.shortBreakMinutes,
    long: settings.longBreakMinutes,
  }[mode]
  return minutes * 60_000
}

export function idleTimer(mode: TimerMode, settings: Settings, round = 0, taskId: string | null = null): TimerState {
  const durationMs = modeDurationMs(mode, settings)
  return { mode, status: 'idle', durationMs, remainingMs: durationMs, endsAt: null, sessionId: null, taskId, round }
}

export function emptyData(): AppData {
  const settings = { ...DEFAULT_SETTINGS }
  return {
    version: 1,
    tasks: [],
    completions: [],
    sessions: [],
    notes: {},
    timer: idleTimer('focus', settings),
    settings,
  }
}
