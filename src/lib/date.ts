import type { DateKey } from '../state/types'

const pad = (value: number) => String(value).padStart(2, '0')

export function toDateKey(date: Date | number): DateKey {
  const d = new Date(date)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Mittags statt Mitternacht, damit die Zeitumstellung keinen Tag verschiebt. */
export function fromDateKey(key: DateKey): Date {
  const [year = 1970, month = 1, day = 1] = key.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

export function isDateKey(value: unknown): value is DateKey {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && toDateKey(fromDateKey(value)) === value
}

export function addDays(key: DateKey, days: number): DateKey {
  const date = fromDateKey(key)
  date.setDate(date.getDate() + days)
  return toDateKey(date)
}

export function lastDays(today: DateKey, count: number): DateKey[] {
  return Array.from({ length: count }, (_, index) => addDays(today, index - count + 1))
}

export function greeting(hour: number): string {
  if (hour >= 5 && hour < 11) return 'Guten Morgen'
  if (hour >= 11 && hour < 18) return 'Guten Tag'
  return 'Guten Abend'
}

const longDate = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })
const shortDate = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'short' })
const weekday = new Intl.DateTimeFormat('de-DE', { weekday: 'short' })
const clock = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit' })

export const formatLongDate = (key: DateKey) => longDate.format(fromDateKey(key))
export const formatWeekday = (key: DateKey) => weekday.format(fromDateKey(key))
export const formatClock = (time: number) => clock.format(time)

export function formatRelativeDay(key: DateKey, today: DateKey): string {
  if (key === today) return 'Heute'
  if (key === addDays(today, 1)) return 'Morgen'
  if (key === addDays(today, -1)) return 'Gestern'
  return shortDate.format(fromDateKey(key))
}
