import { AudioLines, VolumeOff } from 'lucide-react'
import { Popover } from '../../components/Popover'
import { Segmented } from '../../components/Segmented'
import { previewAmbient } from '../../lib/ambient'
import { useAppData, useStore } from '../../state/context'
import type { Ambient } from '../../state/types'
import styles from './AmbientControl.module.css'

const SOUNDS: ReadonlyArray<{ value: Ambient; label: string }> = [
  { value: 'off', label: 'Aus' },
  { value: 'rain', label: 'Regen' },
  { value: 'waves', label: 'Wellen' },
  { value: 'noise', label: 'Rauschen' },
]

export function AmbientControl() {
  const store = useStore()
  const { timer, settings } = useAppData()
  const { ambient, ambientVolume } = settings
  const audible = timer.status === 'running' && timer.mode === 'focus'

  const choose = (sound: Ambient) => {
    store.dispatch({ type: 'settings/update', patch: { ambient: sound } })
    if (!audible) previewAmbient(sound)
  }

  return (
    <Popover
      label="Klang beim Fokus"
      icon={ambient === 'off' ? <VolumeOff aria-hidden /> : <AudioLines aria-hidden />}
      active={ambient !== 'off'}
    >
      <div className={styles.panel}>
        <p className={styles.title}>Klang beim Fokus</p>
        <Segmented label="Klang" value={ambient} options={SOUNDS} onChange={choose} />
        <label className={styles.volume}>
          <span>Lautstärke</span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={ambientVolume}
            disabled={ambient === 'off'}
            onChange={(event) =>
              store.dispatch({ type: 'settings/update', patch: { ambientVolume: Number(event.target.value) } })
            }
          />
        </label>
        <p className={styles.hint}>Spielt, solange eine Fokusrunde läuft.</p>
      </div>
    </Popover>
  )
}
