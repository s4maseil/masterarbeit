// Vibration mit sauberem Fallback: fehlende Browser-Unterstützung ist kein Fehler.

let enabled = true

export function configureVibration(on: boolean): void {
  enabled = on
}

export function vibrationSupported(): boolean {
  return typeof navigator !== 'undefined' && 'vibrate' in navigator
}

export function vibrate(pattern: number | number[]): void {
  if (!enabled || !vibrationSupported()) return
  try {
    navigator.vibrate(pattern)
  } catch {
    // ignorieren – Vibration ist rein optional
  }
}

export const vibratePhaseChange = () => vibrate(40)
export const vibrateRetentionStart = () => vibrate([60, 40, 60])
export const vibrateRetentionEnd = () => vibrate([40, 30, 40])
