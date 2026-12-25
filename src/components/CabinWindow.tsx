import { useEffect, useRef, useState } from 'react'
import type { ProjectView } from '../content/projects'
import { useReducedMotion } from '../hooks/useReducedMotion'
import './CabinWindow.css'

/** How long each screen is held before flying on to the next, ms. */
const HOLD = 3600

/**
 * A project seen from the aircraft: the shade lifts, and its real screens pass
 * underneath one after another. One pass, then it comes to rest where it began.
 * The names under the window are the way to any screen by hand, and using one
 * (or pointing at the window) stops it moving by itself.
 */
export function CabinWindow({
  view,
  title,
  url,
  open,
}: {
  view: ProjectView
  title: string
  url?: string
  open: boolean
}) {
  const reduced = useReducedMotion()
  const image = useRef<HTMLImageElement>(null)
  const [ready, setReady] = useState(false)
  const [at, setAt] = useState(0)
  const [touring, setTouring] = useState(true)
  const [held, setHeld] = useState(false)
  const count = view.screens.length

  // cached images can be complete before React attaches onLoad
  useEffect(() => {
    if (image.current?.complete) setReady(true)
  }, [])

  useEffect(() => {
    if (!open || !ready || !touring || held || reduced) return
    const id = setTimeout(() => {
      const next = (at + 1) % count
      setAt(next)
      if (next === 0) setTouring(false)
    }, HOLD)
    return () => clearTimeout(id)
  }, [open, ready, touring, held, reduced, at, count])

  const picture = (
    <img
      ref={image}
      className="cabin__strip"
      src={view.src}
      alt={view.alt}
      width={1280}
      height={800 * count}
      decoding="async"
      onLoad={() => setReady(true)}
      style={{ transform: `translate3d(0, ${(-100 * at) / count}%, 0)` }}
    />
  )

  return (
    <div className="cabin" data-up={open && ready}>
      <div className="cabin__frame" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)}>
        <div className="cabin__glass">
          {url ? (
            // the button below is the same link, so the keyboard meets it once
            <a href={url} target="_blank" rel="noreferrer noopener" tabIndex={-1} title={`Open ${title}`}>
              {picture}
            </a>
          ) : (
            picture
          )}
          <span className="cabin__shade" aria-hidden="true" />
        </div>
      </div>
      <div className="cabin__stops" role="group" aria-label={`Screens of ${title}`}>
        {view.screens.map((name, i) => (
          <button
            key={name}
            type="button"
            aria-pressed={i === at}
            onClick={() => {
              setTouring(false)
              setAt(i)
            }}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}
