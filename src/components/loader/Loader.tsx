import { useEffect, useRef, useState } from 'react'
import { portrait } from '../../content/portrait'
import {
  endLoader,
  getLoadParts,
  isLoaderFailed,
  revealSection,
  setEntry,
  setLoadPart,
  state,
} from '../../flight/store'
import { hasWebGL } from '../../gl/webgl'
import { createPortrait, type PortraitView } from './portrait'
import './Loader.css'

/**
 * The opening: stars gather into Harshit's portrait, the portrait comes apart
 * into the lights of a runway, and the aircraft takes off from it and comes down
 * out of the dawn onto the home page.
 *
 * One rAF loop on refs; React hears nothing until it is over. The real world is
 * loading underneath the whole time, and the takeoff is flown by the real
 * aircraft (`state.opening`, read by `Plane.tsx`), so there is no picture to swap
 * for another one at the end.
 */

const WEIGHTS = { fonts: 0.1, chunk: 0.25, assets: 0.5, world: 0.15 }

/** The portrait never forms faster than this, however fast the load, seconds. */
const FORM_SECONDS = 2.5
/** How it spreads itself over a load it cannot see the end of, seconds. */
const CREEP_SECONDS = 2.4
/** The dots are all in place by this much of it, and the photo starts to show at this much. */
const GATHERED_AT = 0.66
const DEVELOP_FROM = 0.7
/** The finished portrait is looked at for this long. */
const HOLD_SECONDS = 0.7
/** Coming apart and landing on the runway, and how far into that the aircraft starts to roll. */
const LAND_SECONDS = 1.35
const ROLL_FROM = 0.8
const ROLL_SECONDS = 2.3
const ARRIVE_SECONDS = 1.4
/** The page takes over this far into the arrival. */
const HANDOFF_AT = 0.45
/** Skipping plays the rest at this rate. */
const SKIP_RATE = 4
/** No progress for this long and the page stops waiting for the world. */
const STALL_SECONDS = 12
/** A photo later than this is left out. */
const PHOTO_SECONDS = 4

type Stage = 'load' | 'hold' | 'land' | 'roll' | 'arrive'

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ramp = (a: number, b: number, v: number) => clamp((v - a) / (b - a))
const ease = (t: number) => t * t * (3 - 2 * t)

/** Reduced motion, or nothing to draw with: the photo itself, and a fade. */
const isPlain = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || !hasWebGL()

