import { create } from 'zustand'
import type { SoundColor, PlacedDot, DotPair } from '../types'
import { levels } from '../levels'
import { applySoundMap, DEFAULT_SOUND_MAP } from '../audio/engine'

function applyLevelSounds(levelIndex: number) {
  applySoundMap({ ...DEFAULT_SOUND_MAP, ...levels[levelIndex].soundMap })
}

interface GameState {
  currentLevel: number
  selectedColor: SoundColor
  placedDots: PlacedDot[]
  /** Colors whose chains the player has explicitly closed into a loop. */
  loopedColors: SoundColor[]
  attempts: number
  isPlayingReference: boolean
  isPlayingUser: boolean
  playbackTime: number // elapsed ms since playback start, -1 = inactive
  gameStatus: 'playing' | 'won' | 'idle'

  // Actions
  setSelectedColor: (color: SoundColor) => void
  toggleDot: (row: number, col: number) => void
  clearDots: () => void
  setPlayingReference: (playing: boolean) => void
  setPlayingUser: (playing: boolean) => void
  setPlaybackTime: (time: number) => void
  checkAnswer: () => boolean
  nextLevel: () => void
  resetLevel: () => void
  incrementAttempts: () => void
  moveDot: (fromRow: number, fromCol: number, toRow: number, toCol: number) => void
  metronomeEnabled: boolean
  toggleMetronome: () => void
}

function findPairs(dots: PlacedDot[]): DotPair[] {
  const byColor = new Map<SoundColor, PlacedDot[]>()
  for (const dot of dots) {
    const list = byColor.get(dot.color) || []
    list.push(dot)
    byColor.set(dot.color, list)
  }

  const pairs: DotPair[] = []
  for (const [color, colorDots] of byColor) {
    // Sort by col, then row
    colorDots.sort((a, b) => a.col - b.col || a.row - b.row)
    for (let i = 0; i < colorDots.length - 1; i++) {
      pairs.push({
        color,
        dot1: colorDots[i],
        dot2: colorDots[i + 1],
      })
    }
  }
  return pairs
}

// Apply sounds for the initial level immediately at module load time
applyLevelSounds(0)

