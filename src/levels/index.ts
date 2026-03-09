import type { Level } from '../types'

export const levels: Level[] = [
  {
    id: 1,
    name: 'Kick',
    gridCols: 6,
    gridRows: 5,
    bpm: 100,
    // Single color intro — just feel the kick.
    // yellow (kick) d=3
    reference: [
      { row: 2, col: 1, color: 'yellow' },
      { row: 2, col: 4, color: 'yellow' },
    ],
    availableColors: ['yellow'],
    starsThresholds: [1, 3, 6],
  },
  {
    id: 2,
    name: 'Kick & Snare',
    gridCols: 8,
    gridRows: 6,
    bpm: 110,
    // Add the snare. Kick d=4 (slower), snare d=2 (faster) — classic 2:1 polyrhythm.
    reference: [
      { row: 1, col: 0, color: 'yellow' },
      { row: 1, col: 4, color: 'yellow' },
      { row: 4, col: 1, color: 'pink' },
      { row: 4, col: 3, color: 'pink' },
    ],
    availableColors: ['yellow', 'pink'],
    starsThresholds: [1, 2, 5],
  },
  {
    id: 3,
    name: 'Groove',
    gridCols: 8,
    gridRows: 7,
    bpm: 115,
    // Add the bass. Three distinct distances: kick d=3, bass d=4, snare d=5.
    reference: [
      { row: 0, col: 0, color: 'yellow' },
      { row: 0, col: 3, color: 'yellow' },
      { row: 3, col: 0, color: 'green' },
      { row: 3, col: 4, color: 'green' },
      { row: 6, col: 1, color: 'pink' },
      { row: 6, col: 6, color: 'pink' },
    ],
    availableColors: ['yellow', 'pink', 'green'],
    starsThresholds: [1, 2, 4],
  },
  {
    id: 4,
    name: 'Full Band',
    gridCols: 8,
    gridRows: 7,
    bpm: 120,
    // All four instruments. Distances 2, 3, 4, 6 — each voice has its own speed.
    // yellow (kick) d=2, cyan (synth) d=3, pink (snare) d=4, green (bass) d=6
    reference: [
      { row: 0, col: 0, color: 'yellow' },
      { row: 0, col: 2, color: 'yellow' },
      { row: 2, col: 2, color: 'cyan' },
      { row: 2, col: 5, color: 'cyan' },
      { row: 4, col: 0, color: 'pink' },
      { row: 4, col: 4, color: 'pink' },
      { row: 6, col: 0, color: 'green' },
      { row: 6, col: 6, color: 'green' },
    ],
    availableColors: ['cyan', 'pink', 'green', 'yellow'],
    starsThresholds: [1, 2, 3],
  },
  {
    id: 5,
    name: 'Polyrhythm',
    gridCols: 8,
    gridRows: 7,
    bpm: 130,
    // Prime-ratio distances 2:3:5:7 — LCM=210 beats before the pattern repeats.
    // yellow (kick) d=2, pink (snare) d=3, cyan (synth) d=5, green (bass) d=7
    reference: [
      { row: 0, col: 0, color: 'yellow' },
      { row: 0, col: 2, color: 'yellow' },
      { row: 2, col: 0, color: 'pink' },
      { row: 2, col: 3, color: 'pink' },
      { row: 4, col: 0, color: 'cyan' },
      { row: 4, col: 5, color: 'cyan' },
      { row: 6, col: 0, color: 'green' },
      { row: 6, col: 7, color: 'green' },
    ],
    availableColors: ['cyan', 'pink', 'green', 'yellow'],
    starsThresholds: [1, 2, 3],
  },
]
