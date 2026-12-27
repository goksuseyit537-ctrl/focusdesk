import { Plus } from 'lucide-react'
import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Button } from '../../components/Button'
import { Segmented } from '../../components/Segmented'
import { Select } from '../../components/Select'
import { useToday } from '../../lib/clock'
import { plural } from '../../lib/text'
import { useAttention } from '../../lib/useAttention'
import { MAX_PLANNED_ROUNDS, MAX_TITLE_LENGTH } from '../../state/defaults'
import type { TaskInput } from '../../state/reducer'
import type { Task } from '../../state/types'
import { PRIORITIES } from './priority'
import { readQuickTask } from './quickTask'
import styles from './TaskForm.module.css'

/** Kennung des Eingabefelds für neue Aufgaben, damit Tastenkürzel dorthin springen können. */
export const NEW_TASK_INPUT = 'neue-aufgabe'

interface Props {
  /** Fehlt beim Anlegen, gesetzt beim Bearbeiten. */
  task?: Task
  onSubmit: (input: TaskInput) => void
  onCancel?: () => void
}

export function TaskForm({ task, onSubmit, onCancel }: Props) {
  const today = useToday()
  const form = useRef<HTMLFormElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const inUse = useAttention(form)
  const [title, setTitle] = useState(task?.title ?? '')
  // Was im Formular gewählt wurde, geht vor dem, was im Text steht.
  const [chosen, setChosen] = useState<Partial<TaskInput>>({})
  const [literal, setLiteral] = useState(false)
  const id = useId()

  const quick = task || literal ? null : readQuickTask(title, today)
  const input: TaskInput = {
    title: quick?.title ?? title,
    priority: chosen.priority ?? quick?.priority ?? task?.priority ?? 'medium',
    due: chosen.due !== undefined ? chosen.due : (quick?.due ?? task?.due ?? null),
    rounds: chosen.rounds ?? quick?.rounds ?? task?.rounds ?? 0,
  }
  const isEmpty = title.trim() === ''

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (isEmpty) {
      field.current?.focus()
      return
    }
    onSubmit(input)
    if (task) return
    setTitle('')
    setChosen({})
    setLiteral(false)
    field.current?.focus()
  }

  const cancelOnEscape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !onCancel) return
    event.stopPropagation()
    onCancel()
  }

  return (
    <form
      ref={form}
      className={styles.form}
      data-editing={Boolean(task)}
      data-open={inUse || !isEmpty || Boolean(task)}
      onSubmit={submit}
      onKeyDown={cancelOnEscape}
      aria-label={task ? 'Aufgabe bearbeiten' : 'Neue Aufgabe'}
    >
      <div className={styles.line}>
        <label htmlFor={task ? `${id}-title` : NEW_TASK_INPUT} className="sr-only">
          Aufgabe
        </label>
        <input
          ref={field}
          id={task ? `${id}-title` : NEW_TASK_INPUT}
          className={styles.title}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value)
            if (event.target.value === '') setLiteral(false)
          }}
          placeholder={task ? undefined : 'Was steht an?'}
          maxLength={MAX_TITLE_LENGTH}
          autoComplete="off"
          enterKeyHint={task ? 'done' : 'enter'}
          autoFocus={Boolean(task)}
        />
        {!task && (
          <button type="submit" className={styles.add} aria-label="Hinzufügen" title="Hinzufügen">
            <Plus aria-hidden />
          </button>
        )}
      </div>

      <div className={styles.fold}>
        <div className={styles.details}>
          <Segmented
            label="Priorität"
            value={input.priority}
            options={PRIORITIES}
            onChange={(priority) => setChosen({ ...chosen, priority })}
          />
          <label className={styles.due}>
            <span>Fällig</span>
            <input
              type="date"
              value={input.due ?? ''}
              onChange={(event) => setChosen({ ...chosen, due: event.target.value || null })}
            />
          </label>
          <Select
            className={styles.rounds}
            aria-label="Geplante Fokusrunden"
            value={input.rounds}
            onChange={(event) => setChosen({ ...chosen, rounds: Number(event.target.value) })}
          >
            <option value={0}>Runden</option>
            {Array.from({ length: MAX_PLANNED_ROUNDS }, (_, index) => (
              <option key={index} value={index + 1}>
                {plural(index + 1, 'Runde', 'Runden')}
              </option>
            ))}
          </Select>
          {task && (
            <div className={styles.actions}>
              <Button onClick={onCancel}>Abbrechen</Button>
              <Button variant="primary" type="submit" disabled={isEmpty}>
                Speichern
              </Button>
            </div>
          )}
          {!task && (
            <p className={styles.hint}>
              {quick && quick.found.length > 0 ? (
                <>
                  Erkannt: {quick.found.join(', ')}
                  <button type="button" onClick={() => setLiteral(true)}>
                    Nur als Text nehmen
                  </button>
                </>
              ) : (
                'Tipp: „Angebot schreiben bis Freitag !hoch 2 Runden“'
              )}
            </p>
          )}
        </div>
      </div>
    </form>
  )
}
