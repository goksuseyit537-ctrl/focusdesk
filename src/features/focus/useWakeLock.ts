import { useEffect } from 'react'

/** Hält den Bildschirm wach. Der Browser gibt die Sperre frei, sobald der Tab verdeckt ist. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let ended = false

    const request = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (ended) void next.release()
        else lock = next
      } catch {
        // Zum Beispiel im Stromsparmodus. Dann geht der Bildschirm eben aus.
      }
    }

    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      ended = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [active])
}
