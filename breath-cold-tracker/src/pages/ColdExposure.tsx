import { useCallback, useEffect, useRef, useState } from 'react'
import type { ColdExposureEntry, ColdExposureType } from '../types'
import { useApp } from '../store/AppContext'
import { navigate } from '../hooks/useHashRoute'
import { generateId } from '../services/storage'
import { unlockAudio, playGong, playSessionEnd } from '../services/audio'
import { vibratePhaseChange } from '../services/vibration'
import { formatSecondsPrecise, formatSeconds } from '../utils/time'
import { COLD_SAFETY_POINTS, SafetyList } from '../components/SafetyNotice'
import { Field, NumberStepper, RatingInput } from '../components/ui'

const TYPE_LABELS: Record<ColdExposureType, string> = {
  'cold-shower': 'Kalte Dusche',
  'ice-bath': 'Eisbad',
  'cold-walk': 'Kältespaziergang',
  other: 'Andere',
}

type TimerState = 'idle' | 'running' | 'paused' | 'finished'

export function ColdExposurePage() {
  const { addColdEntry } = useApp()
  const [type, setType] = useState<ColdExposureType>('cold-shower')
  const [targetMinutes, setTargetMinutes] = useState(2)
  const [state, setState] = useState<TimerState>('idle')
  const [elapsed, setElapsed] = useState(0)
  const [temperature, setTemperature] = useState('')
  const [difficulty, setDifficulty] = useState<number | undefined>()
  const [feeling, setFeeling] = useState<number | undefined>()
  const [note, setNote] = useState('')
  const [saved, setSaved] = useState(false)

  const startRef = useRef(0)
  const pausedAtRef = useRef<number | null>(null)
  const startedAtIso = useRef('')
  const targetReachedRef = useRef(false)

  const targetSeconds = targetMinutes * 60

  useEffect(() => {
    if (state !== 'running') return
    const interval = window.setInterval(() => {
      const e = (performance.now() - startRef.current) / 1000
      setElapsed(e)
      if (!targetReachedRef.current && targetSeconds > 0 && e >= targetSeconds) {
        targetReachedRef.current = true
        playGong()
        vibratePhaseChange()
      }
    }, 100)
    return () => window.clearInterval(interval)
  }, [state, targetSeconds])

  useEffect(() => {
    if (state !== 'running' && state !== 'paused') return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [state])

  const start = useCallback(() => {
    unlockAudio()
    playGong()
    startRef.current = performance.now()
    startedAtIso.current = new Date().toISOString()
    targetReachedRef.current = false
    setElapsed(0)
    setSaved(false)
    setState('running')
  }, [])

  const pause = () => {
    pausedAtRef.current = performance.now()
    setState('paused')
  }

  const resume = () => {
    if (pausedAtRef.current !== null) {
      startRef.current += performance.now() - pausedAtRef.current
      pausedAtRef.current = null
    }
    setState('running')
  }

  const finish = () => {
    if (state === 'paused' && pausedAtRef.current !== null) {
      // Endzeit ist der Pausenzeitpunkt
      setElapsed((pausedAtRef.current - startRef.current) / 1000)
    } else {
      setElapsed((performance.now() - startRef.current) / 1000)
    }
    playSessionEnd()
    vibratePhaseChange()
    setState('finished')
  }

  const save = () => {
    const entry: ColdExposureEntry = {
      id: generateId(),
      startedAt: startedAtIso.current || new Date().toISOString(),
      type,
      durationSeconds: Math.round(elapsed),
      targetSeconds: targetSeconds > 0 ? targetSeconds : undefined,
      temperatureCelsius: temperature.trim() === '' ? undefined : Number(temperature),
      difficulty,
      feelingAfter: feeling,
      note: note.trim() || undefined,
    }
    addColdEntry(entry)
    setSaved(true)
  }

  const resetAll = () => {
    setState('idle')
    setElapsed(0)
    setDifficulty(undefined)
    setFeeling(undefined)
    setNote('')
    setTemperature('')
    setSaved(false)
  }

  return (
    <div className="page">
      <h1>Cold Exposure</h1>

      {state === 'idle' && (
        <>
          <section className="card form-section" aria-label="Art der Kälteexposition">
            <span className="field-label">Art</span>
            <div className="choice-row" role="group" aria-label="Art wählen">
              {(Object.keys(TYPE_LABELS) as ColdExposureType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`chip${type === t ? ' active' : ''}`}
                  aria-pressed={type === t}
                  onClick={() => setType(t)}
                >
                  {TYPE_LABELS[t]}
                </button>
              ))}
            </div>
            <NumberStepper
              label="Zielzeit"
              value={targetMinutes}
              onChange={setTargetMinutes}
              min={0}
              max={30}
              unit="min"
            />
            {targetMinutes === 0 && <p className="field-hint">Ohne Zielzeit: freier Timer.</p>}
          </section>

          <section className="card safety-box" aria-labelledby="cold-safety-title">
            <h2 id="cold-safety-title">Sicherheit bei Kälte</h2>
            <SafetyList points={COLD_SAFETY_POINTS} />
          </section>

          <div className="action-row">
            <button className="btn btn-ghost" onClick={() => navigate('/')}>
              Zurück
            </button>
            <button className="btn btn-primary btn-lg" onClick={start}>
              Timer starten
            </button>
          </div>
        </>
      )}

      {(state === 'running' || state === 'paused') && (
        <div className="session-stage cold-stage">
          <p className="session-state">{TYPE_LABELS[type]}</p>
          <div className="stage-center">
            <span className="phase-hint">{state === 'paused' ? 'Pausiert' : 'Kalt bleiben'}</span>
            <span className="big-timer">{formatSecondsPrecise(elapsed)}</span>
            {targetSeconds > 0 && (
              <span className="sub-hint">
                Ziel: {formatSeconds(targetSeconds)}
                {elapsed >= targetSeconds ? ' – erreicht!' : ''}
              </span>
            )}
          </div>
          <div className="session-controls">
            {state === 'running' ? (
              <button className="btn btn-secondary" onClick={pause}>
                Pause
              </button>
            ) : (
              <button className="btn btn-primary" onClick={resume}>
                Fortsetzen
              </button>
            )}
            <button className="btn btn-primary btn-lg" onClick={finish}>
              Beenden
            </button>
          </div>
        </div>
      )}

      {state === 'finished' && (
        <>
          <section className="card">
            <h2>Geschafft!</h2>
            <p className="big-timer center">{formatSeconds(elapsed)}</p>
            <p className="center sub-hint">{TYPE_LABELS[type]}</p>
          </section>

          <section className="card form-section" aria-label="Details erfassen">
            <Field label="Temperatur (°C, optional)">
              <input
                type="number"
                inputMode="decimal"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                min={-30}
                max={30}
                step={0.5}
              />
            </Field>
            <RatingInput label="Schwierigkeit" value={difficulty} onChange={setDifficulty} />
            <RatingInput label="Gefühl danach" value={feeling} onChange={setFeeling} />
            <Field label="Notiz (optional)">
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} />
            </Field>
          </section>

          <div className="action-row action-row-wrap">
            {!saved ? (
              <button className="btn btn-primary btn-lg" onClick={save}>
                Eintrag speichern
              </button>
            ) : (
              <p className="saved-note" role="status">
                Gespeichert ✓
              </p>
            )}
            <button className="btn btn-secondary" onClick={resetAll}>
              Neuer Timer
            </button>
            <button className="btn btn-ghost" onClick={() => navigate('/dashboard')}>
              Zum Dashboard
            </button>
          </div>
        </>
      )}
    </div>
  )
}
