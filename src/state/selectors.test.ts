import { describe, expect, it } from 'vitest'
import { records, roundsByTask, sortTasks, streak, topThree, weekStats, yearWeeks } from './selectors'
import type { FocusSession, Priority, Task } from './types'

const today = '2026-03-02'
const task = (id: string, priority: Priority, extra: Partial<Task> = {}): Task => ({
  id,
  title: id,
  priority,
  due: null,
  rounds: 0,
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
    expect(week[4]).toEqual({ date: '2026-02-28', focusMinutes: 75, rounds: 2, completed: 0 })
    expect(week[6]).toEqual({ date: today, focusMinutes: 0, rounds: 0, completed: 1 })
  })

  it('unterbricht die Serie nicht, solange heute noch leer ist', () => {
    const data = { sessions: [session('2026-03-01'), session('2026-02-28')], completions: [] }
    expect(streak(data, today)).toBe(2)
    expect(streak(data, '2026-03-03')).toBe(0)
  })
})

describe('Rückblick', () => {
  const at = (date: string, hour: number, taskId: string | null = null): FocusSession => {
    const [year = 0, month = 1, day = 1] = date.split('-').map(Number)
    return {
      id: `${date} ${hour}`,
      date,
      minutes: 25,
      finishedAt: new Date(year, month - 1, day, hour, 30).getTime(),
      taskId,
    }
  }

  it('teilt das Jahr in Wochen ab Montag, die letzte endet heute', () => {
    const weeks = yearWeeks([at('2026-03-02', 9), at('2026-02-28', 9), at('2026-02-28', 10)], 50, today)
    expect(weeks).toHaveLength(53)
    expect(weeks[0]?.[0]?.date).toBe('2025-03-03')
    // Der 2. März 2026 ist selbst ein Montag, die letzte Woche hat deshalb erst einen Tag.
    expect(weeks.at(-1)).toEqual([{ date: today, minutes: 25, level: 2 }])
    expect(weeks.at(-2)?.[5]).toEqual({ date: '2026-02-28', minutes: 50, level: 4 })
  })

  it('zählt Runden je Aufgabe', () => {
    const rounds = roundsByTask([at('2026-03-01', 9, 'a'), at('2026-03-02', 9, 'a'), at('2026-03-02', 10)])
    expect([...rounds]).toEqual([['a', 2]])
  })

  it('nennt längste Serie, stärksten Tag und beste Zeit', () => {
    const sessions = [
      ...['2026-02-03', '2026-02-10', '2026-02-17', '2026-02-24'].flatMap((day) => [at(day, 9), at(day, 10)]),
      at('2026-02-11', 15),
      at('2026-02-12', 15),
    ]
    expect(records({ sessions, completions: [{ taskId: 'a', date: '2026-02-13' }] })).toEqual({
      minutes: 250,
      rounds: 10,
      completed: 1,
      longestStreak: 4,
      bestWeekday: 1,
      bestHour: 9,
    })
  })

  it('behauptet bei wenigen Runden keine Gewohnheiten', () => {
    const result = records({ sessions: [at('2026-03-01', 9)], completions: [] })
    expect(result).toMatchObject({ bestWeekday: null, bestHour: null, longestStreak: 1 })
  })
})
