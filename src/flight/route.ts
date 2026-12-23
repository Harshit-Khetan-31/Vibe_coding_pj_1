import { SECTION_IDS, TEXT_SIDE } from './profile'
import { anchorProgress, type Layout } from './layout'
import { MOBILE_MAX_WIDTH, SPAN_FRACTION_DESKTOP } from '../gl/config'

/**
 * The flight path, steered around the page's own text.
 *
 * Every section has a lane: the empty side of the screen beside its text. The
 * aircraft holds the middle of it while the section is being read, drifting a
 * little so it is never parked, and changes sides only through the gap between
 * two blocks of text. The gap travels up the screen as you scroll and the
 * aircraft's height travels with it, so it flies between them and never over
 * them.
 *
 * Everything is a function of scroll progress with no state, so scrolling up is
 * the same path read backwards. Only *where* is decided here: how the aircraft
 * leans and points comes from how fast it is really moving (`Plane.tsx`).
 *
 * Positions are fractions of the half-viewport, −1 … +1, y up.
 */

/** Air kept between a wingtip and the text or the screen edge, share of the width. */
const CLEARANCE = 0.02
/** The smallest the aircraft gets to fit a narrow lane. */
const MIN_SIZE = 0.72

/**
 * A crossing, by where the gap is on screen, as fractions from the top. The
 * aircraft drops to meet the gap in its own lane, where nothing is in the way,
 * changes sides while the gap is between `SIDE_FROM` and `SIDE_TO` and it is
 * level with it, and settles back in the new lane.
 */
const MEET_FROM = 1.06
const SIDE_FROM = 0.74
const SIDE_TO = 0.26
const MEET_TO = -0.06
/** It pulls away a little to go through, so the wings clear both blocks. */
const CROSS_SIZE = 0.8

/** The slow drift inside a lane, and how much scroll one cycle of it takes, screens. */
const DRIFT_X = 0.035
const DRIFT_Y = 0.055
const DRIFT_SCREENS = 1.7

/** On a phone the text is full width: it flies above it and only sways. */
const PHONE_X = 0.2
const PHONE_Y = 0.36

/** Where each section's content is considered passed, and reveals. */
const REVEAL_U = 0.3

/** The finale window: the last ~15% of the scroll, ending inside CONTACT. */
const FINALE_FROM = { s: 4, u: 0.9 }
const FINALE_TO = { s: 5, u: 0.3 }

export type Pose = {
  /** lateral position and height */
  x: number
  y: number
  /** scale, 1 or a little less in a narrow lane */
  size: number
  /** which way the nose rests, −1 left … +1 right: toward the text */
  rest: number
}

export type Route = {
  at(progress: number): Pose
  /** progress at which a section's content has been flown past */
  revealAt(section: number): number
  /** the finale's progress window */
  finale: { from: number; to: number }
}

type Station = Pose
type Crossing = { from: number; to: number; gap: number }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const ramp = (from: number, to: number, v: number) => clamp((v - from) / (to - from), 0, 1)
const ease = (t: number) => t * t * (3 - 2 * t)

function stations(layout: Layout): Station[] {
  const { width, viewport } = layout
  if (width <= MOBILE_MAX_WIDTH) {
    return SECTION_IDS.map((id) => {
      const side = TEXT_SIDE[id] === 'left' ? 1 : -1
      return { x: side * PHONE_X, y: PHONE_Y, size: 1, rest: -side }
    })
  }
  const list = layout.sections.map(({ id, top, text }): Station => {
    const side = TEXT_SIDE[id] === 'left' ? 1 : -1
    const from = side > 0 ? text.right : 0
    const to = side > 0 ? width : text.left
    const room = to - from - 2 * CLEARANCE * width
    // level with the upper half of the text when the section fills the screen
    const beside = text.top - top + 0.38 * Math.min(text.bottom - text.top, viewport * 0.8)
    return {
      x: (from + to) / width - 1,
      y: clamp(1 - (2 * beside) / viewport, -0.12, 0.24),
      size: clamp(room / (SPAN_FRACTION_DESKTOP * width), MIN_SIZE, 1),
      rest: -side,
    }
  })
  // CONTACT is flown through, not beside: the finale takes over from ABOUT's lane
  list[list.length - 1] = { ...list[list.length - 2] }
  return list
}

export function buildRoute(layout: Layout): Route {
  const { sections, viewport, limit } = layout
  const lanes = stations(layout)

  const crossings: Crossing[] = []
  for (let i = 0; i + 1 < sections.length; i++) {
    const gap = (sections[i].text.bottom + sections[i + 1].text.top) / 2
    crossings.push({ gap, from: gap - MEET_FROM * viewport, to: gap - MEET_TO * viewport })
  }
  // two crossings close together share the scroll between them
  for (let i = 1; i < crossings.length; i++) {
    const [a, b] = [crossings[i - 1], crossings[i]]
    if (a.to > b.from) a.to = b.from = (a.to + b.from) / 2
  }

  const phone = layout.width <= MOBILE_MAX_WIDTH
  const reveal = SECTION_IDS.map((_, i) => anchorProgress(layout, i, REVEAL_U))

  return {
    at: (progress) => {
      const scroll = progress * limit
      let i = 0
      while (i < crossings.length && scroll > crossings[i].to) i++
      const lane = lanes[Math.min(i, lanes.length - 1)]
      const cycle = (scroll / (viewport * DRIFT_SCREENS)) * Math.PI * 2
      const drift = { x: Math.sin(cycle) * DRIFT_X, y: Math.sin(cycle * 0.5) * DRIFT_Y }

      const crossing = crossings[i]
      const next = lanes[i + 1]
      if (!crossing || !next || scroll <= crossing.from) {
        return { x: lane.x + drift.x, y: lane.y + drift.y, size: lane.size, rest: lane.rest }
      }

      /** where the gap is now, from the top of the screen */
      const gap = (crossing.gap - scroll) / viewport
      const k = ease(ramp(SIDE_FROM, SIDE_TO, gap))
      const mix = (a: number, b: number) => a + (b - a) * k
      // ABOUT into CONTACT stays in one lane, so there is no gap to aim for
      const through = phone || lane.x === next.x ? 0 : ease(ramp(MEET_FROM, SIDE_FROM, gap)) * ease(ramp(MEET_TO, SIDE_TO, gap))
      const level = mix(lane.y, next.y) + drift.y
      return {
        x: mix(lane.x, next.x) + drift.x,
        y: level + (1 - 2 * gap - level) * through,
        size: mix(lane.size, next.size) * (1 + (CROSS_SIZE - 1) * through),
        rest: mix(lane.rest, next.rest),
      }
    },
    revealAt: (i) => reveal[Math.max(0, Math.min(reveal.length - 1, i))] ?? 1,
    finale: {
      from: anchorProgress(layout, FINALE_FROM.s, FINALE_FROM.u),
      to: anchorProgress(layout, FINALE_TO.s, FINALE_TO.u),
    },
  }
}
