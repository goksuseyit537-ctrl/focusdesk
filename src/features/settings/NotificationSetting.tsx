import { useState } from 'react'
import { Button } from '../../components/Button'
import { isProgram } from '../../lib/program'
import styles from './SettingsDialog.module.css'

export function NotificationSetting() {
  const supported = typeof Notification !== 'undefined'
  const [permission, setPermission] = useState(() => (supported ? Notification.permission : 'denied'))
  if (isProgram) {
    return <p className={styles.hint}>Ist ein anderes Programm vorne, meldet sich FocusDesk am Ende einer Runde über Windows.</p>
  }
  if (!supported) return null

  if (permission === 'granted') {
    return <p className={styles.hint}>Benachrichtigungen sind an. Du bekommst sie, wenn der Tab im Hintergrund ist.</p>
  }
  if (permission === 'denied') {
    return <p className={styles.hint}>Benachrichtigungen sind für diese Seite im Browser gesperrt.</p>
  }
  return (
    <div>
      <Button onClick={async () => setPermission(await Notification.requestPermission())}>
        Benachrichtigungen erlauben
      </Button>
    </div>
  )
}
