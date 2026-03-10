import { useGameStore } from '../store/gameStore'
import { levels } from '../levels'

export function WinModal() {
  const gameStatus = useGameStore((s) => s.gameStatus)
  const currentLevel = useGameStore((s) => s.currentLevel)
  const attempts = useGameStore((s) => s.attempts)
  const nextLevel = useGameStore((s) => s.nextLevel)
  const resetLevel = useGameStore((s) => s.resetLevel)

  if (gameStatus !== 'won') return null

  const level = levels[currentLevel]
  const isLastLevel = currentLevel >= levels.length - 1

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-bg-surface border border-grid-line rounded-2xl p-8 mx-6 max-w-sm w-full text-center">
        <div className="text-4xl mb-3">&#10004;</div>
        <h2 className="text-2xl font-semibold text-text-primary mb-1">
          Level Complete!
        </h2>
        <p className="text-text-secondary text-sm mb-6">
          {level.name} — solved in {attempts} {attempts === 1 ? 'attempt' : 'attempts'}
        </p>
        <div className="flex gap-3">
          <button
            onClick={resetLevel}
            className="flex-1 h-11 rounded-xl bg-bg-elevated text-text-secondary font-medium text-sm hover:text-text-primary transition-colors"
          >
            Retry
          </button>
          {!isLastLevel && (
            <button
              onClick={nextLevel}
              className="flex-1 h-11 rounded-xl bg-accent-cyan text-bg-primary font-semibold text-sm hover:brightness-110 transition-all"
            >
              Next Level
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
