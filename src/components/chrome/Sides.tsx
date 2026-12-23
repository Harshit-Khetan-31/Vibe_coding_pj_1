import { useEffect, useRef, useState } from 'react'
import { getTrack, state, subscribeFrame } from '../../flight/store'
import { goToSection } from '../../flight/travel'
import { sections } from './shared'

const LAST = sections.length - 1

/** Where the flight is along the day, 0 at the middle of INTRO and 1 at CONTACT. */
const along = () => (getTrack()?.dayAt(state.progress) ?? 0) / LAST

/* ---- 1. the route -------------------------------------------------------- */

const W = 44
const H = 520
const PAD = 14
const curve = (t: number): [number, number] => [W / 2 + Math.sin(t * Math.PI * 2.5) * 12, PAD + t * (H - PAD * 2)]
const ROUTE = Array.from({ length: 81 }, (_, i) => curve(i / 80))
  .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`)
  .join('')

export function Route({ active }: { active: string }) {
  const plane = useRef<SVGGElement>(null)
  const flown = useRef<SVGPathElement>(null)
  const height = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    let shown = along()
    let facing = 0
    const write = () => {
      const target = along()
      const step = (target - shown) * 0.14
      shown += step
      // it turns round to fly back up, as the big one does
      if (Math.abs(step) > 0.0004) facing += ((step < 0 ? 180 : 0) - facing) * 0.16
      const [x, y] = curve(shown)
      const [x2, y2] = curve(shown + 0.004)
      const angle = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI + 90 + facing
      plane.current?.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(1)})`)
      if (flown.current) flown.current.style.strokeDashoffset = (1 - shown).toFixed(4)
      const feet = `${(Math.round(state.altitude / 100) * 100).toLocaleString('en-IN')} ft`
      if (height.current && height.current.textContent !== feet) height.current.textContent = feet
    }
    write()
    return subscribeFrame(write)
  }, [])

  return (
    <nav className="side route" aria-label="Flight route">
      <div className="route__map">
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <path className="route__line" d={ROUTE} />
          <path className="route__flown" d={ROUTE} pathLength={1} ref={flown} />
        </svg>
        {sections.map((s, i) => {
          const [x, y] = curve(i / LAST)
          return (
            <a
              key={s.id}
              className="route__stop"
              href={`#${s.id}`}
              style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` }}
              aria-current={s.id === active ? 'true' : undefined}
              data-passed={i < sections.findIndex((q) => q.id === active)}
              onClick={(e) => goToSection(e, s.id)}
            >
              <i />
              <span>{s.label}</span>
            </a>
          )
        })}
        <svg className="route__top" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <g ref={plane}>
            <path d="M0-12c1.2 0 1.8 1.6 1.8 3.600v4l9.7 5.600v2.300L1.8.700v5.200l2.7 2v1.800L0 8.500l-4.5 1.200V7.900l2.7-2V.700l-9.7 2.800V1.200l9.7-5.600v-4C-1.8-10.4-1.2-12 0-12Z" />
          </g>
        </svg>
      </div>
      <p className="route__height" ref={height} aria-hidden="true" />
    </nav>
  )
}

/* ---- 2. the dial --------------------------------------------------------- */

const R = 58
const point = (t: number): [number, number] => [70 - Math.cos(t * Math.PI) * R, 70 - Math.sin(t * Math.PI) * R]

export function SunDial({ active }: { active: string }) {
  const sun = useRef<SVGGElement>(null)
  const [pointed, setPointed] = useState<string | null>(null)
  const here = sections.find((s) => s.id === (pointed ?? active)) ?? sections[0]

  useEffect(() => {
    let shown = along()
    const write = () => {
      shown += (along() - shown) * 0.14
      const [x, y] = point(shown)
      if (!sun.current) return
      sun.current.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`)
      // the sun hands over to the moon on the last stretch
      sun.current.style.setProperty('--night', Math.max(0, shown * LAST - (LAST - 1)).toFixed(3))
    }
    write()
    return subscribeFrame(write)
  }, [])

  return (
    <nav className="side dial" aria-label="Time of day" onPointerLeave={() => setPointed(null)}>
      <div className="dial__arc">
        <svg viewBox="0 0 140 78" aria-hidden="true">
          <path className="dial__line" d={`M${70 - R} 70A${R} ${R} 0 0 1 ${70 + R} 70`} />
          <path className="dial__ground" d="M0 76H140" />
          <g ref={sun}>
            <circle className="dial__glow" r="15" />
            <circle className="dial__sun" r="7.5" />
            <circle className="dial__moon" r="7.5" />
            <circle className="dial__bite" cx="3.4" cy="-2" r="6" />
          </g>
        </svg>
        {sections.map((s, i) => {
          const [x, y] = point(i / LAST)
          return (
            <a
              key={s.id}
              href={`#${s.id}`}
              aria-label={s.label}
              aria-current={s.id === active ? 'true' : undefined}
              style={{ left: `${(x / 140) * 100}%`, top: `${(y / 78) * 100}%` }}
              onPointerEnter={() => setPointed(s.id)}
              onFocus={() => setPointed(s.id)}
              onBlur={() => setPointed(null)}
              onClick={(e) => goToSection(e, s.id)}
            />
          )
        })}
      </div>
      <p className="dial__name">{here.label}</p>
      <p className="dial__sky">{here.sky}</p>
    </nav>
  )
}
