import { useId } from 'react'
import styles from './Segmented.module.css'

interface Props<T extends string> {
  label: string
  value: T
  options: ReadonlyArray<{ value: T; label: string }>
  onChange: (value: T) => void
  disabled?: boolean
}

/** Auswahl aus wenigen Möglichkeiten. Echte Radiobuttons, damit Pfeiltasten und Vorleser funktionieren. */
export function Segmented<T extends string>({ label, value, options, onChange, disabled }: Props<T>) {
  const name = useId()
  return (
    <fieldset className={styles.group} disabled={disabled}>
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label key={option.value} className={styles.option}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </fieldset>
  )
}
