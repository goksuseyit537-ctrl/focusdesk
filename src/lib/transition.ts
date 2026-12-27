import { flushSync } from 'react-dom'

/** Lässt Aufgaben an ihren neuen Platz gleiten, statt zu springen. Browser ohne View Transitions ändern sofort. */
export function withTransition(change: () => void): void {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (calm || document.hidden || !document.startViewTransition) {
    change()
    return
  }
  const transition = document.startViewTransition(() => flushSync(change))
  // Kommt schon die nächste Änderung, bricht der Browser die laufende Bewegung ab. Das ist in Ordnung.
  transition.ready.catch(() => {})
}

/** Name, unter dem der Browser eine Aufgabe vor und nach der Änderung wiedererkennt. */
export const transitionName = (taskId: string) => `task-${taskId.replace(/[^\w-]/g, '_')}`