export const useGameStore = create<GameState>((set, get) => ({
  currentLevel: 0,
  selectedColor: levels[0].availableColors[0],
  placedDots: levels[0].startingDots ?? [],
  loopedColors: levels[0].loopedColors ?? [],
  attempts: 0,
  isPlayingReference: false,
  isPlayingUser: false,
  playbackTime: -1,
  gameStatus: 'idle',
  metronomeEnabled: false,

  setSelectedColor: color => set({ selectedColor: color }),
  toggleMetronome: () => set(s => ({ metronomeEnabled: !s.metronomeEnabled })),

  toggleDot: (row, col) => {
    const { placedDots, selectedColor, loopedColors } = get()
    const existingIdx = placedDots.findIndex(d => d.row === row && d.col === col)

    if (existingIdx >= 0) {
      const dot = placedDots[existingIdx]

      // Clicking the FIRST dot of a 3+ same-color chain always toggles the loop,
      // regardless of which color is currently selected.
      const firstOfColorIdx = placedDots.findIndex(d => d.color === dot.color)
      const colorCount = placedDots.filter(d => d.color === dot.color).length

      if (existingIdx === firstOfColorIdx && colorCount >= 3) {
        const isLooped = loopedColors.includes(dot.color)
        set({
          loopedColors: isLooped ? loopedColors.filter(c => c !== dot.color) : [...loopedColors, dot.color],
        })
        return
      }

      if (dot.color === selectedColor) {
        // Cycle: active → muted → removed
        if (!dot.muted) {
          const updated = [...placedDots]
          updated[existingIdx] = { ...dot, muted: true }
          set({ placedDots: updated })
          return
        }

        // Remove the muted dot
        const newDots = placedDots.filter((_, i) => i !== existingIdx)
        const remainingCount = newDots.filter(d => d.color === dot.color).length
        set({
          placedDots: newDots,
          loopedColors: remainingCount < 3 ? loopedColors.filter(c => c !== dot.color) : loopedColors,
        })
      } else {
        // Different color selected: replace the dot
        const updated = [...placedDots]
        updated[existingIdx] = { row, col, color: selectedColor }
        const remainingCount = updated.filter(d => d.color === dot.color).length
        set({
          placedDots: updated,
          loopedColors: remainingCount < 3 ? loopedColors.filter(c => c !== dot.color) : loopedColors,
        })
      }
    } else {
      set({ placedDots: [...placedDots, { row, col, color: selectedColor }] })
    }
  },

  clearDots: () => set({ placedDots: [], loopedColors: [] }),

  setPlayingReference: playing => set({ isPlayingReference: playing }),
  setPlayingUser: playing => set({ isPlayingUser: playing }),
  setPlaybackTime: time => set({ playbackTime: time }),

  checkAnswer: () => {
    const { placedDots, currentLevel, loopedColors } = get()
    const level = levels[currentLevel]
    const TOL_MS = 20

    const refChains = findChains(level.reference, level.loopedColors ?? [])
    const userChains = findChains(placedDots, loopedColors)

    for (const color of level.availableColors) {
      const refChain = refChains.find((c) => c.color === color)
      const userChain = userChains.find((c) => c.color === color)

      const refRhythm = refChain ? getColorRhythm(refChain, level.bpm) : null
      const userRhythm = userChain ? getColorRhythm(userChain, level.bpm) : null

      // Both silent for this color → fine
      if (!refRhythm && !userRhythm) {
        continue
      }
      // One has sound, other doesn't → wrong
      if (!refRhythm || !userRhythm) {
        return false
      }
      // Different phase (first-hit time) → wrong
      if (Math.abs(refRhythm.firstHitMs - userRhythm.firstHitMs) > TOL_MS) {
        return false
      }
      // Different primitive IOI sequence → wrong
      if (refRhythm.iois.length !== userRhythm.iois.length) {
        return false
      }
      for (let i = 0; i < refRhythm.iois.length; i++) {
        if (Math.abs(refRhythm.iois[i] - userRhythm.iois[i]) > TOL_MS) {
          return false
        }
      }
    }

    set({ gameStatus: 'won' })
    return true
  },

  nextLevel: () => {
    const { currentLevel } = get()
    const next = Math.min(currentLevel + 1, levels.length - 1)
    applyLevelSounds(next)
    set({
      currentLevel: next,
      selectedColor: levels[next].availableColors[0],
      placedDots: levels[next].startingDots ?? [],
      loopedColors: levels[next].loopedColors ?? [],
      attempts: 0,
      gameStatus: 'idle',
      playbackTime: -1,
    })
  },

  resetLevel: () => {
    const { currentLevel } = get()
    applyLevelSounds(currentLevel)
    set({
      placedDots: levels[currentLevel].startingDots ?? [],
      loopedColors: levels[currentLevel].loopedColors ?? [],
      attempts: 0,
      gameStatus: 'idle',
      selectedColor: levels[currentLevel].availableColors[0],
      playbackTime: -1,
    })
  },

  incrementAttempts: () => set(s => ({ attempts: s.attempts + 1 })),

  moveDot: (fromRow, fromCol, toRow, toCol) => {
    const { placedDots } = get()
    const idx = placedDots.findIndex((d) => d.row === fromRow && d.col === fromCol)
    if (idx < 0) return
    // Bail if the target is already occupied
    if (placedDots.some((d) => d.row === toRow && d.col === toCol)) return
    const updated = [...placedDots]
    updated[idx] = { ...updated[idx], row: toRow, col: toCol }
    set({ placedDots: updated })
  },
}))

export { findPairs }
export type { DotPair }

// ---------------------------------------------------------------------------
// Chain types — used for animation and playback (not for scoring)
// ---------------------------------------------------------------------------

export interface ColorChain {
  color: SoundColor
  dots: Array<{ row: number; col: number; muted?: boolean }>
  /**
   * When true the ball loops A→B→C→A instead of ping-ponging A→B→C→B→A.
   * Currently always false — circular mode will be added via an explicit UI action.
   */
  isCircular: boolean
}

