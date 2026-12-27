import { X } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ToastContext, type ToastMessage } from './toast'
import styles from './ToastProvider.module.css'

const VISIBLE_MS = 7000

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastMessage & { key: number }) | null>(null)
  const show = useCallback((message: ToastMessage) => setToast({ ...message, key: Date.now() }), [])
  const close = () => setToast(null)

  useEffect(() => {
    if (!toast) return
    const timeout = setTimeout(() => setToast(null), VISIBLE_MS)
    return () => clearTimeout(timeout)
  }, [toast])

  return (
    <ToastContext value={show}>
      {children}
      <div className={styles.region} role="status">
        {toast && (
          <div key={toast.key} className={styles.toast}>
            <span>{toast.text}</span>
            {toast.action && (
              <button
                type="button"
                className={styles.action}
                onClick={() => {
                  toast.action?.run()
                  close()
                }}
              >
                {toast.action.label}
              </button>
            )}
            <button type="button" className={styles.close} aria-label="Hinweis schließen" onClick={close}>
              <X size={18} aria-hidden />
            </button>
          </div>
        )}
      </div>
    </ToastContext>
  )
}
