import { Moon, Settings, Sun } from 'lucide-react'
import { IconButton } from '../../components/Button'
import { useStore } from '../../state/context'
import { useIsDark } from '../settings/useTheme'
import { TimerChip } from '../timer/TimerChip'
import styles from './TopBar.module.css'

export function TopBar({ onOpenSettings }: { onOpenSettings: () => void }) {
  const store = useStore()
  const dark = useIsDark()

  return (
    <header className={styles.bar}>
      <p className={styles.brand}>
        <svg viewBox="0 0 32 32" aria-hidden>
          <path d="M5 12.5h22V20a6 6 0 0 1-6 6H11a6 6 0 0 1-6-6z" fill="var(--focus)" />
          <path d="M5 7h22" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
        FocusDesk
      </p>
      <TimerChip />
      <IconButton
        label={dark ? 'Helles Design' : 'Dunkles Design'}
        onClick={() => store.dispatch({ type: 'settings/update', patch: { theme: dark ? 'light' : 'dark' } })}
      >
        {dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
      </IconButton>
      <IconButton label="Einstellungen" onClick={onOpenSettings}>
        <Settings aria-hidden />
      </IconButton>
    </header>
  )
}
