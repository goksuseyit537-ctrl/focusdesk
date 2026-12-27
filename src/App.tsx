import { useState } from 'react'
import styles from './App.module.css'
import { ToastProvider } from './components/ToastProvider'
import { CommandPalette } from './features/commands/CommandPalette'
import { useShortcuts, type Overlay } from './features/commands/useShortcuts'
import { FocusMode } from './features/focus/FocusMode'
import { DailyNotes } from './features/notes/DailyNotes'
import { LandDefinition } from './features/scene/Stage'
import { SettingsDialog } from './features/settings/SettingsDialog'
import { useTheme } from './features/settings/useTheme'
import { Footer } from './features/shell/Footer'
import { Hero } from './features/shell/Hero'
import { SaveWarning } from './features/shell/SaveWarning'
import { TopBar } from './features/shell/TopBar'
import { Review } from './features/stats/Review'
import { Today } from './features/stats/Today'
import { TaskList } from './features/tasks/TaskList'
import { TopThree } from './features/tasks/TopThree'
import { useAmbient } from './features/timer/useAmbient'
import { useTimerEngine, useTimerTitle } from './features/timer/useTimerEngine'

export function App() {
  return (
    <ToastProvider>
      <Desk />
    </ToastProvider>
  )
}

function Desk() {
  const [overlay, setOverlay] = useState<Overlay | null>(null)
  useTheme()
  useTimerEngine()
  useAmbient()
  useShortcuts(overlay, setOverlay)
  // Ein Befehl darf den nächsten Dialog öffnen, bevor der alte sein Schließen meldet.
  const close = (closing: Overlay) => () => setOverlay((open) => (open === closing ? null : open))

  return (
    <>
      <TabTitle />
      <LandDefinition />
      <TopBar onOpenCommands={() => setOverlay('commands')} onOpenSettings={() => setOverlay('settings')} />
      <main>
        <Hero onEnlarge={() => setOverlay('focus')} onOpenSettings={() => setOverlay('settings')} />
        <div className={styles.page}>
          <Today />
          <SaveWarning />
          <TopThree />
          <div className={styles.columns}>
            <TaskList />
            <DailyNotes />
          </div>
          <Review />
        </div>
      </main>
      <Footer />
      {overlay === 'settings' && <SettingsDialog onClose={close('settings')} />}
      {overlay === 'commands' && <CommandPalette onClose={close('commands')} onOpen={setOverlay} />}
      {overlay === 'focus' && <FocusMode onClose={close('focus')} />}
    </>
  )
}

/** Eigener Baustein, damit der Takt der Uhr nicht die ganze Seite neu zeichnet. */
function TabTitle() {
  useTimerTitle()
  return null
}
