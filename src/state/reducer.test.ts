import { describe, expect, it } from 'vitest'
import { emptyData } from './defaults'
import { reducer, type Action } from './reducer'
import type { AppData } from './types'

const MINUTE = 60_000
const noon = new Date(2026, 4, 12, 12).getTime()
const run = (data: AppData, ...actions: Action[]) => actions.reduce(reducer, data)
const add = (id: string, title = id): Action => ({
  type: 'task/add',
  id,
  now: noon,
  input: { title, priority: 'medium', due: null, rounds: 0 },
})

describe('Aufgaben', () => {
  it('räumt den Titel auf und lehnt leere ab', () => {
    const data = run(emptyData(), add('a', '  Steuer   machen '), add('b', '   '))
    expect(data.tasks.map((task) => task.title)).toEqual(['Steuer machen'])
  })

  it('zählt eine erledigte Aufgabe einmal und nimmt sie beim Zurücknehmen wieder heraus', () => {
    const done = run(emptyData(), add('a'), { type: 'task/toggle', id: 'a', now: noon })
    expect(done.completions).toEqual([{ taskId: 'a', date: '2026-05-12' }])
    const undone = reducer(done, { type: 'task/toggle', id: 'a', now: noon })
    expect(undone.completions).toEqual([])
    expect(undone.tasks[0]?.completedAt).toBeNull()
  })

  it('behält die Statistik, wenn eine erledigte Aufgabe gelöscht wird', () => {
    const data = run(emptyData(), add('a'), { type: 'task/toggle', id: 'a', now: noon }, { type: 'task/remove', id: 'a' })
    expect(data.tasks).toEqual([])
    expect(data.completions).toHaveLength(1)
  })

  it('stellt eine gelöschte Aufgabe an der alten Stelle wieder her', () => {
    const before = run(emptyData(), add('a'), add('b'), add('c'))
    const task = before.tasks[1]!
    const after = run(before, { type: 'task/remove', id: 'b' }, { type: 'task/restore', task, index: 1 })
    expect(after.tasks.map((entry) => entry.id)).toEqual(['a', 'b', 'c'])
  })

  it('löst den Timer von einer gelöschten Aufgabe', () => {
    const data = run(emptyData(), add('a'), { type: 'timer/task', taskId: 'a' }, { type: 'task/remove', id: 'a' })
    expect(data.timer.taskId).toBeNull()
  })
})

describe('Timer', () => {
  const start = (now: number, sessionId = 's1'): Action => ({ type: 'timer/start', now, sessionId })
  const finish = (now: number): Action => ({ type: 'timer/finish', now })

  it('hält beim Pausieren die Restzeit fest und läuft danach damit weiter', () => {
    const paused = run(emptyData(), start(noon), { type: 'timer/pause', now: noon + 10 * MINUTE })
    expect(paused.timer).toMatchObject({ status: 'paused', remainingMs: 15 * MINUTE, endsAt: null })
    const resumed = reducer(paused, start(noon + 60 * MINUTE, 's2'))
    expect(resumed.timer).toMatchObject({ endsAt: noon + 75 * MINUTE, sessionId: 's1' })
  })

  it('zählt eine Fokusrunde erst, wenn die Zeit um ist', () => {
    const running = reducer(emptyData(), start(noon))
    expect(reducer(running, finish(noon + 24 * MINUTE))).toBe(running)
    const done = reducer(running, finish(noon + 25 * MINUTE))
    expect(done.sessions).toEqual([
      { id: 's1', date: '2026-05-12', minutes: 25, finishedAt: noon + 25 * MINUTE, taskId: null },
    ])
    expect(done.timer).toMatchObject({ mode: 'short', status: 'idle', remainingMs: 5 * MINUTE, round: 1 })
  })

  it('schreibt eine Runde dem Tag zu, an dem sie endete, auch wenn die Seite erst später wieder aufgeht', () => {
    const late = run(emptyData(), start(noon), finish(noon + 48 * 60 * MINUTE))
    expect(late.sessions[0]?.date).toBe('2026-05-12')
  })

  it('zählt dieselbe Runde aus zwei Tabs nur einmal', () => {
    const running = reducer(emptyData(), start(noon))
    const first = reducer(running, finish(noon + 25 * MINUTE))
    const second = reducer({ ...running, sessions: first.sessions }, finish(noon + 25 * MINUTE))
    expect(second.sessions).toHaveLength(1)
  })

  it('startet mit einer Aufgabe und bricht dafür eine Pause ab', () => {
    const start = (taskId: string, now: number): Action => ({ type: 'timer/focus', taskId, now, sessionId: 's' })
    const data = run(emptyData(), add('a'), add('b'), { type: 'timer/mode', mode: 'short' }, start('a', noon))
    expect(data.timer).toMatchObject({ mode: 'focus', status: 'running', taskId: 'a', endsAt: noon + 25 * MINUTE })

    // Mitten in der Runde wechselt nur die Aufgabe, die Zeit läuft weiter.
    const switched = reducer(data, start('b', noon + 5 * MINUTE))
    expect(switched.timer).toMatchObject({ taskId: 'b', endsAt: noon + 25 * MINUTE })
  })

  it('zählt eine übersprungene Runde nicht', () => {
    const data = run(emptyData(), { type: 'timer/start', now: noon, sessionId: 's' }, { type: 'timer/skip' })
    expect(data.sessions).toEqual([])
    expect(data.timer).toMatchObject({ mode: 'short', status: 'idle', round: 0 })
    expect(reducer(data, { type: 'timer/skip' }).timer.mode).toBe('focus')
  })

  it('bietet nach vier Runden die lange Pause an und beginnt danach von vorn', () => {
    let data = emptyData()
    let now = noon
    for (let round = 1; round <= 4; round += 1) {
      data = run(data, { type: 'timer/mode', mode: 'focus' }, start(now, `s${round}`), finish(now + 25 * MINUTE))
      now += 30 * MINUTE
    }
    expect(data.timer).toMatchObject({ mode: 'long', round: 4 })
    data = run(data, start(now), finish(now + 15 * MINUTE))
    expect(data.timer).toMatchObject({ mode: 'focus', round: 0 })
    expect(data.sessions).toHaveLength(4)
  })

  it('beginnt am nächsten Tag wieder bei der ersten Runde', () => {
    const first = run(emptyData(), start(noon), finish(noon + 25 * MINUTE), { type: 'timer/mode', mode: 'focus' })
    const tomorrow = noon + 24 * 60 * MINUTE
    expect(run(first, start(tomorrow, 's2'), finish(tomorrow + 25 * MINUTE)).timer.round).toBe(1)
  })

  it('übernimmt neue Zeiten im Stand, aber nicht mitten in einer Runde', () => {
    const patch: Action = { type: 'settings/update', patch: { focusMinutes: 50 } }
    expect(reducer(emptyData(), patch).timer.remainingMs).toBe(50 * MINUTE)
    expect(run(emptyData(), start(noon), patch).timer.durationMs).toBe(25 * MINUTE)
  })
})

describe('Notizen', () => {
  it('trennt die Tage und entfernt leere Einträge', () => {
    const data = run(
      emptyData(),
      { type: 'note/set', date: '2026-05-11', text: 'gestern' },
      { type: 'note/set', date: '2026-05-12', text: 'heute' },
      { type: 'note/set', date: '2026-05-11', text: '' },
    )
    expect(data.notes).toEqual({ '2026-05-12': 'heute' })
  })
})
