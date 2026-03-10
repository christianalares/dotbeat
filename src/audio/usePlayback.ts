import { useCallback, useRef, useState } from 'react'
import type { PlacedDot, SoundColor } from '../types'
import { playSound, playMetronomeClick } from './engine'
import { useGameStore, findChains, buildChainPath } from '../store/gameStore'

export function usePlayback() {
  const animRef = useRef<number>(0)
  const startTimeRef = useRef<number>(0)
  const scheduledRef = useRef<Set<string>>(new Set())

  // Muted colors for isolation. A Set ref is checked each tick so toggling
  // takes effect immediately without restarting playback.
  const [mutedColors, setMutedColors] = useState<SoundColor[]>([])
  const mutedColorsRef = useRef<Set<SoundColor>>(new Set())

  const toggleColorMute = useCallback((color: SoundColor) => {
    setMutedColors((prev) => {
      const next = prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
      mutedColorsRef.current = new Set(next)
      return next
    })
  }, [])

  const clearMutes = useCallback(() => {
    setMutedColors([])
    mutedColorsRef.current = new Set()
  }, [])

  const playPattern = useCallback(
    (dots: PlacedDot[], bpm: number, gridCols: number, onComplete: () => void) => {
      const { loopedColors, setPlaybackTime } = useGameStore.getState()
      const chains = findChains(dots, loopedColors)
      const beatDuration = 60_000 / bpm
      const totalDuration = gridCols * beatDuration

      const hasPlayableDots = chains.some((c) => c.dots.length >= 2)
      if (!hasPlayableDots) {
        onComplete()
        return
      }

      scheduledRef.current.clear()
      startTimeRef.current = performance.now()

      const tick = (now: number) => {
        const elapsed = now - startTimeRef.current

        if (elapsed >= totalDuration) {
          setPlaybackTime(-1)
          onComplete()
          return
        }

        setPlaybackTime(elapsed)

        // Metronome click
        if (useGameStore.getState().metronomeEnabled) {
          const beatNumber = Math.floor(elapsed / beatDuration)
          const metroKey = `metro:${beatNumber}`
          if (!scheduledRef.current.has(metroKey)) {
            scheduledRef.current.add(metroKey)
            playMetronomeClick(beatNumber % 4 === 0)
          }
        }

        for (let chainIdx = 0; chainIdx < chains.length; chainIdx++) {
          const chain = chains[chainIdx]

          // Skip the entire chain if this color is isolated-out
          if (mutedColorsRef.current.has(chain.color)) {
            continue
          }

          const path = buildChainPath(chain, beatDuration)
          if (!path) {
            continue
          }

          for (const wp of path.waypointTimes) {
            if (elapsed < wp.time) {
              continue
            }
            const lapNumber = Math.floor((elapsed - wp.time) / path.totalPeriod)
            const key = `c${chainIdx}:wp${wp.time}:lap${lapNumber}`
            if (!scheduledRef.current.has(key)) {
              scheduledRef.current.add(key)
              if (!chain.dots[wp.dotIndex]?.muted) {
                playSound(chain.color)
              }
            }
          }
        }

        animRef.current = requestAnimationFrame(tick)
      }

      animRef.current = requestAnimationFrame(tick)
    },
    [],
  )

  const stop = useCallback(() => {
    cancelAnimationFrame(animRef.current)
    useGameStore.getState().setPlaybackTime(-1)
  }, [])

  return { playPattern, stop, mutedColors, toggleColorMute, clearMutes }
}
