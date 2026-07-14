// Alle Töne werden zur Laufzeit über die Web Audio API synthetisiert –
// keine externen Audiodateien. Der AudioContext wird erst nach einer
// Nutzerinteraktion erzeugt (Autoplay-Richtlinien der Browser).

let ctx: AudioContext | null = null
let masterGain: GainNode | null = null
let enabled = true
let volume = 0.6

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
    masterGain = ctx.createGain()
    masterGain.gain.value = volume
    masterGain.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') {
    void ctx.resume()
  }
  return ctx
}

/** Muss aus einem Nutzer-Event heraus aufgerufen werden (z. B. Start-Button). */
export function unlockAudio(): void {
  getContext()
}

export function configureAudio(options: { enabled: boolean; volume: number }): void {
  enabled = options.enabled
  volume = Math.min(1, Math.max(0, options.volume))
  if (masterGain && ctx) {
    masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.02)
  }
}

interface ToneOptions {
  frequency: number
  duration: number
  type?: OscillatorType
  gain?: number
  attack?: number
  release?: number
  when?: number
}

function playTone(options: ToneOptions): void {
  if (!enabled) return
  const context = getContext()
  if (!context || !masterGain) return
  const { frequency, duration, type = 'sine', gain = 0.5, attack = 0.02, release = 0.12 } = options
  const start = context.currentTime + (options.when ?? 0)
  const osc = context.createOscillator()
  const env = context.createGain()
  osc.type = type
  osc.frequency.value = frequency
  env.gain.setValueAtTime(0.0001, start)
  env.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0001), start + attack)
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration + release)
  osc.connect(env)
  env.connect(masterGain)
  osc.start(start)
  osc.stop(start + duration + release + 0.05)
}

/** Warmer Gong aus mehreren abklingenden Teiltönen. */
export function playGong(): void {
  if (!enabled) return
  const partials = [
    { frequency: 196, gain: 0.5 },
    { frequency: 294, gain: 0.25 },
    { frequency: 392, gain: 0.15 },
  ]
  partials.forEach((p) =>
    playTone({ frequency: p.frequency, duration: 1.6, gain: p.gain, release: 1.2 }),
  )
}

export function playInhale(): void {
  playTone({ frequency: 440, duration: 0.16, gain: 0.32 })
}

export function playExhale(): void {
  playTone({ frequency: 330, duration: 0.16, gain: 0.28 })
}

export function playRetentionStart(): void {
  playTone({ frequency: 262, duration: 0.5, gain: 0.4, release: 0.5 })
  playTone({ frequency: 196, duration: 0.5, gain: 0.25, release: 0.5, when: 0.05 })
}

export function playRetentionEnd(): void {
  playTone({ frequency: 392, duration: 0.25, gain: 0.4 })
  playTone({ frequency: 523, duration: 0.3, gain: 0.35, when: 0.18 })
}

export function playRecoveryStart(): void {
  playTone({ frequency: 349, duration: 0.35, gain: 0.35 })
}

export function playSessionEnd(): void {
  playTone({ frequency: 392, duration: 0.4, gain: 0.35 })
  playTone({ frequency: 494, duration: 0.4, gain: 0.3, when: 0.25 })
  playTone({ frequency: 587, duration: 0.7, gain: 0.3, when: 0.5, release: 0.8 })
}

export function playCountdownTick(): void {
  playTone({ frequency: 660, duration: 0.07, gain: 0.18 })
}
