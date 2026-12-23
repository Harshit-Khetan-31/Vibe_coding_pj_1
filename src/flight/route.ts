import { SECTION_IDS, TEXT_SIDE } from './profile'
import { anchorProgress, type Layout } from './layout'

/**
 * The flight path, as one continuous curve.
 *
 * Phase 2B routed the aircraft between per-section parking zones, which meant
 * it stopped at every section and crossed in the gaps. That is gone: the path
 * is now a single sinusoid down the whole page, so the aeroplane is always
 * flying and the page has one long S through it rather than five hops.
 *
 * Everything is a closed-form function of smoothed scroll progress, which buys
 * three things at once. The tangent and the curvature are exact rather than
 * differenced frame to frame, so the heading and the bank are clean at any
 * scroll speed. Scrolling up is the same curve read backwards, so up and down
 * are symmetric by construction. And nothing here has state, so a flick, a
 * reversal or a resumed tab cannot desynchronise it.
 *
 * Amplitudes are normalized (−1 … +1 of the half-viewport, y up); the GL layer
 * scales them.
 */

/**
 * How far off its resting side the aircraft wanders while a section is on
 * screen, radians of the weave. Small enough to stay clear of the text, large
 * enough that it is still visibly flying down a long section like PROJECTS.
 */
const HOLD_DRIFT = 0.42

/**
 * The vertical weave runs at half the lateral frequency, so the two never line
 * up into a single diagonal and the path reads as three-dimensional.
 */
const VERTICAL_RATIO = 0.5
const VERTICAL_AMPLITUDE = 0.26
const VERTICAL_PHASE = Math.PI * 0.35

/** Where each section's content is considered passed, and reveals. */
const REVEAL_U = 0.3

/** The finale window: the last ~15% of the scroll, ending inside CONTACT. */
const FINALE_FROM = { s: 4, u: 0.9 }
const FINALE_TO = { s: 5, u: 0.3 }

export type Route = {
  /** lateral position, −1 … +1 of the half-viewport */
  x(progress: number): number
  /** altitude, −1 … +1 of the half-viewport */
  y(progress: number): number
  /**
   * The lateral tangent, −1 … +1, in *down-scroll* order: +1 is "heading right
   * if you are scrolling down". The aircraft's facing is built from this.
   */
  lean(progress: number): number
  /**
   * Lateral curvature, −1 … +1. Peaks at the ends of each swing, where the
   * aircraft is turning hardest, and passes through zero at the crossings —
   * which is exactly the bank angle, up to a constant.
   */
  curve(progress: number): number
  /** The vertical tangent, −1 … +1, in down-scroll order. Feeds the pitch. */
  climb(progress: number): number
  /** progress at which a section's content has been flown past */
  revealAt(section: number): number
  /** the finale's progress window */
  finale: { from: number; to: number }
}

/**
 * A monotone cubic through `knots`: the weave's phase as a function of progress.
 * Sections differ in height by a factor of three, so a phase that simply ran at
 * a constant rate would put the aircraft on top of the text of any long one.
 */
function monotone(knots: Array<[number, number]>): (p: number) => number {
  const n = knots.length
  const slope: number[] = []
  for (let i = 0; i + 1 < n; i++) {
    slope.push((knots[i + 1][1] - knots[i][1]) / Math.max(knots[i + 1][0] - knots[i][0], 1e-5))
  }
  const m = knots.map((_, i) => {
    if (i === 0 || i === n - 1) return 0
    const [a, b] = [slope[i - 1], slope[i]]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  })
  return (p) => {
    if (p <= knots[0][0]) return knots[0][1]
    if (p >= knots[n - 1][0]) return knots[n - 1][1]
    let i = 0
    while (p > knots[i + 1][0]) i++
    const h = Math.max(knots[i + 1][0] - knots[i][0], 1e-5)
    const t = (p - knots[i][0]) / h
    const u = 1 - t
    return (
      knots[i][1] * (1 + 2 * t) * u * u +
      m[i] * h * t * u * u +
      knots[i + 1][1] * t * t * (3 - 2 * t) -
      m[i + 1] * h * t * t * u
    )
  }
}

export function buildRoute(layout: Layout): Route {
  // The curve opens at its lateral extreme on the side opposite the first
  // section's text and swings across once per section after that. Since text
  // sides alternate, the aircraft is always on the far side of what is being
  // read, however tall the section is.
  const phase0 = TEXT_SIDE[SECTION_IDS[0]] === 'left' ? Math.PI / 2 : -Math.PI / 2
  const knots: Array<[number, number]> = []
  layout.sections.forEach((box, i) => {
    const mid = phase0 + Math.PI * i
    const spare = Math.max(0, box.height - layout.viewport)
    const from = Math.min(1, box.top / layout.limit)
    const to = Math.min(1, (box.top + spare) / layout.limit)
    if (i === 0) knots.push([0, mid])
    else if (to - from < 0.02) knots.push([(from + to) / 2, mid])
    else knots.push([from, mid - HOLD_DRIFT], [to, mid + HOLD_DRIFT])
  })
  const at = monotone(knots)
  const vertical = (p: number) => at(p) * VERTICAL_RATIO + VERTICAL_PHASE

  const reveal = SECTION_IDS.map((_, i) => anchorProgress(layout, i, REVEAL_U))

  return {
    x: (p) => Math.sin(at(p)),
    y: (p) => Math.sin(vertical(p)) * VERTICAL_AMPLITUDE,
    lean: (p) => Math.cos(at(p)),
    // d²x/dp² normalized: −sin, which is just −x
    curve: (p) => -Math.sin(at(p)),
    climb: (p) => Math.cos(vertical(p)) * VERTICAL_RATIO,
    revealAt: (i) => reveal[Math.max(0, Math.min(reveal.length - 1, i))] ?? 1,
    finale: {
      from: anchorProgress(layout, FINALE_FROM.s, FINALE_FROM.u),
      to: anchorProgress(layout, FINALE_TO.s, FINALE_TO.u),
    },
  }
}
