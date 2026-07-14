import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import type {
  AppSettings,
  BreathSession,
  Challenge,
  ColdExposureEntry,
  UserStats,
} from '../types'
import {
  loadChallenges,
  loadColdEntries,
  loadSessions,
  loadSettings,
  saveChallenges,
  saveColdEntries,
  saveSessions,
  saveSettings,
  clearAll,
} from '../services/storage'
import { configureAudio } from '../services/audio'
import { configureVibration } from '../services/vibration'
import { computeStats } from '../utils/stats'

interface AppContextValue {
  sessions: BreathSession[]
  coldEntries: ColdExposureEntry[]
  challenges: Challenge[]
  settings: AppSettings
  stats: UserStats
  addSession: (session: BreathSession) => void
  deleteSession: (id: string) => void
  addColdEntry: (entry: ColdExposureEntry) => void
  deleteColdEntry: (id: string) => void
  setChallenges: (challenges: Challenge[]) => void
  updateSettings: (patch: Partial<AppSettings>) => void
  resetAllData: () => void
  reloadFromStorage: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [sessions, setSessions] = useState<BreathSession[]>(() => loadSessions())
  const [coldEntries, setColdEntries] = useState<ColdExposureEntry[]>(() => loadColdEntries())
  const [challenges, setChallengesState] = useState<Challenge[]>(() => loadChallenges())
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings())

  useEffect(() => {
    configureAudio({ enabled: settings.soundEnabled, volume: settings.volume })
    configureVibration(settings.vibrationEnabled)
  }, [settings.soundEnabled, settings.volume, settings.vibrationEnabled])

  useEffect(() => {
    const root = document.documentElement
    if (settings.theme === 'system') {
      root.removeAttribute('data-theme')
    } else {
      root.setAttribute('data-theme', settings.theme)
    }
  }, [settings.theme])

  const addSession = useCallback((session: BreathSession) => {
    setSessions((prev) => {
      const next = [session, ...prev]
      saveSessions(next)
      return next
    })
  }, [])

  const deleteSession = useCallback((id: string) => {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id)
      saveSessions(next)
      return next
    })
  }, [])

  const addColdEntry = useCallback((entry: ColdExposureEntry) => {
    setColdEntries((prev) => {
      const next = [entry, ...prev]
      saveColdEntries(next)
      return next
    })
  }, [])

  const deleteColdEntry = useCallback((id: string) => {
    setColdEntries((prev) => {
      const next = prev.filter((e) => e.id !== id)
      saveColdEntries(next)
      return next
    })
  }, [])

  const setChallenges = useCallback((next: Challenge[]) => {
    setChallengesState(next)
    saveChallenges(next)
  }, [])

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      saveSettings(next)
      return next
    })
  }, [])

  const resetAllData = useCallback(() => {
    clearAll()
    setSessions([])
    setColdEntries([])
    setChallengesState([])
    setSettings(loadSettings())
  }, [])

  const reloadFromStorage = useCallback(() => {
    setSessions(loadSessions())
    setColdEntries(loadColdEntries())
    setChallengesState(loadChallenges())
    setSettings(loadSettings())
  }, [])

  const stats = useMemo(() => computeStats(sessions, coldEntries), [sessions, coldEntries])

  const value = useMemo<AppContextValue>(
    () => ({
      sessions,
      coldEntries,
      challenges,
      settings,
      stats,
      addSession,
      deleteSession,
      addColdEntry,
      deleteColdEntry,
      setChallenges,
      updateSettings,
      resetAllData,
      reloadFromStorage,
    }),
    [
      sessions,
      coldEntries,
      challenges,
      settings,
      stats,
      addSession,
      deleteSession,
      addColdEntry,
      deleteColdEntry,
      setChallenges,
      updateSettings,
      resetAllData,
      reloadFromStorage,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp muss innerhalb von <AppProvider> verwendet werden.')
  return ctx
}
