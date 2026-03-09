import { useGameStore } from '../store/gameStore'
import { levels } from '../levels'

export function TopBar() {
  const currentLevel = useGameStore((s) => s.currentLevel)
  const attempts = useGameStore((s) => s.attempts)
  const level = levels[currentLevel]
  // Only show stars once the player has made at least one attempt
  const starsEarned = attempts === 0 ? 0 : level.starsThresholds.filter((t) => attempts <= t).length

  return (
    <div className="flex items-center justify-between px-6 py-4">
      <div className="flex flex-col gap-0.5">
        <span className="font-mono text-[11px] font-semibold text-text-tertiary tracking-[2px]">
          LEVEL {level.id}
        </span>
        <span className="font-sans text-xl font-semibold text-text-primary">
          {level.name}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 rounded-lg bg-bg-elevated px-3 py-1.5">
          <span className="text-sm">&#9733;</span>
          <span className="font-mono text-xs font-semibold text-text-primary">
            {starsEarned} / 3
          </span>
        </div>
        <button className="flex items-center justify-center w-9 h-9 rounded-lg bg-bg-elevated text-text-secondary hover:text-text-primary transition-colors">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>
    </div>
  )
}
