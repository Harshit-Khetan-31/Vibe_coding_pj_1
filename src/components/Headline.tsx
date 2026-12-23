import { useEffect, useRef } from 'react'
import { isReducedMotion, subscribeFrame } from '../flight/store'
import './Headline.css'

/**
 * A section headline, set letter by letter.
 *
 * The letters rise one after another as the section arrives. After that they
 * answer to the cursor: the display face is variable, so each letter thins as
 * the pointer nears it and thickens again behind it, like something passing
 * through tall grass. Thinner is also narrower, so a line can never overflow
 * because of it.
 */

const HEAVY = 850
const LIGHT = 240
/** How far the cursor reaches, as a multiple of the letter height. */
const REACH = 1.15

export function Headline({
  as: Tag = 'h2',
  className = '',
  children,
  focusable = false,
}: {
  as?: 'h1' | 'h2'
  className?: string
  children: string
  focusable?: boolean
}) {
  const root = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el || !window.matchMedia('(hover: hover)').matches) return
    const letters = [...el.querySelectorAll<HTMLElement>('.headline__letter')]
    const weights = letters.map(() => HEAVY)
    let near = false
    let settled = true
    // nothing thins until there really is a cursor
    let x = -1e4
    let y = -1e4
    const onMove = (e: PointerEvent) => {
      x = e.clientX
      y = e.clientY
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    const unsubscribe = subscribeFrame(() => {
      if (isReducedMotion()) return
      if (!near && settled) {
        // the cheap question first: is the cursor anywhere near this headline?
        const box = el.getBoundingClientRect()
        if (y < box.top - box.height || y > box.bottom + box.height) return
      }
      const boxes = letters.map((letter) => letter.getBoundingClientRect())
      near = false
      settled = true
      letters.forEach((letter, i) => {
        const b = boxes[i]
        const reach = b.height * REACH
        const d = Math.hypot(b.left + b.width / 2 - x, (b.top + b.height / 2 - y) * 1.3)
        const pull = Math.max(0, 1 - d / reach)
        if (pull > 0) near = true
        const target = HEAVY + (LIGHT - HEAVY) * pull * pull * (3 - 2 * pull)
        if (Math.abs(target - weights[i]) < 1) return
        weights[i] += (target - weights[i]) * 0.16
        settled = false
        letter.style.fontWeight = weights[i].toFixed(0)
      })
    })
    return () => {
      window.removeEventListener('pointermove', onMove)
      unsubscribe()
    }
  }, [children])

  let index = 0
  return (
    <Tag ref={root} className={`headline ${className}`} tabIndex={focusable ? -1 : undefined}>
      <span className="sr-only">{children}</span>
      <span aria-hidden="true">
        {children.split(' ').map((word, w) => (
          <span key={w}>
            {w > 0 && ' '}
            <span className="headline__word">
              {[...word].map((letter, i) => (
                <span
                  key={i}
                  className="headline__letter"
                  style={{ '--i': index++ } as React.CSSProperties}
                >
                  {letter}
                </span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </Tag>
  )
}
