import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { profile } from '../content/profile'
import { sections } from '../content/sections'
import { SKY_ACCENTS } from '../flight/skies'
import type { SectionId } from '../flight/profile'
import { state, subscribeFrame } from '../flight/store'
import { flyTo, goToSection, routeAt } from '../flight/travel'
import './Route.css'

const LAST = sections.length - 1

/* the map's own units; the element keeps this shape at any size */
const W = 44
const H = 520
const PAD = 14

const curve = (t: number): [number, number] => [
  W / 2 + Math.sin(t * Math.PI * 2.5) * 12,
  PAD + t * (H - PAD * 2),
]
const PATH = Array.from({ length: 81 }, (_, i) => curve(i / 80))
  .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`)
  .join('')

/**
 * The page as a route. The small aircraft is the scroll position: it flies down
 * the line as you read, turns round to come back up, and can be picked up and
 * dragged, which flies the whole page with it.
 *
 * The stops are ordinary links, so the drag is an extra and never the only way.
 */
export function Route({ active }: { active: SectionId }) {
  const root = useRef<HTMLElement>(null)
  const map = useRef<HTMLDivElement>(null)
  const plane = useRef<SVGGElement>(null)
  const craft = useRef<SVGGElement>(null)
  const flown = useRef<SVGPathElement>(null)
  const casing = useRef<SVGPathElement>(null)
  const height = useRef<HTMLParagraphElement>(null)
  /** where it is being held, 0-1, and how far off centre it was picked up */
  const drag = useRef<{ t: number; grip: number } | null>(null)
  const [held, setHeld] = useState(false)
  const here = sections.findIndex((s) => s.id === active)

  useEffect(() => {
    let shown = routeAt()
    let facing = 0
    let push = 0
    const write = () => {
      const target = drag.current?.t ?? routeAt()
      const step = (target - shown) * (drag.current ? 0.4 : 0.16)
      shown += step
      if (Math.abs(step) > 0.0004) facing += ((step < 0 ? 180 : 0) - facing) * 0.16
      push += (Math.min(1, Math.abs(step) * 60) - push) * 0.12

      const [x, y] = curve(shown)
      const [x2, y2] = curve(shown + 0.004)
      const angle = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI + 90 + facing
      plane.current?.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`)
      craft.current?.setAttribute('transform', `rotate(${angle.toFixed(1)})`)
      const offset = (1 - shown).toFixed(4)
      if (casing.current) casing.current.style.strokeDashoffset = offset
      if (flown.current) {
        flown.current.style.strokeDashoffset = offset
        flown.current.style.setProperty('--push', push.toFixed(3))
      }
      const feet = `${(Math.round(state.altitude / 100) * 100).toLocaleString('en-IN')} ft`
      if (height.current && height.current.textContent !== feet) height.current.textContent = feet
    }
    write()
    return subscribeFrame(write)
  }, [])

  const under = (e: PointerEvent) => {
    const box = map.current!.getBoundingClientRect()
    return (((e.clientY - box.top) / box.height) * H - PAD) / (H - PAD * 2)
  }
  const pickUp = (e: PointerEvent<SVGCircleElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const t = routeAt()
    drag.current = { t, grip: under(e) - t }
    setHeld(true)
  }
  const carry = (e: PointerEvent) => {
    if (!drag.current) return
    drag.current.t = Math.min(1, Math.max(0, under(e) - drag.current.grip))
    flyTo(drag.current.t)
  }
  const letGo = () => {
    drag.current = null
    setHeld(false)
  }

  return (
    <nav className="route" ref={root} data-held={held} aria-label="Flight route">
      <div className="route__map" ref={map}>
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <defs>
            <linearGradient id="route-day" gradientUnits="userSpaceOnUse" x1="0" y1={PAD} x2="0" y2={H - PAD}>
              {sections.map((s, i) => (
                <stop key={s.id} offset={i / LAST} stopColor={SKY_ACCENTS[s.id]} />
              ))}
            </linearGradient>
          </defs>
          <path className="route__line" d={PATH} />
          <path className="route__casing" d={PATH} pathLength={1} ref={casing} />
          <path className="route__flown" d={PATH} pathLength={1} ref={flown} stroke="url(#route-day)" />
        </svg>
        {sections.map((s, i) => {
          const [x, y] = curve(i / LAST)
          return (
            <a
              key={s.id}
              className="route__stop"
              href={`#${s.id}`}
              style={
                {
                  left: `${(x / W) * 100}%`,
                  top: `${(y / H) * 100}%`,
                  '--sky': SKY_ACCENTS[s.id],
                } as React.CSSProperties
              }
              aria-current={i === here ? 'true' : undefined}
              data-passed={i <= here}
              onClick={(e) => goToSection(e, s.id)}
            >
              <i />
              <span>
                {s.label}
                <em>{s.sky}</em>
              </span>
            </a>
          )
        })}
        <svg className="route__top" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <g ref={plane} className="route__plane">
            <circle className="route__ring" r="18" />
            <g ref={craft}>
              <path className="route__craft" d="M0-12c1.2 0 1.8 1.6 1.8 3.600v4l9.7 5.600v2.300L1.8.700v5.200l2.7 2v1.800L0 8.500l-4.5 1.200V7.900l2.7-2V.700l-9.7 2.800V1.200l9.7-5.600v-4C-1.8-10.4-1.2-12 0-12Z" />
            </g>
            <circle
              className="route__grab"
              r="17"
              onPointerDown={pickUp}
              onPointerMove={carry}
              onPointerUp={letGo}
              onPointerCancel={letGo}
            />
          </g>
        </svg>
      </div>
      <p className="route__height" ref={height} aria-hidden="true" />
      <p className="route__hint" aria-hidden="true">
        {profile.routeHint}
      </p>
    </nav>
  )
}
