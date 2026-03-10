export type SoundColor = 'cyan' | 'pink' | 'green' | 'yellow'

export interface PlacedDot {
  row: number
  col: number
  color: SoundColor
  /** When true the bouncing dot passes through silently — no sound fires. */
  muted?: boolean
}

export interface DotPair {
  color: SoundColor
  dot1: { row: number; col: number }
  dot2: { row: number; col: number }
}

export interface Level {
  id: number
  name: string
  gridCols: number
  gridRows: number
  bpm: number
  reference: PlacedDot[]
  availableColors: SoundColor[]
  starsThresholds: [number, number, number] // attempts for 3, 2, 1 star
  /** Dots pre-placed when the level loads or resets (e.g. to hint the correct answer). */
  startingDots?: PlacedDot[]
  /** Per-color sound overrides. Keys are SoundColor, values are SOUND_FILES identifiers. */
  soundMap?: Partial<Record<SoundColor, string>>
  /** Colors whose chains form a closed loop (rotate) rather than ping-pong. */
  loopedColors?: SoundColor[]
  /**
   * Per-color start offset in beats. Delays when each chain begins playing.
   * e.g. { pink: 1 } means the snare chain starts 1 beat after the kick.
   * Scoring is unaffected — only distances are compared.
   */
  phaseOffsets?: Partial<Record<SoundColor, number>>
}

export const SOUND_COLORS: Record<SoundColor, string> = {
  cyan: '#22D3EE',
  pink: '#F472B6',
  green: '#4ADE80',
  yellow: '#FACC15',
}

export const SOUND_COLORS_GLOW: Record<SoundColor, string> = {
  cyan: '#22D3EE80',
  pink: '#F472B680',
  green: '#4ADE8080',
  yellow: '#FACC1580',
}
