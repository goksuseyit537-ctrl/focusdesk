import { useEffect, useState } from 'react'

const ACTIVITY = ['pointermove', 'pointerdown', 'keydown'] as const

/** Wahr, sobald sich Maus und Tastatur eine Weile nicht gerührt haben. */
export function useIdle(delay: number): boolean {
  const [idle, setIdle] = useState(false)

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>
    const wake = () => {
      setIdle(false)
      clearTimeout(timeout)
      timeout = setTimeout(() => setIdle(true), delay)
    }
    wake()
    for (const type of ACTIVITY) window.addEventListener(type, wake, { passive: true })
    return () => {
      clearTimeout(timeout)
      for (const type of ACTIVITY) window.removeEventListener(type, wake)
    }
  }, [delay])

  return idle
}
