import { reducer, type Action } from './reducer'
import { STORAGE_KEY, loadData, parseJson } from './storage'
import type { AppData } from './types'

export interface Store {
  getData: () => AppData
  /** false, wenn der Browser das Speichern verweigert hat. */
  isSaving: () => boolean
  dispatch: (action: Action) => void
  subscribe: (listener: () => void) => () => void
}

/** Jede Änderung wird sofort gespeichert, deshalb geht auch beim Schließen des Tabs nichts verloren. */
export function createStore(storage: Storage | null): Store {
  let data = loadData(storage)
  let saved = storage !== null
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((listener) => listener())

  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY || event.storageArea !== storage) return
    const next = event.newValue ? parseJson(event.newValue) : null
    if (!next) return
    data = next
    notify()
  }

  return {
    getData: () => data,
    isSaving: () => saved,
    dispatch(action) {
      const next = reducer(data, action)
      if (next === data) return
      data = next
      try {
        storage?.setItem(STORAGE_KEY, JSON.stringify(data))
        saved = storage !== null
      } catch {
        saved = false
      }
      notify()
    },
    subscribe(listener) {
      if (listeners.size === 0) window.addEventListener('storage', onStorage)
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0) window.removeEventListener('storage', onStorage)
      }
    },
  }
}

export function browserStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
