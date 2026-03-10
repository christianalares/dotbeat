import { useGameStore } from '../store/gameStore'
import { usePlayback } from '../audio/usePlayback'
import { levels } from '../levels'
import { SOUND_COLORS } from '../types'

export function ReferencePanel() {
  const currentLevel = useGameStore((s) => s.currentLevel)
  const isPlaying = useGameStore((s) => s.isPlayingReference)
  const setPlaying = useGameStore((s) => s.setPlayingReference)
  const { playPattern, stop, mutedColors, toggleColorMute } = usePlayback()
  const level = levels[currentLevel]

  const handlePlay = () => {
    if (isPlaying) {
      stop()
      setPlaying(false)
      return
    }
    setPlaying(true)
    playPattern(level.reference, level.bpm, level.gridCols, () => {
      setPlaying(false)
    })
  }

  const bars = [8, 18, 12, 24, 10, 20, 6, 16]
  const hasIsolation = mutedColors.length > 0

  return (
    <div className="flex flex-col gap-2 px-6 py-3 bg-bg-surface">
      {/* Main row */}
      <div className="flex items-center gap-3">
        <button
          onClick={handlePlay}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-accent-cyan shrink-0 hover:brightness-110 transition-all"
        >
          {isPlaying ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#0A0F1C">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#0A0F1C">
              <polygon points="6,3 20,12 6,21" />
            </svg>
          )}
        </button>

        <div className="flex flex-col gap-0.5 flex-1 min-w-0">
          <span className="font-mono text-[10px] font-semibold text-text-tertiary tracking-[2px]">
            REFERENCE
          </span>
          <span className="text-[13px] text-text-secondary">
            Listen to the target pattern
          </span>
        </div>

        {/* Waveform bars */}
        <div className="flex items-center gap-[2px] h-7">
          {bars.map((h, i) => (
            <div
              key={i}
              className="w-[3px] rounded-sm bg-accent-cyan transition-all"
              style={{
                height: h,
                opacity: isPlaying ? 0.6 + Math.random() * 0.4 : 0.5,
              }}
            />
          ))}
        </div>
      </div>

      {/* Color isolation row — only shown for multi-color levels */}
      {level.availableColors.length > 1 && (
        <div className="flex items-center gap-2 pl-[52px]">
          <span className="font-mono text-[9px] text-text-muted tracking-[1px] shrink-0">
            ISOLATE
          </span>
          <div className="flex items-center gap-1.5">
            {level.availableColors.map((color) => {
              const isMuted = mutedColors.includes(color)
              return (
                <button
                  key={color}
                  onClick={() => toggleColorMute(color)}
                  title={isMuted ? `Unmute ${color}` : `Mute ${color}`}
                  className="relative flex items-center justify-center w-7 h-7 rounded-full transition-all"
                  style={{
                    backgroundColor: isMuted ? 'transparent' : SOUND_COLORS[color] + '22',
                    border: `1.5px solid ${SOUND_COLORS[color]}`,
                    opacity: isMuted ? 0.35 : 1,
                  }}
                >
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: SOUND_COLORS[color] }}
                  />
                  {/* Slash overlay when muted */}
                  {isMuted && (
                    <svg
                      className="absolute inset-0"
                      viewBox="0 0 28 28"
                      width="28" height="28"
                    >
                      <line
                        x1="7" y1="7" x2="21" y2="21"
                        stroke={SOUND_COLORS[color]}
                        strokeWidth="1.5"
                        opacity="0.6"
                      />
                    </svg>
                  )}
                </button>
              )
            })}
          </div>
          {hasIsolation && (
            <button
              onClick={() => mutedColors.forEach(toggleColorMute)}
              className="font-mono text-[9px] text-text-muted hover:text-text-secondary transition-colors tracking-[1px]"
            >
              ALL
            </button>
          )}
        </div>
      )}
    </div>
  )
}
