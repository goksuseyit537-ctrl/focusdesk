import { addDays, lastDays, toDateKey } from '../lib/date'
import type { AppData, DateKey, Task, TaskSort } from './types'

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

export interface DayStats {
  date: DateKey
  focusMinutes: number
  completed: number
}

export function dayStats(data: Pick<AppData, 'sessions' | 'completions'>, date: DateKey): DayStats {
  return {
    date,
    focusMinutes: data.sessions.reduce((sum, entry) => (entry.date === date ? sum + entry.minutes : sum), 0),
    completed: data.completions.filter((entry) => entry.date === date).length,
  }
}

export const weekStats = (data: Pick<AppData, 'sessions' | 'completions'>, today: DateKey): DayStats[] =>
  lastDays(today, 7).map((date) => dayStats(data, date))

/** Tage in Folge mit einer Fokusrunde oder erledigten Aufgabe. Der heutige Tag darf noch leer sein. */
export function streak(data: Pick<AppData, 'sessions' | 'completions'>, today: DateKey): number {
  const active = new Set([...data.sessions, ...data.completions].map((entry) => entry.date))
  let day = active.has(today) ? today : addDays(today, -1)
  let count = 0
  while (active.has(day)) {
    count += 1
    day = addDays(day, -1)
  }
  return count
}
