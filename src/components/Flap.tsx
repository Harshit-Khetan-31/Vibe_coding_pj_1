import { useEffect, useState } from 'react'
import { isReducedMotion } from '../flight/store'

const DRUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-'
const TICK = 45

/** One line of a departure board: the letters flip through the drum and stop, left to right. */
export function Flap({ text, play }: { text: string; play: boolean }) {
  const [tick, setTick] = useState(0)
  const end = text.length + 9

  useEffect(() => {
    if (!play || isReducedMotion()) return
    let n = 0
    const id = setInterval(() => {
      n += 1
      setTick(n)
      if (n >= end) clearInterval(id)
    }, TICK)
    return () => clearInterval(id)
  }, [play, end])

  const running = play && tick > 0 && tick < end
  const shown = [...text].map((c, i) =>
    !running || c === ' ' || i < tick - 8 ? c : DRUM[(tick * 7 + i * 13) % DRUM.length],
  )
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{shown.join('')}</span>
    </>
  )
}
