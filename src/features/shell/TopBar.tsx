import { Moon, Search, Settings, Sun } from 'lucide-react'
import { IconButton } from '../../components/Button'
import { useStore } from '../../state/context'
import { useIsDark } from '../settings/useTheme'
import { TimerChip } from '../timer/TimerChip'
import { Brand } from './Brand'
import styles from './TopBar.module.css'
import { useScrolledPast } from './useScrolledPast'

interface Props {
  onOpenCommands: () => void
  onOpenSettings: () => void
}

const isApple = /mac|iphone|ipad/i.test(navigator.userAgent)

export function TopBar({ onOpenCommands, onOpenSettings }: Props) {
  const store = useStore()
  const dark = useIsDark()
  const scrolled = useScrolledPast(12)
  const timerGone = useScrolledPast(420)

  return (
    <header className={styles.bar} data-scrolled={scrolled}>
      <div className={styles.inner}>
        <Brand />
        <div className={styles.tools}>
          {timerGone && <TimerChip />}
          <button type="button" className={styles.search} onClick={onOpenCommands}>
            <Search aria-hidden />
            <span>Suchen</span>
            <kbd>{isApple ? '⌘ K' : 'Strg K'}</kbd>
          </button>
          <IconButton
            label={dark ? 'Helles Design' : 'Dunkles Design'}
            onClick={() => store.dispatch({ type: 'settings/update', patch: { theme: dark ? 'light' : 'dark' } })}
          >
            {dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
          </IconButton>
          <IconButton label="Einstellungen" onClick={onOpenSettings}>
            <Settings aria-hidden />
          </IconButton>
        </div>
      </div>
    </header>
  )
}
