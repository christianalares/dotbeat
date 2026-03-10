import { Link } from '@tanstack/react-router'
import { useGameStore } from '../store/gameStore'
import { levels } from '../levels'

export function TopBar() {
  const currentLevel = useGameStore((s) => s.currentLevel)
  const level = levels[currentLevel]

  return (
    <div className="flex items-center justify-between px-6 py-4">
      <div className="flex flex-col gap-0.5">
        <span className="font-mono text-[11px] font-semibold text-text-tertiary tracking-[2px]">
          LEVEL {currentLevel + 1}
        </span>
        <span className="font-sans text-xl font-semibold text-text-primary">
          {level.name}
        </span>
      </div>
      <Link
        to="/designer"
        className="flex items-center justify-center w-9 h-9 rounded-lg bg-bg-elevated text-text-secondary hover:text-text-primary transition-colors"
        title="Level Designer"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
      </Link>
    </div>
  )
}
