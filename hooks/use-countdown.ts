"use client"

import { useCallback, useEffect, useState } from "react"

/** Seconds left, and a function to start again. Uses the clock, so a sleeping tab does not fall behind. */
export function useCountdown(initial: number): [left: number, start: (seconds: number) => void] {
  const [run, setRun] = useState({ seconds: initial })
  const [left, setLeft] = useState(initial)

  useEffect(() => {
    if (run.seconds <= 0) return
    const end = Date.now() + run.seconds * 1000
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      setLeft(seconds)
      if (seconds === 0) clearInterval(timer)
    }, 250)
    return () => clearInterval(timer)
  }, [run])

  const start = useCallback((seconds: number) => {
    setLeft(seconds)
    setRun({ seconds })
  }, [])
  return [left, start]
}
