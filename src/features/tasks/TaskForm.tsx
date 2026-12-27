import { useId, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Button } from '../../components/Button'
import { Segmented } from '../../components/Segmented'
import { MAX_TITLE_LENGTH } from '../../state/defaults'
import type { TaskInput } from '../../state/reducer'
import type { Task } from '../../state/types'
import { PRIORITIES } from './priority'
import styles from './TaskForm.module.css'

interface Props {
  /** Fehlt beim Anlegen, gesetzt beim Bearbeiten. */
  task?: Task
  onSubmit: (input: TaskInput) => void
  onCancel?: () => void
}

const EMPTY: TaskInput = { title: '', priority: 'medium', due: null }

export function TaskForm({ task, onSubmit, onCancel }: Props) {
  const [input, setInput] = useState<TaskInput>(task ?? EMPTY)
  const id = useId()
  const isEmpty = input.title.trim() === ''

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (isEmpty) return
    onSubmit({ title: input.title, priority: input.priority, due: input.due })
    if (!task) setInput(EMPTY)
  }

  const cancelOnEscape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !onCancel) return
    event.stopPropagation()
    onCancel()
  }

  return (
    <form
      className={styles.form}
      onSubmit={submit}
      onKeyDown={cancelOnEscape}
      aria-label={task ? 'Aufgabe bearbeiten' : 'Neue Aufgabe'}
    >
      <label htmlFor={`${id}-title`} className="sr-only">
        Aufgabe
      </label>
      <input
        id={`${id}-title`}
        className={styles.title}
        value={input.title}
        onChange={(event) => setInput({ ...input, title: event.target.value })}
        placeholder={task ? undefined : 'Was steht an?'}
        maxLength={MAX_TITLE_LENGTH}
        autoComplete="off"
        enterKeyHint={task ? 'done' : 'enter'}
        autoFocus={Boolean(task)}
      />
      <div className={styles.details}>
        <Segmented
          label="Priorität"
          value={input.priority}
          options={PRIORITIES}
          onChange={(priority) => setInput({ ...input, priority })}
        />
        <label className={styles.due}>
          <span>Fällig</span>
          <input
            type="date"
            value={input.due ?? ''}
            onChange={(event) => setInput({ ...input, due: event.target.value || null })}
          />
        </label>
        <div className={styles.actions}>
          {onCancel && <Button onClick={onCancel}>Abbrechen</Button>}
          <Button variant="primary" type="submit" disabled={isEmpty}>
            {task ? 'Speichern' : 'Hinzufügen'}
          </Button>
        </div>
      </div>
    </form>
  )
}
