import { Pencil, Pin, PinOff, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { IconButton } from '../../components/Button'
import { useToast } from '../../components/toast'
import { useToday } from '../../lib/clock'
import { formatRelativeDay } from '../../lib/date'
import { useAppData, useStore } from '../../state/context'
import type { Task } from '../../state/types'
import { PriorityMark } from './PriorityMark'
import { TaskForm } from './TaskForm'
import styles from './TaskRow.module.css'

interface Props {
  task: Task
  /** Platz 1 bis 3 bei den wichtigsten Aufgaben. */
  rank?: number
}

export function TaskRow({ task, rank }: Props) {
  const store = useStore()
  const { tasks } = useAppData()
  const today = useToday()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const done = task.completedAt !== null

  if (editing) {
    return (
      <li className={styles.editing}>
        <TaskForm
          task={task}
          onCancel={() => setEditing(false)}
          onSubmit={(input) => {
            store.dispatch({ type: 'task/edit', id: task.id, input })
            setEditing(false)
          }}
        />
      </li>
    )
  }

  const toggle = () => {
    const flip = () => store.dispatch({ type: 'task/toggle', id: task.id, now: Date.now() })
    flip()
    // Die Aufgabe verschwindet aus der Liste. Wer sich verklickt, holt sie so mit einem Griff zurück.
    if (!done) toast({ text: 'Aufgabe erledigt', action: { label: 'Rückgängig', run: flip } })
  }

  const remove = () => {
    const index = tasks.findIndex((entry) => entry.id === task.id)
    store.dispatch({ type: 'task/remove', id: task.id })
    toast({
      text: 'Aufgabe gelöscht',
      action: { label: 'Rückgängig', run: () => store.dispatch({ type: 'task/restore', task, index }) },
    })
  }

  return (
    <li className={styles.row} data-done={done} data-rank={rank}>
      {rank && (
        <span className={styles.rank} aria-hidden>
          {rank}
        </span>
      )}
      <label className={styles.main}>
        <input
          type="checkbox"
          checked={done}
          onChange={toggle}
        />
        <span className={styles.text}>
          <span className={styles.title}>{task.title}</span>
          <span className={styles.meta}>
            <PriorityMark priority={task.priority} />
            {task.due && <DueDate due={task.due} today={today} done={done} />}
            {task.pinned && !done && <span>Angeheftet</span>}
          </span>
        </span>
      </label>
      <span className={styles.actions}>
        {!done && (
          <IconButton
            label={task.pinned ? `„${task.title}“ lösen` : `„${task.title}“ oben anheften`}
            title={task.pinned ? 'Lösen' : 'Oben anheften'}
            onClick={() => store.dispatch({ type: 'task/pin', id: task.id })}
          >
            {task.pinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
          </IconButton>
        )}
        <IconButton label={`„${task.title}“ bearbeiten`} title="Bearbeiten" onClick={() => setEditing(true)}>
          <Pencil aria-hidden />
        </IconButton>
        <IconButton label={`„${task.title}“ löschen`} title="Löschen" onClick={remove}>
          <Trash2 aria-hidden />
        </IconButton>
      </span>
    </li>
  )
}

function DueDate({ due, today, done }: { due: string; today: string; done: boolean }) {
  const overdue = !done && due < today
  return (
    <time dateTime={due} className={overdue ? styles.overdue : undefined}>
      {overdue && 'Überfällig: '}
      {formatRelativeDay(due, today)}
    </time>
  )
}
