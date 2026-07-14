import { useState } from 'react'
import type { BreathPace, BreathSessionConfig, RetentionMode } from '../types'
import { useApp } from '../store/AppContext'
import { navigate } from '../hooks/useHashRoute'
import { Field, NumberStepper } from '../components/ui'
import { setSessionConfig } from './sessionConfigStore'
import { unlockAudio } from '../services/audio'

const PACE_PRESETS: Record<Exclude<BreathPace, 'benutzerdefiniert'>, { inhale: number; exhale: number }> = {
  ruhig: { inhale: 3, exhale: 3 },
  normal: { inhale: 2, exhale: 2 },
  intensiv: { inhale: 1.5, exhale: 1.5 },
}

export function BreathworkSetup() {
  const { settings } = useApp()
  const [rounds, setRounds] = useState(settings.defaultRounds)
  const [breaths, setBreaths] = useState(settings.defaultBreathsPerRound)
  const [pace, setPace] = useState<BreathPace>('normal')
  const [inhale, setInhale] = useState(settings.defaultInhaleSeconds)
  const [exhale, setExhale] = useState(settings.defaultExhaleSeconds)
  const [retentionMode, setRetentionMode] = useState<RetentionMode>(settings.defaultRetentionMode)
  const [retentionTarget, setRetentionTarget] = useState(settings.defaultRetentionTargetSeconds)
  const [recovery, setRecovery] = useState(settings.defaultRecoverySeconds)
  const [countdown, setCountdown] = useState(settings.defaultCountdownSeconds)
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEnabled)
  const [vibrationEnabled, setVibrationEnabled] = useState(settings.vibrationEnabled)
  const [name, setName] = useState('')
  const [note, setNote] = useState('')

  const effectiveInhale = pace === 'benutzerdefiniert' ? inhale : PACE_PRESETS[pace].inhale
  const effectiveExhale = pace === 'benutzerdefiniert' ? exhale : PACE_PRESETS[pace].exhale

  const startSession = () => {
    unlockAudio()
    const config: BreathSessionConfig = {
      rounds,
      breathsPerRound: breaths,
      inhaleSeconds: effectiveInhale,
      exhaleSeconds: effectiveExhale,
      pace,
      retentionMode,
      retentionTargetSeconds: retentionTarget,
      recoverySeconds: recovery,
      countdownSeconds: countdown,
      soundEnabled,
      vibrationEnabled,
      name: name.trim() || undefined,
      note: note.trim() || undefined,
    }
    setSessionConfig(config)
    navigate('/session')
  }

  return (
    <div className="page">
      <h1>Breathwork Session</h1>
      <p className="page-sub">Stelle deine Session ein und starte, wenn du bereit bist.</p>

      <section className="card form-section" aria-label="Runden und Atemzüge">
        <NumberStepper label="Runden" value={rounds} onChange={setRounds} min={1} max={10} />
        <NumberStepper
          label="Atemzüge pro Runde"
          value={breaths}
          onChange={setBreaths}
          min={10}
          max={60}
          step={5}
        />
      </section>

      <section className="card form-section" aria-label="Atemrhythmus">
        <span className="field-label">Atemrhythmus</span>
        <div className="choice-row" role="group" aria-label="Atemrhythmus wählen">
          {(['ruhig', 'normal', 'intensiv', 'benutzerdefiniert'] as BreathPace[]).map((p) => (
            <button
              key={p}
              type="button"
              className={`chip${pace === p ? ' active' : ''}`}
              aria-pressed={pace === p}
              onClick={() => setPace(p)}
            >
              {p === 'benutzerdefiniert' ? 'eigen' : p}
            </button>
          ))}
        </div>
        {pace === 'benutzerdefiniert' ? (
          <>
            <NumberStepper
              label="Einatmen"
              value={inhale}
              onChange={setInhale}
              min={1}
              max={10}
              step={0.5}
              unit="s"
            />
            <NumberStepper
              label="Ausatmen"
              value={exhale}
              onChange={setExhale}
              min={1}
              max={10}
              step={0.5}
              unit="s"
            />
          </>
        ) : (
          <p className="field-hint">
            Einatmen {PACE_PRESETS[pace as Exclude<BreathPace, 'benutzerdefiniert'>].inhale} s ·
            Ausatmen {PACE_PRESETS[pace as Exclude<BreathPace, 'benutzerdefiniert'>].exhale} s
          </p>
        )}
      </section>

      <section className="card form-section" aria-label="Retention">
        <span className="field-label">Retention-Modus</span>
        <div className="choice-row" role="group" aria-label="Retention-Modus wählen">
          <button
            type="button"
            className={`chip${retentionMode === 'manuell' ? ' active' : ''}`}
            aria-pressed={retentionMode === 'manuell'}
            onClick={() => setRetentionMode('manuell')}
          >
            Manuell
          </button>
          <button
            type="button"
            className={`chip${retentionMode === 'zielzeit' ? ' active' : ''}`}
            aria-pressed={retentionMode === 'zielzeit'}
            onClick={() => setRetentionMode('zielzeit')}
          >
            Zielzeit
          </button>
          <button
            type="button"
            className={`chip${retentionMode === 'frei' ? ' active' : ''}`}
            aria-pressed={retentionMode === 'frei'}
            onClick={() => setRetentionMode('frei')}
          >
            Freier Timer
          </button>
        </div>
        {retentionMode === 'zielzeit' && (
          <div className="choice-row" role="group" aria-label="Zielzeit wählen">
            {[30, 60, 90, 120].map((s) => (
              <button
                key={s}
                type="button"
                className={`chip${retentionTarget === s ? ' active' : ''}`}
                aria-pressed={retentionTarget === s}
                onClick={() => setRetentionTarget(s)}
              >
                {s} s
              </button>
            ))}
          </div>
        )}
        {retentionMode === 'manuell' && (
          <p className="field-hint">
            Du beendest die Retention per Button oder Double Tap auf den Sessionbereich.
          </p>
        )}
        {retentionMode === 'frei' && (
          <p className="field-hint">Der Timer zählt frei hoch, bis du die Retention beendest.</p>
        )}
      </section>

      <section className="card form-section" aria-label="Weitere Einstellungen">
        <NumberStepper
          label="Erholungsatem"
          value={recovery}
          onChange={setRecovery}
          min={5}
          max={60}
          step={5}
          unit="s"
        />
        <NumberStepper
          label="Countdown vor Start"
          value={countdown}
          onChange={setCountdown}
          min={0}
          max={10}
          unit="s"
        />
        <label className="toggle-row">
          <span>Sound</span>
          <input
            type="checkbox"
            checked={soundEnabled}
            onChange={(e) => setSoundEnabled(e.target.checked)}
          />
        </label>
        <label className="toggle-row">
          <span>Vibration</span>
          <input
            type="checkbox"
            checked={vibrationEnabled}
            onChange={(e) => setVibrationEnabled(e.target.checked)}
          />
        </label>
      </section>

      <section className="card form-section" aria-label="Name und Notiz">
        <Field label="Session-Name (optional)">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="z. B. Morgenroutine"
            maxLength={60}
          />
        </Field>
        <Field label="Notiz (optional)">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            maxLength={500}
          />
        </Field>
      </section>

      <div className="action-row">
        <button className="btn btn-ghost" onClick={() => navigate('/')}>
          Zurück
        </button>
        <button className="btn btn-primary btn-lg" onClick={startSession}>
          Session starten
        </button>
      </div>
    </div>
  )
}
