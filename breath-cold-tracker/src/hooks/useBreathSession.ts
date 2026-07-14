import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { BreathSessionConfig } from '../types'
import {
  playCountdownTick,
  playExhale,
  playGong,
  playInhale,
  playRecoveryStart,
  playRetentionEnd,
  playRetentionStart,
  playSessionEnd,
} from '../services/audio'
import {
  vibratePhaseChange,
  vibrateRetentionEnd,
  vibrateRetentionStart,
} from '../services/vibration'

export type SessionPhase =
  | 'idle'
  | 'countdown'
  | 'breathing'
  | 'retention'
  | 'recovery'
  | 'done'

export type BreathDirection = 'inhale' | 'exhale'

export interface SessionSnapshot {
  phase: SessionPhase
  paused: boolean
  round: number
  breath: number
  breathDirection: BreathDirection
  /** Restzeit des aktuellen Segments (Countdown, Atemzug-Teil, Recovery) in Sekunden */
  segmentRemaining: number
  /** Dauer des aktuellen Segments in Sekunden */
  segmentDuration: number
  /** Laufende Retention-Zeit in Sekunden */
  retentionElapsed: number
  /** Abgeschlossene Retention-Zeiten je Runde */
  retentions: number[]
  /** Gesamtdauer der Session ohne Pausen in Sekunden */
  totalElapsed: number
  /** Bereits absolvierte Atemzüge über alle Runden */
  breathsCompleted: number
}

const TICK_MS = 100

interface EngineRefs {
  phase: SessionPhase
  round: number
  breath: number
  breathDirection: BreathDirection
  segmentStart: number
  segmentDuration: number
  retentions: number[]
  breathsCompleted: number
  sessionStart: number
  pausedAt: number | null
  countdownLastTick: number
}

function initialSnapshot(): SessionSnapshot {
  return {
    phase: 'idle',
    paused: false,
    round: 1,
    breath: 1,
    breathDirection: 'inhale',
    segmentRemaining: 0,
    segmentDuration: 0,
    retentionElapsed: 0,
    retentions: [],
    totalElapsed: 0,
    breathsCompleted: 0,
  }
}

/**
 * Zustandsmaschine für die geführte Breathwork-Session.
 * Zeitmessung über performance.now(); Pausen verschieben die Startzeitpunkte,
 * sodass während einer Pause keine Zeit weiterläuft.
 */
