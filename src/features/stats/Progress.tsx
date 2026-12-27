import type { CSSProperties } from 'react'
import { useToday } from '../../lib/clock'
import { formatLongDate, formatWeekday } from '../../lib/date'
import { useAppData } from '../../state/context'
import { dayStats, streak, weekStats, type DayStats } from '../../state/selectors'
import styles from './Progress.module.css'

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

export function Progress() {
  const data = useAppData()
  const today = useToday()
  const goal = data.settings.dailyGoalMinutes
  const { focusMinutes, completed } = dayStats(data, today)
  const week = weekStats(data, today)
  const weekMinutes = week.reduce((sum, day) => sum + day.focusMinutes, 0)
  const weekCompleted = week.reduce((sum, day) => sum + day.completed, 0)

  return (
    <section className={styles.progress} aria-labelledby="progress-title">
      <div className={styles.today}>
        <h2 id="progress-title">Fortschritt heute</h2>
        <p className={styles.goal}>
          <strong>{focusMinutes}</strong> von {goal} Minuten Fokus
        </p>
        <div
          className={styles.bar}
          role="progressbar"
          aria-label="Tagesziel"
          aria-valuemin={0}
          aria-valuemax={goal}
          aria-valuenow={Math.min(focusMinutes, goal)}
          aria-valuetext={`${focusMinutes} von ${goal} Minuten`}
        >
          <span style={{ width: `${Math.min(100, (focusMinutes / goal) * 100)}%` }} />
        </div>
        <dl className={styles.facts}>
          <div>
            <dt>Heute erledigt</dt>
            <dd>{plural(completed, 'Aufgabe', 'Aufgaben')}</dd>
          </div>
          <div>
            <dt>Serie</dt>
            <dd>{plural(streak(data, today), 'Tag', 'Tage')}</dd>
          </div>
        </dl>
      </div>

      <div className={styles.week}>
        <h2>Letzte 7 Tage</h2>
        <p className={styles.sum}>
          {weekMinutes} Minuten Fokus, {plural(weekCompleted, 'Aufgabe', 'Aufgaben')} erledigt
        </p>
        <WeekChart week={week} goal={goal} today={today} />
      </div>
    </section>
  )
}

function WeekChart({ week, goal, today }: { week: DayStats[]; goal: number; today: string }) {
  const top = Math.max(goal, ...week.map((day) => day.focusMinutes)) * 1.15
  const percent = (minutes: number) => `${(minutes / top) * 100}%`

  return (
    <div className={styles.chart} style={{ '--goal': goal / top } as CSSProperties}>
      <ol>
        {week.map((day) => (
          <li key={day.date} data-today={day.date === today}>
            <span className="sr-only">
              {formatLongDate(day.date)}: {day.focusMinutes} Minuten Fokus,{' '}
              {plural(day.completed, 'Aufgabe', 'Aufgaben')} erledigt
            </span>
            <span className={styles.column} aria-hidden>
              <span className={styles.fill} style={{ height: percent(day.focusMinutes) }}>
                {day.focusMinutes > 0 && <b>{day.focusMinutes}</b>}
              </span>
            </span>
            <span className={styles.day} aria-hidden>
              {formatWeekday(day.date)}
            </span>
          </li>
        ))}
      </ol>
      <p className={styles.legend}>Gestrichelt: dein Tagesziel von {goal} Minuten</p>
    </div>
  )
}
