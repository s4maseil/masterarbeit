import { useRef, useState } from 'react'
import type { RetentionMode, ThemePreference } from '../types'
import { useApp } from '../store/AppContext'
import { exportAll, importAll, ImportError } from '../services/storage'
import { NumberStepper } from '../components/ui'
import { SafetyList } from '../components/SafetyNotice'
import { APP_VERSION } from '../version'

export function SettingsPage() {
  const { settings, updateSettings, resetAllData, reloadFromStorage } = useApp()
  const [showSafety, setShowSafety] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [importMessage, setImportMessage] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const doExport = () => {
    const bundle = exportAll()
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `breath-cold-tracker-export-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const doImport = async (file: File) => {
    try {
      const text = await file.text()
      const bundle = importAll(text)
      reloadFromStorage()
      setImportMessage(
        `Import erfolgreich: ${bundle.sessions.length} Sessions, ${bundle.coldEntries.length} Kälte-Einträge.`,
      )
    } catch (err) {
      setImportMessage(
        err instanceof ImportError
          ? `Import fehlgeschlagen: ${err.message}`
          : 'Import fehlgeschlagen: Unbekannter Fehler beim Lesen der Datei.',
      )
    }
  }

  return (
    <div className="page">
      <h1>Einstellungen</h1>

      <section className="card form-section" aria-label="Sound und Vibration">
        <h2>Sound &amp; Vibration</h2>
        <label className="toggle-row">
          <span>Sound</span>
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(e) => updateSettings({ soundEnabled: e.target.checked })}
          />
        </label>
        <label className="field">
          <span className="field-label">Lautstärke: {Math.round(settings.volume * 100)} %</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.volume}
            onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
            disabled={!settings.soundEnabled}
          />
        </label>
        <label className="toggle-row">
          <span>Vibration</span>
          <input
            type="checkbox"
            checked={settings.vibrationEnabled}
            onChange={(e) => updateSettings({ vibrationEnabled: e.target.checked })}
          />
        </label>
      </section>

      <section className="card form-section" aria-label="Standardwerte">
        <h2>Standardwerte für Sessions</h2>
        <NumberStepper
          label="Runden"
          value={settings.defaultRounds}
          onChange={(v) => updateSettings({ defaultRounds: v })}
          min={1}
          max={10}
        />
        <NumberStepper
          label="Atemzüge pro Runde"
          value={settings.defaultBreathsPerRound}
          onChange={(v) => updateSettings({ defaultBreathsPerRound: v })}
          min={10}
          max={60}
          step={5}
        />
        <NumberStepper
          label="Einatmen"
          value={settings.defaultInhaleSeconds}
          onChange={(v) => updateSettings({ defaultInhaleSeconds: v })}
          min={1}
          max={10}
          step={0.5}
          unit="s"
        />
        <NumberStepper
          label="Ausatmen"
          value={settings.defaultExhaleSeconds}
          onChange={(v) => updateSettings({ defaultExhaleSeconds: v })}
          min={1}
          max={10}
          step={0.5}
          unit="s"
        />
        <NumberStepper
          label="Erholungsatem"
          value={settings.defaultRecoverySeconds}
          onChange={(v) => updateSettings({ defaultRecoverySeconds: v })}
          min={5}
          max={60}
          step={5}
          unit="s"
        />
        <NumberStepper
          label="Countdown"
          value={settings.defaultCountdownSeconds}
          onChange={(v) => updateSettings({ defaultCountdownSeconds: v })}
          min={0}
          max={10}
          unit="s"
        />
        <span className="field-label">Standard-Retention-Modus</span>
        <div className="choice-row" role="group" aria-label="Standard-Retention-Modus">
          {(['manuell', 'zielzeit', 'frei'] as RetentionMode[]).map((m) => (
            <button
              key={m}
              type="button"
              className={`chip${settings.defaultRetentionMode === m ? ' active' : ''}`}
              aria-pressed={settings.defaultRetentionMode === m}
              onClick={() => updateSettings({ defaultRetentionMode: m })}
            >
              {m === 'manuell' ? 'Manuell' : m === 'zielzeit' ? 'Zielzeit' : 'Frei'}
            </button>
          ))}
        </div>
      </section>

      <section className="card form-section" aria-label="Darstellung">
        <h2>Darstellung</h2>
        <span className="field-label">Theme</span>
        <div className="choice-row" role="group" aria-label="Theme wählen">
          {(
            [
              ['light', 'Hell'],
              ['dark', 'Dunkel'],
              ['system', 'System'],
            ] as [ThemePreference, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`chip${settings.theme === value ? ' active' : ''}`}
              aria-pressed={settings.theme === value}
              onClick={() => updateSettings({ theme: value })}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="card form-section" aria-label="Daten">
        <h2>Daten</h2>
        <p className="field-hint">
          Alle Daten liegen ausschließlich lokal in deinem Browser. Es gibt keine Cloud und keine
          Accounts.
        </p>
        <div className="action-row action-row-wrap">
          <button className="btn btn-secondary" onClick={doExport}>
            Daten exportieren (JSON)
          </button>
          <button className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}>
            Daten importieren
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="visually-hidden"
            aria-label="JSON-Datei für Import wählen"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void doImport(file)
              e.target.value = ''
            }}
          />
        </div>
        {importMessage && (
          <p role="status" className="field-hint">
            {importMessage}
          </p>
        )}
        <button className="btn btn-danger-ghost" onClick={() => setConfirmReset(true)}>
          Alle Daten löschen …
        </button>
      </section>

      <section className="card form-section" aria-label="Sicherheitshinweis">
        <h2>Sicherheitshinweis</h2>
        <div className="action-row action-row-wrap">
          <button className="btn btn-secondary" onClick={() => setShowSafety((s) => !s)}>
            {showSafety ? 'Hinweis ausblenden' : 'Hinweis anzeigen'}
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => updateSettings({ safetyAccepted: false })}
          >
            Bestätigung zurücksetzen
          </button>
        </div>
        {showSafety && <SafetyList />}
        {!settings.safetyAccepted && (
          <p className="field-hint" role="status">
            Der Sicherheitshinweis wird beim nächsten Aufruf erneut angezeigt.
          </p>
        )}
      </section>

      <p className="disclaimer">
        Breath &amp; Cold Tracker v{APP_VERSION} · Eigenständige, inspirierte App – keine
        offizielle App einer Person oder Marke.
      </p>

      {confirmReset && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="reset-title">
          <div className="modal card">
            <h2 id="reset-title">Wirklich alle Daten löschen?</h2>
            <p>
              Alle Sessions, Kälte-Einträge, Challenges und Einstellungen werden unwiderruflich
              entfernt.
            </p>
            <div className="action-row">
              <button className="btn btn-ghost" onClick={() => setConfirmReset(false)} autoFocus>
                Behalten
              </button>
              <button
                className="btn btn-danger"
                onClick={() => {
                  resetAllData()
                  setConfirmReset(false)
                }}
              >
                Alles löschen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
