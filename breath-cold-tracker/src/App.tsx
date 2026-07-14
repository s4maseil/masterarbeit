import { useHashRoute, navigate } from './hooks/useHashRoute'
import { AppProvider, useApp } from './store/AppContext'
import { SafetyGate } from './components/SafetyNotice'
import { Home } from './pages/Home'
import { BreathworkSetup } from './pages/BreathworkSetup'
import { BreathworkSessionPage } from './pages/BreathworkSession'
import { ColdExposurePage } from './pages/ColdExposure'
import { Dashboard } from './pages/Dashboard'
import { SessionDetail } from './pages/SessionDetail'
import { ChallengesPage } from './pages/Challenges'
import { SettingsPage } from './pages/Settings'

function NavBar({ route }: { route: string }) {
  const items: [string, string, JSX.Element][] = [
    [
      '/',
      'Start',
      <svg key="h" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
      </svg>,
    ],
    [
      '/breathwork',
      'Atmen',
      <svg key="b" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v4M8.5 14.5c1 1.2 2.2 1.8 3.5 1.8s2.5-.6 3.5-1.8" />
      </svg>,
    ],
    [
      '/cold',
      'Kälte',
      <svg key="c" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M12 3v18M5 6.5 19 17.5M19 6.5 5 17.5" />
      </svg>,
    ],
    [
      '/challenges',
      'Challenges',
      <svg key="ch" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 21h8M12 17v4M6 4h12v5a6 6 0 0 1-12 0zM6 6H3a3 3 0 0 0 3 5M18 6h3a3 3 0 0 1-3 5" />
      </svg>,
    ],
    [
      '/dashboard',
      'Progress',
      <svg key="d" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </svg>,
    ],
    [
      '/settings',
      'Mehr',
      <svg key="s" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9l2.1 2.1m10 10 2.1 2.1M19.1 4.9 17 7m-10 10-2.1 2.1" />
      </svg>,
    ],
  ]

  const isActive = (path: string) =>
    path === '/' ? route === '/' : route.startsWith(path)

  return (
    <nav className="navbar" aria-label="Hauptnavigation">
      {items.map(([path, label, icon]) => (
        <button
          key={path}
          className={`nav-item${isActive(path) ? ' active' : ''}`}
          aria-current={isActive(path) ? 'page' : undefined}
          onClick={() => navigate(path)}
        >
          {icon}
          <span>{label}</span>
        </button>
      ))}
    </nav>
  )
}

function Router({ route }: { route: string }) {
  if (route.startsWith('/session-detail/')) {
    return <SessionDetail id={route.slice('/session-detail/'.length)} />
  }
  switch (route) {
    case '/breathwork':
      return <BreathworkSetup />
    case '/session':
      return <BreathworkSessionPage />
    case '/cold':
      return <ColdExposurePage />
    case '/dashboard':
      return <Dashboard />
    case '/challenges':
      return <ChallengesPage />
    case '/settings':
      return <SettingsPage />
    default:
      return <Home />
  }
}

function Shell() {
  const [route] = useHashRoute()
  const { settings, updateSettings } = useApp()

  const inSession = route === '/session'

  return (
    <div className="app-shell">
      {!settings.safetyAccepted && (
        <SafetyGate onAccept={() => updateSettings({ safetyAccepted: true })} />
      )}
      <main className="app-main" id="main">
        <Router route={route} />
      </main>
      {!inSession && <NavBar route={route} />}
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  )
}
