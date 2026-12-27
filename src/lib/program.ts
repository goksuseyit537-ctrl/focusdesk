import { invoke } from '@tauri-apps/api/core'

/** Wahr im Windows-Programm, falsch auf der Webseite. Steht beim Bauen fest, siehe vite.config.ts. */
export const isProgram = import.meta.env.MODE === 'windows'

export const PROGRAM_DOWNLOAD =
  'https://github.com/goksuseyit537-ctrl/focusdesk/releases/latest/download/FocusDesk-Setup.exe'

/** Die Gegenstücke stehen in src-tauri/src/main.rs. Auf der Webseite passiert nichts. */
function call(command: string, args?: Record<string, unknown>): void {
  if (!isProgram) return
  invoke(command, args).catch((error) => console.error(command, error))
}

/** Die Titelleiste geht in den Himmel über. Ohne `theme` folgt sie der Einstellung von Windows. */
export const paintTitleBar = (theme: 'light' | 'dark' | null, color: string) => call('title_bar', { theme, color })

/** Balken am Symbol in der Taskleiste, `null` nimmt ihn weg. */
export const showProgress = (percent: number | null, paused: boolean) => call('progress', { percent, paused })

/** Benachrichtigung von Windows, falls gerade ein anderes Programm vorne ist. */
export const announce = (text: string) => call('announce', { text })

/** Ein Browser zeigt Downloads selbst an. Im Programm kommt hier an, ob die Datei gespeichert ist. */
export function onDownload(listener: (saved: boolean) => void): () => void {
  const handle = (event: Event) => listener((event as CustomEvent<boolean>).detail)
  window.addEventListener('download', handle)
  return () => window.removeEventListener('download', handle)
}

/** Was der Browser sonst mitbringt oder was in einem Programm stört. */
export function prepareProgram(): void {
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'F11') return
    event.preventDefault()
    call('toggle_fullscreen')
  })
  // „Zurück“ und „Seite speichern“ führen hier ins Leere. Beim Schreiben und Markieren hilft das Menü.
  window.addEventListener('contextmenu', (event) => {
    const writing = event.target instanceof Element && event.target.closest('input, textarea')
    if (!writing && !getSelection()?.toString()) event.preventDefault()
  })
}
