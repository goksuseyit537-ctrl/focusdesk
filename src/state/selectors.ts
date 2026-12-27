import { addDays, fromDateKey, lastDays, toDateKey } from '../lib/date'
import type { AppData, DateKey, FocusSession, Task, TaskSort } from './types'

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 } as const

const byPriority = (a: Task, b: Task) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
const byDue = (a: Task, b: Task) => (a.due ?? '9999').localeCompare(b.due ?? '9999')
const byAge = (a: Task, b: Task) => a.createdAt - b.createdAt

export function sortTasks(tasks: Task[], sort: TaskSort): Task[] {
  const compare = {
    priority: (a: Task, b: Task) => byPriority(a, b) || byDue(a, b) || byAge(a, b),
    due: (a: Task, b: Task) => byDue(a, b) || byPriority(a, b) || byAge(a, b),
    newest: (a: Task, b: Task) => byAge(b, a),
  }[sort]
  return tasks.toSorted(compare)
}

/**
 * Die drei wichtigsten Aufgaben des Tages: zuerst angeheftete, dann nach Priorität und Fälligkeit.
 * Angeheftete bleiben bis zum Tagesende stehen, auch wenn sie erledigt sind.
 */
export function topThree(tasks: Task[], today: DateKey): Task[] {
  const candidates = tasks.filter(
    (task) => task.completedAt === null || (task.pinned && toDateKey(task.completedAt) === today),
  )
  return sortTasks(candidates, 'priority')
    .toSorted((a, b) => Number(b.pinned) - Number(a.pinned))
    .slice(0, 3)
}

/** Noch nichts eingetragen: Dann darf FocusDesk nach dem Namen fragen. */
export const isFirstVisit = ({ settings, tasks, sessions }: AppData) =>
  settings.name === '' && tasks.length === 0 && sessions.length === 0

type History = Pick<AppData, 'sessions' | 'completions'>

export interface DayStats {
  date: DateKey
  focusMinutes: number
  rounds: number
  completed: number
}

export function dayStats(data: History, date: DateKey): DayStats {
  const sessions = data.sessions.filter((entry) => entry.date === date)
  return {
    date,
    focusMinutes: sessions.reduce((sum, entry) => sum + entry.minutes, 0),
    rounds: sessions.length,
    completed: data.completions.filter((entry) => entry.date === date).length,
  }
}

export const weekStats = (data: History, today: DateKey): DayStats[] =>
  lastDays(today, 7).map((date) => dayStats(data, date))

/** Tage mit einer Fokusrunde oder erledigten Aufgabe. */
const activeDays = (data: History) => new Set([...data.sessions, ...data.completions].map((entry) => entry.date))

/** Aktive Tage in Folge. Der heutige Tag darf noch leer sein. */
export function streak(data: History, today: DateKey): number {
  const active = activeDays(data)
  let day = active.has(today) ? today : addDays(today, -1)
  let count = 0
  while (active.has(day)) {
    count += 1
    day = addDays(day, -1)
  }
  return count
}

/** Beendete Fokusrunden je Aufgabe. */
export function roundsByTask(sessions: FocusSession[]): Map<string, number> {
  const rounds = new Map<string, number>()
  for (const { taskId } of sessions) if (taskId) rounds.set(taskId, (rounds.get(taskId) ?? 0) + 1)
  return rounds
}

export interface YearDay {
  date: DateKey
  minutes: number
  /** 0 ohne Fokus, 4 bei erreichtem Tagesziel. */
  level: 0 | 1 | 2 | 3 | 4
}

/** 53 Wochen von Montag bis Sonntag, die letzte endet heute. */
export function yearWeeks(sessions: FocusSession[], goal: number, today: DateKey): YearDay[][] {
  const minutes = new Map<DateKey, number>()
  for (const entry of sessions) minutes.set(entry.date, (minutes.get(entry.date) ?? 0) + entry.minutes)

  const weekday = (fromDateKey(today).getDay() + 6) % 7
  const days = lastDays(today, 52 * 7 + weekday + 1).map((date): YearDay => {
    const sum = minutes.get(date) ?? 0
    const share = sum / goal
    const level = sum === 0 ? 0 : share >= 1 ? 4 : share >= 0.6 ? 3 : share >= 0.3 ? 2 : 1
    return { date, minutes: sum, level }
  })
  return Array.from({ length: 53 }, (_, week) => days.slice(week * 7, week * 7 + 7))
}

export interface Records {
  minutes: number
  rounds: number
  completed: number
  longestStreak: number
  /** 0 ist Montag. */
  bestWeekday: number | null
  /** Beginn der zwei Stunden, in denen am meisten geschafft wurde. */
  bestHour: number | null
}

/** Darunter wären bester Tag und beste Zeit nur Zufall. */
const MIN_ROUNDS_FOR_HABITS = 8

export function records(data: History): Records {
  const { sessions, completions } = data
  const byWeekday = Array<number>(7).fill(0)
  const byHour = Array<number>(24).fill(0)
  for (const entry of sessions) {
    byWeekday[(fromDateKey(entry.date).getDay() + 6) % 7]! += entry.minutes
    byHour[new Date(entry.finishedAt - (entry.minutes * 60_000) / 2).getHours()]! += entry.minutes
  }
  const twoHours = byHour.slice(0, 23).map((minutes, hour) => minutes + byHour[hour + 1]!)
  const indexOfMax = (values: number[]) => values.indexOf(Math.max(...values))
  const hasHabits = sessions.length >= MIN_ROUNDS_FOR_HABITS

  let longestStreak = 0
  let run = 0
  let previous: DateKey | null = null
  for (const day of [...activeDays(data)].toSorted()) {
    run = previous !== null && addDays(previous, 1) === day ? run + 1 : 1
    longestStreak = Math.max(longestStreak, run)
    previous = day
  }

  return {
    minutes: sessions.reduce((sum, entry) => sum + entry.minutes, 0),
    rounds: sessions.length,
    completed: completions.length,
    longestStreak,
    bestWeekday: hasHabits ? indexOfMax(byWeekday) : null,
    bestHour: hasHabits ? indexOfMax(twoHours) : null,
  }
}
