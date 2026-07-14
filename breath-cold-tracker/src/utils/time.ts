/** Sekunden -> "m:ss" (z. B. 90 -> "1:30") */
export function formatSeconds(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds))
  const minutes = Math.floor(s / 60)
  const seconds = s % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

/** Sekunden -> "m:ss.z" mit Zehntelsekunde für laufende Timer */
export function formatSecondsPrecise(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds)
  const minutes = Math.floor(s / 60)
  const seconds = Math.floor(s % 60)
  const tenths = Math.floor((s % 1) * 10)
  return `${minutes}:${seconds.toString().padStart(2, '0')}.${tenths}`
}

/** Sekunden -> "1 h 23 min" bzw. "23 min" für Gesamtwerte */
export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds))
  const hours = Math.floor(s / 3600)
  const minutes = Math.floor((s % 3600) / 60)
  if (hours > 0) return `${hours} h ${minutes} min`
  if (minutes > 0) return `${minutes} min`
  return `${s} s`
}

export function formatDate(iso: string): string {
  const date = new Date(iso)
  return date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  return `${formatDate(iso)}, ${date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`
}

/** Lokales Kalenderdatum als YYYY-MM-DD */
export function toDayKey(date: Date): string {
  const y = date.getFullYear()
  const m = (date.getMonth() + 1).toString().padStart(2, '0')
  const d = date.getDate().toString().padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function dayKeyFromIso(iso: string): string {
  return toDayKey(new Date(iso))
}

export function addDays(dayKey: string, days: number): string {
  const [y, m, d] = dayKey.split('-').map(Number)
  const date = new Date(y, m - 1, d + days)
  return toDayKey(date)
}
