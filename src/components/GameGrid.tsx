import { useMemo } from 'react'
import { useGameStore, findChains, buildChainPath, getChainBallPosition } from '../store/gameStore'
import { levels } from '../levels'
import { SOUND_COLORS, SOUND_COLORS_GLOW } from '../types'
import { playSound } from '../audio/engine'

const GRID_PADDING = 24
const DOT_SIZE = 6
const PLACED_DOT_SIZE = 16
const BOUNCE_DOT_SIZE = 12

export function GameGrid() {
  const currentLevel = useGameStore((s) => s.currentLevel)
  const placedDots = useGameStore((s) => s.placedDots)
  const loopedColors = useGameStore((s) => s.loopedColors)
  const toggleDot = useGameStore((s) => s.toggleDot)
  const selectedColor = useGameStore((s) => s.selectedColor)
  const playbackTime = useGameStore((s) => s.playbackTime)

  const level = levels[currentLevel]
  const { gridCols, gridRows } = level

  const cellSize = useMemo(() => 49, [])

  const gridWidth = (gridCols - 1) * cellSize
  const gridHeight = (gridRows - 1) * cellSize
  const svgWidth = gridWidth + GRID_PADDING * 2
  const svgHeight = gridHeight + GRID_PADDING * 2 + 30

  const chains = useMemo(() => findChains(placedDots, loopedColors), [placedDots, loopedColors])

  // Index lookup: given (row,col), is this the first dot of a 3+ chain?
  const firstDotKey = useMemo(() => {
    const keys = new Set<string>()
    const byColor = new Map<string, typeof placedDots>()
    for (const d of placedDots) {
      const list = byColor.get(d.color) ?? []
      list.push(d)
      byColor.set(d.color, list)
    }
    for (const [, dots] of byColor) {
      if (dots.length >= 3) {
        keys.add(`${dots[0].row}:${dots[0].col}`)
      }
    }
    return keys
  }, [placedDots])

  const handleIntersectionClick = (row: number, col: number) => {
    toggleDot(row, col)
    playSound(selectedColor)
  }

  const getX = (col: number) => GRID_PADDING + col * cellSize
  const getY = (row: number) => GRID_PADDING + 30 + row * cellSize

  return (
    <div className="flex-1 flex items-center justify-center px-6">
      <div className="bg-bg-surface rounded-xl w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto"
        >
          {/* Beat labels */}
          <text
            x={GRID_PADDING}
            y={14}
            className="fill-text-muted"
            fontSize="8"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="600"
            letterSpacing="2"
          >
            BEATS
          </text>
          {Array.from({ length: gridCols }, (_, col) => (
            <text
              key={`beat-${col}`}
              x={getX(col)}
              y={26}
              textAnchor="middle"
              className="fill-text-muted"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="500"
            >
              {col + 1}
            </text>
          ))}

          {/* Grid lines - horizontal */}
          {Array.from({ length: gridRows }, (_, row) => (
            <line
              key={`h-${row}`}
              x1={getX(0)}
              y1={getY(row)}
              x2={getX(gridCols - 1)}
              y2={getY(row)}
              stroke="#1E293B"
              strokeWidth="1"
            />
          ))}

          {/* Grid lines - vertical */}
          {Array.from({ length: gridCols }, (_, col) => (
            <line
              key={`v-${col}`}
              x1={getX(col)}
              y1={getY(0)}
              x2={getX(col)}
              y2={getY(gridRows - 1)}
              stroke="#1E293B"
              strokeWidth="1"
            />
          ))}

          {/* Connection lines between consecutive dots in each chain */}
          {chains.map((chain) =>
            chain.dots.slice(1).map((dot, i) => (
              <line
                key={`seg-${chain.color}-${i}`}
                x1={getX(chain.dots[i].col)}
                y1={getY(chain.dots[i].row)}
                x2={getX(dot.col)}
                y2={getY(dot.row)}
                stroke={SOUND_COLORS[chain.color]}
                strokeWidth="1.5"
                opacity="0.3"
              />
            ))
          )}

          {/* Closing line for looped (circular) chains */}
          {chains
            .filter((c) => c.isCircular && c.dots.length >= 3)
            .map((chain) => (
              <line
                key={`close-${chain.color}`}
                x1={getX(chain.dots[chain.dots.length - 1].col)}
                y1={getY(chain.dots[chain.dots.length - 1].row)}
                x2={getX(chain.dots[0].col)}
                y2={getY(chain.dots[0].row)}
                stroke={SOUND_COLORS[chain.color]}
                strokeWidth="1.5"
                opacity="0.3"
              />
            ))}

          {/* One bouncing dot per chain */}
          {playbackTime >= 0 &&
            chains.map((chain, chainIdx) => {
              const path = buildChainPath(chain, 60_000 / level.bpm)
              if (!path) {
                return null
              }
              const { dot1, dot2, progress } = getChainBallPosition(path, chain, playbackTime)
              const bounceX = getX(dot1.col) + progress * (getX(dot2.col) - getX(dot1.col))
              const bounceY = getY(dot1.row) + progress * (getY(dot2.row) - getY(dot1.row))
              return (
                <circle
                  key={`bounce-${chainIdx}`}
                  cx={bounceX}
                  cy={bounceY}
                  r={BOUNCE_DOT_SIZE / 2}
                  fill={SOUND_COLORS[chain.color]}
                  opacity="0.85"
                  filter={`url(#glow-${chain.color})`}
                />
              )
            })}

          {/* Intersection dots (clickable) */}
          {Array.from({ length: gridRows }, (_, row) =>
            Array.from({ length: gridCols }, (_, col) => {
              const placed = placedDots.find((d) => d.row === row && d.col === col)
              const isLoopAnchor = placed && firstDotKey.has(`${row}:${col}`)
              const isLooped = placed && loopedColors.includes(placed.color)

              return (
                <g
                  key={`dot-${row}-${col}`}
                  onClick={() => handleIntersectionClick(row, col)}
                  className="cursor-pointer"
                >
                  {/* Invisible hit area */}
                  <rect
                    x={getX(col) - cellSize / 2}
                    y={getY(row) - cellSize / 2}
                    width={cellSize}
                    height={cellSize}
                    fill="transparent"
                  />
                  {placed ? (
                    <>
                      {/* Outer ring on the first dot of a 3+ chain — hints that clicking closes the loop */}
                      {isLoopAnchor && (
                        <circle
                          cx={getX(col)}
                          cy={getY(row)}
                          r={PLACED_DOT_SIZE / 2 + 5}
                          fill="none"
                          stroke={SOUND_COLORS[placed.color]}
                          strokeWidth={isLooped ? 1.5 : 1}
                          opacity={isLooped ? 0.6 : 0.35}
                          strokeDasharray={isLooped ? undefined : '3 3'}
                        />
                      )}
                      {placed.muted ? (
                        // Muted dot — hollow ring, no glow, dimmer
                        <>
                          <circle
                            cx={getX(col)}
                            cy={getY(row)}
                            r={PLACED_DOT_SIZE / 2}
                            fill="none"
                            stroke={SOUND_COLORS[placed.color]}
                            strokeWidth="2"
                            opacity="0.45"
                          />
                          {/* Small cross to signal silence */}
                          <line x1={getX(col) - 3} y1={getY(row) - 3} x2={getX(col) + 3} y2={getY(row) + 3} stroke={SOUND_COLORS[placed.color]} strokeWidth="1.5" opacity="0.45" />
                          <line x1={getX(col) + 3} y1={getY(row) - 3} x2={getX(col) - 3} y2={getY(row) + 3} stroke={SOUND_COLORS[placed.color]} strokeWidth="1.5" opacity="0.45" />
                        </>
                      ) : (
                        <circle
                          cx={getX(col)}
                          cy={getY(row)}
                          r={PLACED_DOT_SIZE / 2}
                          fill={SOUND_COLORS[placed.color]}
                          filter={`url(#glow-${placed.color})`}
                        />
                      )}
                    </>
                  ) : (
                    <circle
                      cx={getX(col)}
                      cy={getY(row)}
                      r={DOT_SIZE / 2}
                      fill="#2A3A50"
                      className="hover:fill-white/30 transition-colors"
                    />
                  )}
                </g>
              )
            })
          )}

          {/* Glow filters */}
          <defs>
            {(['cyan', 'pink', 'green', 'yellow'] as const).map((color) => (
              <filter
                key={color}
                id={`glow-${color}`}
                x="-100%"
                y="-100%"
                width="300%"
                height="300%"
              >
                <feGaussianBlur
                  in="SourceGraphic"
                  stdDeviation="4"
                  result="blur"
                />
                <feFlood
                  floodColor={SOUND_COLORS_GLOW[color]}
                  result="glowColor"
                />
                <feComposite
                  in="glowColor"
                  in2="blur"
                  operator="in"
                  result="softGlow"
                />
                <feMerge>
                  <feMergeNode in="softGlow" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            ))}
          </defs>
        </svg>
      </div>
    </div>
  )
}
