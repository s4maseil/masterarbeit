import { useEffect, useMemo, useRef, useState } from 'react'
import type { BreathSession, SessionFeedback } from '../types'
import { useApp } from '../store/AppContext'
import { navigate } from '../hooks/useHashRoute'
import { useBreathSession } from '../hooks/useBreathSession'
import type { SessionSnapshot } from '../hooks/useBreathSession'
import { useDoubleTap } from '../hooks/useDoubleTap'
import { getSessionConfig, clearSessionConfig } from './sessionConfigStore'
import { generateId } from '../services/storage'
import { unlockAudio } from '../services/audio'
import { formatSeconds, formatSecondsPrecise } from '../utils/time'
import { ProgressBar, RatingInput } from '../components/ui'

function phaseLabel(s: SessionSnapshot): string {
  switch (s.phase) {
    case 'idle':
      return 'Vorbereitung'
    case 'countdown':
      return 'Vorbereitung'
    case 'breathing':
      return s.breathDirection === 'inhale' ? 'Einatmen' : 'Ausatmen'
    case 'retention':
      return 'Halte die Luft an'
    case 'recovery':
      return 'Erholungsatem'
    case 'done':
      return 'Session abgeschlossen'
  }
}

export function BreathworkSessionPage() {
  const config = useMemo(() => getSessionConfig(), [])
  const { addSession, stats } = useApp()

  useEffect(() => {
    if (!config) navigate('/breathwork')
  }, [config])

  if (!config) return null

  return (
    <ActiveSession
      config={config}
      addSession={addSession}
      personalBest={stats.personalBestRetentionSeconds}
    />
  )
}

