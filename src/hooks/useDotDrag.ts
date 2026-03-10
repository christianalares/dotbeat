import { useRef, useState, useCallback } from 'react'
import type { PlacedDot } from '../types'

const DRAG_THRESHOLD_PX = 8

export interface DragState {
  dot: PlacedDot
  startRow: number
  startCol: number
  currentRow: number
  currentCol: number
  startClientX: number
  startClientY: number
  isDragging: boolean
}

interface UseDotDragOptions {
  placedDots: PlacedDot[]
  cellSize: number
  gridPadding: number
  gridCols: number
  gridRows: number
  onMove: (fromRow: number, fromCol: number, toRow: number, toCol: number) => void
  onTap: (row: number, col: number) => void
}

/**
 * Handles pointer-based drag-and-drop for placed dots on an SVG grid.
 *
 * Attach `svgRef` to the `<svg>` element and spread the returned handlers onto it.
 * Existing `onClick` handlers on empty-cell `<g>` elements continue to work for
 * placing new dots — pointer capture only activates when a placed dot is pressed.
 */
export function useDotDrag({
  placedDots,
  cellSize,
  gridPadding,
  gridCols,
  gridRows,
  onMove,
  onTap,
}: UseDotDragOptions) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [dragState, setDragState] = useState<DragState | null>(null)

  const clientToCell = useCallback(
    (clientX: number, clientY: number): { row: number; col: number } | null => {
      const svgEl = svgRef.current
      if (!svgEl) return null
      const rect = svgEl.getBoundingClientRect()
      const vb = svgEl.viewBox.baseVal
      const svgX = (clientX - rect.left) * (vb.width / rect.width)
      const svgY = (clientY - rect.top) * (vb.height / rect.height)
      const col = Math.round((svgX - gridPadding) / cellSize)
      const row = Math.round((svgY - gridPadding) / cellSize)
      if (col < 0 || col >= gridCols || row < 0 || row >= gridRows) return null
      return { row, col }
    },
    [cellSize, gridPadding, gridCols, gridRows],
  )

  const handleSvgPointerDown = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      const cell = clientToCell(e.clientX, e.clientY)
      if (!cell) return
      const dot = placedDots.find((d) => d.row === cell.row && d.col === cell.col)
      if (!dot) return // empty cell — let the <g> onClick fire normally

      e.currentTarget.setPointerCapture(e.pointerId)
      e.preventDefault()

      setDragState({
        dot,
        startRow: cell.row,
        startCol: cell.col,
        currentRow: cell.row,
        currentCol: cell.col,
        startClientX: e.clientX,
        startClientY: e.clientY,
        isDragging: false,
      })
    },
    [placedDots, clientToCell],
  )

  const handleSvgPointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      setDragState((prev) => {
        if (!prev) return null
        const dx = e.clientX - prev.startClientX
        const dy = e.clientY - prev.startClientY
        if (!prev.isDragging && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return prev
        const cell = clientToCell(e.clientX, e.clientY)
        return {
          ...prev,
          isDragging: true,
          currentRow: cell?.row ?? prev.currentRow,
          currentCol: cell?.col ?? prev.currentCol,
        }
      })
    },
    [clientToCell],
  )

  const handleSvgPointerUp = useCallback(() => {
    if (!dragState) return

    if (dragState.isDragging) {
      const { startRow, startCol, currentRow, currentCol } = dragState
      const isSameCell = currentRow === startRow && currentCol === startCol
      const targetOccupied = placedDots.some(
        (d) => d.row === currentRow && d.col === currentCol,
      )
      if (!isSameCell && !targetOccupied) {
        onMove(startRow, startCol, currentRow, currentCol)
      }
    } else {
      onTap(dragState.startRow, dragState.startCol)
    }

    setDragState(null)
  }, [dragState, placedDots, onMove, onTap])

  const handleSvgPointerCancel = useCallback(() => {
    setDragState(null)
  }, [])

  return {
    svgRef,
    dragState,
    svgHandlers: {
      onPointerDown: handleSvgPointerDown,
      onPointerMove: handleSvgPointerMove,
      onPointerUp: handleSvgPointerUp,
      onPointerCancel: handleSvgPointerCancel,
    },
  }
}
