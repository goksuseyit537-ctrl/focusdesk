import { X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ToastContext, type ToastMessage } from './toast'
import styles from './ToastProvider.module.css'

const VISIBLE_MS = 7000

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastMessage & { key: number }) | null>(null)
  const show = useCallback((message: ToastMessage) => setToast({ ...message, key: Date.now() }), [])
  const close = () => setToast(null)
  const region = useRef<HTMLDivElement>(null)

  // Als Popover liegt der Hinweis in der obersten Ebene des Browsers, sonst verdeckte ihn die Fokusansicht.
  // Der zuletzt geöffnete liegt vorn. Ist gerade ein Dialog offen, kommt der Hinweis deshalb noch einmal dran.
  useEffect(() => {
    const element = region.current
    if (!element?.showPopover) return
    if (!element.popover) element.popover = 'manual'
    else if (toast && document.querySelector('dialog[open]')) element.hidePopover()
    else return
    element.showPopover()
  }, [toast])

  useEffect(() => {
    if (!toast) return
    const timeout = setTimeout(() => setToast(null), VISIBLE_MS)
    return () => clearTimeout(timeout)
  }, [toast])

  return (
    <ToastContext value={show}>
      {children}
      <div ref={region} className={styles.region} role="status">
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
