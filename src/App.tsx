import { useState } from 'react'
import styles from './App.module.css'
import { ToastProvider } from './components/ToastProvider'
import { DailyNotes } from './features/notes/DailyNotes'
import { SettingsDialog } from './features/settings/SettingsDialog'
import { useTheme } from './features/settings/useTheme'
import { SaveWarning } from './features/shell/SaveWarning'
import { TopBar } from './features/shell/TopBar'
import { Welcome } from './features/shell/Welcome'
import { Progress } from './features/stats/Progress'
import { TaskBoard } from './features/tasks/TaskBoard'
import { Timer } from './features/timer/Timer'
import { useTimerEngine } from './features/timer/useTimerEngine'

export function App() {
  return (
    <ToastProvider>
      <Desk />
    </ToastProvider>
  )
}

function Desk() {
  const [settingsOpen, setSettingsOpen] = useState(false)
  useTheme()
  useTimerEngine()

  return (
    <div className={styles.page}>
      <TopBar onOpenSettings={() => setSettingsOpen(true)} />
      <SaveWarning />
      <main>
        <Welcome />
        <div className={styles.columns}>
          <TaskBoard />
          <div className={styles.side}>
            <Timer />
            <DailyNotes />
          </div>
        </div>
        <Progress />
      </main>
      {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} />}
    </div>
  )
}
