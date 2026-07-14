// Zentrale Datentypen der App

export type BreathPace = 'ruhig' | 'normal' | 'intensiv' | 'benutzerdefiniert'

export type RetentionMode = 'manuell' | 'zielzeit' | 'frei'

export interface BreathSessionConfig {
  rounds: number
  breathsPerRound: number
  inhaleSeconds: number
  exhaleSeconds: number
  pace: BreathPace
  retentionMode: RetentionMode
  retentionTargetSeconds: number
  recoverySeconds: number
  countdownSeconds: number
  soundEnabled: boolean
  vibrationEnabled: boolean
  name?: string
  note?: string
}

export interface BreathRound {
  round: number
  breaths: number
  retentionSeconds: number
}

export interface RetentionEntry {
  date: string
  seconds: number
}

export interface SessionFeedback {
  energy?: number
  focus?: number
  stress?: number
  mood?: number
}

export interface BreathSession {
  id: string
  startedAt: string
  durationSeconds: number
  rounds: BreathRound[]
  roundsPlanned: number
  breathsPerRound: number
  totalBreaths: number
  longestRetentionSeconds: number
  averageRetentionSeconds: number
  aborted: boolean
  name?: string
  note?: string
  feedback?: SessionFeedback
  config: BreathSessionConfig
}

export type ColdExposureType = 'cold-shower' | 'ice-bath' | 'cold-walk' | 'other'

export interface ColdExposureEntry {
  id: string
  startedAt: string
  type: ColdExposureType
  durationSeconds: number
  targetSeconds?: number
  temperatureCelsius?: number
  difficulty?: number
  feelingAfter?: number
  note?: string
}

export type ChallengeStatus = 'not-started' | 'active' | 'paused' | 'completed'

export type ChallengeKind = 'breath' | 'cold' | 'any'

export interface Challenge {
  id: string
  title: string
  description: string
  kind: ChallengeKind
  durationDays: number
  status: ChallengeStatus
  startedAt?: string
  completedAt?: string
  /** ISO-Datum (YYYY-MM-DD) -> manuell abgehakt */
  manualChecks: Record<string, boolean>
  custom?: boolean
}

export type ThemePreference = 'light' | 'dark' | 'system'

export interface AppSettings {
  soundEnabled: boolean
  volume: number
  vibrationEnabled: boolean
  defaultRounds: number
  defaultBreathsPerRound: number
  defaultInhaleSeconds: number
  defaultExhaleSeconds: number
  defaultRecoverySeconds: number
  defaultCountdownSeconds: number
  defaultRetentionMode: RetentionMode
  defaultRetentionTargetSeconds: number
  theme: ThemePreference
  safetyAccepted: boolean
}

export interface UserStats {
  totalSessions: number
  totalBreaths: number
  totalBreathworkSeconds: number
  personalBestRetentionSeconds: number
  averageRetentionSeconds: number
  currentStreak: number
  longestStreak: number
  coldTotalSeconds: number
  coldBestSeconds: number
  coldEntries: number
}

export interface ExportBundle {
  app: string
  schemaVersion: number
  exportedAt: string
  sessions: BreathSession[]
  coldEntries: ColdExposureEntry[]
  challenges: Challenge[]
  settings: AppSettings
}
