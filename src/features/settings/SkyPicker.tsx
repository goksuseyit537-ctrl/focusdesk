import { useId } from 'react'
import type { Sky } from '../../state/types'
import { SKIES } from '../scene/moods'
import styles from './SkyPicker.module.css'

interface Props {
  value: Sky
  onChange: (sky: Sky) => void
}

/** Kleine Ausschnitte der Landschaft. "Auto" wechselt sie mit der Uhrzeit. */
export function SkyPicker({ value, onChange }: Props) {
  const name = useId()
  return (
    <fieldset className={styles.skies}>
      <legend>Himmel</legend>
      {SKIES.map((sky) => (
        <label key={sky.value} className={styles.sky}>
          <input
            type="radio"
            name={name}
            value={sky.value}
            checked={sky.value === value}
            onChange={() => onChange(sky.value)}
          />
          <span
            className={styles.view}
            data-mood={sky.value === 'auto' ? undefined : sky.value}
            data-auto={sky.value === 'auto'}
          />
          {sky.label}
        </label>
      ))}
    </fieldset>
  )
}
