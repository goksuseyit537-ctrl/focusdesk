import type { ReactNode } from 'react'
import { useHour, useToday } from '../../lib/clock'
import { formatLongDate, greeting } from '../../lib/date'
import { createId } from '../../lib/id'
import { withTransition } from '../../lib/transition'
import { useAppData, useStore } from '../../state/context'
import { isFirstVisit } from '../../state/selectors'
import { Stage } from '../scene/Stage'
import { TaskForm } from '../tasks/TaskForm'
import { Timer } from '../timer/Timer'
import { useTimer } from '../timer/useTimer'
import styles from './Hero.module.css'

interface Props {
  onEnlarge: () => void
  onOpenSettings: () => void
}

/** Oben auf dem Schreibtisch: begrüßen, aufschreiben, loslegen. */
export function Hero({ onEnlarge, onOpenSettings }: Props) {
  const store = useStore()
  return (
    <TimerStage>
      <div className={styles.hero}>
        <div className={styles.welcome}>
          <Greeting onOpenSettings={onOpenSettings} />
          <TaskForm
            onSubmit={(input) =>
              withTransition(() => store.dispatch({ type: 'task/add', id: createId(), now: Date.now(), input }))
            }
          />
        </div>
        <Timer onResize={onEnlarge} />
      </div>
    </TimerStage>
  )
}

function Greeting({ onOpenSettings }: { onOpenSettings: () => void }) {
  const data = useAppData()
  const today = useToday()
  const hour = useHour()
  return (
    <div>
      <h1 className={styles.greeting}>
        {greeting(hour)}
        {data.settings.name && `, ${data.settings.name}`}
        <time dateTime={today}>{formatLongDate(today)}</time>
      </h1>
      {isFirstVisit(data) && (
        <button type="button" className={styles.name} onClick={onOpenSettings}>
          Wie heißt du?
        </button>
      )}
    </div>
  )
}

/** Verbindet die Bühne mit der Uhr. Nur dieser Teil zeichnet im Takt neu. */
export function TimerStage({ full, children }: { full?: boolean; children: ReactNode }) {
  const { timer, running, progress } = useTimer()
  const { sessions } = useAppData()
  return (
    <Stage
      full={full}
      progress={progress}
      minutes={Math.round(timer.durationMs / 60_000)}
      running={running}
      rest={timer.mode !== 'focus'}
      sunrise={`${timer.mode}-${sessions.length}`}
    >
      {children}
    </Stage>
  )
}
