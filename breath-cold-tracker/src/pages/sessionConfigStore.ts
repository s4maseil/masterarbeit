import type { BreathSessionConfig } from '../types'

// Übergabe der Konfiguration vom Builder an die Session-Seite.
// Bewusst einfach gehalten (kein globaler Store nötig).

let current: BreathSessionConfig | null = null

export function setSessionConfig(config: BreathSessionConfig): void {
  current = config
}

export function getSessionConfig(): BreathSessionConfig | null {
  return current
}

export function clearSessionConfig(): void {
  current = null
}
