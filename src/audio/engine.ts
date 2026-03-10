import { Howl, Howler } from 'howler'
import type { SoundColor } from '../types'

import bassCUrl from '../sounds/bass_c.mp3'
import bassEUrl from '../sounds/bass_e.mp3'
import bassGUrl from '../sounds/bass_g.mp3'
import hhUrl from '../sounds/hh_1.mp3'
import kickUrl from '../sounds/kick_1.mp3'
import snare1Url from '../sounds/snare_1.mp3'
import snare2Url from '../sounds/snare_2.mp3'
import synthCUrl from '../sounds/synth_c.mp3'
import synthEUrl from '../sounds/synth_e.mp3'
import synthGUrl from '../sounds/synth_g.mp3'

/** Map each SoundColor to the sample file it uses. Swap out freely. */
const SOUND_SRCS: Record<SoundColor, string> = {
  cyan: synthCUrl,   // melodic lead
  pink: snare1Url,   // snare / backbeat
  green: bassCUrl,   // bass line
  yellow: kickUrl,   // kick drum
}

/** Individual volume per color (0–1). Adjust programmatically as needed. */
const SOUND_VOLUMES: Record<SoundColor, number> = {
  cyan: 0.8,
  pink: 0.8,
  green: 0.8,
  yellow: 0.8,
}

/** Pre-loaded Howl instances, one per color. */
const howls: Record<SoundColor, Howl> = {
  cyan: new Howl({ src: [SOUND_SRCS.cyan], volume: SOUND_VOLUMES.cyan, preload: true }),
  pink: new Howl({ src: [SOUND_SRCS.pink], volume: SOUND_VOLUMES.pink, preload: true }),
  green: new Howl({ src: [SOUND_SRCS.green], volume: SOUND_VOLUMES.green, preload: true }),
  yellow: new Howl({ src: [SOUND_SRCS.yellow], volume: SOUND_VOLUMES.yellow, preload: true }),
}

/** Play a single sound color immediately. Returns the Howler sound ID. */
export function playSound(color: SoundColor): number {
  return howls[color].play()
}

/** Set volume for a specific color (0–1). */
export function setColorVolume(color: SoundColor, volume: number): void {
  howls[color].volume(volume)
}

/** Set global volume for all sounds (0–1). */
export function setMasterVolume(volume: number): void {
  Howler.volume(volume)
}

/** Swap the audio source for a color at runtime (e.g. for different level themes). */
export function setSoundSrc(color: SoundColor, src: string, volume?: number): void {
  howls[color].unload()
  howls[color] = new Howl({
    src: [src],
    volume: volume ?? SOUND_VOLUMES[color],
    preload: true,
  })
}

/** All available sound files keyed by their short identifier. */
export const SOUND_FILES: Record<string, string> = {
  bass_c: bassCUrl,
  bass_e: bassEUrl,
  bass_g: bassGUrl,
  hh_1: hhUrl,
  kick_1: kickUrl,
  snare_1: snare1Url,
  snare_2: snare2Url,
  synth_c: synthCUrl,
  synth_e: synthEUrl,
  synth_g: synthGUrl,
}

/** Human-readable labels for the sound file identifiers. */
export const SOUND_FILE_LABELS: Record<string, string> = {
  bass_c: 'Bass C',
  bass_e: 'Bass E',
  bass_g: 'Bass G',
  hh_1: 'Hi-Hat',
  kick_1: 'Kick',
  snare_1: 'Snare 1',
  snare_2: 'Snare 2',
  synth_c: 'Synth C',
  synth_e: 'Synth E',
  synth_g: 'Synth G',
}

/** Default color → sound assignment (used when a level has no soundMap). */
export const DEFAULT_SOUND_MAP: Record<SoundColor, string> = {
  cyan: 'synth_c',
  pink: 'snare_1',
  green: 'bass_c',
  yellow: 'kick_1',
}

/**
 * Apply a color → sound-name mapping at runtime.
 * Missing entries fall back to the current assignment (no change).
 */
export function applySoundMap(soundMap: Partial<Record<SoundColor, string>>): void {
  for (const [color, soundName] of Object.entries(soundMap) as [SoundColor, string][]) {
    const url = SOUND_FILES[soundName]
    if (url) {
      setSoundSrc(color, url)
    }
  }
}

// ---------------------------------------------------------------------------
// Metronome click — uses Howler's shared AudioContext so it plays in sync
// ---------------------------------------------------------------------------

let _metroCtx: AudioContext | null = null

function getMetroCtx(): AudioContext {
  // Reuse Howler's context when available to avoid creating a second one
  if (Howler.ctx) {
    return Howler.ctx as AudioContext
  }
  if (!_metroCtx) {
    _metroCtx = new AudioContext()
  }
  return _metroCtx
}

/**
 * Plays a short synthetic click. Pass `accent = true` on beat 1 of every bar
 * for a higher-pitched tick.
 */
export function playMetronomeClick(accent = false): void {
  const ctx = getMetroCtx()
  if (ctx.state === 'suspended') {
    ctx.resume()
  }
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.type = 'sine'
  osc.frequency.value = accent ? 1200 : 800
  gain.gain.setValueAtTime(0.25, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04)
  osc.start(ctx.currentTime)
  osc.stop(ctx.currentTime + 0.04)
}

export { bassCUrl, bassEUrl, bassGUrl, hhUrl, kickUrl, snare1Url, snare2Url, synthCUrl, synthEUrl, synthGUrl }
