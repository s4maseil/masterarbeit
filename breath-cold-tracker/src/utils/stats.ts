import type { BreathSession, ColdExposureEntry, UserStats } from '../types'
import { addDays, dayKeyFromIso, toDayKey } from './time'

export function computeStats(
  sessions: BreathSession[],
  coldEntries: ColdExposureEntry[],
): UserStats {
  const totalSessions = sessions.length
  const totalBreaths = sessions.reduce((sum, s) => sum + s.totalBreaths, 0)
  const totalBreathworkSeconds = sessions.reduce((sum, s) => sum + s.durationSeconds, 0)
  const personalBestRetentionSeconds = sessions.reduce(
    (best, s) => Math.max(best, s.longestRetentionSeconds),
    0,
  )
  const allRetentions = sessions.flatMap((s) => s.rounds.map((r) => r.retentionSeconds))
  const averageRetentionSeconds =
    allRetentions.length > 0
      ? allRetentions.reduce((a, b) => a + b, 0) / allRetentions.length
      : 0

  const coldTotalSeconds = coldEntries.reduce((sum, e) => sum + e.durationSeconds, 0)
  const coldBestSeconds = coldEntries.reduce((best, e) => Math.max(best, e.durationSeconds), 0)

  const { current, longest } = computeStreaks(sessions, coldEntries)

  return {
    totalSessions,
    totalBreaths,
    totalBreathworkSeconds,
    personalBestRetentionSeconds,
    averageRetentionSeconds,
    currentStreak: current,
    longestStreak: longest,
    coldTotalSeconds,
    coldBestSeconds,
    coldEntries: coldEntries.length,
  }
}

/** Tage mit mindestens einer Aktivität (Breathwork oder Cold Exposure) */
export function activityDays(
  sessions: BreathSession[],
  coldEntries: ColdExposureEntry[],
): Set<string> {
  const days = new Set<string>()
  sessions.forEach((s) => days.add(dayKeyFromIso(s.startedAt)))
  coldEntries.forEach((e) => days.add(dayKeyFromIso(e.startedAt)))
  return days
}

export function computeStreaks(
  sessions: BreathSession[],
  coldEntries: ColdExposureEntry[],
): { current: number; longest: number } {
  const days = activityDays(sessions, coldEntries)
  if (days.size === 0) return { current: 0, longest: 0 }

  const sorted = [...days].sort()
  let longest = 1
  let run = 1
  for (let i = 1; i < sorted.length; i++) {
    if (addDays(sorted[i - 1], 1) === sorted[i]) {
      run += 1
      longest = Math.max(longest, run)
    } else {
      run = 1
    }
  }

  // Aktueller Streak: zählt rückwärts ab heute (oder gestern, falls heute noch nichts war).
  const today = toDayKey(new Date())
  let cursor = days.has(today) ? today : addDays(today, -1)
  let current = 0
  while (days.has(cursor)) {
    current += 1
    cursor = addDays(cursor, -1)
  }
  return { current, longest }
}

/** Sessions pro Kalenderwoche (letzte n Wochen), älteste zuerst. */
export function sessionsPerWeek(
  sessions: BreathSession[],
  weeks = 8,
): { label: string; count: number }[] {
  const now = new Date()
  const result: { label: string; count: number }[] = []
  for (let w = weeks - 1; w >= 0; w--) {
    const end = new Date(now)
    end.setDate(end.getDate() - w * 7)
    const start = new Date(end)
    start.setDate(start.getDate() - 6)
    start.setHours(0, 0, 0, 0)
    const endOfDay = new Date(end)
    endOfDay.setHours(23, 59, 59, 999)
    const count = sessions.filter((s) => {
      const t = new Date(s.startedAt).getTime()
      return t >= start.getTime() && t <= endOfDay.getTime()
    }).length
    const label = `${start.getDate()}.${start.getMonth() + 1}.`
    result.push({ label, count })
  }
  return result
}
