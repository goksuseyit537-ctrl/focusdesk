import { X } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Button, IconButton } from '../../components/Button'
import { Segmented } from '../../components/Segmented'
import { useToast } from '../../components/toast'
import { toDateKey } from '../../lib/date'
import { isProgram, onDownload } from '../../lib/program'
import { useAppData, useStore } from '../../state/context'
import { MINUTE_LIMITS, emptyData } from '../../state/defaults'
import { isFirstVisit } from '../../state/selectors'
import { clampMinutes, parseJson } from '../../state/storage'
import type { Settings, ThemeSetting } from '../../state/types'
import { SHORTCUTS } from '../commands/useShortcuts'
import { NotificationSetting } from './NotificationSetting'
import styles from './SettingsDialog.module.css'
import { SkyPicker } from './SkyPicker'

const THEMES: ReadonlyArray<{ value: ThemeSetting; label: string }> = [
  { value: 'system', label: 'Wie das Gerät' },
  { value: 'light', label: 'Hell' },
  { value: 'dark', label: 'Dunkel' },
]

type MinuteKey = keyof typeof MINUTE_LIMITS

const MINUTES: ReadonlyArray<{ key: MinuteKey; label: string }> = [
  { key: 'focusMinutes', label: 'Fokusrunde' },
  { key: 'shortBreakMinutes', label: 'Kurze Pause' },
  { key: 'longBreakMinutes', label: 'Lange Pause' },
  { key: 'dailyGoalMinutes', label: 'Tagesziel' },
]

type SwitchKey = 'autoStart' | 'sound' | 'shortcuts'

const SWITCHES: ReadonlyArray<{ key: SwitchKey; label: string; hint?: string }> = [
  { key: 'autoStart', label: 'Pausen und Runden von selbst starten' },
  { key: 'sound', label: 'Ton am Ende einer Runde' },
  { key: 'shortcuts', label: 'Tastenkürzel', hint: SHORTCUTS.map(({ keys, label }) => `${keys}: ${label}`).join(' · ') },
]

export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const store = useStore()
  const data = useAppData()
  const { settings } = data
  const dialog = useRef<HTMLDialogElement>(null)
  const update = (patch: Partial<Settings>) => store.dispatch({ type: 'settings/update', patch })

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="settings-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current.close()
      }}
    >
      <div className={styles.content}>
        <div className={styles.head}>
          <h2 id="settings-title">Einstellungen</h2>
          <IconButton label="Schließen" onClick={() => dialog.current?.close()}>
            <X aria-hidden />
          </IconButton>
        </div>

        <label className={styles.field}>
          <span>Dein Name</span>
          <input
            value={settings.name}
            maxLength={40}
            autoComplete="given-name"
            placeholder="Für die Begrüßung"
            autoFocus={isFirstVisit(data)}
            onChange={(event) => update({ name: event.target.value })}
          />
        </label>

        <div className={styles.field}>
          <span>Design</span>
          <Segmented
            label="Design"
            value={settings.theme}
            options={THEMES}
            onChange={(theme) => update({ theme })}
          />
        </div>

        <SkyPicker value={settings.sky} onChange={(sky) => update({ sky })} />

        <fieldset className={styles.minutes}>
          <legend>Zeiten in Minuten</legend>
          {MINUTES.map(({ key, label }) => (
            <MinuteField
              key={key}
              label={label}
              name={key}
              value={settings[key]}
              onCommit={(minutes) => update({ [key]: minutes })}
            />
          ))}
        </fieldset>

        <div className={styles.switches}>
          {SWITCHES.map(({ key, label, hint }) => (
            <label key={key} className={styles.check} data-setting={key}>
              <input
                type="checkbox"
                role="switch"
                checked={settings[key]}
                onChange={(event) => update({ [key]: event.target.checked })}
              />
              <span>
                {label}
                {hint && <small>{hint}</small>}
              </span>
            </label>
          ))}
          <NotificationSetting />
        </div>

        <DataTools onDone={() => dialog.current?.close()} />
      </div>
    </dialog>
  )
}

interface MinuteFieldProps {
  label: string
  name: MinuteKey
  value: number
  onCommit: (minutes: number) => void
}

/** Übernimmt erst beim Verlassen, damit man beim Tippen auch kurz ein leeres Feld haben darf. */
function MinuteField({ label, name, value, onCommit }: MinuteFieldProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const [min, max] = MINUTE_LIMITS[name]

  const commit = () => {
    if (draft === null) return
    if (draft.trim() !== '') onCommit(clampMinutes(name, Number(draft)))
    setDraft(null)
  }

  return (
    <label>
      <span>{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={draft ?? value}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit()
        }}
      />
    </label>
  )
}

/** Nach dem Laden oder Löschen schließt sich der Dialog, sonst läge der Hinweis mit „Rückgängig“ dahinter. */
function DataTools({ onDone }: { onDone: () => void }) {
  const store = useStore()
  const toast = useToast()
  const file = useRef<HTMLInputElement>(null)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')

  useEffect(
    () =>
      onDownload((saved) => {
        if (saved) toast({ text: 'Die Sicherung liegt im Ordner Downloads.' })
        else setError('Die Sicherung ließ sich nicht speichern.')
      }),
    [toast],
  )

  const exportData = () => {
    setError('')
    const url = URL.createObjectURL(new Blob([JSON.stringify(store.getData(), null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `focusdesk-${toDateKey(Date.now())}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const importData = async (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0]
    event.target.value = ''
    if (!chosen) return
    const data = parseJson(await chosen.text())
    if (!data) {
      setError('Das ist keine Sicherung aus FocusDesk. Deine Daten sind unverändert.')
      return
    }
    const previous = store.getData()
    store.dispatch({ type: 'data/replace', data })
    onDone()
    toast({
      text: 'Sicherung geladen',
      action: { label: 'Rückgängig', run: () => store.dispatch({ type: 'data/replace', data: previous }) },
    })
  }

  return (
    <div className={styles.data}>
      <h3>Deine Daten</h3>
      <p>
        {isProgram
          ? 'Alles liegt nur auf diesem Computer.'
          : 'Alles liegt nur in diesem Browser. Wenn du die Browserdaten löschst, ist es weg.'}{' '}
        Eine Sicherung kannst du auch auf einem anderen Gerät laden.
      </p>
      {confirming ? (
        <div className={styles.confirm} role="alert">
          <p>Wirklich alle Aufgaben, Notizen und Statistiken löschen? Das lässt sich nicht zurückholen.</p>
          <div className={styles.buttons}>
            <Button
              variant="danger"
              onClick={() => {
                store.dispatch({ type: 'data/replace', data: emptyData() })
                onDone()
                toast({ text: 'Alle Daten gelöscht' })
              }}
            >
              Ja, alles löschen
            </Button>
            <Button onClick={() => setConfirming(false)}>Abbrechen</Button>
          </div>
        </div>
      ) : (
        <div className={styles.buttons}>
          <Button onClick={exportData}>Sicherung speichern</Button>
          <Button onClick={() => file.current?.click()}>Sicherung laden</Button>
          <Button onClick={() => setConfirming(true)}>Alles löschen</Button>
        </div>
      )}
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        hidden
        aria-label="Sicherungsdatei"
        onChange={importData}
      />
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