export function useBreathSession(config: BreathSessionConfig) {
  const [snapshot, setSnapshot] = useState<SessionSnapshot>(initialSnapshot)
  const refs = useRef<EngineRefs>({
    phase: 'idle',
    round: 1,
    breath: 1,
    breathDirection: 'inhale',
    segmentStart: 0,
    segmentDuration: 0,
    retentions: [],
    breathsCompleted: 0,
    sessionStart: 0,
    pausedAt: null,
    countdownLastTick: -1,
  })
  const configRef = useRef(config)
  configRef.current = config

  const publish = useCallback(() => {
    const r = refs.current
    const now = performance.now()
    const effectiveNow = r.pausedAt ?? now
    const segmentElapsed = (effectiveNow - r.segmentStart) / 1000
    setSnapshot({
      phase: r.phase,
      paused: r.pausedAt !== null,
      round: r.round,
      breath: r.breath,
      breathDirection: r.breathDirection,
      segmentRemaining: Math.max(0, r.segmentDuration - segmentElapsed),
      segmentDuration: r.segmentDuration,
      retentionElapsed: r.phase === 'retention' ? Math.max(0, segmentElapsed) : 0,
      retentions: [...r.retentions],
      totalElapsed: r.sessionStart === 0 ? 0 : (effectiveNow - r.sessionStart) / 1000,
      breathsCompleted: r.breathsCompleted,
    })
  }, [])

  const enterSegment = useCallback((duration: number) => {
    const r = refs.current
    r.segmentStart = performance.now()
    r.segmentDuration = duration
  }, [])

  const startBreath = useCallback(
    (direction: BreathDirection) => {
      const r = refs.current
      const cfg = configRef.current
      r.breathDirection = direction
      enterSegment(direction === 'inhale' ? cfg.inhaleSeconds : cfg.exhaleSeconds)
      if (direction === 'inhale') playInhale()
      else playExhale()
    },
    [enterSegment],
  )

  const beginBreathing = useCallback(
    (round: number) => {
      const r = refs.current
      r.phase = 'breathing'
      r.round = round
      r.breath = 1
      vibratePhaseChange()
      startBreath('inhale')
    },
    [startBreath],
  )

  const beginRetention = useCallback(() => {
    const r = refs.current
    const cfg = configRef.current
    r.phase = 'retention'
    enterSegment(cfg.retentionMode === 'zielzeit' ? cfg.retentionTargetSeconds : 0)
    playRetentionStart()
    vibrateRetentionStart()
  }, [enterSegment])

  const beginRecovery = useCallback(() => {
    const r = refs.current
    r.phase = 'recovery'
    enterSegment(configRef.current.recoverySeconds)
    playRecoveryStart()
    vibratePhaseChange()
  }, [enterSegment])

  const finishSession = useCallback(() => {
    const r = refs.current
    r.phase = 'done'
    r.pausedAt = null
    playSessionEnd()
    vibratePhaseChange()
  }, [])

  /** Beendet die Retention exakt zum Aufrufzeitpunkt und speichert die gemessene Zeit. */
  const endRetention = useCallback(() => {
    const r = refs.current
    if (r.phase !== 'retention' || r.pausedAt !== null) return
    const elapsed = (performance.now() - r.segmentStart) / 1000
    r.retentions.push(Math.round(elapsed * 10) / 10)
    playRetentionEnd()
    vibrateRetentionEnd()
    if (r.round >= configRef.current.rounds && configRef.current.recoverySeconds <= 0) {
      finishSession()
    } else {
      beginRecovery()
    }
    publish()
  }, [beginRecovery, finishSession, publish])

  const tick = useCallback(() => {
    const r = refs.current
    if (r.pausedAt !== null || r.phase === 'idle' || r.phase === 'done') return
    const cfg = configRef.current
    const now = performance.now()
    const segmentElapsed = (now - r.segmentStart) / 1000

    switch (r.phase) {
      case 'countdown': {
        const remaining = Math.ceil(r.segmentDuration - segmentElapsed)
        if (remaining !== r.countdownLastTick && remaining > 0) {
          r.countdownLastTick = remaining
          playCountdownTick()
        }
        if (segmentElapsed >= r.segmentDuration) {
          playGong()
          beginBreathing(1)
        }
        break
      }
      case 'breathing': {
        if (segmentElapsed >= r.segmentDuration) {
          if (r.breathDirection === 'inhale') {
            startBreath('exhale')
          } else {
            r.breathsCompleted += 1
            if (r.breath >= cfg.breathsPerRound) {
              beginRetention()
            } else {
              r.breath += 1
              startBreath('inhale')
            }
          }
        }
        break
      }
      case 'retention': {
        if (cfg.retentionMode === 'zielzeit' && segmentElapsed >= cfg.retentionTargetSeconds) {
          endRetention()
          return
        }
        break
      }
      case 'recovery': {
        if (segmentElapsed >= r.segmentDuration) {
          if (r.round >= cfg.rounds) {
            finishSession()
          } else {
            beginBreathing(r.round + 1)
          }
        }
        break
      }
    }
    publish()
  }, [beginBreathing, beginRetention, endRetention, finishSession, publish, startBreath])

  useEffect(() => {
    const interval = window.setInterval(tick, TICK_MS)
    return () => window.clearInterval(interval)
  }, [tick])

  const start = useCallback(() => {
    const r = refs.current
    if (r.phase !== 'idle') return
    const cfg = configRef.current
    r.sessionStart = performance.now()
    r.retentions = []
    r.breathsCompleted = 0
    r.countdownLastTick = -1
    if (cfg.countdownSeconds > 0) {
      r.phase = 'countdown'
      enterSegment(cfg.countdownSeconds)
    } else {
      playGong()
      beginBreathing(1)
    }
    publish()
  }, [beginBreathing, enterSegment, publish])

  const pause = useCallback(() => {
    const r = refs.current
    if (r.pausedAt !== null || r.phase === 'idle' || r.phase === 'done') return
    r.pausedAt = performance.now()
    publish()
  }, [publish])

  const resume = useCallback(() => {
    const r = refs.current
    if (r.pausedAt === null) return
    const pauseDuration = performance.now() - r.pausedAt
    r.segmentStart += pauseDuration
    r.sessionStart += pauseDuration
    r.pausedAt = null
    publish()
  }, [publish])

  /** Springt zur nächsten Phase (Atmen -> Retention, Recovery -> nächste Runde). */
  const skipPhase = useCallback(() => {
    const r = refs.current
    if (r.pausedAt !== null) return
    if (r.phase === 'breathing') {
      beginRetention()
      publish()
    } else if (r.phase === 'recovery') {
      if (r.round >= configRef.current.rounds) finishSession()
      else beginBreathing(r.round + 1)
      publish()
    } else if (r.phase === 'countdown') {
      playGong()
      beginBreathing(1)
      publish()
    }
  }, [beginBreathing, beginRetention, finishSession, publish])

  const abort = useCallback(() => {
    const r = refs.current
    r.phase = 'done'
    r.pausedAt = null
    publish()
  }, [publish])

  const reset = useCallback(() => {
    refs.current = {
      phase: 'idle',
      round: 1,
      breath: 1,
      breathDirection: 'inhale',
      segmentStart: 0,
      segmentDuration: 0,
      retentions: [],
      breathsCompleted: 0,
      sessionStart: 0,
      pausedAt: null,
      countdownLastTick: -1,
    }
    setSnapshot(initialSnapshot())
  }, [])

  return useMemo(
    () => ({ snapshot, start, pause, resume, endRetention, skipPhase, abort, reset }),
    [snapshot, start, pause, resume, endRetention, skipPhase, abort, reset],
  )
}
