import { isDateKey } from '../lib/date'
import {
  DEFAULT_SETTINGS,
  MAX_PLANNED_ROUNDS,
  MAX_TITLE_LENGTH,
  MINUTE_LIMITS,
  ROUNDS_PER_CYCLE,
  emptyData,
  idleTimer,
} from './defaults'
import type { AppData, Completion, FocusSession, Settings, Task, TimerState } from './types'

export const STORAGE_KEY = 'focusdesk:v1'

type Raw = Record<string, unknown>

const isRecord = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown): value is string => typeof value === 'string'
const isTime = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0
const oneOf = <T extends string>(value: unknown, options: readonly T[], fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback
const records = (value: unknown): Raw[] => (Array.isArray(value) ? value.filter(isRecord) : [])

export function clampMinutes(key: keyof typeof MINUTE_LIMITS, value: unknown): number {
  const [min, max] = MINUTE_LIMITS[key]
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_SETTINGS[key]
  return Math.min(max, Math.max(min, Math.round(value)))
}

function readTasks(value: unknown): Task[] {
  const seen = new Set<string>()
  return records(value).flatMap((raw) => {
    if (!isText(raw.id) || seen.has(raw.id) || !isText(raw.title) || !raw.title.trim()) return []
    seen.add(raw.id)
    return {
      id: raw.id,
      title: raw.title.slice(0, MAX_TITLE_LENGTH),
      priority: oneOf(raw.priority, ['high', 'medium', 'low'], 'medium'),
      due: isDateKey(raw.due) ? raw.due : null,
      rounds: isTime(raw.rounds) ? Math.min(MAX_PLANNED_ROUNDS, Math.floor(raw.rounds)) : 0,
      pinned: raw.pinned === true,
      createdAt: isTime(raw.createdAt) ? raw.createdAt : 0,
      completedAt: isTime(raw.completedAt) ? raw.completedAt : null,
    }
  })
}

const readCompletions = (value: unknown): Completion[] =>
  records(value).flatMap((raw) =>
    isText(raw.taskId) && isDateKey(raw.date) ? { taskId: raw.taskId, date: raw.date } : [],
  )

const readSessions = (value: unknown): FocusSession[] =>
  records(value).flatMap((raw) =>
    isText(raw.id) && isDateKey(raw.date) && isTime(raw.minutes) && isTime(raw.finishedAt)
      ? {
          id: raw.id,
          date: raw.date,
          minutes: raw.minutes,
          finishedAt: raw.finishedAt,
          taskId: isText(raw.taskId) ? raw.taskId : null,
        }
      : [],
  )

function readNotes(value: unknown): AppData['notes'] {
  if (!isRecord(value)) return {}
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] => isDateKey(entry[0]) && isText(entry[1])),
  )
}

function readSettings(value: unknown): Settings {
  const raw = isRecord(value) ? value : {}
  return {
    name: isText(raw.name) ? raw.name.slice(0, 40) : '',
    theme: oneOf(raw.theme, ['system', 'light', 'dark'], 'system'),
    taskSort: oneOf(raw.taskSort, ['priority', 'due', 'newest'], 'priority'),
    focusMinutes: clampMinutes('focusMinutes', raw.focusMinutes),
    shortBreakMinutes: clampMinutes('shortBreakMinutes', raw.shortBreakMinutes),
    longBreakMinutes: clampMinutes('longBreakMinutes', raw.longBreakMinutes),
    dailyGoalMinutes: clampMinutes('dailyGoalMinutes', raw.dailyGoalMinutes),
    sound: raw.sound !== false,
    sky: oneOf(raw.sky, ['auto', 'morning', 'day', 'evening', 'night'], 'auto'),
    autoStart: raw.autoStart === true,
    shortcuts: raw.shortcuts !== false,
    ambient: oneOf(raw.ambient, ['off', 'rain', 'waves', 'noise'], 'off'),
    ambientVolume: isTime(raw.ambientVolume)
      ? Math.min(100, Math.round(raw.ambientVolume))
      : DEFAULT_SETTINGS.ambientVolume,
  }
}

function readTimer(value: unknown, settings: Settings): TimerState {
  const raw = isRecord(value) ? value : {}
  const mode = oneOf(raw.mode, ['focus', 'short', 'long'], 'focus')
  const round = isTime(raw.round) ? Math.min(ROUNDS_PER_CYCLE, Math.floor(raw.round)) : 0
  const idle = idleTimer(mode, settings, round, isText(raw.taskId) ? raw.taskId : null)
  const { durationMs, remainingMs } = raw
  if (!isTime(durationMs) || durationMs === 0 || !isTime(remainingMs) || remainingMs > durationMs) return idle

  const active = { ...idle, durationMs, remainingMs, sessionId: isText(raw.sessionId) ? raw.sessionId : null }
  if (raw.status === 'running' && isTime(raw.endsAt)) return { ...active, status: 'running', endsAt: raw.endsAt }
  if (raw.status === 'paused') return { ...active, status: 'paused' }
  return idle
}

/** Baut aus beliebigem JSON gültige Daten. Kaputte Einträge fallen weg, der Rest bleibt erhalten. */
export function parseData(value: unknown): AppData | null {
  if (!isRecord(value) || value.version !== 1) return null
  const settings = readSettings(value.settings)
  return {
    version: 1,
    tasks: readTasks(value.tasks),
    completions: readCompletions(value.completions),
    sessions: readSessions(value.sessions),
    notes: readNotes(value.notes),
    timer: readTimer(value.timer, settings),
    settings,
  }
}

export function parseJson(text: string): AppData | null {
  try {
    return parseData(JSON.parse(text))
  } catch {
    return null
  }
}

export function loadData(storage: Storage | null): AppData {
  try {
    const text = storage?.getItem(STORAGE_KEY)
    if (!text) return emptyData()
    const data = parseJson(text)
    if (data) return data
    // Unlesbare Daten nicht überschreiben, sondern beiseitelegen.
    storage?.setItem(`${STORAGE_KEY}:unlesbar`, text)
  } catch {
    // Speicher gesperrt, zum Beispiel im privaten Modus.
  }
  return emptyData()
}
