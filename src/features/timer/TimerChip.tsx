import { useAppData } from '../../state/context'
import { MODE_LABEL } from './modes'
import styles from './TimerChip.module.css'
import { useTimer } from './useTimer'

/** Restzeit in der oberen Leiste, sobald die große Uhr aus dem Bild gescrollt ist. */
export function TimerChip() {
  const { timer } = useAppData()
  return timer.status === 'idle' ? null : <Chip />
}

function Chip() {
  const { timer, text } = useTimer()
  return (
    <a href="#timer" className={styles.chip} data-rest={timer.mode !== 'focus'} data-paused={timer.status === 'paused'}>
      <span className="sr-only">Zum Timer: </span>
      {text}
      <span>{timer.status === 'paused' ? 'Angehalten' : MODE_LABEL[timer.mode]}</span>
    </a>
  )
}
