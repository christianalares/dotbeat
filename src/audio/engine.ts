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

export { bassCUrl, bassEUrl, bassGUrl, hhUrl, kickUrl, snare1Url, snare2Url, synthCUrl, synthEUrl, synthGUrl }
