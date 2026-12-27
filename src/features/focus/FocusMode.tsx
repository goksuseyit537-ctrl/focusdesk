import { useEffect, useRef, type CSSProperties } from 'react'
import { useAppData } from '../../state/context'
import { TimerStage } from '../shell/Hero'
import { Timer } from '../timer/Timer'
import styles from './FocusMode.module.css'
import { useIdle } from './useIdle'
import { useWakeLock } from './useWakeLock'

const IDLE_MS = 4000

/** Nur die Uhr und der Himmel, sonst nichts. */
export function FocusMode({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { timer } = useAppData()
  const running = timer.status === 'running'
  const idle = useIdle(IDLE_MS) && running
  useWakeLock(running)

  useEffect(() => {
    dialog.current?.showModal()
    // Leertaste und Eingabe wirken sofort auf den Timer.
    dialog.current?.querySelector<HTMLElement>('[data-main]')?.focus()
  }, [])

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-label="Fokusansicht"
      data-idle={idle}
      style={{ '--controls': idle ? 0 : 1 } as CSSProperties}
      onClose={onClose}
    >
      <TimerStage full>
        <div className={styles.center}>
          <Timer full onResize={() => dialog.current?.close()} />
        </div>
      </TimerStage>
    </dialog>
  )
}
