import { Pause, Play, RotateCcw } from 'lucide-react'
import { useEffect, type CSSProperties } from 'react'
import { IconButton } from '../../components/Button'
import { Segmented } from '../../components/Segmented'
import { prepareChime } from '../../lib/chime'
import { useNow } from '../../lib/clock'
import { createId } from '../../lib/id'
import { useAppData, useStore } from '../../state/context'
import { ROUNDS_PER_CYCLE } from '../../state/defaults'
import { sortTasks } from '../../state/selectors'
import { MODES, MODE_LABEL, formatRemaining, remainingMs } from './modes'
import styles from './Timer.module.css'

export function Timer() {
  const store = useStore()
  const { timer, tasks } = useAppData()
  const running = timer.status === 'running'
  const left = remainingMs(timer, useNow(running))
  const text = formatRemaining(left)
  const choices = sortTasks(
    tasks.filter((task) => task.completedAt === null || task.id === timer.taskId),
    'priority',
  )
  const roundsDone = timer.mode === 'focus' ? timer.round % ROUNDS_PER_CYCLE : timer.round

  useEffect(() => {
    document.title = timer.status === 'idle' ? 'FocusDesk' : `${text} ${MODE_LABEL[timer.mode]} · FocusDesk`
  }, [text, timer.mode, timer.status])

  const toggle = () => {
    if (running) {
      store.dispatch({ type: 'timer/pause', now: Date.now() })
    } else {
      prepareChime()
      store.dispatch({ type: 'timer/start', now: Date.now(), sessionId: createId() })
    }
  }

  // Der Behälter ist der Fortschritt: Er leert sich, während die Zeit läuft.
  const level = { '--gone': `${((1 - left / timer.durationMs) * 100).toFixed(3)}%` } as CSSProperties

  return (
    <section id="timer" className={styles.timer} data-mode={timer.mode} aria-labelledby="timer-title">
      <h2 id="timer-title" className="sr-only">
        Fokus-Timer
      </h2>
      <Segmented
        label="Art der Runde"
        value={timer.mode}
        options={MODES}
        disabled={running}
        onChange={(mode) => store.dispatch({ type: 'timer/mode', mode })}
      />

      <div className={styles.vessel} style={level}>
        <Digits text={text} />
        <div className={styles.fill} aria-hidden>
          <Digits text={text} />
        </div>
        <span className="sr-only" role="timer">
          {text} verbleiben
        </span>
      </div>

      <div className={styles.controls}>
        <button type="button" className={styles.toggle} onClick={toggle}>
          {running ? <Pause aria-hidden /> : <Play aria-hidden />}
          {running ? 'Pause' : timer.status === 'paused' ? 'Weiter' : 'Start'}
        </button>
        <IconButton
          label="Zurücksetzen"
          className={styles.reset}
          disabled={timer.status === 'idle'}
          onClick={() => store.dispatch({ type: 'timer/reset' })}
        >
          <RotateCcw aria-hidden />
        </IconButton>
      </div>

      <div className={styles.foot}>
        <label className={styles.task}>
          <span>Aufgabe</span>
          <select
            value={timer.taskId ?? ''}
            onChange={(event) => store.dispatch({ type: 'timer/task', taskId: event.target.value || null })}
          >
            <option value="">Keine bestimmte</option>
            {choices.map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
              </option>
            ))}
          </select>
        </label>
        <p className={styles.rounds}>
          <span className={styles.dots} aria-hidden>
            {Array.from({ length: ROUNDS_PER_CYCLE }, (_, index) => (
              <i key={index} data-full={index < roundsDone} />
            ))}
          </span>
          {roundsDone} von {ROUNDS_PER_CYCLE} Runden
        </p>
      </div>
    </section>
  )
}

/** Feste Breite je Ziffer, damit die Zeit beim Herunterzählen nicht zittert. */
function Digits({ text }: { text: string }) {
  return (
    <div className={styles.digits} aria-hidden>
      {[...text].map((char, index) => (
        <span key={index} data-colon={char === ':'}>
          {char}
        </span>
      ))}
    </div>
  )
}
