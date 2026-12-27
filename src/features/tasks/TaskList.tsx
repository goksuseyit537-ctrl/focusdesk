import { Play } from 'lucide-react'
import { useState } from 'react'
import { IconButton } from '../../components/Button'
import { Segmented } from '../../components/Segmented'
import { Select } from '../../components/Select'
import { useToday } from '../../lib/clock'
import { transitionName, withTransition } from '../../lib/transition'
import { useAppData, useStore } from '../../state/context'
import { sortTasks, topThree } from '../../state/selectors'
import type { Task, TaskSort } from '../../state/types'
import { useTimerActions } from '../timer/useTimer'
import { TaskForm } from './TaskForm'
import styles from './TaskList.module.css'
import { TaskCheck, TaskMeta, TaskTools } from './TaskParts'
import { useTaskActions } from './useTaskActions'

type View = 'open' | 'done'

const SORTS: ReadonlyArray<{ value: TaskSort; label: string }> = [
  { value: 'priority', label: 'Priorität' },
  { value: 'due', label: 'Fälligkeit' },
  { value: 'newest', label: 'Neueste zuerst' },
]

export function TaskList() {
  const store = useStore()
  const { tasks, settings } = useAppData()
  const today = useToday()
  const [view, setView] = useState<View>('open')

  const top = topThree(tasks, today)
  const rest = sortTasks(
    tasks.filter((task) => task.completedAt === null && !top.includes(task)),
    settings.taskSort,
  )
  const done = tasks
    .filter((task) => task.completedAt !== null)
    .toSorted((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
  const visible = view === 'open' ? rest : done

  return (
    <section className={styles.list} aria-labelledby="rest-title">
      <div className={styles.head}>
        <h2 id="rest-title">{view === 'open' ? 'Weitere Aufgaben' : 'Erledigt'}</h2>
        <Segmented
          label="Aufgaben anzeigen"
          value={view}
          options={[
            { value: 'open', label: `Offen (${rest.length})` },
            { value: 'done', label: `Erledigt (${done.length})` },
          ]}
          onChange={setView}
        />
      </div>
      {visible.length > 0 ? (
        <ul>
          {visible.map((task) => (
            <TaskRow key={task.id} task={task} inTop={top.includes(task)} />
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>
          {view === 'done'
            ? 'Noch nichts abgehakt. Das kommt.'
            : tasks.length > 3
              ? 'Sonst ist nichts offen.'
              : 'Ab der vierten Aufgabe geht es hier weiter.'}
        </p>
      )}
      {view === 'open' && rest.length > 1 && (
        <label className={styles.sort}>
          <span>Sortiert nach</span>
          <Select
            value={settings.taskSort}
            onChange={(event) => {
              const taskSort = event.target.value as TaskSort
              withTransition(() => store.dispatch({ type: 'settings/update', patch: { taskSort } }))
            }}
          >
            {SORTS.map((sort) => (
              <option key={sort.value} value={sort.value}>
                {sort.label}
              </option>
            ))}
          </Select>
        </label>
      )}
    </section>
  )
}

interface RowProps {
  task: Task
  /** Steht zugleich oben als Karte. Dann darf nur eine von beiden den Namen für die Bewegung tragen. */
  inTop: boolean
}

function TaskRow({ task, inTop }: RowProps) {
  const { focusOn } = useTimerActions()
  const actions = useTaskActions(task)

  if (actions.editing) {
    return (
      <li className={styles.editing}>
        <TaskForm task={task} onCancel={actions.cancelEditing} onSubmit={actions.save} />
      </li>
    )
  }

  return (
    <li className={styles.row} style={{ viewTransitionName: inTop ? 'none' : transitionName(task.id) }}>
      <div className={styles.text}>
        <TaskCheck task={task} checked={actions.checked} onToggle={actions.toggle} />
        <TaskMeta task={task} />
      </div>
      <span className={styles.actions}>
        {task.completedAt === null && (
          <IconButton
            label={`Fokus starten: ${task.title}`}
            title="Fokus starten"
            className={styles.play}
            onClick={() => focusOn(task.id)}
          >
            <Play aria-hidden />
          </IconButton>
        )}
        <TaskTools task={task} onPin={actions.pin} onEdit={actions.startEditing} onRemove={actions.remove} />
      </span>
    </li>
  )
}
