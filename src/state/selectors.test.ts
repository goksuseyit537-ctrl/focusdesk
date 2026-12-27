import { describe, expect, it } from 'vitest'
import { sortTasks, streak, topThree, weekStats } from './selectors'
import type { Priority, Task } from './types'

const today = '2026-03-02'
const task = (id: string, priority: Priority, extra: Partial<Task> = {}): Task => ({
  id,
  title: id,
  priority,
  due: null,
  pinned: false,
  createdAt: 0,
  completedAt: null,
  ...extra,
})
const ids = (tasks: Task[]) => tasks.map((entry) => entry.id)

describe('sortTasks', () => {
  const tasks = [
    task('niedrig', 'low', { createdAt: 1, due: '2026-03-01' }),
    task('hoch', 'high', { createdAt: 2 }),
    task('mittel', 'medium', { createdAt: 3, due: '2026-03-05' }),
  ]

  it.each([
    ['priority', ['hoch', 'mittel', 'niedrig']],
    ['due', ['niedrig', 'mittel', 'hoch']],
    ['newest', ['mittel', 'hoch', 'niedrig']],
  ] as const)('sortiert nach %s', (sort, expected) => {
    expect(ids(sortTasks(tasks, sort))).toEqual(expected)
  })
})

describe('topThree', () => {
  it('nimmt angeheftete zuerst, dann die höchste Priorität', () => {
    const tasks = [task('a', 'high'), task('b', 'medium'), task('c', 'low', { pinned: true }), task('d', 'high'), task('e', 'low')]
    expect(ids(topThree(tasks, today))).toEqual(['c', 'a', 'd'])
  })

  it('lässt angeheftete heute stehen und räumt sie am nächsten Tag weg', () => {
    const done = task('a', 'high', { pinned: true, completedAt: new Date(2026, 2, 2, 9).getTime() })
    expect(ids(topThree([done], today))).toEqual(['a'])
    expect(topThree([done], '2026-03-03')).toEqual([])
  })
})

describe('Statistik', () => {
  const session = (date: string, minutes = 25) => ({ id: date + minutes, date, minutes, finishedAt: 0, taskId: null })

  it('liefert sieben Tage bis heute, auch über einen Monatswechsel', () => {
    const week = weekStats(
      { sessions: [session('2026-02-28'), session('2026-02-28', 50)], completions: [{ taskId: 'a', date: today }] },
      today,
    )
    expect(week).toHaveLength(7)
    expect(week[0]?.date).toBe('2026-02-24')
    expect(week[4]).toEqual({ date: '2026-02-28', focusMinutes: 75, completed: 0 })
    expect(week[6]).toEqual({ date: today, focusMinutes: 0, completed: 1 })
  })

  it('unterbricht die Serie nicht, solange heute noch leer ist', () => {
    const data = { sessions: [session('2026-03-01'), session('2026-02-28')], completions: [] }
    expect(streak(data, today)).toBe(2)
    expect(streak(data, '2026-03-03')).toBe(0)
  })
})
