"use client"
// @local — one function for the whole life of a screen, with the newest values inside: what is kept by `memo` never wakes for it (core step 1006-4). Bound to
// the day's screens.
import { useCallback, useEffect, useRef } from "react"

export function useStable<A extends unknown[]>(fn: (...a: A) => void): (...a: A) => void {
  const kept = useRef(fn)
  useEffect(() => { kept.current = fn })
  return useCallback((...a: A) => kept.current(...a), [])
}
