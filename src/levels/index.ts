import type { Level } from '../types'

export const levels: Level[] = [
  {
    id: 1773057383698,
    name: 'Basics',
    gridCols: 4,
    gridRows: 3,
    bpm: 120,
    reference: [
      {
        row: 0,
        col: 0,
        color: 'cyan',
      },
      {
        row: 0,
        col: 3,
        color: 'cyan',
      },
    ],
    availableColors: ['cyan'],
    starsThresholds: [1, 2, 3],
    soundMap: {
      cyan: 'synth_c',
      pink: 'snare_1',
      green: 'bass_c',
      yellow: 'kick_1',
    },
  },
  {
    id: 1773057707399,
    name: 'Triad',
    gridCols: 4,
    gridRows: 3,
    bpm: 120,
    reference: [
      {
        row: 0,
        col: 0,
        color: 'cyan',
      },
      {
        row: 0,
        col: 3,
        color: 'cyan',
      },
      {
        row: 1,
        col: 0,
        color: 'pink',
      },
      {
        row: 1,
        col: 3,
        color: 'pink',
      },
      {
        row: 2,
        col: 0,
        color: 'green',
      },
      {
        row: 2,
        col: 3,
        color: 'green',
      },
    ],
    availableColors: ['cyan', 'pink', 'green'],
    starsThresholds: [1, 2, 3],
    soundMap: {
      cyan: 'synth_c',
      pink: 'synth_e',
      green: 'synth_g',
      yellow: 'kick_1',
    },
  },
  {
    id: 1773058745865,
    name: 'Groovy',
    gridCols: 8,
    gridRows: 7,
    bpm: 120,
    reference: [
      {
        row: 0,
        col: 0,
        color: 'yellow',
      },
      {
        row: 0,
        col: 1,
        color: 'yellow',
      },
      {
        row: 1,
        col: 0,
        color: 'green',
        muted: true,
      },
      {
        row: 1,
        col: 1,
        color: 'green',
      },
    ],
    availableColors: ['green', 'yellow'],
    starsThresholds: [1, 2, 3],
    soundMap: {
      cyan: 'synth_c',
      pink: 'snare_1',
      green: 'snare_2',
      yellow: 'kick_1',
    },
  },
  {
    id: 1773059098050,
    name: 'Nice beat!',
    gridCols: 8,
    gridRows: 7,
    bpm: 180,
    reference: [
      {
        row: 0,
        col: 0,
        color: 'pink',
      },
      {
        row: 0,
        col: 2,
        color: 'pink',
      },
      {
        row: 1,
        col: 0,
        color: 'cyan',
      },
      {
        row: 1,
        col: 1,
        color: 'cyan',
      },
      {
        row: 2,
        col: 0,
        color: 'green',
        muted: true,
      },
      {
        row: 2,
        col: 2,
        color: 'green',
      },
    ],
    availableColors: ['cyan', 'pink', 'green'],
    starsThresholds: [1, 2, 3],
    soundMap: {
      cyan: 'hh_1',
      pink: 'kick_1',
      green: 'snare_1',
      yellow: 'kick_1',
    },
  },
  {
    id: 1773059476102,
    name: 'Diagonals',
    gridCols: 8,
    gridRows: 7,
    bpm: 120,
    reference: [
      {
        row: 0,
        col: 0,
        color: 'cyan',
      },
      {
        row: 1,
        col: 1,
        color: 'cyan',
      },
      {
        row: 0,
        col: 2,
        color: 'cyan',
      },
      {
        row: 1,
        col: 3,
        color: 'cyan',
      },
      {
        row: 0,
        col: 4,
        color: 'cyan',
      },
      {
        row: 1,
        col: 5,
        color: 'cyan',
      },
      {
        row: 0,
        col: 6,
        color: 'cyan',
      },
      {
        row: 1,
        col: 7,
        color: 'cyan',
      },
      {
        row: 2,
        col: 0,
        color: 'green',
      },
      {
        row: 3,
        col: 1,
        color: 'green',
      },
      {
        row: 2,
        col: 2,
        color: 'green',
      },
      {
        row: 3,
        col: 3,
        color: 'green',
      },
      {
        row: 2,
        col: 4,
        color: 'green',
      },
      {
        row: 3,
        col: 5,
        color: 'green',
      },
      {
        row: 2,
        col: 6,
        color: 'green',
      },
      {
        row: 3,
        col: 7,
        color: 'green',
      },
    ],
    availableColors: ['cyan', 'green'],
    starsThresholds: [1, 2, 3],
    soundMap: {
      cyan: 'bass_c',
      pink: 'bass_e',
      green: 'synth_c',
      yellow: 'synth_e',
    },
  },
  {
    id: 1773059476101,
    name: 'Arpeggio',
    gridCols: 8,
    gridRows: 7,
    bpm: 200,
    reference: [
      {
        row: 0,
        col: 0,
        color: 'cyan',
      },
      {
        row: 1,
        col: 0,
        color: 'pink',
        muted: true,
      },
      {
        row: 1,
        col: 1,
        color: 'pink',
      },
      {
        row: 2,
        col: 0,
        color: 'green',
        muted: true,
      },
      {
        row: 2,
        col: 2,
        color: 'green',
      },
      {
        row: 1,
        col: 2,
        color: 'pink',
        muted: true,
      },
      {
        row: 0,
        col: 2,
        color: 'cyan',
        muted: true,
      },
    ],
    availableColors: ['cyan', 'pink', 'green'],
    starsThresholds: [1, 2, 3],
    soundMap: {
      cyan: 'synth_c',
      pink: 'synth_e',
      green: 'synth_g',
      yellow: 'kick_1',
    },
  },
  {
    id: 1773059476106,
    name: 'Hemiola',
    gridCols: 8,
    gridRows: 5,
    bpm: 360,
    reference: [
      {
        row: 0,
        col: 0,
        color: 'cyan',
      },
      {
        row: 0,
        col: 1,
        color: 'cyan',
      },
      {
        row: 1,
        col: 0,
        color: 'pink',
      },
      {
        row: 1,
        col: 2,
        color: 'pink',
      },
      {
        row: 2,
        col: 0,
        color: 'green',
      },
      {
        row: 2,
        col: 3,
        color: 'green',
      },
    ],
    availableColors: ['cyan', 'pink', 'green'],
    starsThresholds: [1, 2, 4],
    soundMap: {
      cyan: 'synth_c',
      pink: 'synth_g',
      green: 'bass_c',
      yellow: 'kick_1',
    },
  },
]
