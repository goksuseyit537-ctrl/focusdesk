import { Play } from 'lucide-react'
import { useToday } from '../../lib/clock'
import { formatDuration } from '../../lib/date'
import { plural } from '../../lib/text'
import { transitionName } from '../../lib/transition'
import { useAppData } from '../../state/context'
import { dayStats, topThree } from '../../state/selectors'
import type { Task } from '../../state/types'
import { useTimerActions } from '../timer/useTimer'
import { TaskForm } from './TaskForm'
import { TaskCheck, TaskMeta, TaskTools } from './TaskParts'
import styles from './TopThree.module.css'
import { useTaskActions } from './useTaskActions'

export function TopThree() {
  const data = useAppData()
  const today = useToday()
  const top = topThree(data.tasks, today)
  const { completed, focusMinutes } = dayStats(data, today)

  return (
    <section className={styles.top} aria-labelledby="top-title">
      <h2 id="top-title">Die drei wichtigsten</h2>
      <ol className={styles.cards}>
        {top.map((task, index) => (
          <TopCard key={task.id} task={task} rank={index + 1} />
        ))}
        {top.length === 0 && (
          <li className={styles.message}>
            {completed > 0 ? (
              <>
                <strong>Alles erledigt.</strong>
                <span>
                  Heute geschafft: {plural(completed, 'Aufgabe', 'Aufgaben')}
                  {focusMinutes > 0 && ` und ${formatDuration(focusMinutes)} Fokus`}.
                </span>
              </>
            ) : (
              <>
                <strong>Was muss heute fertig werden?</strong>
                <span>Schreib es oben auf. Die drei wichtigsten Aufgaben landen von selbst hier.</span>
              </>
            )}
          </li>
        )}
        {[1, 2, 3].slice(Math.max(1, top.length)).map((rank) => (
          <li key={rank} className={styles.free}>
            <span className={styles.rank} aria-hidden>
              {rank}
            </span>
            Noch frei
          </li>
        ))}
      </ol>
    </section>
  )
}

function TopCard({ task, rank }: { task: Task; rank: number }) {
  const { timer } = useAppData()
  const { focusOn } = useTimerActions()
  const actions = useTaskActions(task)
  const inFocus = timer.taskId === task.id && timer.mode === 'focus' && timer.status === 'running'

  if (actions.editing) {
    return (
      <li className={styles.editing}>
        <TaskForm task={task} onCancel={actions.cancelEditing} onSubmit={actions.save} />
      </li>
    )
  }

  return (
    <li
      className={styles.card}
      data-first={rank === 1}
      style={{ viewTransitionName: transitionName(task.id) }}
    >
      <div className={styles.head}>
        <span className={styles.rank} aria-hidden>
          {rank}
        </span>
        <TaskTools task={task} onPin={actions.pin} onEdit={actions.startEditing} onRemove={actions.remove} />
      </div>
      <div className={styles.title}>
        <TaskCheck task={task} checked={actions.checked} onToggle={actions.toggle} />
      </div>
      <div className={styles.foot}>
        <TaskMeta task={task} />
        {task.completedAt === null && (
          <button
            type="button"
            className={styles.go}
            aria-label={inFocus ? `Läuft: ${task.title}` : `Fokus starten: ${task.title}`}
            title={inFocus ? undefined : 'Fokus starten'}
            disabled={inFocus}
            onClick={() => focusOn(task.id)}
          >
            {inFocus ? <span className={styles.pulse} aria-hidden /> : <Play aria-hidden />}
            {(rank === 1 || inFocus) && <span>{inFocus ? 'Läuft' : 'Fokus starten'}</span>}
          </button>
        )}
      </div>
    </li>
  )
}
