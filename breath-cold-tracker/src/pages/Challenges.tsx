import { useMemo, useState } from 'react'
import type { Challenge, ChallengeKind } from '../types'
import { useApp } from '../store/AppContext'
import { generateId } from '../services/storage'
import { addDays, dayKeyFromIso, toDayKey } from '../utils/time'
import { ProgressBar, Field, NumberStepper } from '../components/ui'

const TEMPLATES: Omit<Challenge, 'id' | 'status' | 'manualChecks'>[] = [
  {
    title: '7-Tage Breathwork Challenge',
    description: 'Eine Breathwork-Session an 7 Tagen.',
    kind: 'breath',
    durationDays: 7,
  },
  {
    title: '14-Tage Cold Shower Challenge',
    description: 'Kälteexposition an 14 Tagen.',
    kind: 'cold',
    durationDays: 14,
  },
  {
    title: '30-Tage Consistency Challenge',
    description: 'Breathwork oder Kälte – Hauptsache dranbleiben, 30 Tage lang.',
    kind: 'any',
    durationDays: 30,
  },
]

const KIND_LABELS: Record<ChallengeKind, string> = {
  breath: 'Breathwork',
  cold: 'Kälte',
  any: 'Beliebig',
}

const STATUS_LABELS: Record<Challenge['status'], string> = {
  'not-started': 'Nicht gestartet',
  active: 'Aktiv',
  paused: 'Pausiert',
  completed: 'Abgeschlossen',
}

