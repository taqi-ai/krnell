/**
 * A small synthesiser for interface sounds. No audio files are loaded.
 * The AudioContext is created on the first pointer press or key press, which is what
 * browsers require; anything asked for before that is silently skipped.
 */
import { useSyncExternalStore } from 'react'

export type Sound = 'tick' | 'press' | 'whoosh' | 'chime' | 'on' | 'relay' | 'atlas' | 'inlet'

const STORAGE = 'krnell.sound'

let ctx: AudioContext | null = null
let master: GainNode | null = null
let noise: AudioBuffer | null = null
let enabled = readPreference()
const listeners = new Set<() => void>()
const lastPlayed: Partial<Record<Sound, number>> = {}

function readPreference() {
  try {
    return localStorage.getItem(STORAGE) !== 'off'
  } catch {
    return true
  }
}

function unlock() {
  if (!enabled) return
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    ctx = new Ctor({ latencyHint: 'interactive' })
    const limiter = ctx.createDynamicsCompressor()
    limiter.connect(ctx.destination)
    master = ctx.createGain()
    master.gain.value = 0.5
    master.connect(limiter)
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  if (ctx.state === 'suspended') void ctx.resume()
}

function envelope(at: number, peak: number, attack: number, decay: number) {
  const gain = ctx!.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(peak, at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
  gain.connect(master!)
  return gain
}

function tone(at: number, from: number, to: number, peak: number, decay: number, type: OscillatorType = 'sine', attack = 0.002) {
  const osc = ctx!.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(from, at)
  osc.frequency.exponentialRampToValueAtTime(to, at + attack + decay)
  osc.connect(envelope(at, peak, attack, decay))
  osc.start(at)
  osc.stop(at + attack + decay + 0.02)
}

function hiss(at: number, from: number, to: number, q: number, peak: number, attack: number, decay: number) {
  const src = ctx!.createBufferSource()
  src.buffer = noise
  const band = ctx!.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = q
  band.frequency.setValueAtTime(from, at)
  band.frequency.exponentialRampToValueAtTime(to, at + attack + decay)
  src.connect(band)
  band.connect(envelope(at, peak, attack, decay))
  src.start(at, Math.random() * 0.4)
  src.stop(at + attack + decay + 0.02)
}

const recipes: Record<Sound, (t: number) => void> = {
  tick: (t) => tone(t, 2600, 1900, 0.05, 0.022, 'triangle', 0.001),
  press: (t) => {
    hiss(t, 3400, 2200, 1.4, 0.28, 0.001, 0.022)
    tone(t, 210, 90, 0.22, 0.05, 'sine', 0.001)
    hiss(t + 0.038, 5200, 4200, 2.5, 0.09, 0.001, 0.014)
  },
  whoosh: (t) => {
    hiss(t, 260, 2400, 3.2, 0.16, 0.12, 0.2)
    tone(t, 150, 300, 0.035, 0.24, 'sine', 0.08)
  },
  chime: (t) => {
    ;[659.25, 987.77, 1318.51].forEach((f, i) => {
      tone(t + i * 0.07, f, f, 0.14, 0.55, 'sine', 0.006)
      tone(t + i * 0.07, f * 2.01, f * 2.01, 0.025, 0.28, 'sine', 0.004)
    })
  },
  on: (t) => {
    tone(t, 523.25, 523.25, 0.12, 0.09)
    tone(t + 0.07, 783.99, 783.99, 0.12, 0.14)
  },
  // One short cue per product, so each has a recognisable voice.
  relay: (t) => {
    tone(t, 440, 440, 0.09, 0.12, 'triangle')
    tone(t + 0.06, 660, 660, 0.09, 0.16, 'triangle')
  },
  atlas: (t) => {
    tone(t, 293.66, 293.66, 0.12, 0.18, 'triangle')
    tone(t + 0.05, 440, 440, 0.06, 0.2, 'sine')
  },
  inlet: (t) => {
    tone(t, 880, 587.33, 0.09, 0.16, 'triangle')
    tone(t + 0.07, 392, 392, 0.08, 0.14, 'sine')
  },
}

const spacing: Partial<Record<Sound, number>> = { tick: 70, whoosh: 160, relay: 140, atlas: 140, inlet: 140 }

export function play(sound: Sound) {
  if (!enabled || !ctx || ctx.state === 'closed') return
  const now = performance.now()
  if (now - (lastPlayed[sound] ?? -1e9) < (spacing[sound] ?? 30)) return
  lastPlayed[sound] = now
  recipes[sound](ctx.currentTime + 0.001)
  document.documentElement.dataset.lastSound = sound
}

export function setSoundEnabled(value: boolean) {
  enabled = value
  try {
    localStorage.setItem(STORAGE, value ? 'on' : 'off')
  } catch {
    // Preference is not remembered when storage is blocked.
  }
  if (value) {
    unlock()
    play('on')
  }
  listeners.forEach((l) => l())
}

export function useSoundEnabled() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => enabled,
  )
}

const INTERACTIVE = 'a[href], button:not(:disabled), [role="tab"], [role="option"], summary'

/** Wires hover ticks and press clicks for every control on the page. */
export function installInterfaceSounds() {
  const target = (e: Event) => (e.target instanceof Element ? e.target.closest<HTMLElement>(INTERACTIVE) : null)

  const over = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const el = target(e)
    if (!el || el.dataset.sound === 'none') return
    if (e.relatedTarget instanceof Node && el.contains(e.relatedTarget)) return
    play('tick')
  }
  const down = (e: PointerEvent) => {
    unlock()
    const el = target(e)
    if (el && el.dataset.sound !== 'none' && el.dataset.sound !== 'own' && e.button === 0) play('press')
  }
  const key = (e: KeyboardEvent) => {
    unlock()
    if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return
    const el = target(e)
    if (el && el.dataset.sound !== 'none' && el.dataset.sound !== 'own') play('press')
  }

  document.addEventListener('pointerover', over, { passive: true })
  document.addEventListener('pointerdown', down, { capture: true, passive: true })
  document.addEventListener('keydown', key, { capture: true })
  return () => {
    document.removeEventListener('pointerover', over)
    document.removeEventListener('pointerdown', down, { capture: true })
    document.removeEventListener('keydown', key, { capture: true })
  }
}
