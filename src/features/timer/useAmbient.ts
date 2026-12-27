import { useEffect } from 'react'
import { playAmbient, setAmbientVolume } from '../../lib/ambient'
import { useAppData } from '../../state/context'

/** Der Klang gehört zur laufenden Fokusrunde. In der Pause ist es still. */
export function useAmbient(): void {
  const { timer, settings } = useAppData()
  const wanted = timer.status === 'running' && timer.mode === 'focus' ? settings.ambient : 'off'

  useEffect(() => setAmbientVolume(settings.ambientVolume), [settings.ambientVolume])
  useEffect(() => playAmbient(wanted), [wanted])
}
