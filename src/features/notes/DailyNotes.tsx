import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { IconButton } from '../../components/Button'
import { useToday } from '../../lib/clock'
import { addDays, formatClock, formatLongDate, formatRelativeDay } from '../../lib/date'
import { useAppData, useIsSaving, useStore } from '../../state/context'
import type { DateKey } from '../../state/types'
import styles from './DailyNotes.module.css'

export function DailyNotes() {
  const store = useStore()
  const { notes } = useAppData()
  const saving = useIsSaving()
  const today = useToday()
  // null heißt "heute" und wandert deshalb um Mitternacht mit.
  const [chosen, setChosen] = useState<DateKey | null>(null)
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const date = chosen ?? today

  const move = (days: number) => {
    const next = addDays(date, days)
    setChosen(next >= today ? null : next)
    setSavedAt(null)
  }

  return (
    <section className={styles.notes} aria-labelledby="notes-title">
      <div className={styles.head}>
        <h2 id="notes-title">Notizen</h2>
        <IconButton label="Vorheriger Tag" onClick={() => move(-1)}>
          <ChevronLeft aria-hidden />
        </IconButton>
        <span className={styles.day} aria-live="polite">
          {formatRelativeDay(date, today)}
        </span>
        <IconButton label="Nächster Tag" disabled={date === today} onClick={() => move(1)}>
          <ChevronRight aria-hidden />
        </IconButton>
      </div>
      <textarea
        aria-label={`Notizen für ${formatLongDate(date)}`}
        value={notes[date] ?? ''}
        placeholder={date === today ? 'Gedanken, Ideen, Zwischenstände' : 'Für diesen Tag gibt es keine Notizen.'}
        onChange={(event) => {
          store.dispatch({ type: 'note/set', date, text: event.target.value })
          setSavedAt(Date.now())
        }}
      />
      <p className={styles.status} role="status">
        {!saving
          ? 'Nicht gespeichert'
          : savedAt
            ? `Gespeichert um ${formatClock(savedAt)}`
            : 'Wird beim Tippen gespeichert'}
      </p>
    </section>
  )
}
