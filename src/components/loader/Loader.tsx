import { useEffect, useRef } from 'react'
import { signature } from '../../content/signature'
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
import { createDust } from './dust'
import { LOADER_STYLE } from './style'
import { createPen } from './pen'
import './Loader.css'

/**
 * The opening: a signature at night, a takeoff, and the same aircraft coming
 * down out of the dawn onto the home page.
 *
 * One rAF loop on refs; React hears nothing until it is over. The real world is
 * loading underneath the whole time, and the takeoff is flown by the real
 * aircraft (`state.opening`, read by `Plane.tsx`), so there is no picture to swap
 * for another one at the end.
 */

const WEIGHTS = { fonts: 0.1, chunk: 0.25, assets: 0.5, world: 0.15 }

/** The signature is never written faster than this, however fast the load, seconds. */
const WRITE_SECONDS = 1.9
/** How the pen spreads itself over a load it cannot see the end of, seconds. */
const CREEP_SECONDS = 2.4
/** The aircraft writing it: the pace is the aircraft's, not the network's. */
const TRAIL_SECONDS = 3.8
const TRAIL_LEAVE_SECONDS = 0.9
/** A finished signature is looked at for this long. */
const HOLD_SECONDS = 0.45
const ROLL_SECONDS = 2.5
const ARRIVE_SECONDS = 1.5
/** The page takes over this far into the arrival. */
const HANDOFF_AT = 0.45
/** Skipping plays the rest at this rate. */
const SKIP_RATE = 4
/** No progress for this long and the page stops waiting for the world. */
const STALL_SECONDS = 12

type Stage = 'load' | 'trail' | 'leave' | 'hold' | 'roll' | 'arrive'

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ramp = (a: number, b: number, v: number) => clamp((v - a) / (b - a))
const ease = (t: number) => t * t * (3 - 2 * t)

const strokes = signature.strokes

