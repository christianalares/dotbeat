import { useState, useCallback } from 'react'
import { createRoute, Link } from '@tanstack/react-router'
import { rootRoute } from './__root'
import { DesignerGrid } from '../components/DesignerGrid'
import { useDesignerPlayback } from '../audio/useDesignerPlayback'
import {
  playSound,
  applySoundMap,
  SOUND_FILES,
  SOUND_FILE_LABELS,
  DEFAULT_SOUND_MAP,
} from '../audio/engine'
import { levels } from '../levels'
import { SOUND_COLORS } from '../types'
import type { SoundColor, PlacedDot, Level } from '../types'

const ALL_COLORS: SoundColor[] = ['cyan', 'pink', 'green', 'yellow']

const COLOR_LABELS: Record<SoundColor, string> = {
  cyan: 'Channel A',
  pink: 'Channel B',
  green: 'Channel C',
  yellow: 'Channel D',
}

const ALL_SOUND_NAMES = Object.keys(SOUND_FILES)

// ---------------------------------------------------------------------------
// Sidebar control primitives
// ---------------------------------------------------------------------------

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="font-mono text-[9px] font-semibold text-text-tertiary tracking-[2px]">
      {children}
    </span>
  )
}

interface SliderRowProps {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
}

function SliderRow({ label, value, min, max, step = 1, onChange }: SliderRowProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-text-secondary">{label}</span>
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(Math.min(max, Math.max(min, Number(e.target.value))))}
          className="w-14 text-right text-xs font-mono bg-bg-elevated text-text-primary rounded px-2 py-0.5 border border-transparent focus:border-accent-cyan outline-none"
        />
      </div>
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-accent-cyan h-1 rounded"
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Save JSON modal
// ---------------------------------------------------------------------------

interface SaveModalProps {
  json: string
  onClose: () => void
  onDownload: () => void
}

function SaveModal({ json, onClose, onDownload }: SaveModalProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(json)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div
      className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-bg-surface rounded-2xl w-full max-w-lg flex flex-col gap-4 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] font-semibold text-text-tertiary tracking-[2px]">
            EXPORT JSON
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 h-7 rounded-lg bg-bg-elevated text-text-secondary hover:text-text-primary text-[11px] transition-all"
            >
              {copied ? (
                <>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20,6 9,17 4,12" />
                  </svg>
                  Copied!
                </>
              ) : (
                <>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  Copy
                </>
              )}
            </button>
            <button
              onClick={onClose}
              className="text-text-muted hover:text-text-primary transition-colors"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        <pre className="bg-bg-elevated rounded-xl p-4 text-[11px] font-mono text-text-secondary overflow-auto max-h-72 leading-relaxed">
          {json}
        </pre>

        <p className="text-[11px] text-text-muted">
          Paste this object into <code className="text-accent-cyan">src/levels/index.ts</code> to add it to the game.
        </p>

        <div className="flex gap-2">
          <button
            onClick={onDownload}
            className="flex-1 flex items-center justify-center gap-2 h-10 rounded-xl bg-accent-cyan text-bg-primary font-semibold text-sm hover:brightness-110 transition-all"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7,10 12,15 17,10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Download
          </button>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main designer page
// ---------------------------------------------------------------------------

