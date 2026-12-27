import { useHour, useToday } from '../../lib/clock'
import { formatLongDate, greeting } from '../../lib/date'
import { useAppData } from '../../state/context'
import styles from './Welcome.module.css'

export function Welcome() {
  const { settings } = useAppData()
  const today = useToday()
  const hour = useHour()

  return (
    <h1 className={styles.title}>
      {greeting(hour)}
      {settings.name && `, ${settings.name}`}
      <time dateTime={today}>{formatLongDate(today)}</time>
    </h1>
  )
}