export interface ChainSegment {
  fromIndex: number
  toIndex: number
  startTime: number // ms from start of one period
  endTime: number
}

export interface ChainPath {
  segments: ChainSegment[]
  /** Times (within one period) at which the ball arrives at a waypoint — used for sound scheduling */
  waypointTimes: Array<{ dotIndex: number; time: number }>
  totalPeriod: number // ms for one full cycle
}

/**
 * Groups same-color dots into chains, preserving the order in which the player
 * placed the dots. Insertion order defines the traversal direction (A→B→C…).
 *
 * A chain is circular only when the player has explicitly closed it by clicking
 * the first dot again (tracked via loopedColors).
 */
export function findChains(dots: PlacedDot[], loopedColors: SoundColor[] = []): ColorChain[] {
  const looped = new Set(loopedColors)
  const byColor = new Map<SoundColor, PlacedDot[]>()
  for (const dot of dots) {
    const list = byColor.get(dot.color) ?? []
    list.push(dot)
    byColor.set(dot.color, list)
  }
  const chains: ColorChain[] = []
  for (const [color, colorDots] of byColor) {
    chains.push({
      color,
      dots: colorDots.map(({ row, col, muted }) => ({ row, col, muted })),
      isCircular: looped.has(color) && colorDots.length >= 3,
    })
  }
  return chains
}

/**
 * Builds the timed path for a chain.
 *
 * - 2 dots  → ping-pong: A→B→A→repeat
 * - 3+ dots circular → full loop: A→B→C→D→A→repeat
 *
 * For circular chains the closing segment (last dot → first dot) has its own
 * Euclidean duration so the ball visually travels back to A and a sound fires at
 * every dot exactly once per lap, with no double-fire at the seam.
 *
 * Timing uses Euclidean grid distance so purely vertical segments have real
 * duration. The scoring layer (checkAnswer) compares the acoustic output
 * (primitive IOI sequence + phase) rather than dot positions, so any arrangement
 * that produces the same rhythm is accepted.
 *
 * Returns null when the chain has fewer than 2 dots or total distance is zero.
 */
export function buildChainPath(chain: ColorChain, beatDuration: number): ChainPath | null {
  const { dots, isCircular } = chain
  const N = dots.length
  if (N < 2) {
    return null
  }

  const euclideanDuration = (a: { row: number; col: number }, b: { row: number; col: number }) => {
    const dx = b.col - a.col
    const dy = b.row - a.row
    return Math.sqrt(dx * dx + dy * dy) * beatDuration
  }

  if (isCircular) {
    // Full loop: N segments including the closing last→first segment.
    // Sounds fire at the DEPARTURE from each dot (one per dot, no double-fire at seam).
    const durations = dots.map((d, i) => euclideanDuration(d, dots[(i + 1) % N]))
    const totalPeriod = durations.reduce((a, b) => a + b, 0)
    if (totalPeriod === 0) {
      return null
    }

    const segments: ChainSegment[] = []
    const waypointTimes: Array<{ dotIndex: number; time: number }> = []
    let t = 0

    for (let i = 0; i < N; i++) {
      segments.push({
        fromIndex: i,
        toIndex: (i + 1) % N,
        startTime: t,
        endTime: t + durations[i],
      })
      // Sound fires when the ball departs from this dot
      waypointTimes.push({ dotIndex: i, time: t })
      t += durations[i]
    }

    return { segments, waypointTimes, totalPeriod }
  }

  // Ping-pong: A→B→C→…→C→B→A
  const segDurations = dots.slice(1).map((d, i) => euclideanDuration(dots[i], d))
  const totalForward = segDurations.reduce((a, b) => a + b, 0)
  if (totalForward === 0) {
    return null
  }

  const segments: ChainSegment[] = []
  const waypointTimes: Array<{ dotIndex: number; time: number }> = []
  let t = 0

  // Forward pass: A → B → C → … → last
  for (let i = 0; i < N - 1; i++) {
    segments.push({ fromIndex: i, toIndex: i + 1, startTime: t, endTime: t + segDurations[i] })
    waypointTimes.push({ dotIndex: i, time: t })
    t += segDurations[i]
  }
  // Turnaround — sound fires at the last dot
  waypointTimes.push({ dotIndex: N - 1, time: t })

  // Backward pass: last → … → B → A (omit A's arrival — it's the next cycle's start)
  for (let i = N - 2; i >= 0; i--) {
    segments.push({ fromIndex: i + 1, toIndex: i, startTime: t, endTime: t + segDurations[i] })
    if (i > 0) {
      waypointTimes.push({ dotIndex: i, time: t + segDurations[i] })
    }
    t += segDurations[i]
  }

  return { segments, waypointTimes, totalPeriod: t }
}

