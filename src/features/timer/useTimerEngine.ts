import { useEffect } from 'react'
import { useToast } from '../../components/toast'
import { playChime } from '../../lib/audio'
import { createId } from '../../lib/id'
import { notify } from '../../lib/notify'
import { announce, isProgram, showProgress } from '../../lib/program'
import { useAppData, useStore } from '../../state/context'
import { MODE_LABEL } from './modes'
import { useTimer } from './useTimer'

/** Browser drosseln Tabs im Hintergrund auf einen Takt pro Minute. Älteres wird nicht mehr laut gemeldet. */
const LATE_MS = 90_000

/** Beendet eine Runde zur richtigen Zeit, auch wenn die Seite währenddessen neu geladen wurde. */
export function useTimerEngine(): void {
  const store = useStore()
  const toast = useToast()
  const { status, endsAt } = useAppData().timer

  useEffect(() => {
    if (status !== 'running' || endsAt === null) return

    const check = () => {
      const now = Date.now()
      if (now < endsAt) return
      const { timer, settings } = store.getData()
      if (timer.status !== 'running' || timer.endsAt !== endsAt) return
      store.dispatch({ type: 'timer/finish', now })

      const text = timer.mode === 'focus' ? 'Fokusrunde geschafft. Zeit für eine Pause.' : 'Die Pause ist vorbei.'
      toast({ text })
      if (now - endsAt > LATE_MS) return
      if (settings.sound) playChime()
      if (isProgram && !document.hasFocus()) announce(text)
      else if (document.hidden) notify(`FocusDesk: ${MODE_LABEL[timer.mode]}`, text)
      if (settings.autoStart) store.dispatch({ type: 'timer/start', now, sessionId: createId() })
    }

    check()
    const interval = setInterval(check, 500)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('pageshow', check)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('pageshow', check)
    }
  }, [status, endsAt, store, toast])
}

/** Restzeit im Titel des Tabs, im Windows-Programm auch als Balken in der Taskleiste. */
export function useTimerTitle(): void {
  const { timer, text, progress } = useTimer()
  const percent = timer.status === 'idle' ? null : Math.floor(progress * 100)
  useEffect(() => {
    document.title = timer.status === 'idle' ? 'FocusDesk' : `${text} ${MODE_LABEL[timer.mode]} · FocusDesk`
  }, [text, timer.mode, timer.status])
  useEffect(() => showProgress(percent, timer.status === 'paused'), [percent, timer.status])
}
