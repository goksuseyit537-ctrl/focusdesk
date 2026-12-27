import { Maximize2, Minimize2, Pause, Play, RotateCcw, SkipForward } from 'lucide-react'
import { IconButton } from '../../components/Button'
import { Segmented } from '../../components/Segmented'
import { Select } from '../../components/Select'
import { formatClock } from '../../lib/date'
import { useAppData, useStore } from '../../state/context'
import { ROUNDS_PER_CYCLE } from '../../state/defaults'
import { sortTasks } from '../../state/selectors'
import { AmbientControl } from './AmbientControl'
import { MODES, MODE_LABEL } from './modes'
import styles from './Timer.module.css'
import { useTimer, useTimerActions } from './useTimer'

interface Props {
  /** In der Fokusansicht füllt die Uhr das ganze Fenster. */
  full?: boolean
  /** Wechselt zwischen Schreibtisch und Fokusansicht. */
  onResize: () => void
}

export function Timer({ full = false, onResize }: Props) {
  const { timer } = useAppData()
  const running = timer.status === 'running'
  const actions = useTimerActions()
  const id = full ? 'timer-full' : 'timer'

  return (
    <section id={id} className={styles.timer} data-full={full} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="sr-only">
        Fokus-Timer
      </h2>
      {!full && (
        <Segmented
          label="Art der Runde"
          value={timer.mode}
          options={MODES}
          disabled={running}
          onChange={actions.setMode}
        />
      )}
      <Clock withTask={full} />
      <div className={styles.controls}>
        <AmbientControl />
        <IconButton
          label="Zurücksetzen"
          className={styles.round}
          disabled={timer.status === 'idle'}
          onClick={actions.reset}
        >
          <RotateCcw aria-hidden />
        </IconButton>
        <button
          type="button"
          className={styles.toggle}
          data-main
          data-rest={timer.mode !== 'focus'}
          onClick={actions.toggle}
        >
          {running ? <Pause aria-hidden /> : <Play aria-hidden />}
          {running ? (timer.mode === 'focus' ? 'Pause' : 'Anhalten') : timer.status === 'paused' ? 'Weiter' : 'Start'}
        </button>
        <IconButton
          label={timer.mode === 'focus' ? 'Zur Pause springen' : 'Pause überspringen'}
          className={styles.round}
          onClick={actions.skip}
        >
          <SkipForward aria-hidden />
        </IconButton>
        <IconButton
          label={full ? 'Fokusansicht schließen' : 'Fokusansicht öffnen'}
          className={styles.round}
          onClick={onResize}
        >
          {full ? <Minimize2 aria-hidden /> : <Maximize2 aria-hidden />}
        </IconButton>
      </div>
      {!full && <TaskPicker />}
    </section>
  )
}

/** In der Fokusansicht steht unter der Uhr, woran man sitzt. Auf dem Schreibtisch wählt man es dort aus. */
function Clock({ withTask }: { withTask: boolean }) {
  const { timer, text, endsAt } = useTimer()
  const { tasks } = useAppData()
  const task = timer.mode === 'focus' ? tasks.find((entry) => entry.id === timer.taskId) : undefined
  const round = (timer.round % ROUNDS_PER_CYCLE) + 1
  return (
    <div className={styles.clock}>
      {/* Jede Ziffer hat einen festen Platz, damit die Zeit beim Herunterzählen nicht zittert. */}
      <div className={styles.digits} data-long={text.length > 5} aria-hidden>
        {[...text].map((char, index) => (
          <span key={index} data-colon={char === ':'}>
            {char}
          </span>
        ))}
      </div>
      {withTask && <p className={styles.current}>{task?.title ?? MODE_LABEL[timer.mode]}</p>}
      <p className={styles.end}>
        {timer.mode === 'focus' && `Runde ${round} von ${ROUNDS_PER_CYCLE}, `}
        {timer.status === 'running' ? 'bis' : 'fertig um'} <time>{formatClock(endsAt)}</time> Uhr
      </p>
      <span className="sr-only" role="timer">
        {text} verbleiben
      </span>
    </div>
  )
}

function TaskPicker() {
  const store = useStore()
  const { timer, tasks } = useAppData()
  const choices = sortTasks(
    tasks.filter((task) => task.completedAt === null || task.id === timer.taskId),
    'priority',
  )
  return (
    <label className={styles.task}>
      <span>Aufgabe</span>
      <Select
        value={timer.taskId ?? ''}
        onChange={(event) => store.dispatch({ type: 'timer/task', taskId: event.target.value || null })}
      >
        <option value="">Keine bestimmte</option>
        {choices.map((task) => (
          <option key={task.id} value={task.id}>
            {task.title}
          </option>
        ))}
      </Select>
    </label>
  )
}
