import { createContext, useContext, useSyncExternalStore } from 'react'
import type { Store } from './store'

export const StoreContext = createContext<Store | null>(null)

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('StoreContext fehlt')
  return store
}

export function useAppData() {
  const store = useStore()
  return useSyncExternalStore(store.subscribe, store.getData)
}

export function useIsSaving() {
  const store = useStore()
  return useSyncExternalStore(store.subscribe, store.isSaving)
}
