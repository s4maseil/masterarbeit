import { useApp } from '../store/AppContext'
import { navigate } from '../hooks/useHashRoute'
import { formatDateTime, formatSeconds } from '../utils/time'

export function SessionDetail({ id }: { id: string }) {
  const { sessions } = useApp()
  const session = sessions.find((s) => s.id === id)

  if (!session) {
    return (
      <div className="page">
        <h1>Session nicht gefunden</h1>
        <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>
          Zum Dashboard
        </button>
      </div>
    )
  }

  const f = session.feedback

  return (
    <div className="page">
      <h1>{session.name ?? 'Breathwork-Session'}</h1>
      <p className="page-sub">
        {formatDateTime(session.startedAt)}
        {session.aborted ? ' · abgebrochen' : ''}
      </p>

      <section className="card">
        <h2>Überblick</h2>
        <dl className="summary-grid">
          <div>
            <dt>Dauer</dt>
            <dd>{formatSeconds(session.durationSeconds)}</dd>
          </div>
          <div>
            <dt>Runden</dt>
            <dd>
              {session.rounds.length} / {session.roundsPlanned}
            </dd>
          </div>
          <div>
            <dt>Atemzüge</dt>
            <dd>{session.totalBreaths}</dd>
          </div>
          <div>
            <dt>Längste Retention</dt>
            <dd>{formatSeconds(session.longestRetentionSeconds)}</dd>
          </div>
          <div>
            <dt>Ø Retention</dt>
            <dd>{formatSeconds(session.averageRetentionSeconds)}</dd>
          </div>
        </dl>
      </section>

      {session.rounds.length > 0 && (
        <section className="card">
          <h2>Retention je Runde</h2>
          <ul className="retention-list">
            {session.rounds.map((r) => (
              <li key={r.round}>
                <span>Runde {r.round}</span>
                <strong>{formatSeconds(r.retentionSeconds)}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(f || session.note) && (
        <section className="card">
          <h2>Feedback</h2>
          {f && (
            <dl className="summary-grid">
              {f.energy !== undefined && (
                <div>
                  <dt>Energie</dt>
                  <dd>{f.energy}/5</dd>
                </div>
              )}
              {f.focus !== undefined && (
                <div>
                  <dt>Fokus</dt>
                  <dd>{f.focus}/5</dd>
                </div>
              )}
              {f.stress !== undefined && (
                <div>
                  <dt>Stress</dt>
                  <dd>{f.stress}/5</dd>
                </div>
              )}
              {f.mood !== undefined && (
                <div>
                  <dt>Stimmung</dt>
                  <dd>{f.mood}/5</dd>
                </div>
              )}
            </dl>
          )}
          {session.note && <p>{session.note}</p>}
        </section>
      )}

      <button className="btn btn-ghost" onClick={() => navigate('/dashboard')}>
        Zurück zum Dashboard
      </button>
    </div>
  )
}
