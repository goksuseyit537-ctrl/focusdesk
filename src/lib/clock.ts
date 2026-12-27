import { useSyncExternalStore } from 'react'
import { toDateKey } from './date'

const listeners = new Set<() => void>()
let interval: ReturnType<typeof setInterval> | undefined

function subscribeFast(listener: () => void) {
  listeners.add(listener)
  interval ??= setInterval(() => listeners.forEach((notify) => notify()), 250)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      clearInterval(interval)
      interval = undefined
    }
  }
}

const subscribeNever = () => () => {}

/**
 * Liest viermal pro Sekunde einen Wert, der von der Uhrzeit abhängt, aber nur solange er gebraucht wird.
 * Neu gezeichnet wird erst, wenn er sich ändert.
 */
export const useTicking = <T extends number | string>(active: boolean, read: () => T): T =>
  useSyncExternalStore(active ? subscribeFast : subscribeNever, read)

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
/** Beginn der laufenden Minute. */
export const useMinute = () => useSyncExternalStore(subscribeSlow, () => Math.floor(Date.now() / 60_000) * 60_000)
