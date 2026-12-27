import { PROGRAM_DOWNLOAD, isProgram } from '../../lib/program'
import styles from './Footer.module.css'

export function Footer() {
  const offersProgram = !isProgram && /windows/i.test(navigator.userAgent)
  return (
    <footer className={styles.footer}>
      <p>
        Deine Daten bleiben {isProgram ? 'auf diesem Computer' : 'in diesem Browser'}. Kein Konto, keine Werbung, kein
        Tracking.
      </p>
      <nav aria-label="Mehr zu FocusDesk">
        {offersProgram && <a href={PROGRAM_DOWNLOAD}>Als Windows-Programm laden</a>}
        <a href="https://github.com/goksuseyit537-ctrl/focusdesk">Quelltext auf GitHub</a>
      </nav>
    </footer>
  )
}