export function ChallengesPage() {
  const { challenges, setChallenges, sessions, coldEntries } = useApp()
  const [showCustomForm, setShowCustomForm] = useState(false)
  const [customTitle, setCustomTitle] = useState('')
  const [customDays, setCustomDays] = useState(7)
  const [customKind, setCustomKind] = useState<ChallengeKind>('any')

  // Tage mit passender Aktivität je Kategorie
  const activityByKind = useMemo(() => {
    const breath = new Set<string>()
    const cold = new Set<string>()
    sessions.forEach((s) => breath.add(dayKeyFromIso(s.startedAt)))
    coldEntries.forEach((e) => cold.add(dayKeyFromIso(e.startedAt)))
    const any = new Set([...breath, ...cold])
    return { breath, cold, any }
  }, [sessions, coldEntries])

  const daySatisfied = (c: Challenge, day: string): boolean =>
    c.manualChecks[day] === true || activityByKind[c.kind].has(day)

  const progressOf = (c: Challenge) => {
    if (!c.startedAt) return { done: 0, streak: 0, today: false }
    const startDay = dayKeyFromIso(c.startedAt)
    const today = toDayKey(new Date())
    let done = 0
    let cursor = startDay
    for (let i = 0; i < c.durationDays; i++) {
      if (cursor > today) break
      if (daySatisfied(c, cursor)) done += 1
      cursor = addDays(cursor, 1)
    }
    // Streak: zusammenhängende erfüllte Tage bis heute (oder gestern)
    let streak = 0
    let back = daySatisfied(c, today) ? today : addDays(today, -1)
    while (back >= startDay && daySatisfied(c, back)) {
      streak += 1
      back = addDays(back, -1)
    }
    return { done, streak, today: daySatisfied(c, today) }
  }

  const update = (id: string, patch: Partial<Challenge>) => {
    setChallenges(challenges.map((c) => (c.id === id ? { ...c, ...patch } : c)))
  }

  const startTemplate = (t: (typeof TEMPLATES)[number]) => {
    const challenge: Challenge = {
      ...t,
      id: generateId(),
      status: 'active',
      startedAt: new Date().toISOString(),
      manualChecks: {},
    }
    setChallenges([...challenges, challenge])
  }

  const toggleToday = (c: Challenge) => {
    const today = toDayKey(new Date())
    const manualChecks = { ...c.manualChecks, [today]: !(c.manualChecks[today] === true) }
    update(c.id, { manualChecks })
  }

  const checkCompletion = (c: Challenge) => {
    const { done } = progressOf(c)
    if (done >= c.durationDays && c.status !== 'completed') {
      update(c.id, { status: 'completed', completedAt: new Date().toISOString() })
    }
  }

  const activeIds = new Set(challenges.map((c) => c.title))
  const availableTemplates = TEMPLATES.filter((t) => !activeIds.has(t.title))

  const createCustom = () => {
    if (!customTitle.trim()) return
    const challenge: Challenge = {
      id: generateId(),
      title: customTitle.trim(),
      description: `${customDays} Tage · ${KIND_LABELS[customKind]}`,
      kind: customKind,
      durationDays: customDays,
      status: 'active',
      startedAt: new Date().toISOString(),
      manualChecks: {},
      custom: true,
    }
    setChallenges([...challenges, challenge])
    setShowCustomForm(false)
    setCustomTitle('')
  }

  return (
    <div className="page">
      <h1>Challenges</h1>
      <p className="page-sub">
        Tage zählen automatisch, wenn du an dem Tag eine passende Session gespeichert hast – oder
        hake manuell ab.
      </p>

      {challenges.map((c) => {
        const p = progressOf(c)
        // Abschluss beim Rendern prüfen (idempotent)
        if (c.status === 'active' && p.done >= c.durationDays) {
          queueMicrotask(() => checkCompletion(c))
        }
        return (
          <section key={c.id} className={`card challenge-card status-${c.status}`}>
            <div className="challenge-head">
              <h2>{c.title}</h2>
              <span className={`badge badge-${c.status}`}>{STATUS_LABELS[c.status]}</span>
            </div>
            <p className="challenge-desc">{c.description}</p>
            <ProgressBar value={p.done} max={c.durationDays} label={`Fortschritt ${c.title}`} />
            <p className="challenge-progress">
              {p.done} / {c.durationDays} Tage
              {c.status !== 'completed' && p.streak > 0 && ` · Streak: ${p.streak} Tage`}
            </p>
            <div className="action-row action-row-wrap">
              {c.status === 'active' && (
                <>
                  <button
                    className={`btn ${p.today ? 'btn-secondary' : 'btn-primary'}`}
                    onClick={() => toggleToday(c)}
                    aria-pressed={p.today}
                  >
                    {p.today ? 'Heute erledigt ✓' : 'Heute abhaken'}
                  </button>
                  <button className="btn btn-ghost" onClick={() => update(c.id, { status: 'paused' })}>
                    Pausieren
                  </button>
                </>
              )}
              {c.status === 'paused' && (
                <button className="btn btn-primary" onClick={() => update(c.id, { status: 'active' })}>
                  Fortsetzen
                </button>
              )}
              {c.status !== 'completed' && (
                <button
                  className="btn btn-danger-ghost"
                  onClick={() => setChallenges(challenges.filter((x) => x.id !== c.id))}
                >
                  Entfernen
                </button>
              )}
            </div>
          </section>
        )
      })}

      {availableTemplates.length > 0 && (
        <section className="card" aria-label="Neue Challenges">
          <h2>Neue Challenge starten</h2>
          <ul className="plain-list">
            {availableTemplates.map((t) => (
              <li key={t.title} className="challenge-template">
                <div>
                  <strong>{t.title}</strong>
                  <span className="history-sub">{t.description}</span>
                </div>
                <button className="btn btn-primary" onClick={() => startTemplate(t)}>
                  Starten
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card" aria-label="Eigene Challenge">
        {!showCustomForm ? (
          <button className="btn btn-secondary" onClick={() => setShowCustomForm(true)}>
            Eigene Challenge erstellen
          </button>
        ) : (
          <div className="form-section">
            <Field label="Titel">
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                maxLength={60}
                placeholder="z. B. 10 Tage Morgenatmung"
              />
            </Field>
            <NumberStepper label="Dauer" value={customDays} onChange={setCustomDays} min={3} max={90} unit="Tage" />
            <span className="field-label">Art</span>
            <div className="choice-row" role="group" aria-label="Art der Challenge">
              {(['breath', 'cold', 'any'] as ChallengeKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  className={`chip${customKind === k ? ' active' : ''}`}
                  aria-pressed={customKind === k}
                  onClick={() => setCustomKind(k)}
                >
                  {KIND_LABELS[k]}
                </button>
              ))}
            </div>
            <div className="action-row">
              <button className="btn btn-ghost" onClick={() => setShowCustomForm(false)}>
                Abbrechen
              </button>
              <button className="btn btn-primary" onClick={createCustom} disabled={!customTitle.trim()}>
                Challenge starten
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
