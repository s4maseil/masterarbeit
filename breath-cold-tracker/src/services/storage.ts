// Kleine Storage-Service-Schicht über LocalStorage.
// Alle Schlüssel sind versioniert, damit Daten später migriert werden können.

import type {
  AppSettings,
  BreathSession,
  Challenge,
  ColdExposureEntry,
  ExportBundle,
} from '../types'

const PREFIX = 'bct.v1.'
export const SCHEMA_VERSION = 1

const KEYS = {
  sessions: `${PREFIX}sessions`,
  coldEntries: `${PREFIX}cold`,
  challenges: `${PREFIX}challenges`,
  settings: `${PREFIX}settings`,
} as const

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  volume: 0.6,
  vibrationEnabled: true,
  defaultRounds: 3,
  defaultBreathsPerRound: 30,
  defaultInhaleSeconds: 2,
  defaultExhaleSeconds: 2,
  defaultRecoverySeconds: 15,
  defaultCountdownSeconds: 3,
  defaultRetentionMode: 'manuell',
  defaultRetentionTargetSeconds: 60,
  theme: 'system',
  safetyAccepted: false,
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Speicher voll oder blockiert – App bleibt funktionsfähig, nur ohne Persistenz.
  }
}

export function loadSessions(): BreathSession[] {
  return read<BreathSession[]>(KEYS.sessions, [])
}

export function saveSessions(sessions: BreathSession[]): void {
  write(KEYS.sessions, sessions)
}

export function loadColdEntries(): ColdExposureEntry[] {
  return read<ColdExposureEntry[]>(KEYS.coldEntries, [])
}

export function saveColdEntries(entries: ColdExposureEntry[]): void {
  write(KEYS.coldEntries, entries)
}

export function loadChallenges(): Challenge[] {
  return read<Challenge[]>(KEYS.challenges, [])
}

export function saveChallenges(challenges: Challenge[]): void {
  write(KEYS.challenges, challenges)
}

export function loadSettings(): AppSettings {
  return { ...DEFAULT_SETTINGS, ...read<Partial<AppSettings>>(KEYS.settings, {}) }
}

export function saveSettings(settings: AppSettings): void {
  write(KEYS.settings, settings)
}

export function exportAll(): ExportBundle {
  return {
    app: 'breath-cold-tracker',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    sessions: loadSessions(),
    coldEntries: loadColdEntries(),
    challenges: loadChallenges(),
    settings: loadSettings(),
  }
}

export class ImportError extends Error {}

export function importAll(json: string): ExportBundle {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new ImportError('Die Datei enthält kein gültiges JSON.')
  }
  if (typeof parsed !== 'object' || parsed === null) {
    throw new ImportError('Unerwartetes Datenformat.')
  }
  const bundle = parsed as Partial<ExportBundle>
  if (bundle.app !== 'breath-cold-tracker') {
    throw new ImportError('Die Datei stammt nicht aus dieser App.')
  }
  if (!Array.isArray(bundle.sessions) || !Array.isArray(bundle.coldEntries)) {
    throw new ImportError('Die Datei ist unvollständig oder beschädigt.')
  }
  const challenges = Array.isArray(bundle.challenges) ? bundle.challenges : []
  const settings = { ...DEFAULT_SETTINGS, ...(bundle.settings ?? {}) }
  saveSessions(bundle.sessions)
  saveColdEntries(bundle.coldEntries)
  saveChallenges(challenges)
  saveSettings(settings)
  return {
    app: 'breath-cold-tracker',
    schemaVersion: bundle.schemaVersion ?? SCHEMA_VERSION,
    exportedAt: bundle.exportedAt ?? new Date().toISOString(),
    sessions: bundle.sessions,
    coldEntries: bundle.coldEntries,
    challenges,
    settings,
  }
}

export function clearAll(): void {
  Object.values(KEYS).forEach((key) => localStorage.removeItem(key))
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}
