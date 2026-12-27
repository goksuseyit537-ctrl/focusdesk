import { toDateKey } from '../lib/date'
import { MAX_PLANNED_ROUNDS, MAX_TITLE_LENGTH, ROUNDS_PER_CYCLE, idleTimer } from './defaults'
import type { AppData, DateKey, FocusSession, Priority, Settings, Task, TimerMode } from './types'

export interface TaskInput {
  title: string
  priority: Priority
  due: DateKey | null
  rounds: number
}

export type Action =
  | { type: 'task/add'; id: string; now: number; input: TaskInput }
  | { type: 'task/edit'; id: string; input: TaskInput }
  | { type: 'task/toggle'; id: string; now: number }
  | { type: 'task/pin'; id: string }
  | { type: 'task/remove'; id: string }
  | { type: 'task/restore'; task: Task; index: number }
  | { type: 'timer/start'; now: number; sessionId: string }
  | { type: 'timer/focus'; taskId: string; now: number; sessionId: string }
  | { type: 'timer/pause'; now: number }
  | { type: 'timer/reset' }
  | { type: 'timer/mode'; mode: TimerMode }
  | { type: 'timer/skip' }
  | { type: 'timer/task'; taskId: string | null }
  | { type: 'timer/finish'; now: number }
  | { type: 'note/set'; date: DateKey; text: string }
  | { type: 'settings/update'; patch: Partial<Settings> }
  | { type: 'data/replace'; data: AppData }

const cleanInput = (input: TaskInput): TaskInput => ({
  ...input,
  title: input.title.trim().replace(/\s+/g, ' ').slice(0, MAX_TITLE_LENGTH),
  rounds: Math.min(MAX_PLANNED_ROUNDS, Math.max(0, Math.floor(input.rounds))),
})

const updateTask = (data: AppData, id: string, change: (task: Task) => Task): AppData => ({
  ...data,
  tasks: data.tasks.map((task) => (task.id === id ? change(task) : task)),
})

export function reducer(data: AppData, action: Action): AppData {
  switch (action.type) {
    case 'task/add': {
      const input = cleanInput(action.input)
      if (!input.title) return data
      const task: Task = { id: action.id, ...input, pinned: false, createdAt: action.now, completedAt: null }
      return { ...data, tasks: [...data.tasks, task] }
    }

    case 'task/edit': {
      const input = cleanInput(action.input)
      if (!input.title) return data
      return updateTask(data, action.id, (task) => ({ ...task, ...input }))
    }

    case 'task/toggle': {
      const task = data.tasks.find((entry) => entry.id === action.id)
      if (!task) return data
      const done = task.completedAt === null
      const completions = data.completions.filter((entry) => entry.taskId !== task.id)
      if (done) completions.push({ taskId: task.id, date: toDateKey(action.now) })
      return updateTask({ ...data, completions }, task.id, (entry) => ({
        ...entry,
        completedAt: done ? action.now : null,
      }))
    }

    case 'task/pin':
      return updateTask(data, action.id, (task) => ({ ...task, pinned: !task.pinned }))

    case 'task/remove':
      return {
        ...data,
        tasks: data.tasks.filter((task) => task.id !== action.id),
        timer: data.timer.taskId === action.id ? { ...data.timer, taskId: null } : data.timer,
      }

    case 'task/restore': {
      if (data.tasks.some((task) => task.id === action.task.id)) return data
      return { ...data, tasks: data.tasks.toSpliced(action.index, 0, action.task) }
    }

    case 'timer/start': {
      const { timer } = data
      if (timer.status === 'running') return data
      return {
        ...data,
        timer: {
          ...timer,
          status: 'running',
          endsAt: action.now + timer.remainingMs,
          sessionId: timer.sessionId ?? action.sessionId,
        },
      }
    }

    case 'timer/focus': {
      // Läuft schon eine Fokusrunde, wechselt nur die Aufgabe. Eine Pause wird abgebrochen.
      const isFocus = data.timer.mode === 'focus'
      const ready = isFocus ? data : reducer(data, { type: 'timer/mode', mode: 'focus' })
      const withTask = reducer(ready, { type: 'timer/task', taskId: action.taskId })
      return reducer(withTask, { type: 'timer/start', now: action.now, sessionId: action.sessionId })
    }

    case 'timer/pause': {
      const { timer } = data
      if (timer.status !== 'running' || timer.endsAt === null) return data
      const remainingMs = Math.min(timer.durationMs, Math.max(0, timer.endsAt - action.now))
      return { ...data, timer: { ...timer, status: 'paused', remainingMs, endsAt: null } }
    }

    case 'timer/reset':
      return { ...data, timer: idleTimer(data.timer.mode, data.settings, data.timer.round, data.timer.taskId) }

    case 'timer/mode': {
      // Wer nach der vierten Runde wieder mit Fokus beginnt, startet einen neuen Durchgang.
      const round = action.mode === 'focus' && data.timer.round >= ROUNDS_PER_CYCLE ? 0 : data.timer.round
      return { ...data, timer: idleTimer(action.mode, data.settings, round, data.timer.taskId) }
    }

    case 'timer/skip':
      // Eine abgebrochene Fokusrunde zählt nicht, die Pause bekommt man trotzdem.
      return reducer(data, { type: 'timer/mode', mode: data.timer.mode === 'focus' ? 'short' : 'focus' })

    case 'timer/task':
      return { ...data, timer: { ...data.timer, taskId: action.taskId } }

    case 'timer/finish':
      return finishTimer(data, action.now)

    case 'note/set': {
      const notes = { ...data.notes }
      if (action.text === '') delete notes[action.date]
      else notes[action.date] = action.text
      return { ...data, notes }
    }

    case 'settings/update': {
      const settings = { ...data.settings, ...action.patch }
      const { timer } = data
      // Neue Zeiten gelten sofort, außer eine Runde ist schon angebrochen.
      return {
        ...data,
        settings,
        timer: timer.status === 'idle' ? idleTimer(timer.mode, settings, timer.round, timer.taskId) : timer,
      }
    }

    case 'data/replace':
      return action.data
  }
}

function finishTimer(data: AppData, now: number): AppData {
  const { timer, sessions, settings } = data
  if (timer.status !== 'running' || timer.endsAt === null || timer.endsAt > now) return data

  if (timer.mode !== 'focus') {
    const round = timer.mode === 'long' ? 0 : timer.round
    return { ...data, timer: idleTimer('focus', settings, round, timer.taskId) }
  }

  const session: FocusSession = {
    id: timer.sessionId ?? String(timer.endsAt),
    date: toDateKey(timer.endsAt),
    minutes: Math.round(timer.durationMs / 60_000),
    finishedAt: timer.endsAt,
    taskId: timer.taskId,
  }
  // Zwei offene Tabs beenden dieselbe Runde, gezählt wird sie einmal.
  const known = sessions.some((entry) => entry.id === session.id)
  const previousDay = sessions.at(-1)?.date
  const round = (previousDay === session.date ? timer.round % ROUNDS_PER_CYCLE : 0) + 1

  return {
    ...data,
    sessions: known ? sessions : [...sessions, session],
    timer: idleTimer(round === ROUNDS_PER_CYCLE ? 'long' : 'short', settings, round, timer.taskId),
  }
}