function ActiveSession({
  config,
  addSession,
  personalBest,
}: {
  config: NonNullable<ReturnType<typeof getSessionConfig>>
  addSession: (s: BreathSession) => void
  personalBest: number
}) {
  const engine = useBreathSession(config)
  const { snapshot } = engine
  const [aborted, setAborted] = useState(false)
  const [confirmAbort, setConfirmAbort] = useState(false)
  const startedAtRef = useRef<string>(new Date().toISOString())

  const active =
    snapshot.phase !== 'idle' && snapshot.phase !== 'done'

  // Warnung beim Verlassen/Neuladen während einer aktiven Session
  useEffect(() => {
    if (!active) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [active])

  const onDoubleTap = useDoubleTap(
    engine.endRetention,
    snapshot.phase === 'retention' && !snapshot.paused,
  )

  const longestThisSession = snapshot.retentions.reduce((a, b) => Math.max(a, b), 0)

  const handleStart = () => {
    unlockAudio()
    startedAtRef.current = new Date().toISOString()
    engine.start()
  }

  const handleAbort = () => {
    setConfirmAbort(false)
    setAborted(true)
    engine.abort()
  }

  if (snapshot.phase === 'done') {
    return (
      <SessionSummary
        config={config}
        snapshot={snapshot}
        aborted={aborted}
        startedAt={startedAtRef.current}
        personalBest={personalBest}
        addSession={addSession}
        onRestart={() => {
          setAborted(false)
          engine.reset()
        }}
      />
    )
  }

  // Fortschritt: aktuelle Runde (Atemzüge) und Gesamt-Session (Runden inkl. Phasen-Anteil)
  const roundBreathProgress =
    snapshot.phase === 'breathing'
      ? snapshot.breath - 1 + (snapshot.breathDirection === 'exhale' ? 0.5 : 0)
      : snapshot.phase === 'retention' || snapshot.phase === 'recovery'
        ? config.breathsPerRound
        : 0
  const phaseFraction =
    snapshot.phase === 'breathing'
      ? (roundBreathProgress / config.breathsPerRound) * 0.6
      : snapshot.phase === 'retention'
        ? 0.8
        : snapshot.phase === 'recovery'
          ? 0.95
          : 0
  const sessionProgress = snapshot.phase === 'idle' || snapshot.phase === 'countdown'
    ? 0
    : (snapshot.round - 1 + phaseFraction) / config.rounds

  // Kreis-Animation: Skalierung folgt der Atemphase
  const segProgress =
    snapshot.segmentDuration > 0
      ? 1 - snapshot.segmentRemaining / snapshot.segmentDuration
      : 0
  let circleScale = 1
  if (snapshot.phase === 'breathing') {
    circleScale =
      snapshot.breathDirection === 'inhale' ? 0.7 + 0.3 * segProgress : 1 - 0.3 * segProgress
  } else if (snapshot.phase === 'retention') {
    circleScale = 0.85
  }

  const mainTimer = (() => {
    switch (snapshot.phase) {
      case 'idle':
        return formatSeconds(0)
      case 'countdown':
        return Math.ceil(snapshot.segmentRemaining).toString()
      case 'breathing':
        return snapshot.breath.toString()
      case 'retention':
        return formatSecondsPrecise(snapshot.retentionElapsed)
      case 'recovery':
        return Math.ceil(snapshot.segmentRemaining).toString()
      default:
        return ''
    }
  })()

  return (
    <div className="page session-page">
      <div
        className={`session-stage phase-${snapshot.phase}`}
        onPointerDown={onDoubleTap}
        role="button"
        tabIndex={-1}
        aria-label={
          snapshot.phase === 'retention'
            ? 'Sessionbereich – Doppeltippen beendet die Retention'
            : 'Sessionbereich'
        }
      >
        <p className="session-state" aria-live="polite">
          {snapshot.phase === 'idle'
            ? 'Bereit?'
            : `Runde ${snapshot.round} von ${config.rounds}`}
        </p>

        <div className="breath-circle-wrap">
          <div
            className={`breath-circle${snapshot.paused ? ' paused' : ''}`}
            style={{ transform: `scale(${circleScale.toFixed(3)})` }}
            aria-hidden="true"
          />
          <div className="stage-center">
            <span className="phase-hint">{snapshot.paused ? 'Pausiert' : phaseLabel(snapshot)}</span>
            <span className="big-timer" aria-live="off">
              {mainTimer}
            </span>
            {snapshot.phase === 'breathing' && (
              <span className="sub-hint">
                Atemzug {snapshot.breath} von {config.breathsPerRound}
              </span>
            )}
            {snapshot.phase === 'retention' && (
              <span className="sub-hint">Double Tap oder Button zum Beenden</span>
            )}
          </div>
        </div>

        <div className="session-meta">
          <div>
            <span className="meta-label">Längste Retention (Session)</span>
            <span className="meta-value">{formatSeconds(longestThisSession)}</span>
          </div>
          <div>
            <span className="meta-label">Persönlicher Rekord</span>
            <span className="meta-value">{formatSeconds(Math.max(personalBest, longestThisSession))}</span>
          </div>
        </div>

        <div className="session-progress">
          <span className="meta-label">Runde</span>
          <ProgressBar
            value={roundBreathProgress}
            max={config.breathsPerRound}
            label="Fortschritt der aktuellen Runde"
          />
          <span className="meta-label">Session</span>
          <ProgressBar value={sessionProgress} max={1} label="Fortschritt der gesamten Session" />
        </div>
      </div>

      <div className="session-controls">
        {snapshot.phase === 'idle' && (
          <button className="btn btn-primary btn-lg btn-block" onClick={handleStart}>
            Start
          </button>
        )}
        {active && !snapshot.paused && (
          <button className="btn btn-secondary" onClick={engine.pause}>
            Pause
          </button>
        )}
        {active && snapshot.paused && (
          <button className="btn btn-primary" onClick={engine.resume}>
            Fortsetzen
          </button>
        )}
        {snapshot.phase === 'retention' && !snapshot.paused && (
          <button className="btn btn-primary btn-lg" onClick={engine.endRetention}>
            Retention beenden
          </button>
        )}
        {(snapshot.phase === 'breathing' || snapshot.phase === 'recovery' || snapshot.phase === 'countdown') &&
          !snapshot.paused && (
            <button className="btn btn-ghost" onClick={engine.skipPhase}>
              Zur nächsten Phase
            </button>
          )}
        {active && (
          <button className="btn btn-danger-ghost" onClick={() => setConfirmAbort(true)}>
            Abbrechen
          </button>
        )}
        {snapshot.phase === 'idle' && (
          <button className="btn btn-ghost" onClick={() => navigate('/breathwork')}>
            Zurück zu den Einstellungen
          </button>
        )}
      </div>

      {confirmAbort && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="abort-title">
          <div className="modal card">
            <h2 id="abort-title">Session abbrechen?</h2>
            <p>Du kannst die abgebrochene Session anschließend optional speichern.</p>
            <div className="action-row">
              <button className="btn btn-ghost" onClick={() => setConfirmAbort(false)} autoFocus>
                Weitermachen
              </button>
              <button className="btn btn-danger" onClick={handleAbort}>
                Abbrechen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function SessionSummary({
  config,
  snapshot,
  aborted,
  startedAt,
  personalBest,
  addSession,
  onRestart,
}: {
  config: NonNullable<ReturnType<typeof getSessionConfig>>
  snapshot: SessionSnapshot
  aborted: boolean
  startedAt: string
  personalBest: number
  addSession: (s: BreathSession) => void
  onRestart: () => void
}) {
  const [feedback, setFeedback] = useState<SessionFeedback>({})
  const [note, setNote] = useState(config.note ?? '')
  const [saved, setSaved] = useState(false)

  const retentions = snapshot.retentions
  const longest = retentions.reduce((a, b) => Math.max(a, b), 0)
  const average =
    retentions.length > 0 ? retentions.reduce((a, b) => a + b, 0) / retentions.length : 0
  const isNewRecord = longest > personalBest && longest > 0

  const save = () => {
    const session: BreathSession = {
      id: generateId(),
      startedAt,
      durationSeconds: Math.round(snapshot.totalElapsed),
      rounds: retentions.map((seconds, i) => ({
        round: i + 1,
        breaths: config.breathsPerRound,
        retentionSeconds: seconds,
      })),
      roundsPlanned: config.rounds,
      breathsPerRound: config.breathsPerRound,
      totalBreaths: snapshot.breathsCompleted,
      longestRetentionSeconds: longest,
      averageRetentionSeconds: Math.round(average * 10) / 10,
      aborted,
      name: config.name,
      note: note.trim() || undefined,
      feedback:
        feedback.energy || feedback.focus || feedback.stress || feedback.mood
          ? feedback
          : undefined,
      config,
    }
    addSession(session)
    setSaved(true)
  }

  return (
    <div className="page">
      <h1>{aborted ? 'Session abgebrochen' : 'Session abgeschlossen'}</h1>
      {isNewRecord && !aborted && (
        <p className="record-banner" role="status">
          Neuer persönlicher Rekord: {formatSeconds(longest)}!
        </p>
      )}

      <section className="card">
        <h2>Zusammenfassung</h2>
        <dl className="summary-grid">
          <div>
            <dt>Runden</dt>
            <dd>
              {retentions.length} / {config.rounds}
            </dd>
          </div>
          <div>
            <dt>Atemzüge gesamt</dt>
            <dd>{snapshot.breathsCompleted}</dd>
          </div>
          <div>
            <dt>Gesamtzeit</dt>
            <dd>{formatSeconds(snapshot.totalElapsed)}</dd>
          </div>
          <div>
            <dt>Längste Retention</dt>
            <dd>{formatSeconds(longest)}</dd>
          </div>
          <div>
            <dt>Ø Retention</dt>
            <dd>{formatSeconds(average)}</dd>
          </div>
        </dl>
        {retentions.length > 0 && (
          <ul className="retention-list">
            {retentions.map((r, i) => (
              <li key={i}>
                <span>Runde {i + 1}</span>
                <strong>{formatSeconds(r)}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card form-section" aria-label="Feedback">
        <h2>Wie fühlst du dich?</h2>
        <RatingInput
          label="Energie"
          value={feedback.energy}
          onChange={(v) => setFeedback((f) => ({ ...f, energy: v }))}
        />
        <RatingInput
          label="Fokus"
          value={feedback.focus}
          onChange={(v) => setFeedback((f) => ({ ...f, focus: v }))}
        />
        <RatingInput
          label="Stress"
          value={feedback.stress}
          onChange={(v) => setFeedback((f) => ({ ...f, stress: v }))}
        />
        <RatingInput
          label="Stimmung"
          value={feedback.mood}
          onChange={(v) => setFeedback((f) => ({ ...f, mood: v }))}
        />
        <label className="field">
          <span className="field-label">Notiz</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} />
        </label>
      </section>

      <div className="action-row action-row-wrap">
        {!saved ? (
          <button className="btn btn-primary btn-lg" onClick={save}>
            Session speichern
          </button>
        ) : (
          <p className="saved-note" role="status">
            Gespeichert ✓
          </p>
        )}
        <button
          className="btn btn-secondary"
          onClick={() => {
            onRestart()
          }}
        >
          Neue Session starten
        </button>
        <button
          className="btn btn-ghost"
          onClick={() => {
            clearSessionConfig()
            navigate('/dashboard')
          }}
        >
          Zum Dashboard
        </button>
      </div>
    </div>
  )
}
