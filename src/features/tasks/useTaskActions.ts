import { useState } from 'react'
import { useToast } from '../../components/toast'
import { withTransition } from '../../lib/transition'
import { useStore } from '../../state/context'
import type { TaskInput } from '../../state/reducer'
import type { Task } from '../../state/types'

/** Was man mit einer Aufgabe tun kann, gleich ob sie als Karte oder als Zeile gezeigt wird. */
export function useTaskActions(task: Task) {
  const store = useStore()
  const toast = useToast()
  const [checking, setChecking] = useState(false)
  const [editing, setEditing] = useState(false)
  const done = task.completedAt !== null

  const toggle = () => {
    const flip = () =>
      withTransition(() => store.dispatch({ type: 'task/toggle', id: task.id, now: Date.now() }))
    // Der Haken ist sofort zu sehen, erst danach gleitet die Aufgabe aus der Liste.
    setChecking(!done)
    flip()
    // Wer sich verklickt, holt sie so mit einem Griff zurück.
    if (!done) toast({ text: 'Aufgabe erledigt', action: { label: 'Rückgängig', run: flip } })
  }

  const remove = () => {
    const index = store.getData().tasks.findIndex((entry) => entry.id === task.id)
    withTransition(() => store.dispatch({ type: 'task/remove', id: task.id }))
    toast({
      text: 'Aufgabe gelöscht',
      action: {
        label: 'Rückgängig',
        run: () => withTransition(() => store.dispatch({ type: 'task/restore', task, index })),
      },
    })
  }

  return {
    editing,
    startEditing: () => setEditing(true),
    cancelEditing: () => setEditing(false),
    checked: done || checking,
    toggle,
    remove,
    pin: () => withTransition(() => store.dispatch({ type: 'task/pin', id: task.id })),
    save: (input: TaskInput) =>
      withTransition(() => {
        store.dispatch({ type: 'task/edit', id: task.id, input })
        setEditing(false)
      }),
  }
}
