import { useNow } from '../../lib/clock'
import { useAppData } from '../../state/context'
import { MODE_LABEL, formatRemaining, remainingMs } from './modes'
import styles from './TimerChip.module.css'

/** Restzeit in der oberen Leiste, damit sie auch beim Scrollen sichtbar bleibt. */
export function TimerChip() {
  const { timer } = useAppData()
  const now = useNow(timer.status === 'running')
  if (timer.status === 'idle') return null
  const text = formatRemaining(remainingMs(timer, now))

  return (
    <a href="#timer" className={styles.chip} data-rest={timer.mode !== 'focus'} data-paused={timer.status === 'paused'}>
      <span className="sr-only">Zum Timer: </span>
      {text}
      <span>{timer.status === 'paused' ? 'Angehalten' : MODE_LABEL[timer.mode]}</span>
    </a>
  )
}
