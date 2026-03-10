import { useCallback, useRef } from 'react'
import type { PlacedDot } from '../types'
import { playSound, playMetronomeClick } from './engine'
import { useGameStore, findChains, buildChainPath } from '../store/gameStore'

export function usePlayback() {
  const animRef = useRef<number>(0)
  const startTimeRef = useRef<number>(0)
  const scheduledRef = useRef<Set<string>>(new Set())

  const playPattern = useCallback(
    (dots: PlacedDot[], bpm: number, gridCols: number, onComplete: () => void) => {
      const { loopedColors, setPlaybackTime } = useGameStore.getState()
      const chains = findChains(dots, loopedColors)
      const beatDuration = 60_000 / bpm
      const totalDuration = gridCols * beatDuration

      // Bail out early if there's nothing to play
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

        // Metronome: fire a click on every beat boundary, accent on beat 0 of each bar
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
          const path = buildChainPath(chain, beatDuration)
          if (!path) {
            continue
          }

          // Fire a sound for every waypoint that has been crossed since playback started.
          // Each waypoint fires once per period occurrence, keyed by (chain, waypoint, lap).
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
    []
  )

  const stop = useCallback(() => {
    cancelAnimationFrame(animRef.current)
    useGameStore.getState().setPlaybackTime(-1)
  }, [])

  return { playPattern, stop }
}
