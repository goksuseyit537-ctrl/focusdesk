import { useSyncExternalStore } from 'react'
import { toDateKey } from './date'

let now = Date.now()
const listeners = new Set<() => void>()
let interval: ReturnType<typeof setInterval> | undefined

function tick() {
  now = Date.now()
  listeners.forEach((listener) => listener())
}

function subscribeFast(listener: () => void) {
  listeners.add(listener)
  now = Date.now()
  interval ??= setInterval(tick, 250)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      clearInterval(interval)
      interval = undefined
    }
  }
}

const subscribeNever = () => () => {}

/** Aktuelle Zeit, viermal pro Sekunde, aber nur solange sie gebraucht wird. */
export const useNow = (active: boolean) =>
  useSyncExternalStore(active ? subscribeFast : subscribeNever, () => now)

function subscribeSlow(listener: () => void) {
  const id = setInterval(listener, 15_000)
  document.addEventListener('visibilitychange', listener)
  return () => {
    clearInterval(id)
    document.removeEventListener('visibilitychange', listener)
  }
}

/** Springt um Mitternacht von selbst auf den neuen Tag. */
export const useToday = () => useSyncExternalStore(subscribeSlow, () => toDateKey(Date.now()))
export const useHour = () => useSyncExternalStore(subscribeSlow, () => new Date().getHours())
