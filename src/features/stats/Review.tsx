import type { CSSProperties } from 'react'
import { useToday } from '../../lib/clock'
import { formatDuration, formatLongDate, formatMonth, formatShortDate, formatWeekday } from '../../lib/date'
import { plural } from '../../lib/text'
import { useAppData } from '../../state/context'
import { records, weekStats, yearWeeks, type DayStats, type Records, type YearDay } from '../../state/selectors'
import type { DateKey } from '../../state/types'
import styles from './Review.module.css'

export function Review() {
  const data = useAppData()
  const today = useToday()
  const goal = data.settings.dailyGoalMinutes
  const week = weekStats(data, today)
  const weekMinutes = week.reduce((sum, day) => sum + day.focusMinutes, 0)
  const weekCompleted = week.reduce((sum, day) => sum + day.completed, 0)

  return (
    <section className={styles.review} aria-labelledby="review-title">
      <h2 id="review-title">Rückblick</h2>
      <div className={styles.panels}>
        <div className={styles.week}>
          <h3>Letzte 7 Tage</h3>
          <p className={styles.sum}>
            {formatDuration(weekMinutes)} Fokus, {plural(weekCompleted, 'Aufgabe', 'Aufgaben')} erledigt
          </p>
          <WeekChart week={week} goal={goal} today={today} />
        </div>
        <div className={styles.year}>
          <h3>Dein Jahr</h3>
          <YearChart weeks={yearWeeks(data.sessions, goal, today)} goal={goal} />
          <Habits records={records(data)} />
        </div>
      </div>
    </section>
  )
}

function WeekChart({ week, goal, today }: { week: DayStats[]; goal: number; today: DateKey }) {
  const top = Math.max(goal, ...week.map((day) => day.focusMinutes)) * 1.18
  return (
    <div className={styles.chart} style={{ '--goal': goal / top } as CSSProperties}>
      <ol>
        {week.map((day) => (
          <li key={day.date} data-today={day.date === today}>
            <span className="sr-only">
              {formatLongDate(day.date)}: {plural(day.focusMinutes, 'Minute', 'Minuten')} Fokus,{' '}
              {plural(day.completed, 'Aufgabe', 'Aufgaben')} erledigt
            </span>
            <span className={styles.column} aria-hidden>
              <span
                className={styles.bar}
                data-reached={day.focusMinutes >= goal}
                data-low={day.focusMinutes / top < 0.14}
                style={{ height: `${(day.focusMinutes / top) * 100}%` }}
              >
                {day.focusMinutes > 0 && <b>{day.focusMinutes}</b>}
              </span>
            </span>
            <span className={styles.weekday} aria-hidden>
              {formatWeekday(day.date)}
            </span>
          </li>
        ))}
      </ol>
      <p className={styles.legend}>
        <i aria-hidden /> Tagesziel, {goal} Minuten
      </p>
    </div>
  )
}

function YearChart({ weeks, goal }: { weeks: YearDay[][]; goal: number }) {
  const days = weeks.flat()
  const active = days.filter((day) => day.minutes > 0).length
  const reached = days.filter((day) => day.level === 4).length

  return (
    <div className={styles.grid}>
      <p className={styles.sum}>
        {active === 0
          ? 'Jede Fokusrunde färbt hier ihren Tag. Nach der ersten geht es los.'
          : `An ${plural(active, 'Tag', 'Tagen')} fokussiert, an ${plural(reached, 'Tag', 'Tagen')} das Tagesziel erreicht`}
      </p>
      <div className={styles.weeks} aria-hidden>
        {weeks.map((week, index) => {
          const monday = week[0]!.date
          const startsMonth = index > 0 && monday.slice(0, 7) !== weeks[index - 1]![0]!.date.slice(0, 7)
          return (
            <div key={monday} className={styles.column7}>
              <span className={styles.month}>{startsMonth && formatMonth(monday)}</span>
              {week.map((day) => (
                <i
                  key={day.date}
                  data-level={day.level}
                  title={`${formatShortDate(day.date)}: ${day.minutes > 0 ? formatDuration(day.minutes) : 'kein Fokus'}`}
                />
              ))}
            </div>
          )
        })}
      </div>
      <p className={styles.scale} aria-hidden>
        wenig
        {[1, 2, 3, 4].map((level) => (
          <i key={level} data-level={level} />
        ))}
        Tagesziel ({goal} Min.)
      </p>
    </div>
  )
}

const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']

function Habits({ records: { minutes, longestStreak, bestWeekday, bestHour } }: { records: Records }) {
  const facts = [
    { label: 'Fokus insgesamt', value: formatDuration(minutes) },
    { label: 'Längste Serie', value: plural(longestStreak, 'Tag', 'Tage') },
    { label: 'Stärkster Tag', value: bestWeekday === null ? 'ab 8 Runden' : WEEKDAYS[bestWeekday]! },
    { label: 'Beste Zeit', value: bestHour === null ? 'ab 8 Runden' : `${bestHour} bis ${bestHour + 2} Uhr` },
  ]
  return (
    <dl className={styles.habits}>
      {facts.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
