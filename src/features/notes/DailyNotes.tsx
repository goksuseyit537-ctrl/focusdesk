import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { IconButton } from '../../components/Button'
import { useToday } from '../../lib/clock'
import { addDays, formatClock, formatLongDate, formatWeekday, fromDateKey, lastDays } from '../../lib/date'
import { useAppData, useIsSaving, useStore } from '../../state/context'
import type { DateKey } from '../../state/types'
import styles from './DailyNotes.module.css'

export const NOTES_INPUT = 'notizen'

export function DailyNotes() {
  const store = useStore()
  const { notes } = useAppData()
  const saving = useIsSaving()
  const today = useToday()
  // null heißt "heute" und wandert deshalb um Mitternacht mit.
  const [chosen, setChosen] = useState<DateKey | null>(null)
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const date = chosen ?? today
  // Die gezeigte Woche endet heute oder, beim Zurückblättern, am gewählten Tag.
  const [weekEnd, setWeekEnd] = useState<DateKey | null>(null)
  // Keep the selected day visible even if the tab stays open past midnight.
  const endOfWeek = weekEnd ?? (date < addDays(today, -6) ? addDays(date, 6) : today)
  const week = lastDays(endOfWeek, 7)

  const open = (day: DateKey) => {
    setChosen(day >= today ? null : day)
    setSavedAt(null)
  }

  const page = (days: number) => {
    const end = addDays(endOfWeek, days)
    setWeekEnd(end >= today ? null : end)
    open(end >= today ? today : end)
  }

  return (
    <section className={styles.notes} aria-labelledby="notes-title">
      <div className={styles.head}>
        <h2 id="notes-title">Notizen</h2>
        <p className={styles.status} role="status">
          {!saving ? 'Nicht gespeichert' : savedAt ? `Gespeichert um ${formatClock(savedAt)}` : 'Speichert von selbst'}
        </p>
      </div>
      <div className={styles.week}>
        <IconButton label="Frühere Woche" onClick={() => page(-7)}>
          <ChevronLeft aria-hidden />
        </IconButton>
        <ol>
          {week.map((day) => (
            <li key={day}>
              <button
                type="button"
                aria-pressed={day === date}
                data-today={day === today}
                data-filled={Boolean(notes[day])}
                onClick={() => open(day)}
              >
                <span className="sr-only">
                  {formatLongDate(day)}
                  {notes[day] && ', mit Notiz'}
                </span>
                <span className={styles.weekday} aria-hidden>
                  {formatWeekday(day)}
                </span>
                <span aria-hidden>{fromDateKey(day).getDate()}</span>
              </button>
            </li>
          ))}
        </ol>
        <IconButton label="Spätere Woche" disabled={endOfWeek === today} onClick={() => page(7)}>
          <ChevronRight aria-hidden />
        </IconButton>
      </div>
      {date !== today && (
        <div className={styles.archive}>
          <time dateTime={date}>{formatLongDate(date)} {fromDateKey(date).getFullYear()}</time>
          <button type="button" onClick={() => {
            setWeekEnd(null)
            open(today)
          }}>Zu heute</button>
        </div>
      )}
      <textarea
        id={NOTES_INPUT}
        aria-label={`Notizen für ${formatLongDate(date)}`}
        value={notes[date] ?? ''}
        placeholder={date === today ? 'Gedanken, Ideen, Zwischenstände' : 'Für diesen Tag gibt es keine Notizen.'}
        onChange={(event) => {
          store.dispatch({ type: 'note/set', date, text: event.target.value })
          setSavedAt(Date.now())
        }}
      />
    </section>
  )
}