export function Loader({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const night = useRef<HTMLDivElement>(null)
  const picture = useRef<HTMLDivElement>(null)
  const [plain] = useState(isPlain)
  const hint = useRef<HTMLDivElement>(null)
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  }, [onDone])

  useEffect(() => {
    const box = root.current
    const host = picture.current
    if (!box || !host || !night.current) return
    const cover = night.current

    /* ---- the portrait ---------------------------------------------------- */
    let view: PortraitView | null = null
    let waiting = !plain && portrait.src !== null
    if (waiting && portrait.src) {
      createPortrait(host, portrait.src)
        .catch(() => null)
        .then((made) => {
          // too late, or the page has moved on without it
          if (stopped || !waiting) return made?.dispose()
          view = made
          waiting = false
        })
    }

    /* ---- scroll lock ---------------------------------------------------- */
    const previousRestoration = history.scrollRestoration
    try {
      history.scrollRestoration = 'manual'
    } catch {
      // Safari private mode throws; the scrollTo below still does the job
    }
    window.scrollTo(0, 0)
    document.body.dataset.loader = 'active'

    /* ---- input ---------------------------------------------------------- */
    let rate = 1
    let stage: Stage = 'load'
    const skip = () => {
      if (stage !== 'load') rate = SKIP_RATE
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') skip()
    }
    window.addEventListener('pointerdown', skip)
    window.addEventListener('keydown', onKey)

    document.fonts?.ready
      .then(() => setLoadPart('fonts', 1))
      .catch(() => setLoadPart('fonts', 1))

    /* ---- leaving -------------------------------------------------------- */
    let handedOff = false
    const handOff = () => {
      if (handedOff) return
      handedOff = true
      revealSection(0)
      document.body.dataset.loader = 'handoff'
      endLoader()
    }
    let timer = 0
    /** Straight to the page: nothing to fly, or nothing to fly it in. */
    const cut = () => {
      stopped = true
      state.opening.stage = 'none'
      state.opening.night = 0
      setEntry(1)
      handOff()
      box.style.transition = 'opacity 0.6s ease'
      box.style.opacity = '0'
      timer = window.setTimeout(() => done.current(), 620)
    }

    /* ---- the loop ------------------------------------------------------- */
    let frame = 0
    let stopped = false
    let last = performance.now()
    let time = 0
    let t = 0
    let loaded = 0
    let stalled = 0
    let shown = 0
    let land = 0
    let uncovered = false
    const go = (next: Stage) => {
      stage = next
      t = 0
      box.dataset.stage = next
    }
    if (!plain) {
      state.opening.stage = 'runway'
      state.opening.night = 1
      state.opening.t = 0
    }

    const uncover = () => {
      if (uncovered) return
      uncovered = true
      cover.dataset.off = 'true'
    }

    const tick = (now: number) => {
      if (stopped) return
      frame = requestAnimationFrame(tick)
      const raw = clamp((now - last) / 1000, 0, 0.05)
      last = now
      if (document.hidden) return
      const dt = raw * rate
      time += raw
      t += dt

      if (stage === 'load') {
        const parts = getLoadParts()
        const next = Math.max(
          loaded,
          parts.fonts * WEIGHTS.fonts +
            parts.chunk * WEIGHTS.chunk +
            parts.assets * WEIGHTS.assets +
            parts.world * WEIGHTS.world,
        )
        stalled = next > loaded + 1e-4 ? 0 : stalled + raw
        loaded = next
        box.setAttribute('aria-valuenow', String(Math.round(loaded * 100)))
        if (isLoaderFailed() || stalled > STALL_SECONDS) return cut()

        if (waiting && time > PHOTO_SECONDS) waiting = false
        // it follows the load at its own pace. On a slow one it keeps moving,
        // slower and slower, and saves the end of the picture for the end
        const reach = loaded >= 0.9999 ? 1 : Math.max(loaded * 0.9, 0.9 * (1 - Math.exp(-time / CREEP_SECONDS)))
        const pace = 1 / FORM_SECONDS
        if (!waiting) {
          shown = Math.min(1, shown + raw * (reach === 1 ? pace : Math.min(pace, Math.max(0, reach - shown) * 2.2)))
        }
        if (plain) {
          if (shown >= 0.999) cut()
          return
        }
        view?.draw({ time, gather: ramp(0, GATHERED_AT, shown), develop: ramp(DEVELOP_FROM, 1, shown), land: 0, fade: 1 })
        if (shown >= 0.999) {
          if (hint.current) hint.current.dataset.on = 'true'
          go(view ? 'hold' : 'land')
        }
        return
      }

      const opening = state.opening
      if (stage !== 'hold' && view) {
        land += dt / LAND_SECONDS
        // the photo goes back to dots as they leave, and the real lights take over from them
        view.draw({
          time,
          gather: 1,
          develop: 1 - ramp(0, 0.42, land),
          land: ramp(0.12, 1, land),
          fade: 1 - ramp(1, 1.35, land),
        })
        if (land > 1.35) {
          view.dispose()
          view = null
        }
      }
      if (stage === 'hold') {
        view?.draw({ time, gather: 1, develop: 1, land: 0, fade: 1 })
        if (t > HOLD_SECONDS) go('land')
      } else if (stage === 'land') {
        uncover()
        if (t > LAND_SECONDS * ROLL_FROM) go('roll')
      } else if (stage === 'roll') {
        const k = clamp(t / ROLL_SECONDS)
        opening.t = k
        opening.night = 1 - 0.5 * ease(ramp(0.72, 1, k))
        if (k >= 1) {
          opening.stage = 'none'
          go('arrive')
        }
      } else if (stage === 'arrive') {
        const k = clamp(t / ARRIVE_SECONDS)
        opening.night = 0.5 * (1 - ease(ramp(0, 0.7, k)))
        setEntry(k)
        if (k > HANDOFF_AT) {
          handOff()
          if (hint.current) hint.current.dataset.on = 'false'
        }
        if (k >= 1) {
          stopped = true
          done.current()
        }
      }
    }
    frame = requestAnimationFrame(tick)

    return () => {
      stopped = true
      view?.dispose()
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
      window.removeEventListener('pointerdown', skip)
      window.removeEventListener('keydown', onKey)
      delete document.body.dataset.loader
      try {
        history.scrollRestoration = previousRestoration
      } catch {
        // as above: losing the restore mode is not worth failing a teardown
      }
    }
  }, [plain])

  return (
    <div
      className="loader"
      ref={root}
      role="progressbar"
      aria-label="Loading"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
    >
      <div className="loader__night" ref={night} />
      <div className="loader__portrait" ref={picture}>
        {plain && portrait.src && <img src={portrait.src} alt={portrait.alt} />}
      </div>
      <div className="loader__hint" ref={hint} data-on="false" aria-hidden="true">
        Click or press any key to skip
      </div>
    </div>
  )
}
