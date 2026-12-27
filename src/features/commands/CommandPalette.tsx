import {
  ChartColumn,
  ListPlus,
  Maximize2,
  Moon,
  NotebookPen,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  Sun,
  Target,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useToast } from '../../components/toast'
import { useToday } from '../../lib/clock'
import { createId } from '../../lib/id'
import { useAppData, useStore } from '../../state/context'
import { sortTasks } from '../../state/selectors'
import { NOTES_INPUT } from '../notes/DailyNotes'
import { useIsDark } from '../settings/useTheme'
import { NEW_TASK_INPUT } from '../tasks/TaskForm'
import { readQuickTask } from '../tasks/quickTask'
import { useTimerActions } from '../timer/useTimer'
import styles from './CommandPalette.module.css'
import type { Overlay } from './useShortcuts'

interface Command {
  id: string
  label: string
  icon: LucideIcon
  keys?: string
  run: () => void
}

interface Props {
  onClose: () => void
  onOpen: (overlay: Overlay) => void
}

/** Alles mit der Tastatur: Aufgaben finden, anlegen und den Timer steuern. */
export function CommandPalette({ onClose, onOpen }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const commands = useCommands(query, onOpen)
  const id = useId()
  const current = Math.min(active, commands.length - 1)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  const run = (command: Command | undefined) => {
    if (!command) return
    // Erst schließen, damit der Befehl den Fokus setzen darf.
    dialog.current?.close()
    command.run()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
    if (step) {
      event.preventDefault()
      const next = (current + step + commands.length) % commands.length
      setActive(next)
      document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: 'nearest' })
    } else if (event.key === 'Enter') {
      event.preventDefault()
      run(commands[current])
    }
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-label="Suchen"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current.close()
      }}
    >
      <div className={styles.field}>
        <Search aria-hidden />
        <input
          role="combobox"
          aria-label="Aufgabe oder Befehl suchen"
          aria-expanded
          aria-controls={`${id}-list`}
          aria-activedescendant={`${id}-${current}`}
          aria-autocomplete="list"
          autoComplete="off"
          autoFocus
          placeholder="Aufgabe oder Befehl"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActive(0)
          }}
          onKeyDown={onKeyDown}
        />
      </div>
      <ul id={`${id}-list`} className={styles.list} role="listbox" aria-label="Treffer">
        {commands.map((command, index) => (
          <li
            key={command.id}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === current}
            onPointerMove={() => setActive(index)}
            onClick={() => run(command)}
          >
            <command.icon aria-hidden />
            <span>{command.label}</span>
            {command.keys && <kbd>{command.keys}</kbd>}
          </li>
        ))}
      </ul>
    </dialog>
  )
}

function useCommands(query: string, onOpen: (overlay: Overlay) => void): Command[] {
  const store = useStore()
  const toast = useToast()
  const dark = useIsDark()
  const today = useToday()
  const { timer, tasks } = useAppData()
  const { toggle, focusOn } = useTimerActions()
  const wanted = query.trim().toLowerCase()

  const goTo = (id: string) => {
    const target = document.getElementById(id)
    target?.scrollIntoView({ block: 'center' })
    target?.focus({ preventScroll: true })
  }

  const fixed: Command[] = [
    {
      id: 'toggle',
      label: { idle: 'Timer starten', running: 'Timer anhalten', paused: 'Timer fortsetzen' }[timer.status],
      icon: timer.status === 'running' ? Pause : Play,
      keys: 'Leertaste',
      run: toggle,
    },
    { id: 'focus', label: 'Fokusansicht öffnen', icon: Maximize2, keys: 'F', run: () => onOpen('focus') },
    { id: 'new', label: 'Neue Aufgabe', icon: Plus, keys: 'N', run: () => goTo(NEW_TASK_INPUT) },
    { id: 'notes', label: 'Notizen schreiben', icon: NotebookPen, run: () => goTo(NOTES_INPUT) },
    { id: 'review', label: 'Rückblick ansehen', icon: ChartColumn, run: () => goTo('review-title') },
    {
      id: 'theme',
      label: dark ? 'Helles Design' : 'Dunkles Design',
      icon: dark ? Sun : Moon,
      keys: 'D',
      run: () => store.dispatch({ type: 'settings/update', patch: { theme: dark ? 'light' : 'dark' } }),
    },
    { id: 'settings', label: 'Einstellungen', icon: Settings, run: () => onOpen('settings') },
  ]
  const open = sortTasks(
    tasks.filter((task) => task.completedAt === null),
    'priority',
  ).map((task): Command => ({
    id: task.id,
    label: `Fokus auf „${task.title}“`,
    icon: Target,
    run: () => focusOn(task.id),
  }))
  if (!wanted) return [...fixed, ...open.slice(0, 5)]

  const matches = [...open, ...fixed].filter((command) => command.label.toLowerCase().includes(wanted))
  const quick = readQuickTask(query, today)
  const create: Command = {
    id: 'create',
    label: `Aufgabe anlegen: ${quick.title}`,
    icon: ListPlus,
    run: () => {
      const { title, priority, due, rounds } = quick
      const input = { title, priority: priority ?? 'medium', due, rounds: rounds ?? 0 }
      store.dispatch({ type: 'task/add', id: createId(), now: Date.now(), input })
      toast({ text: 'Aufgabe angelegt' })
    },
  }
  return [...matches.slice(0, 8), create]
}
