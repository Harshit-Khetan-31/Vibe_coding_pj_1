import { SECTION_IDS, TEXT_SIDE } from './profile'
import { anchorProgress, type Layout } from './layout'
import { MOBILE_MAX_WIDTH, SPAN_FRACTION_DESKTOP } from '../gl/config'

/**
 * The flight path, steered around the page's own text.
 *
 * Every section has a lane: the empty side of the screen beside its text. The
 * page is one long glide down to the runway. Each crossing sinks while it turns,
 * passing the gap between two blocks of text at the moment the gap goes by, and
 * beside the text the aircraft floats back up less than it came down.
 *
 * Everything is a function of scroll progress with no state, so scrolling up is
 * the same path read backwards. The curve also says which way the nose points
 * along it and how hard it is bending there, so the aircraft turns through a
 * crossing the same way at any scroll speed, or stopped in the middle of one.
 *
 * Positions are fractions of the half-viewport, −1 … +1, y up.
 */

/** Air kept between a wingtip and the text or the screen edge, share of the width. */
const CLEARANCE = 0.03
/** The smallest the aircraft gets to fit a narrow lane. */
const MIN_SIZE = 0.72

/**
 * A crossing. The text being left is above the gap and beside the old lane, the
 * next text is below it and beside the new one, so the aircraft only has to be
 * level with the gap halfway over. That leaves it free to come down through it.
 * Lengths are screens of scroll.
 */
const CROSS = 0.44
/**
 * A block that reaches past the middle of the screen is in the way for longer:
 * px of scroll the turn moves away from it, per px of reach.
 */
const REACH_SHIFT = 0.19
/** The descent starts before the turn and ends after it, so neither stands alone. */
const DESCENT = 0.66
/** Heights: where the first descent starts, how far each sinks, how much lower each next one starts. */
const GLIDE = { from: 0.32, sink: 0.3, step: 0.05 }
const PHONE_GLIDE = { from: 0.42, sink: 0.12, step: 0 }
/** It pulls away a little to go through, so the wings clear both blocks. */
const CROSS_SIZE = 0.8

/** The slow sideways drift inside a lane, and how much scroll one cycle of it takes, screens. */
const DRIFT_X = 0.035
const DRIFT_SCREENS = 1.7

/**
 * How far the nose turns for a given slope of the path (half-viewports sideways
 * per screen of scroll), and the most it may: a clear turn, never a flat profile.
 */
const TURN_PER_SLOPE = 0.4
const TURN_MAX = (64 * Math.PI) / 180
/** Half the stretch of path a slope is measured over, screens. */
const TANGENT = 0.03

/** On a phone the text is full width: it flies above it and only sways. */
const PHONE_X = 0.2

/**
 * Lining up for the finale, by where the bottom of ABOUT's text is on screen,
 * fractions from the top. The aircraft stays under the text, curves in
 * to the centre, swings a little past it and comes back onto the line, the way a
 * real one is flown onto a runway, and only then comes at the camera.
 */
const ALIGN = { from: 0.52, to: 0.04 }
const OVERSHOOT = { from: 0.16, to: -0.06, by: 0.08 }
const LEVEL_OFF = { from: 0.36, to: 0.0 }
/** How far under the text it flies on the way, share of the screen height. */
const UNDER = 0.17

/** Where each section's content is considered passed, and reveals. */
const REVEAL_U = 0.3
/** But never later than its text reaching this far down the screen, however tall it is. */
const REVEAL_BY = 0.4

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

/** The path's own direction at a point, as flown by scrolling down. */
export type Course = {
  /** nose off the line of sight, radians, + to the right of the screen */
  turn: number
  /** how fast that is changing: radians per screen of scroll */
  bend: number
  /** height gained, half-viewports per screen of scroll */
  climb: number
}

export type Route = {
  at(progress: number): Pose
  courseAt(progress: number): Course
  /** progress at which a section's content has been flown past */
  revealAt(section: number): number
  /** the finale's progress window */
  finale: { from: number; to: number }
}

type Lane = { x: number; size: number; rest: number }
/** centre of a crossing in scroll px, and the heights it starts and ends at */
type Crossing = { at: number; high: number; low: number }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const ramp = (from: number, to: number, v: number) => clamp((v - from) / (to - from), 0, 1)
const ease = (t: number) => t * t * (3 - 2 * t)
/** Its bend starts and ends at zero too, so the aircraft rolls into a turn. */
const easeTurn = (t: number) => t * t * t * (t * (6 * t - 15) + 10)

