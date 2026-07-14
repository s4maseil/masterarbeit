import { navigate } from '../hooks/useHashRoute'
import { useApp } from '../store/AppContext'
import { SafetyList } from '../components/SafetyNotice'
import { formatSeconds } from '../utils/time'

export function Home() {
  const { stats } = useApp()

  return (
    <div className="page">
      <header className="hero">
        <h1>Breath &amp; Cold Tracker</h1>
        <p className="hero-sub">
          Atemarbeit, Retention und Kälteexposition – ruhig, fokussiert, lokal gespeichert.
        </p>
      </header>

      <div className="mode-grid">
        <button className="mode-card card" onClick={() => navigate('/breathwork')}>
          <span className="mode-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <circle cx="12" cy="12" r="8" />
              <path d="M12 8v4M8.5 14.5c1 1.2 2.2 1.8 3.5 1.8s2.5-.6 3.5-1.8" />
            </svg>
          </span>
          <span className="mode-title">Breathwork Session</span>
          <span className="mode-desc">Geführte Atemrunden mit Retention-Tracking</span>
        </button>

        <button className="mode-card card" onClick={() => navigate('/cold')}>
          <span className="mode-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M12 3v18M5 6.5 19 17.5M19 6.5 5 17.5M12 3l-2 2m2-2 2 2M12 21l-2-2m2 2 2-2" />
            </svg>
          </span>
          <span className="mode-title">Cold Exposure Timer</span>
          <span className="mode-desc">Kalte Dusche, Eisbad oder Kältespaziergang</span>
        </button>

        <button className="mode-card card" onClick={() => navigate('/dashboard')}>
          <span className="mode-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
            </svg>
          </span>
          <span className="mode-title">Dashboard / Progress</span>
          <span className="mode-desc">Statistiken, Verlauf und Challenges</span>
        </button>
      </div>

      {stats.totalSessions > 0 && (
        <div className="card home-stats">
          <div>
            <strong>{stats.totalSessions}</strong> Sessions
          </div>
          <div>
            Rekord-Retention: <strong>{formatSeconds(stats.personalBestRetentionSeconds)}</strong>
          </div>
          <div>
            Streak: <strong>{stats.currentStreak} Tage</strong>
          </div>
        </div>
      )}

      <section className="card safety-box" aria-labelledby="home-safety-title">
        <h2 id="home-safety-title">Sicherheit zuerst</h2>
        <SafetyList />
      </section>

      <p className="disclaimer">
        Eigenständige, inspirierte Trainings-App – keine offizielle App einer Person oder Marke.
        Keine medizinische Beratung.
      </p>
    </div>
  )
}
