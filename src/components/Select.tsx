import { ChevronDown } from 'lucide-react'
import type { SelectHTMLAttributes } from 'react'
import styles from './Select.module.css'

/** Auswahlliste, die in jedem Browser gleich aussieht. Aufgeklappt zeigt das Gerät seine eigene. */
export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={[styles.box, className].filter(Boolean).join(' ')}>
      <select {...props} />
      <ChevronDown aria-hidden />
    </span>
  )
}
