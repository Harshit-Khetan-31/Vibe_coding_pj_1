import { useEffect, useState } from 'react'
import { subscribeFrame } from '../flight/store'

/** Shown again after this much upward travel, folded after this much downward. */
const UP = 12
const DOWN = 24
/** The top of the page is not "scrolled". */
const TOP = 80

/** True once the page is travelling down, false again on the way up or near the top. */
export function useGoingDown(): boolean {
  const [down, setDown] = useState(false)
  useEffect(() => {
    let anchor = window.scrollY
    let last = anchor
    let current = false
    return subscribeFrame(() => {
      const y = window.scrollY
      // a reversal restarts the measurement
      if (y !== last && y > last !== last > anchor) anchor = last
      last = y
      const next = y < TOP ? false : y - anchor > DOWN ? true : anchor - y > UP ? false : current
      if (next === current) return
      current = next
      setDown(next)
    })
  }, [])
  return down
}
