import { useState } from 'react'
import { Segmented } from '../../components/Segmented'
import { useToday } from '../../lib/clock'
import { createId } from '../../lib/id'
import { useAppData, useStore } from '../../state/context'
import { sortTasks, topThree } from '../../state/selectors'
import type { TaskSort } from '../../state/types'
import { TaskForm } from './TaskForm'
import { TaskRow } from './TaskRow'
import styles from './TaskBoard.module.css'

type View = 'open' | 'done'

const SORTS: ReadonlyArray<{ value: TaskSort; label: string }> = [
  { value: 'priority', label: 'Priorität' },
  { value: 'due', label: 'Fälligkeit' },
  { value: 'newest', label: 'Neueste zuerst' },
]

export function TaskBoard() {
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
    <div className={styles.board}>
      <TaskForm onSubmit={(input) => store.dispatch({ type: 'task/add', id: createId(), now: Date.now(), input })} />

      <section aria-labelledby="top-title">
        <h2 id="top-title">Die drei wichtigsten</h2>
        {top.length === 0 && (
          <p className={styles.empty}>
            {tasks.length > 0
              ? 'Alles erledigt. Schreib oben auf, was als Nächstes kommt.'
              : 'Schreib oben auf, was heute fertig werden soll. Die drei wichtigsten Aufgaben landen von selbst hier.'}
          </p>
        )}
        <ol className={styles.top}>
          {top.map((task, index) => (
            <TaskRow key={task.id} task={task} rank={index + 1} />
          ))}
          {[1, 2, 3].slice(top.length).map((rank) => (
            <li key={rank} className={styles.free}>
              <span aria-hidden>{rank}</span>
              Noch frei
            </li>
          ))}
        </ol>
      </section>

      {tasks.length > 0 && (
        <section aria-labelledby="rest-title">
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
            {view === 'open' && (
              <label className={styles.sort}>
                <span>Sortieren</span>
                <select
                  value={settings.taskSort}
                  onChange={(event) =>
                    store.dispatch({ type: 'settings/update', patch: { taskSort: event.target.value as TaskSort } })
                  }
                >
                  {SORTS.map((sort) => (
                    <option key={sort.value} value={sort.value}>
                      {sort.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {visible.length > 0 ? (
            <ul>
              {visible.map((task) => (
                <TaskRow key={task.id} task={task} />
              ))}
            </ul>
          ) : (
            <p className={styles.empty}>
              {view === 'open' ? 'Sonst ist nichts offen.' : 'Noch nichts abgehakt. Das kommt.'}
            </p>
          )}
        </section>
      )}
    </div>
  )
}
