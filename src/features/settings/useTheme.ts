import { useLayoutEffect, useSyncExternalStore } from 'react'
import { useHour } from '../../lib/clock'
import { paintTitleBar } from '../../lib/program'
import { useAppData } from '../../state/context'
import { moodAt } from '../scene/moods'

const query = '(prefers-color-scheme: dark)'

function subscribe(listener: () => void) {
  const media = window.matchMedia(query)
  media.addEventListener('change', listener)
  return () => media.removeEventListener('change', listener)
}

export function useIsDark(): boolean {
  const { theme } = useAppData().settings
  const systemDark = useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
  return theme === 'dark' || (theme === 'system' && systemDark)
}

/** Setzt Farbschema und Stimmung der Landschaft, noch bevor der Browser das erste Bild zeigt. */
export function useTheme(): void {
  const dark = useIsDark()
  const { sky, theme } = useAppData().settings
  const hour = useHour()
  const mood = sky === 'auto' ? moodAt(hour) : sky

  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = dark ? 'dark' : 'light'
    root.dataset.mood = mood
    // Am Handy geht der Himmel in die Statusleiste über, im Windows-Programm in die Titelleiste.
    const top = getComputedStyle(root).getPropertyValue('--sky-1').trim()
    if (!top) return
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', top)
    paintTitleBar(theme === 'system' ? null : theme, top)
  }, [dark, mood, theme])
}
