import { useMemo, useCallback } from 'react'
import { useGameStore, findChains, buildChainPath, getChainBallPosition } from '../store/gameStore'
import { levels } from '../levels'
import { SOUND_COLORS, SOUND_COLORS_GLOW } from '../types'
import { playSound } from '../audio/engine'
import { useDotDrag } from '../hooks/useDotDrag'

const GRID_PADDING = 24
const DOT_SIZE = 6
const PLACED_DOT_SIZE = 16
const BOUNCE_DOT_SIZE = 12

export function GameGrid() {
  const currentLevel = useGameStore((s) => s.currentLevel)
  const placedDots = useGameStore((s) => s.placedDots)
  const loopedColors = useGameStore((s) => s.loopedColors)
  const toggleDot = useGameStore((s) => s.toggleDot)
  const moveDot = useGameStore((s) => s.moveDot)
  const selectedColor = useGameStore((s) => s.selectedColor)
  const playbackTime = useGameStore((s) => s.playbackTime)

  const level = levels[currentLevel]
  const { gridCols, gridRows } = level

  const cellSize = 49
  const gridWidth = (gridCols - 1) * cellSize
  const gridHeight = (gridRows - 1) * cellSize
  const svgWidth = gridWidth + GRID_PADDING * 2
  const svgHeight = gridHeight + GRID_PADDING * 2

  const chains = useMemo(() => findChains(placedDots, loopedColors), [placedDots, loopedColors])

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

  const handleTap = useCallback(
    (row: number, col: number) => {
      toggleDot(row, col)
      playSound(selectedColor)
    },
    [toggleDot, selectedColor],
  )

  const { svgRef, dragState, svgHandlers } = useDotDrag({
    placedDots,
    cellSize,
    gridPadding: GRID_PADDING,
    gridCols,
    gridRows,
    onMove: moveDot,
    onTap: handleTap,
  })

  const getX = (col: number) => GRID_PADDING + col * cellSize
  const getY = (row: number) => GRID_PADDING + row * cellSize

  const isDragging = dragState?.isDragging ?? false
  const dragTargetOccupied =
    isDragging &&
    dragState != null &&
    placedDots.some(
      (d) =>
        d.row === dragState.currentRow &&
        d.col === dragState.currentCol &&
        !(d.row === dragState.startRow && d.col === dragState.startCol),
    )

  return (
    <div className="flex-1 flex items-center justify-center px-6">
      <div className="bg-bg-surface rounded-xl w-full overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className={`w-full h-auto ${isDragging ? 'cursor-grabbing' : ''}`}
          {...svgHandlers}
        >
          {/* Grid lines - horizontal */}
          {Array.from({ length: gridRows }, (_, row) => (
            <line
              key={`h-${row}`}
              x1={getX(0)} y1={getY(row)}
              x2={getX(gridCols - 1)} y2={getY(row)}
              stroke="#1E293B" strokeWidth="1"
            />
          ))}

          {/* Grid lines - vertical */}
          {Array.from({ length: gridCols }, (_, col) => (
            <line
              key={`v-${col}`}
              x1={getX(col)} y1={getY(0)}
              x2={getX(col)} y2={getY(gridRows - 1)}
              stroke="#1E293B" strokeWidth="1"
            />
          ))}

          {/* Connection lines */}
          {chains.map((chain) =>
            chain.dots.slice(1).map((dot, i) => (
              <line
                key={`seg-${chain.color}-${i}`}
                x1={getX(chain.dots[i].col)} y1={getY(chain.dots[i].row)}
                x2={getX(dot.col)} y2={getY(dot.row)}
                stroke={SOUND_COLORS[chain.color]}
                strokeWidth="1.5" opacity="0.3"
              />
            ))
          )}

          {/* Closing line for looped chains */}
          {chains
            .filter((c) => c.isCircular && c.dots.length >= 3)
            .map((chain) => (
              <line
                key={`close-${chain.color}`}
                x1={getX(chain.dots[chain.dots.length - 1].col)}
                y1={getY(chain.dots[chain.dots.length - 1].row)}
                x2={getX(chain.dots[0].col)} y2={getY(chain.dots[0].row)}
                stroke={SOUND_COLORS[chain.color]}
                strokeWidth="1.5" opacity="0.3"
              />
            ))}

          {/* Bouncing dots */}
          {playbackTime >= 0 &&
            chains.map((chain, chainIdx) => {
              const path = buildChainPath(chain, 60_000 / level.bpm)
              if (!path) return null
              const { dot1, dot2, progress } = getChainBallPosition(path, chain, playbackTime)
              const bounceX = getX(dot1.col) + progress * (getX(dot2.col) - getX(dot1.col))
              const bounceY = getY(dot1.row) + progress * (getY(dot2.row) - getY(dot1.row))
              return (
                <circle
                  key={`bounce-${chainIdx}`}
                  cx={bounceX} cy={bounceY}
                  r={BOUNCE_DOT_SIZE / 2}
                  fill={SOUND_COLORS[chain.color]}
                  opacity="0.85"
                  filter={`url(#glow-${chain.color})`}
                />
              )
            })}

          {/* Intersection dots */}
          {Array.from({ length: gridRows }, (_, row) =>
            Array.from({ length: gridCols }, (_, col) => {
              const placed = placedDots.find((d) => d.row === row && d.col === col)
              const isLoopAnchor = placed && firstDotKey.has(`${row}:${col}`)
              const isLooped = placed && loopedColors.includes(placed.color)
              const isBeingDragged =
                isDragging && dragState?.startRow === row && dragState?.startCol === col
              const isDragTarget =
                isDragging &&
                dragState?.currentRow === row &&
                dragState?.currentCol === col &&
                !isBeingDragged

              return (
                <g
                  key={`dot-${row}-${col}`}
                  onClick={placed ? undefined : () => handleTap(row, col)}
                  className={placed ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-pointer'}
                >
                  {/* Hit area */}
                  <rect
                    x={getX(col) - cellSize / 2} y={getY(row) - cellSize / 2}
                    width={cellSize} height={cellSize}
                    fill="transparent"
                  />

                  {/* Drag target landing indicator */}
                  {isDragTarget && dragState != null && (
                    <circle
                      cx={getX(col)} cy={getY(row)}
                      r={PLACED_DOT_SIZE / 2 + 4}
                      fill="none"
                      stroke={dragTargetOccupied ? '#EF4444' : SOUND_COLORS[dragState.dot.color]}
                      strokeWidth="1.5"
                      opacity="0.5"
                      strokeDasharray="3 3"
                    />
                  )}

                  {placed ? (
                    <>
                      {isLoopAnchor && !isBeingDragged && (
                        <circle
                          cx={getX(col)} cy={getY(row)}
                          r={PLACED_DOT_SIZE / 2 + 5}
                          fill="none"
                          stroke={SOUND_COLORS[placed.color]}
                          strokeWidth={isLooped ? 1.5 : 1}
                          opacity={isLooped ? 0.6 : 0.35}
                          strokeDasharray={isLooped ? undefined : '3 3'}
                        />
                      )}
                      {placed.muted ? (
                        <>
                          <circle
                            cx={getX(col)} cy={getY(row)}
                            r={PLACED_DOT_SIZE / 2}
                            fill="none"
                            stroke={SOUND_COLORS[placed.color]}
                            strokeWidth="2"
                            opacity={isBeingDragged ? 0.2 : 0.45}
                          />
                          <line
                            x1={getX(col) - 3} y1={getY(row) - 3}
                            x2={getX(col) + 3} y2={getY(row) + 3}
                            stroke={SOUND_COLORS[placed.color]} strokeWidth="1.5"
                            opacity={isBeingDragged ? 0.2 : 0.45}
                          />
                          <line
                            x1={getX(col) + 3} y1={getY(row) - 3}
                            x2={getX(col) - 3} y2={getY(row) + 3}
                            stroke={SOUND_COLORS[placed.color]} strokeWidth="1.5"
                            opacity={isBeingDragged ? 0.2 : 0.45}
                          />
                        </>
                      ) : (
                        <circle
                          cx={getX(col)} cy={getY(row)}
                          r={PLACED_DOT_SIZE / 2}
                          fill={SOUND_COLORS[placed.color]}
                          opacity={isBeingDragged ? 0.2 : 1}
                          filter={isBeingDragged ? undefined : `url(#glow-${placed.color})`}
                        />
                      )}
                    </>
                  ) : (
                    <circle
                      cx={getX(col)} cy={getY(row)}
                      r={DOT_SIZE / 2}
                      fill="#2A3A50"
                      className="hover:fill-white/30 transition-colors"
                    />
                  )}
                </g>
              )
            })
          )}

          {/* Floating drag preview — follows pointer, snapped to grid */}
          {isDragging && dragState != null && (
            <circle
              cx={getX(dragState.currentCol)}
              cy={getY(dragState.currentRow)}
              r={PLACED_DOT_SIZE / 2}
              fill={dragTargetOccupied ? '#EF4444' : SOUND_COLORS[dragState.dot.color]}
              opacity={dragTargetOccupied ? 0.4 : 0.9}
              filter={dragTargetOccupied ? undefined : `url(#glow-${dragState.dot.color})`}
              style={{ pointerEvents: 'none' }}
            />
          )}

          {/* Glow filters */}
          <defs>
            {(['cyan', 'pink', 'green', 'yellow'] as const).map((color) => (
              <filter key={color} id={`glow-${color}`} x="-100%" y="-100%" width="300%" height="300%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
                <feFlood floodColor={SOUND_COLORS_GLOW[color]} result="glowColor" />
                <feComposite in="glowColor" in2="blur" operator="in" result="softGlow" />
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