// ---------------------------------------------------------------------------
// Acoustic scoring helpers
// ---------------------------------------------------------------------------

/**
 * Returns the shortest repeating prefix of an IOI sequence (within tolerance).
 * e.g. [333, 333, 333, 333] → [333], [500, 1000, 500, 1000] → [500, 1000]
 */
function getPrimitiveIois(iois: number[], tol: number): number[] {
  for (let d = 1; d <= iois.length; d++) {
    if (iois.length % d !== 0) {
      continue
    }
    const candidate = iois.slice(0, d)
    let isRepeat = true
    for (let i = 0; i < iois.length; i++) {
      if (Math.abs(iois[i] - candidate[i % d]) > tol) {
        isRepeat = false
        break
      }
    }
    if (isRepeat) {
      return candidate
    }
  }
  return iois
}

/**
 * Computes the acoustic fingerprint of a color chain:
 * - firstHitMs: time of the first audible waypoint (ms from t=0, encodes phase)
 * - iois: the primitive inter-onset interval sequence (ms)
 *
 * Two chains with the same firstHitMs and iois sound identical regardless of how
 * many dots were used or where on the grid they were placed.
 *
 * Returns null when the chain has no audible dots.
 */
function getColorRhythm(
  chain: ColorChain,
  bpm: number,
): { firstHitMs: number; iois: number[] } | null {
  const beatDuration = 60000 / bpm
  const path = buildChainPath(chain, beatDuration)
  if (!path) {
    return null
  }

  const activeTimes: number[] = []
  for (const wp of path.waypointTimes) {
    if (!chain.dots[wp.dotIndex].muted) {
      activeTimes.push(wp.time)
    }
  }

  if (activeTimes.length === 0) {
    return null
  }

  // Cyclic IOIs — last gap wraps back to first hit of the next lap
  const iois: number[] = []
  for (let i = 0; i < activeTimes.length; i++) {
    const nextTime =
      i + 1 < activeTimes.length ? activeTimes[i + 1] : activeTimes[0] + path.totalPeriod
    iois.push(nextTime - activeTimes[i])
  }

  const TOL_MS = 20
  return { firstHitMs: activeTimes[0], iois: getPrimitiveIois(iois, TOL_MS) }
}

/**
 * Returns the two endpoint dots and the progress (0-1) along the active segment
 * for a given playback time. Used by GameGrid to position the bouncing dot.
 */
export function getChainBallPosition(
  path: ChainPath,
  chain: ColorChain,
  playbackTime: number,
): { dot1: { row: number; col: number }; dot2: { row: number; col: number }; progress: number } {
  const lapElapsed = playbackTime % path.totalPeriod

  for (const seg of path.segments) {
    if (lapElapsed >= seg.startTime && lapElapsed < seg.endTime) {
      const segDuration = seg.endTime - seg.startTime
      const progress = segDuration > 0 ? (lapElapsed - seg.startTime) / segDuration : 0
      return { dot1: chain.dots[seg.fromIndex], dot2: chain.dots[seg.toIndex], progress }
    }
  }

  // Floating-point edge: lapElapsed ≈ totalPeriod — ball is at the first dot
  return { dot1: chain.dots[0], dot2: chain.dots[1 % chain.dots.length], progress: 0 }
}
