import { useMemo, useState } from 'react'
import { useApp } from '../store/AppContext'
import { navigate } from '../hooks/useHashRoute'
import { StatCard } from '../components/ui'
import { BarChart, LineChart } from '../components/Charts'
import { formatDate, formatDateTime, formatDuration, formatSeconds } from '../utils/time'
import { sessionsPerWeek } from '../utils/stats'

const TYPE_LABELS: Record<string, string> = {
  'cold-shower': 'Kalte Dusche',
  'ice-bath': 'Eisbad',
  'cold-walk': 'Kältespaziergang',
  other: 'Andere',
}

export function Dashboard() {
  const { sessions, coldEntries, challenges, stats, deleteSession, deleteColdEntry } = useApp()
  const [confirmDelete, setConfirmDelete] = useState<{ kind: 'session' | 'cold'; id: string } | null>(null)

  const chronological = useMemo(
    () => [...sessions].sort((a, b) => a.startedAt.localeCompare(b.startedAt)),
    [sessions],
  )

  const longestOverTime = chronological.map((s) => ({
    label: formatDate(s.startedAt).slice(0, 5),
    value: s.longestRetentionSeconds,
  }))
  const averageOverTime = chronological.map((s) => ({
    label: formatDate(s.startedAt).slice(0, 5),
    value: s.averageRetentionSeconds,
  }))
  const weekly = useMemo(
    () => sessionsPerWeek(sessions).map((w) => ({ label: w.label, value: w.count })),
    [sessions],
  )

  const lastSession = sessions[0]
  const completedChallenges = challenges.filter((c) => c.status === 'completed')

  return (
    <div className="page">
      <h1>Dashboard</h1>

      <div className="stat-grid">
        <StatCard label="Rekord-Retention" value={formatSeconds(stats.personalBestRetentionSeconds)} />
        <StatCard label="Ø Retention" value={formatSeconds(stats.averageRetentionSeconds)} />
        <StatCard label="Sessions" value={stats.totalSessions.toString()} />
        <StatCard label="Atemzüge gesamt" value={stats.totalBreaths.toLocaleString('de-DE')} />
        <StatCard label="Breathwork-Zeit" value={formatDuration(stats.totalBreathworkSeconds)} />
        <StatCard label="Aktueller Streak" value={`${stats.currentStreak} Tage`} hint={`Längster: ${stats.longestStreak} Tage`} />
        <StatCard label="Kälte-Zeit gesamt" value={formatDuration(stats.coldTotalSeconds)} />
        <StatCard label="Beste Kälte-Zeit" value={formatSeconds(stats.coldBestSeconds)} hint={`${stats.coldEntries} Einträge`} />
      </div>

      {lastSession && (
        <section className="card" aria-label="Letzte Session">
          <h2>Letzte Session</h2>
          <button className="history-item" onClick={() => navigate(`/session-detail/${lastSession.id}`)}>
            <span>
              <strong>{lastSession.name ?? 'Breathwork'}</strong>
              <span className="history-sub">{formatDateTime(lastSession.startedAt)}</span>
            </span>
            <span className="history-value">{formatSeconds(lastSession.longestRetentionSeconds)}</span>
          </button>
        </section>
      )}

      <section className="card" aria-label="Diagramme">
        <h2>Entwicklung</h2>
        <LineChart
          data={longestOverTime}
          title="Längste Retention pro Session (Sekunden)"
          formatValue={(v) => formatSeconds(v)}
        />
        <LineChart
          data={averageOverTime}
          title="Durchschnittliche Retention pro Session (Sekunden)"
          formatValue={(v) => formatSeconds(v)}
        />
        <BarChart data={weekly} title="Sessions pro Woche" />
      </section>

      {completedChallenges.length > 0 && (
        <section className="card" aria-label="Abgeschlossene Challenges">
          <h2>Abgeschlossene Challenges</h2>
          <ul className="plain-list">
            {completedChallenges.map((c) => (
              <li key={c.id}>
                ✓ {c.title}
                {c.completedAt ? ` – ${formatDate(c.completedAt)}` : ''}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card" aria-label="Session-Verlauf">
        <h2>Breathwork-Verlauf</h2>
        {sessions.length === 0 && <p className="chart-empty">Noch keine Sessions gespeichert.</p>}
        <ul className="plain-list">
          {sessions.map((s) => (
            <li key={s.id} className="history-row">
              <button className="history-item" onClick={() => navigate(`/session-detail/${s.id}`)}>
                <span>
                  <strong>
                    {s.name ?? 'Breathwork'}
                    {s.aborted ? ' (abgebrochen)' : ''}
                  </strong>
                  <span className="history-sub">
                    {formatDateTime(s.startedAt)} · {s.rounds.length} Runden
                  </span>
                </span>
                <span className="history-value">{formatSeconds(s.longestRetentionSeconds)}</span>
              </button>
              <button
                className="btn-icon"
                aria-label={`Session vom ${formatDate(s.startedAt)} löschen`}
                onClick={() => setConfirmDelete({ kind: 'session', id: s.id })}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card" aria-label="Cold-Exposure-Verlauf">
        <h2>Cold-Exposure-Verlauf</h2>
        {coldEntries.length === 0 && <p className="chart-empty">Noch keine Einträge gespeichert.</p>}
        <ul className="plain-list">
          {coldEntries.map((e) => (
            <li key={e.id} className="history-row">
              <div className="history-item static">
                <span>
                  <strong>{TYPE_LABELS[e.type] ?? e.type}</strong>
                  <span className="history-sub">
                    {formatDateTime(e.startedAt)}
                    {e.temperatureCelsius !== undefined ? ` · ${e.temperatureCelsius} °C` : ''}
                  </span>
                </span>
                <span className="history-value">{formatSeconds(e.durationSeconds)}</span>
              </div>
              <button
                className="btn-icon"
                aria-label={`Kälte-Eintrag vom ${formatDate(e.startedAt)} löschen`}
                onClick={() => setConfirmDelete({ kind: 'cold', id: e.id })}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      </section>

      {confirmDelete && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="del-title">
          <div className="modal card">
            <h2 id="del-title">Eintrag löschen?</h2>
            <p>Dieser Schritt kann nicht rückgängig gemacht werden.</p>
            <div className="action-row">
              <button className="btn btn-ghost" onClick={() => setConfirmDelete(null)} autoFocus>
                Behalten
              </button>
              <button
                className="btn btn-danger"
                onClick={() => {
                  if (confirmDelete.kind === 'session') deleteSession(confirmDelete.id)
                  else deleteColdEntry(confirmDelete.id)
                  setConfirmDelete(null)
                }}
              >
                Löschen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
