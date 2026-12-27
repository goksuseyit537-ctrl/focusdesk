/** Lokales Datum als JJJJ-MM-TT. */
export type DateKey = string

export type Priority = 'high' | 'medium' | 'low'
export type TaskSort = 'priority' | 'due' | 'newest'
export type ThemeSetting = 'system' | 'light' | 'dark'
/** Stimmung der Landschaft. "auto" folgt der Uhrzeit. */
export type Sky = 'auto' | 'morning' | 'day' | 'evening' | 'night'
/** Klang im Hintergrund, solange eine Fokusrunde läuft. */
export type Ambient = 'off' | 'rain' | 'waves' | 'noise'

export interface Task {
  id: string
  title: string
  priority: Priority
  due: DateKey | null
  /** Geplante Fokusrunden. 0 heißt: nicht geschätzt. */
  rounds: number
  /** Vom Nutzer fest unter die drei wichtigsten gesetzt. */
  pinned: boolean
  createdAt: number
  completedAt: number | null
}

/** Eigenes Protokoll, damit die Statistik stimmt, auch wenn eine Aufgabe später gelöscht wird. */
export interface Completion {
  taskId: string
  date: DateKey
}

export interface FocusSession {
  id: string
  date: DateKey
  minutes: number
  finishedAt: number
  taskId: string | null
}

export type TimerMode = 'focus' | 'short' | 'long'
export type TimerStatus = 'idle' | 'running' | 'paused'

export interface TimerState {
  mode: TimerMode
  status: TimerStatus
  durationMs: number
  /** Restzeit im Stand oder in der Pause. Läuft der Timer, zählt nur endsAt. */
  remainingMs: number
  endsAt: number | null
  sessionId: string | null
  taskId: string | null
  /** Abgeschlossene Fokusrunden seit der letzten langen Pause, 0 bis 4. */
  round: number
}

export interface Settings {
  name: string
  theme: ThemeSetting
  taskSort: TaskSort
  focusMinutes: number
  shortBreakMinutes: number
  longBreakMinutes: number
  dailyGoalMinutes: number
  sound: boolean
  sky: Sky
  /** Pausen und Runden beginnen von selbst. */
  autoStart: boolean
  /** Tasten ohne Strg, zum Beispiel Leertaste für Start. */
  shortcuts: boolean
  ambient: Ambient
  /** 0 bis 100. */
  ambientVolume: number
}

export interface AppData {
  version: 1
  tasks: Task[]
  completions: Completion[]
  sessions: FocusSession[]
  notes: Record<DateKey, string>
  timer: TimerState
  settings: Settings
}