function lanesOf(layout: Layout): Lane[] {
  const { width } = layout
  if (width <= MOBILE_MAX_WIDTH) {
    return SECTION_IDS.map((id) => {
      const side = TEXT_SIDE[id] === 'left' ? 1 : -1
      return { x: side * PHONE_X, size: 1, rest: -side }
    })
  }
  const list = layout.sections.map(({ id, text }): Lane => {
    const side = TEXT_SIDE[id] === 'left' ? 1 : -1
    const from = side > 0 ? text.right : 0
    const to = side > 0 ? width : text.left
    const room = to - from - 2 * CLEARANCE * width
    return {
      x: (from + to) / width - 1,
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
  const lanes = lanesOf(layout)

  const aboutBottom = sections[sections.length - 2].text.bottom
  const phone = layout.width <= MOBILE_MAX_WIDTH
  const glide = phone ? PHONE_GLIDE : GLIDE
  // ABOUT into CONTACT is the finale's, not a crossing
  const reach = (i: number) => {
    const { left, right } = sections[i].text
    return lanes[i].x > 0 ? right - layout.width / 2 : layout.width / 2 - left
  }
  const crossings = sections.slice(0, -2).map((section, i): Crossing => {
    const gap = (section.text.bottom + sections[i + 1].text.top) / 2
    const high = glide.from - i * glide.step
    const low = high - glide.sink
    // halfway over, the gap and the aircraft are at the same height
    const shift = phone ? 0 : (reach(i) - reach(i + 1)) * REACH_SHIFT
    return { at: gap - ((1 - (high + low) / 2) / 2) * viewport + shift, high, low }
  })
  /** height it has floated back up to when it starts lining up */
  const last = glide.from - crossings.length * glide.step - glide.sink / 2
  const half = (DESCENT / 2) * viewport

  /** One line, down through every crossing and gently back up between them. */
  const heightAt = (scroll: number) => {
    const i = crossings.findIndex((c) => scroll < c.at + half)
    if (i >= 0) {
      const c = crossings[i]
      // the first descent begins with the page
      const from = i === 0 ? Math.min(0, c.at - half) : c.at - half
      if (i === 0 || scroll >= from) return c.high + (c.low - c.high) * ease(ramp(from, c.at + half, scroll))
      const before = crossings[i - 1]
      return before.low + (c.high - before.low) * ease(ramp(before.at + half, from, scroll))
    }
    const c = crossings[crossings.length - 1]
    return c.low + (last - c.low) * ease(ramp(c.at + half, aboutBottom - ALIGN.from * viewport, scroll))
  }

  const reveal = SECTION_IDS.map((_, i) => 
    Math.min(anchorProgress(layout, i, REVEAL_U), Math.max(0, sections[i].text.top - REVEAL_BY * viewport) / limit),
  )

  const at = (progress: number): Pose => {
    const scroll = progress * limit
    const pose = beside(scroll)
    const bottom = (aboutBottom - scroll) / viewport
    if (bottom >= ALIGN.from) return pose
    const k = easeTurn(ramp(ALIGN.from, ALIGN.to, bottom))
    const past = Math.sin(Math.PI * ramp(OVERSHOOT.from, OVERSHOOT.to, bottom)) ** 2 * Math.sign(pose.x)
    const under = phone ? 0 : Math.min(0, 1 - 2 * (bottom + UNDER) - pose.y) * ease(ramp(ALIGN.from, ALIGN.from - 0.12, bottom))
    return {
      x: pose.x * (1 - k) - past * OVERSHOOT.by,
      y: (pose.y + under) * (1 - ease(ramp(LEVEL_OFF.from, LEVEL_OFF.to, bottom))),
      size: pose.size,
      rest: pose.rest * (1 - k),
    }
  }

  /** the lanes, and the crossings between them */
  const beside = (scroll: number): Pose => {
    const width = CROSS * viewport
    let i = 0
    while (i < crossings.length && scroll > crossings[i].at + width / 2) i++
    const lane = lanes[i]
    const drift = Math.sin((scroll / (viewport * DRIFT_SCREENS)) * Math.PI * 2) * DRIFT_X
    const crossing = crossings[i]
    const t = crossing ? ramp(crossing.at - width / 2, crossing.at + width / 2, scroll) : 0
    const k = easeTurn(t)
    const next = lanes[i + 1]
    const mix = (a: number, b: number) => a + (b - a) * k
    // smaller while it is between the two blocks, starting well before
    const near = Math.min(...crossings.map((c) => Math.abs(scroll - c.at))) / viewport
    const through = phone ? 0 : 1 - ease(ramp(CROSS * 0.3, CROSS * 1.1, near))
    return {
      x: mix(lane.x, next.x) + drift,
      y: heightAt(scroll),
      size: mix(lane.size, next.size) * (1 + (CROSS_SIZE - 1) * through),
      rest: mix(lane.rest, next.rest),
    }
  }

  const step = (TANGENT * viewport) / limit
  const turnAt = (progress: number) => {
    const slope = (at(progress + step).x - at(progress - step).x) / (2 * TANGENT)
    return clamp(Math.atan(slope * TURN_PER_SLOPE), -TURN_MAX, TURN_MAX)
  }

  return {
    at,
    courseAt: (progress) => ({
      turn: turnAt(progress),
      bend: (turnAt(progress + step) - turnAt(progress - step)) / (2 * TANGENT),
      climb: (at(progress + step).y - at(progress - step).y) / (2 * TANGENT),
    }),
    revealAt: (i) => reveal[Math.max(0, Math.min(reveal.length - 1, i))] ?? 1,
    finale: {
      from: anchorProgress(layout, FINALE_FROM.s, FINALE_FROM.u),
      to: anchorProgress(layout, FINALE_TO.s, FINALE_TO.u),
    },
  }
}
