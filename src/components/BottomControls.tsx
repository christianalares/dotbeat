import { useState } from 'react'
import { useGameStore } from '../store/gameStore'
import { usePlayback } from '../audio/usePlayback'
import { levels } from '../levels'
import { SOUND_COLORS } from '../types'
import { playSound } from '../audio/engine'

export function BottomControls() {
  const currentLevel = useGameStore((s) => s.currentLevel)
  const selectedColor = useGameStore((s) => s.selectedColor)
  const setSelectedColor = useGameStore((s) => s.setSelectedColor)
  const placedDots = useGameStore((s) => s.placedDots)
  const clearDots = useGameStore((s) => s.clearDots)
  const isPlayingUser = useGameStore((s) => s.isPlayingUser)
  const setPlayingUser = useGameStore((s) => s.setPlayingUser)
  const checkAnswer = useGameStore((s) => s.checkAnswer)
  const incrementAttempts = useGameStore((s) => s.incrementAttempts)

  const metronomeEnabled = useGameStore((s) => s.metronomeEnabled)
  const toggleMetronome = useGameStore((s) => s.toggleMetronome)

  const { playPattern, stop } = usePlayback()
  const level = levels[currentLevel]
  const [wrong, setWrong] = useState(false)

  const handlePlayMine = () => {
    if (isPlayingUser) {
      stop()
      setPlayingUser(false)
      return
    }
    if (placedDots.length < 2) return
    setPlayingUser(true)
    playPattern(placedDots, level.bpm, level.gridCols, () => {
      setPlayingUser(false)
    })
  }

  const handleCheck = () => {
    incrementAttempts()
    const correct = checkAnswer()
    if (!correct) {
      setWrong(true)
      setTimeout(() => setWrong(false), 900)
    }
  }

  return (
    <div className="flex flex-col gap-4 px-6 py-4 bg-bg-surface">
      {/* Color selector */}
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] font-semibold text-text-tertiary tracking-[2px]">
          SOUND
        </span>
        <div className="flex items-center gap-3">
          {level.availableColors.map((color) => (
            <button
              key={color}
              onClick={() => { setSelectedColor(color); playSound(color) }}
              className="flex items-center justify-center rounded-full transition-all"
              style={{
                width: selectedColor === color ? 36 : 32,
                height: selectedColor === color ? 36 : 32,
                border:
                  selectedColor === color
                    ? `2px solid ${SOUND_COLORS[color]}`
                    : '2px solid transparent',
                backgroundColor:
                  selectedColor === color ? '#0A0F1C' : 'transparent',
              }}
            >
              <div
                className="rounded-full"
                style={{
                  width: 20,
                  height: 20,
                  backgroundColor: SOUND_COLORS[color],
                }}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-2.5">
        <button
          onClick={toggleMetronome}
          title={metronomeEnabled ? 'Metronome on' : 'Metronome off'}
          className={`flex items-center justify-center w-12 h-12 rounded-xl transition-all ${
            metronomeEnabled
              ? 'bg-accent-cyan text-bg-primary'
              : 'bg-bg-elevated text-text-secondary hover:text-text-primary'
          }`}
        >
          {/* Metronome icon */}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12,2 2,22 22,22" />
            <line x1="12" y1="22" x2="12" y2="12" />
            <line x1="12" y1="12" x2="17" y2="7" />
          </svg>
        </button>
        <button
          onClick={handlePlayMine}
          disabled={placedDots.length < 2}
          className="flex-1 flex items-center justify-center gap-2 h-12 rounded-xl bg-bg-elevated text-text-secondary hover:text-text-primary disabled:opacity-40 transition-all"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {isPlayingUser ? (
              <>
                <rect x="6" y="4" width="4" height="16" />
                <rect x="14" y="4" width="4" height="16" />
              </>
            ) : (
              <polygon points="6,3 20,12 6,21" />
            )}
          </svg>
          <span className="text-sm font-medium">
            {isPlayingUser ? 'Stop' : 'Play Mine'}
          </span>
        </button>

        <button
          onClick={handleCheck}
          disabled={placedDots.length < 2}
          className={`flex-1 flex items-center justify-center gap-2 h-12 rounded-xl font-semibold text-sm disabled:opacity-40 transition-all ${
            wrong
              ? 'bg-accent-red text-white'
              : 'bg-accent-cyan text-bg-primary hover:brightness-110'
          }`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {wrong ? (
              <>
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </>
            ) : (
              <polyline points="20,6 9,17 4,12" />
            )}
          </svg>
          {wrong ? 'Not quite' : 'Check'}
        </button>

        <button
          onClick={clearDots}
          disabled={placedDots.length === 0}
          className="flex items-center justify-center w-12 h-12 rounded-xl bg-bg-elevated text-accent-red hover:brightness-110 disabled:opacity-40 transition-all"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3,6 5,6 21,6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
        </button>
      </div>

      {/* Hint */}
      <p className="text-center text-[11px] text-text-muted">
        Tap to place · tap again to mute · tap muted to remove.
      </p>
    </div>
  )
}