function DesignerPage() {
  const [loadedLevelId, setLoadedLevelId] = useState<number | null>(null)
  const [levelName, setLevelName] = useState('My Level')
  const [bpm, setBpm] = useState(120)
  const [gridCols, setGridCols] = useState(8)
  const [gridRows, setGridRows] = useState(7)
  const [starsThresholds, setStarsThresholds] = useState<[number, number, number]>([1, 2, 3])
  const [selectedColor, setSelectedColor] = useState<SoundColor>('yellow')
  const [placedDots, setPlacedDots] = useState<PlacedDot[]>([])
  const [loopedColors, setLoopedColors] = useState<SoundColor[]>([])
  const [soundMap, setSoundMap] = useState<Record<SoundColor, string>>({ ...DEFAULT_SOUND_MAP })
  const [saveModalOpen, setSaveModalOpen] = useState(false)

  const { play, stop, isPlaying, playbackTime } = useDesignerPlayback()

  const loadLevel = (level: Level) => {
    stop()
    const newSoundMap = { ...DEFAULT_SOUND_MAP, ...level.soundMap }
    setLoadedLevelId(level.id)
    setLevelName(level.name)
    setBpm(level.bpm)
    setGridCols(level.gridCols)
    setGridRows(level.gridRows)
    setStarsThresholds([...level.starsThresholds])
    setPlacedDots([...level.reference])
    setLoopedColors(level.loopedColors ? [...level.loopedColors] : [])
    setSoundMap(newSoundMap)
    applySoundMap(newSoundMap)
  }

  const newLevel = () => {
    stop()
    const defaultMap = { ...DEFAULT_SOUND_MAP }
    setLoadedLevelId(null)
    setLevelName('My Level')
    setBpm(120)
    setGridCols(8)
    setGridRows(7)
    setStarsThresholds([1, 2, 3])
    setPlacedDots([])
    setLoopedColors([])
    setSoundMap(defaultMap)
    applySoundMap(defaultMap)
  }

  const handleSoundChange = (color: SoundColor, soundName: string) => {
    const newMap = { ...soundMap, [color]: soundName }
    setSoundMap(newMap)
    applySoundMap({ [color]: soundName })
    playSound(color)
  }

  // Remove dots that fall outside the grid when dimensions shrink
  const handleSetGridCols = (v: number) => {
    setGridCols(v)
    setPlacedDots((prev) => prev.filter((d) => d.col < v))
  }
  const handleSetGridRows = (v: number) => {
    setGridRows(v)
    setPlacedDots((prev) => prev.filter((d) => d.row < v))
  }

  const handleToggleDot = useCallback(
    (row: number, col: number) => {
      const existingIdx = placedDots.findIndex((d) => d.row === row && d.col === col)

      if (existingIdx >= 0) {
        const dot = placedDots[existingIdx]

        // Clicking the FIRST dot of a 3+ chain always toggles the loop,
        // regardless of which channel is currently selected.
        const firstOfColorIdx = placedDots.findIndex((d) => d.color === dot.color)
        const colorCount = placedDots.filter((d) => d.color === dot.color).length

        if (existingIdx === firstOfColorIdx && colorCount >= 3) {
          setLoopedColors((lc) =>
            lc.includes(dot.color) ? lc.filter((c) => c !== dot.color) : [...lc, dot.color],
          )
          playSound(dot.color)
          return
        }

        if (dot.color === selectedColor) {
          // Cycle: active → muted → removed
          if (!dot.muted) {
            const updated = [...placedDots]
            updated[existingIdx] = { ...dot, muted: true }
            setPlacedDots(updated)
            playSound(selectedColor)
            return
          }

          // Remove muted dot
          const newDots = placedDots.filter((_, i) => i !== existingIdx)
          const remaining = newDots.filter((d) => d.color === dot.color).length
          if (remaining < 3) {
            setLoopedColors((lc) => lc.filter((c) => c !== dot.color))
          }
          setPlacedDots(newDots)
          return
        }

        // Replace with selected color
        const updated = [...placedDots]
        updated[existingIdx] = { row, col, color: selectedColor }
        const oldColorRemaining = updated.filter((d) => d.color === dot.color).length
        if (oldColorRemaining < 3) {
          setLoopedColors((lc) => lc.filter((c) => c !== dot.color))
        }
        setPlacedDots(updated)
        playSound(selectedColor)
        return
      }

      // Place new dot
      setPlacedDots((prev) => [...prev, { row, col, color: selectedColor }])
      playSound(selectedColor)
    },
    [placedDots, selectedColor],
  )

  const handlePlayStop = () => {
    if (isPlaying) {
      stop()
    } else {
      play(placedDots, bpm, loopedColors)
    }
  }

  // Build the Level JSON for export
  const buildExportJson = () => {
    const availableColors = ALL_COLORS.filter((c) => placedDots.some((d) => d.color === c))
    const level = {
      id: loadedLevelId ?? Date.now(),
      name: levelName,
      gridCols,
      gridRows,
      bpm,
      reference: placedDots,
      availableColors,
      starsThresholds,
      soundMap,
      ...(loopedColors.length > 0 ? { loopedColors } : {}),
    }
    return JSON.stringify(level, null, 2)
  }

  const handleDownload = () => {
    const json = buildExportJson()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${levelName.toLowerCase().replace(/\s+/g, '-')}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const setStarThreshold = (index: 0 | 1 | 2, value: number) => {
    setStarsThresholds((prev) => {
      const next: [number, number, number] = [...prev]
      next[index] = Math.max(1, value)
      return next
    })
  }

  return (
    <div className="min-h-dvh bg-bg-primary text-text-primary flex flex-col">
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-4 py-3 bg-bg-surface border-b border-bg-elevated shrink-0">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-bg-elevated text-text-muted hover:text-text-primary transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15,18 9,12 15,6" />
            </svg>
          </Link>
          <span className="font-mono text-[10px] font-semibold text-text-tertiary tracking-[2px]">
            LEVEL DESIGNER
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePlayStop}
            disabled={placedDots.length < 2}
            className="flex items-center gap-2 px-3 h-8 rounded-lg bg-bg-elevated text-text-secondary hover:text-text-primary disabled:opacity-40 text-sm transition-all"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {isPlaying ? (
                <>
                  <rect x="6" y="4" width="4" height="16" />
                  <rect x="14" y="4" width="4" height="16" />
                </>
              ) : (
                <polygon points="6,3 20,12 6,21" />
              )}
            </svg>
            {isPlaying ? 'Stop' : 'Preview'}
          </button>

          <button
            onClick={() => setSaveModalOpen(true)}
            disabled={placedDots.length === 0}
            className="flex items-center gap-2 px-3 h-8 rounded-lg bg-accent-cyan text-bg-primary font-semibold text-sm hover:brightness-110 disabled:opacity-40 transition-all"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <polyline points="17,21 17,13 7,13 7,21" />
              <polyline points="7,3 7,8 15,8" />
            </svg>
            Save JSON
          </button>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">

        {/* ── Sidebar ── */}
        <div className="lg:w-72 shrink-0 bg-bg-surface border-b lg:border-b-0 lg:border-r border-bg-elevated overflow-y-auto">
          <div className="flex flex-col gap-6 p-5">

            {/* Levels list */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <SectionLabel>LEVELS</SectionLabel>
                <button
                  onClick={newLevel}
                  className="flex items-center gap-1 text-[10px] font-semibold text-accent-cyan hover:brightness-110 transition-all"
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  NEW
                </button>
              </div>
              <div className="flex flex-col gap-1">
                {/* "New level" entry when nothing is loaded */}
                {loadedLevelId === null && (
                  <div className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-accent-cyan/10 border border-accent-cyan/40">
                    <span className="font-mono text-[10px] text-accent-cyan w-4 text-center">—</span>
                    <span className="text-xs text-accent-cyan font-medium flex-1 truncate">
                      {levelName || 'New Level'}
                    </span>
                    <span className="text-[9px] text-accent-cyan/70 font-mono">editing</span>
                  </div>
                )}
                {levels.map((level, idx) => {
                  const isActive = loadedLevelId === level.id
                  return (
                    <button
                      key={level.id}
                      onClick={() => loadLevel(level)}
                      className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-left transition-all w-full"
                      style={{
                        backgroundColor: isActive ? 'var(--color-bg-elevated)' : 'transparent',
                        border: `1px solid ${isActive ? 'var(--color-bg-elevated)' : 'transparent'}`,
                      }}
                    >
                      <span className="font-mono text-[10px] text-text-muted w-4 text-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className={`text-xs flex-1 truncate ${isActive ? 'text-text-primary font-medium' : 'text-text-secondary'}`}>
                        {level.name}
                      </span>
                      {isActive && (
                        <span className="text-[9px] text-text-muted font-mono shrink-0">editing</span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="h-px bg-bg-elevated" />

            {/* Level name */}
            <div className="flex flex-col gap-2">
              <SectionLabel>LEVEL NAME</SectionLabel>
              <input
                type="text"
                value={levelName}
                onChange={(e) => setLevelName(e.target.value)}
                placeholder="My Level"
                className="w-full bg-bg-elevated text-text-primary text-sm rounded-xl px-3 py-2 border border-transparent focus:border-accent-cyan outline-none placeholder:text-text-muted"
              />
            </div>

            {/* Tempo */}
            <div className="flex flex-col gap-3">
              <SectionLabel>TEMPO</SectionLabel>
              <SliderRow
                label="BPM"
                value={bpm}
                min={60}
                max={360}
                step={5}
                onChange={setBpm}
              />
            </div>

            {/* Grid size */}
            <div className="flex flex-col gap-3">
              <SectionLabel>GRID SIZE</SectionLabel>
              <SliderRow
                label="Columns"
                value={gridCols}
                min={4}
                max={16}
                onChange={handleSetGridCols}
              />
              <SliderRow
                label="Rows"
                value={gridRows}
                min={3}
                max={12}
                onChange={handleSetGridRows}
              />
            </div>

            {/* Sound mapping — pick a sound for each color channel */}
            <div className="flex flex-col gap-3">
              <SectionLabel>SOUND MAPPING</SectionLabel>
              <div className="flex flex-col gap-2">
                {ALL_COLORS.map((color) => (
                  <div key={color} className="flex items-center gap-2">
                    {/* Color dot + channel label — click to select this channel for placing */}
                    <button
                      onClick={() => { setSelectedColor(color); playSound(color) }}
                      className="flex items-center gap-1.5 shrink-0 w-24 px-2 py-1.5 rounded-lg text-xs transition-all"
                      style={{
                        backgroundColor:
                          selectedColor === color
                            ? `${SOUND_COLORS[color]}22`
                            : 'var(--color-bg-elevated)',
                        border: `1.5px solid ${selectedColor === color ? SOUND_COLORS[color] : 'transparent'}`,
                        color: selectedColor === color ? SOUND_COLORS[color] : 'var(--color-text-secondary)',
                      }}
                    >
                      <div
                        className="rounded-full shrink-0"
                        style={{ width: 8, height: 8, backgroundColor: SOUND_COLORS[color] }}
                      />
                      {COLOR_LABELS[color]}
                    </button>

                    {/* Sound file selector */}
                    <select
                      value={soundMap[color]}
                      onChange={(e) => handleSoundChange(color, e.target.value)}
                      className="flex-1 bg-bg-elevated text-text-primary text-xs rounded-lg px-2 py-1.5 border border-transparent focus:border-accent-cyan outline-none cursor-pointer"
                    >
                      {ALL_SOUND_NAMES.map((name) => (
                        <option key={name} value={name}>
                          {SOUND_FILE_LABELS[name]}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-text-muted">
                Click a channel label to select it for placing dots.
              </p>
            </div>

            {/* Stars thresholds */}
            <div className="flex flex-col gap-3">
              <SectionLabel>STARS (max attempts)</SectionLabel>
              <div className="flex flex-col gap-2">
                {([0, 1, 2] as const).map((i) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-xs text-text-secondary">
                      {'★'.repeat(3 - i)}{'☆'.repeat(i)} {3 - i} star{3 - i !== 1 ? 's' : ''}
                    </span>
                    <input
                      type="number"
                      value={starsThresholds[i]}
                      min={1}
                      max={99}
                      onChange={(e) => setStarThreshold(i, Number(e.target.value))}
                      className="w-14 text-right text-xs font-mono bg-bg-elevated text-text-primary rounded px-2 py-0.5 border border-transparent focus:border-accent-cyan outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2">
              <SectionLabel>ACTIONS</SectionLabel>
              <button
                onClick={() => { setPlacedDots([]); setLoopedColors([]); stop() }}
                disabled={placedDots.length === 0}
                className="flex items-center justify-center gap-2 h-10 rounded-xl bg-bg-elevated text-accent-red hover:brightness-110 disabled:opacity-40 text-sm transition-all"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3,6 5,6 21,6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
                Clear All
              </button>
            </div>

            {/* Status */}
            <div className="text-[11px] text-text-muted leading-relaxed">
              <p>{placedDots.length} dot{placedDots.length !== 1 ? 's' : ''} placed
                {placedDots.some(d => d.muted) && ` (${placedDots.filter(d => d.muted).length} muted)`}.
              </p>
              <p className="mt-0.5">Click a dot again to mute it. Click a muted dot to remove it.</p>
              {placedDots.length >= 3 && (
                <p className="mt-0.5">Click the first dot of a 3+ chain to close a loop.</p>
              )}
            </div>
          </div>
        </div>

        {/* ── Grid area ── */}
        <div className="flex-1 flex items-center justify-center p-4 overflow-auto">
          <div className="w-full max-w-3xl">
            <DesignerGrid
              placedDots={placedDots}
              loopedColors={loopedColors}
              selectedColor={selectedColor}
              gridCols={gridCols}
              gridRows={gridRows}
              bpm={bpm}
              playbackTime={playbackTime}
              onToggleDot={handleToggleDot}
            />
          </div>
        </div>
      </div>

      {/* ── Save modal ── */}
      {saveModalOpen && (
        <SaveModal
          json={buildExportJson()}
          onClose={() => setSaveModalOpen(false)}
          onDownload={() => { handleDownload(); setSaveModalOpen(false) }}
        />
      )}
    </div>
  )
}

export const designerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/designer',
  component: DesignerPage,
})
