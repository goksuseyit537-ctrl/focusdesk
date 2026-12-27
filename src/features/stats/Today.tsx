import type { CSSProperties } from 'react'
import { useMinute, useToday } from '../../lib/clock'
import { formatClock, hourOfDay, toDateKey } from '../../lib/date'
import { plural } from '../../lib/text'
import { useAppData } from '../../state/context'
import { dayStats, streak } from '../../state/selectors'
import type { FocusSession, Task } from '../../state/types'
import styles from './Today.module.css'

/** Der Tag auf einen Blick: Ziel, Verlauf und Zahlen. */
export function Today() {
  const data = useAppData()
  const today = useToday()
  const { focusMinutes, rounds, completed } = dayStats(data, today)

  return (
    <section className={styles.today} aria-labelledby="today-title">
      <h2 id="today-title" className="sr-only">
        Fortschritt heute
      </h2>
      <Goal minutes={focusMinutes} goal={data.settings.dailyGoalMinutes} />
      <DayLine sessions={data.sessions.filter((entry) => entry.date === today)} tasks={data.tasks} />
      <dl className={styles.facts}>
        <Fact value={rounds} label={rounds === 1 ? 'Runde' : 'Runden'} />
        <Fact value={completed} label="Erledigt" />
        <Fact value={streak(data, today)} label="Tage in Folge" />
      </dl>
    </section>
  )
}

const Fact = ({ value, label }: { value: number; label: string }) => (
  <div>
    <dt>{label}</dt>
    <dd>{value}</dd>
  </div>
)

const RADIUS = 31
const LENGTH = 2 * Math.PI * RADIUS

function Goal({ minutes, goal }: { minutes: number; goal: number }) {
  const share = Math.min(1, minutes / goal)
  return (
    <div className={styles.goal}>
      <div
        className={styles.ring}
        role="progressbar"
        aria-label="Tagesziel"
        aria-valuemin={0}
        aria-valuemax={goal}
        aria-valuenow={Math.min(minutes, goal)}
        aria-valuetext={`${minutes} von ${goal} Minuten`}
      >
        <svg viewBox="0 0 72 72" aria-hidden>
          <circle cx="36" cy="36" r={RADIUS} />
          <circle
            cx="36"
            cy="36"
            r={RADIUS}
            data-full={share === 1}
            data-empty={share === 0}
            strokeDasharray={LENGTH}
            strokeDashoffset={LENGTH * (1 - share)}
          />
        </svg>
        <span aria-hidden>{Math.floor(share * 100)}%</span>
      </div>
      <p>
        <strong>{minutes} Min.</strong>
        {share === 1 ? 'Tagesziel geschafft' : `von ${goal} Minuten Fokus`}
      </p>
    </div>
  )
}

const HOURS_FROM = 6
const HOURS_TO = 24

interface DayLineProps {
  sessions: FocusSession[]
  tasks: Task[]
}

/** Zeigt, wann heute gearbeitet wurde: Balken für Fokusrunden, Punkte für erledigte Aufgaben. */
function DayLine({ sessions, tasks }: DayLineProps) {
  const now = useMinute()
  const today = toDateKey(now)
  const blocks = sessions.map((session) => {
    const start = session.finishedAt - session.minutes * 60_000
    // Eine Runde über Mitternacht beginnt auf dem Streifen um 0 Uhr.
    const from = toDateKey(start) === today ? hourOfDay(start) : 0
    return { session, start, from, to: Math.max(from, hourOfDay(session.finishedAt)) }
  })
  const checks = tasks.filter((task) => task.completedAt !== null && toDateKey(task.completedAt) === today)
  const first = Math.floor(
    Math.min(HOURS_FROM, hourOfDay(now), ...blocks.map((block) => block.from), ...checks.map((task) => hourOfDay(task.completedAt!))),
  )
  const percent = (hour: number) => `${(((hour - first) / (HOURS_TO - first)) * 100).toFixed(2)}%`
  const marks = Array.from({ length: Math.floor((HOURS_TO - first) / 3) + 1 }, (_, index) => first + index * 3)
  const titles = new Map(tasks.map((task) => [task.id, task.title]))

  return (
    <div className={styles.day}>
      <ul className="sr-only">
        {blocks.length === 0 && <li>Heute noch keine Fokusrunde.</li>}
        {blocks.map(({ session, start }) => (
          <li key={session.id}>
            {formatClock(start)} bis {formatClock(session.finishedAt)} Uhr: {plural(session.minutes, 'Minute', 'Minuten')}{' '}
            Fokus{session.taskId && titles.has(session.taskId) && `, ${titles.get(session.taskId)}`}
          </li>
        ))}
      </ul>
      <div className={styles.line} style={{ '--now': percent(hourOfDay(now)) } as CSSProperties} aria-hidden>
        {blocks.map(({ session, start, from, to }) => (
          <span
            key={session.id}
            className={styles.block}
            style={{ left: percent(from), right: `calc(100% - ${percent(to)})` }}
            title={[`${formatClock(start)} bis ${formatClock(session.finishedAt)}`, titles.get(session.taskId ?? '')]
              .filter(Boolean)
              .join(', ')}
          />
        ))}
        {checks.map((task) => (
          <span
            key={task.id}
            className={styles.tick}
            style={{ left: percent(hourOfDay(task.completedAt!)) }}
            title={`${formatClock(task.completedAt!)} erledigt: ${task.title}`}
          />
        ))}
        <span className={styles.now} />
      </div>
      <div className={styles.hours} aria-hidden>
        {marks.map((hour) => (
          <span key={hour} style={{ left: percent(hour) }}>
            {hour}
          </span>
        ))}
      </div>
    </div>
  )
}
