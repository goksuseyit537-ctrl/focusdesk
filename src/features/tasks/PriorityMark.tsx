import type { Priority } from '../../state/types'
import { priorityLabel } from './priority'
import styles from './PriorityMark.module.css'

const LEVEL = { high: 3, medium: 2, low: 1 } as const

/** Balken plus Wort, damit die Priorität nicht nur an der Farbe hängt. */
export function PriorityMark({ priority }: { priority: Priority }) {
  return (
    <span className={styles.mark} data-priority={priority}>
      <svg viewBox="0 0 14 12" aria-hidden>
        {[1, 2, 3].map((bar) => (
          <rect
            key={bar}
            x={(bar - 1) * 5}
            y={12 - bar * 4}
            width="3"
            height={bar * 4}
            rx="1"
            opacity={bar <= LEVEL[priority] ? 1 : 0.25}
          />
        ))}
      </svg>
      <span className="sr-only">Priorität </span>
      {priorityLabel(priority)}
    </span>
  )
}
