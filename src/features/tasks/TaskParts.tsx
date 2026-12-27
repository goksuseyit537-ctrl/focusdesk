import { Ellipsis, Pencil, Pin, PinOff, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { IconButton } from '../../components/Button'
import { useToday } from '../../lib/clock'
import { formatRelativeDay } from '../../lib/date'
import { plural } from '../../lib/text'
import { useAppData } from '../../state/context'
import { roundsByTask } from '../../state/selectors'
import type { Priority, Task } from '../../state/types'
import { priorityLabel } from './priority'
import styles from './TaskParts.module.css'

interface CheckProps {
  task: Task
  checked: boolean
  onToggle: () => void
}

export function TaskCheck({ task, checked, onToggle }: CheckProps) {
  return (
    <label className={styles.check} data-checked={checked}>
      <input type="checkbox" checked={checked} onChange={onToggle} />
      <span>{task.title}</span>
    </label>
  )
}

/** Priorität, Fälligkeit und Fokusrunden in einer Zeile. */
export function TaskMeta({ task }: { task: Task }) {
  const { sessions } = useAppData()
  const today = useToday()
  const done = task.completedAt !== null
  const overdue = !done && task.due !== null && task.due < today
  const rounds = roundsByTask(sessions).get(task.id) ?? 0

  return (
    <p className={styles.meta}>
      <PriorityMark priority={task.priority} />
      {task.due && (
        <time dateTime={task.due} data-overdue={overdue}>
          {overdue && 'Überfällig: '}
          {formatRelativeDay(task.due, today)}
        </time>
      )}
      {(rounds > 0 || task.rounds > 0) && <RoundMark done={rounds} planned={task.rounds} />}
      {task.pinned && !done && (
        <span className={styles.pinned}>
          <Pin aria-hidden />
          Angeheftet
        </span>
      )}
    </p>
  )
}

const LEVEL = { high: 3, medium: 2, low: 1 } as const

/** Balken plus Wort, damit die Priorität nicht nur an der Farbe hängt. */
function PriorityMark({ priority }: { priority: Priority }) {
  return (
    <span className={styles.priority} data-priority={priority}>
      <svg viewBox="0 0 14 12" aria-hidden>
        {[1, 2, 3].map((bar) => (
          <rect
            key={bar}
            x={(bar - 1) * 5}
            y={12 - bar * 4}
            width="3"
            height={bar * 4}
            rx="1"
            opacity={bar <= LEVEL[priority] ? 1 : 0.28}
          />
        ))}
      </svg>
      <span className="sr-only">Priorität </span>
      {priorityLabel(priority)}
    </span>
  )
}

/** Gefüllte Punkte sind beendete Runden, leere sind noch geplant. */
function RoundMark({ done, planned }: { done: number; planned: number }) {
  if (planned === 0) return <span>{plural(done, 'Runde', 'Runden')}</span>
  return (
    <span className={styles.rounds}>
      {Array.from({ length: planned }, (_, index) => (
        <i key={index} data-full={index < done} aria-hidden />
      ))}
      <span className={done > planned ? undefined : 'sr-only'}>
        {done} von {plural(planned, 'Runde', 'Runden')}
      </span>
    </span>
  )
}

interface ToolsProps {
  task: Task
  onPin: () => void
  onEdit: () => void
  onRemove: () => void
}

/** Mit der Maus erscheinen die Knöpfe beim Zeigen, auf Touch-Geräten hinter „Mehr“. */
export function TaskTools({ task, onPin, onEdit, onRemove }: ToolsProps) {
  const [open, setOpen] = useState(false)
  const name = `„${task.title}“`
  return (
    <span className={styles.tools} data-open={open}>
      <span className={styles.buttons}>
        {task.completedAt === null && (
          <IconButton
            label={task.pinned ? `${name} lösen` : `${name} oben anheften`}
            title={task.pinned ? 'Lösen' : 'Oben anheften'}
            onClick={onPin}
          >
            {task.pinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
          </IconButton>
        )}
        <IconButton label={`${name} bearbeiten`} title="Bearbeiten" onClick={onEdit}>
          <Pencil aria-hidden />
        </IconButton>
        <IconButton label={`${name} löschen`} title="Löschen" onClick={onRemove}>
          <Trash2 aria-hidden />
        </IconButton>
      </span>
      <IconButton
        label={open ? `Weniger zu ${name}` : `Mehr zu ${name}`}
        className={styles.more}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <X aria-hidden /> : <Ellipsis aria-hidden />}
      </IconButton>
    </span>
  )
}
