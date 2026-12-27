import { isProgram } from '../../lib/program'
import { useIsSaving } from '../../state/context'
import styles from './SaveWarning.module.css'

export function SaveWarning() {
  if (useIsSaving()) return null
  return (
    <p className={styles.warning} role="alert">
      {isProgram
        ? 'FocusDesk kann gerade nichts speichern. Vielleicht ist der Speicher voll.'
        : 'Dein Browser speichert gerade nichts. Vielleicht ist der Speicher voll oder du bist im privaten Modus.'}{' '}
      Was du jetzt eingibst, ist nach dem Schließen weg.
    </p>
  )
}
