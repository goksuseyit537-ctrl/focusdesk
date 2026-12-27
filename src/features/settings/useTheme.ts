import { useEffect, useSyncExternalStore } from 'react'
import { useAppData } from '../../state/context'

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

export function useTheme(): void {
  const dark = useIsDark()
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    const ground = getComputedStyle(document.documentElement).getPropertyValue('--ground').trim()
    if (ground) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ground)
  }, [dark])
}
