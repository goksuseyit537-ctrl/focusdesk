import { createContext, useContext } from 'react'

export interface ToastMessage {
  text: string
  action?: { label: string; run: () => void }
}

export const ToastContext = createContext<(message: ToastMessage) => void>(() => {})
export const useToast = () => useContext(ToastContext)