export function Loader({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const night = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const art = useRef<SVGSVGElement>(null)
  const hint = useRef<HTMLDivElement>(null)
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  }, [onDone])

  useEffect(() => {
    const box = root.current
    const svg = art.current
    if (!box || !svg || !night.current) return
    const cover = night.current
    const plain = window.matchMedia('(prefers-reduced-motion: reduce)').matches || !hasWebGL()
    const style = plain || !strokes.length ? 'sign' : LOADER_STYLE

    const ink = [...svg.querySelectorAll<SVGPathElement>('.sig__ink')]
    const glow = [...svg.querySelectorAll<SVGPathElement>('.sig__glow')]
    const tip = svg.querySelector<SVGCircleElement>('.sig__tip')
    const pen = ink.length ? createPen(ink) : null

    const write = (u: number) => {
      if (!pen) return
      pen.written(u).forEach((done, i) => {
        for (const path of [ink[i], glow[i]]) {
          path.style.strokeDasharray = `${pen.lengths[i]} ${pen.lengths[i] + 9}`
          path.style.strokeDashoffset = `${pen.lengths[i] - done}`
          // a round cap on a stroke of no length is still a dot
          path.style.visibility = done > 0.01 ? 'visible' : 'hidden'
        }
      })
      const nib = pen.at(u)
      tip?.setAttribute('cx', String(nib.x))
      tip?.setAttribute('cy', String(nib.y))
      tip?.setAttribute('opacity', u > 0 && u < 1 && nib.down ? '1' : '0')
    }
    write(plain ? 1 : 0)

    // measured once a frame at most: reading it for every dot would not be cheap
    let matrix = svg.getScreenCTM()!
    const toScreen = (x: number, y: number): [number, number] => {
      const p = new DOMPoint(x, y).matrixTransform(matrix)
      return [p.x, p.y]
    }
    let dust = style === 'particles' && pen && canvas.current ? createDust(canvas.current, pen, toScreen) : null
    svg.dataset.hidden = String(style === 'particles')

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

    /** Put the aircraft on a point of the screen, pointing along its own path. */
    const flyTo = (x: number, y: number, from: [number, number]) => {
      const o = state.opening
      o.x = (x / window.innerWidth) * 2 - 1
      o.y = 1 - (y / window.innerHeight) * 2
      const [dx, dy] = [x - from[0], from[1] - y]
      const length = Math.hypot(dx, dy)
      if (length > 0.5) {
        // eased, or the tight loops of handwriting would spin it on the spot
        o.dx += (dx / length - o.dx) * 0.22
        o.dy += (dy / length - o.dy) * 0.22
      }
      return [x, y] as [number, number]
    }
    let at: [number, number] = [0, 0]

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

        // the pen follows the load at the pace of a hand. On a slow one it keeps
        // moving, slower and slower, and saves the end of the name for the end
        const reach = loaded >= 0.9999 ? 1 : Math.max(loaded * 0.9, 0.9 * (1 - Math.exp(-time / CREEP_SECONDS)))
        const pace = 1 / WRITE_SECONDS
        shown = Math.min(1, shown + raw * (reach === 1 ? pace : Math.min(pace, Math.max(0, reach - shown) * 2.2)))
        if (plain) {
          if (shown >= 0.999) cut()
          return
        }
        if (style === 'sign') write(shown)
        dust?.draw(time, shown, 0, 1)
        if (shown >= 0.999) {
          write(style === 'trail' ? 0 : 1)
          if (hint.current) hint.current.dataset.on = 'true'
          uncover()
          if (style === 'trail') state.opening.stage = 'write'
          go(style === 'trail' ? 'trail' : 'hold')
        }
        return
      }

      const opening = state.opening
      matrix = svg.getScreenCTM()!
      if (stage === 'trail' && pen) {
        const u = clamp(t / TRAIL_SECONDS)
        // it flies in from the left before the first stroke
        const inbound = 0.14
        if (u < inbound) {
          const k = u / inbound
          const start = pen.at(0)
          const [x, y] = toScreen(start.x, start.y)
          at = flyTo(x - (1 - k) * window.innerWidth * 0.5, y + (1 - k) ** 2 * 160, at)
        } else {
          const v = (u - inbound) / (1 - inbound)
          write(v)
          const nib = pen.at(v)
          at = flyTo(...toScreen(nib.x, nib.y), at)
        }
        if (u >= 1) go('leave')
      } else if (stage === 'leave') {
        const k = clamp(t / TRAIL_LEAVE_SECONDS)
        at = flyTo(at[0] + dt * window.innerWidth * 0.22, at[1] - dt * window.innerHeight * (0.2 + 2.2 * k), at)
        opening.night = 1 - 0.5 * ease(k)
        svg.style.opacity = String(1 - ease(ramp(0.35, 1, k)))
        if (k >= 1) {
          opening.stage = 'none'
          go('arrive')
        }
      } else if (stage === 'hold') {
        dust?.draw(time, 1, ease(ramp(HOLD_SECONDS, HOLD_SECONDS + 0.8, t)), 1)
        if (t > HOLD_SECONDS + (dust ? 0.8 : 0)) go('roll')
      } else if (stage === 'roll') {
        const k = clamp(t / ROLL_SECONDS)
        opening.t = k
        opening.night = 1 - 0.5 * ease(ramp(0.72, 1, k))
        if (dust) {
          dust.draw(time, 1, 1, 1 - ramp(0, 0.18, k))
          if (k > 0.2) dust = null
        }
        // it goes as the aircraft climbs through it
        svg.style.opacity = String(1 - ease(ramp(0.58, 0.86, k)))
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
  }, [])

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
      <canvas className="loader__dust" ref={canvas} />
      <svg className="sig" ref={art} viewBox={`0 0 ${signature.width} ${signature.height}`} aria-hidden="true">
        {strokes.map((d) => (
          <path key={d} className="sig__glow" d={d} />
        ))}
        {strokes.map((d) => (
          <path key={d} className="sig__ink" d={d} />
        ))}
        <circle className="sig__tip" r="2.4" opacity="0" />
      </svg>
      <div className="loader__hint" ref={hint} data-on="false" aria-hidden="true">
        Click or press any key to skip
      </div>
    </div>
  )
}
