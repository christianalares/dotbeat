import { useCallback, useEffect, useRef, useState } from 'react'
import type { PlacedDot, SoundColor } from '../types'
import { playSound } from './engine'
import { findChains, buildChainPath } from '../store/gameStore'

/**
 * Self-contained playback hook for the level designer.
 * Unlike usePlayback (game), this loops indefinitely until stop() is called
 * and is completely decoupled from the game store.
 */
export function useDesignerPlayback() {
  const animRef = useRef<number>(0)
  const startTimeRef = useRef<number>(0)
  const scheduledRef = useRef<Set<string>>(new Set())

  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackTime, setPlaybackTime] = useState(-1)

  const play = useCallback((
    dots: PlacedDot[],
    bpm: number,
    loopedColors: SoundColor[],
  ) => {
    cancelAnimationFrame(animRef.current)

    const chains = findChains(dots, loopedColors)
    const beatDuration = 60_000 / bpm

    const hasPlayable = chains.some((c) => c.dots.length >= 2)
    if (!hasPlayable) {
      return
    }

    scheduledRef.current.clear()
    startTimeRef.current = performance.now()
    setIsPlaying(true)

    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current
      setPlaybackTime(elapsed)

      for (let chainIdx = 0; chainIdx < chains.length; chainIdx++) {
        const chain = chains[chainIdx]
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
  }, [])

  const stop = useCallback(() => {
    cancelAnimationFrame(animRef.current)
    setIsPlaying(false)
    setPlaybackTime(-1)
  }, [])

  useEffect(() => {
    return () => {
      cancelAnimationFrame(animRef.current)
    }
  }, [])

  return { play, stop, isPlaying, playbackTime }
}
