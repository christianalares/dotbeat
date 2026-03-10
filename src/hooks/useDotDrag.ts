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
  // Tracks the cell pressed on pointer-down for empty-cell taps (no drag state is set for those)
  const emptyTapCellRef = useRef<{ row: number; col: number } | null>(null)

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
      // Always prevent default so mobile browsers don't start a pan/scroll gesture
      e.preventDefault()
      const cell = clientToCell(e.clientX, e.clientY)
      if (!cell) return
      const dot = placedDots.find((d) => d.row === cell.row && d.col === cell.col)
      if (!dot) {
        // Empty cell — store for tap detection in pointerUp (click is suppressed by preventDefault)
        emptyTapCellRef.current = cell
        return
      }

      emptyTapCellRef.current = null
      e.currentTarget.setPointerCapture(e.pointerId)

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

  const handleSvgPointerUp = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      // Empty-cell tap: no drag state was set, fire onTap at the pressed cell
      if (!dragState) {
        if (emptyTapCellRef.current) {
          const cell = emptyTapCellRef.current
          emptyTapCellRef.current = null
          // Only fire if the pointer lifted near where it went down (not a scroll)
          const upCell = clientToCell(e.clientX, e.clientY)
          if (upCell && upCell.row === cell.row && upCell.col === cell.col) {
            onTap(cell.row, cell.col)
          }
        }
        return
      }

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

      emptyTapCellRef.current = null
      setDragState(null)
    },
    [dragState, placedDots, onMove, onTap, clientToCell],
  )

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
