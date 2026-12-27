import { useIsSaving } from '../../state/context'
import styles from './SaveWarning.module.css'

export function SaveWarning() {
  if (useIsSaving()) return null
  return (
    <p className={styles.warning} role="alert">
      Dein Browser speichert gerade nichts. Vielleicht ist der Speicher voll oder du bist im privaten Modus. Was du
      jetzt eingibst, ist nach dem Schließen weg.
    </p>
  )
}
