import { Color, Vector3 } from 'three'
import { DAY_BY_SECTION, type DayDef } from '../flight/skies'

/**
 * One day, dawn to night, spread down the page.
 *
 * Every section owns a sky. `track.dayAt(progress)` says how far between two of
 * them the scroll is, `sampleDay` blends every number, and the sky, the lights
 * on the aircraft, the rain and the runway all read the one result — so nothing
 * in the world can be lit by a different time of day from anything else.
 */

const COLORS = [
  'zenith', 'high', 'mid', 'horizon', 'haze', 'sun', 'cloudLit', 'cloudShade',
  'groundA', 'groundB', 'key', 'bounceSky', 'bounceGround',
] as const
const NUMBERS = [
  'glow', 'cover', 'lights', 'stars', 'rain', 'keyIntensity', 'bounce', 'reflections',
] as const

export type Day = Record<(typeof COLORS)[number], Color> &
  Record<(typeof NUMBERS)[number], number> & { sunDir: Vector3 }

function resolve(def: DayDef): Day {
  const el = (def.elevation * Math.PI) / 180
  const az = (def.azimuth * Math.PI) / 180
  const day = {
    sunDir: new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)),
  } as Day
  for (const k of COLORS) day[k] = new Color(def[k])
  for (const k of NUMBERS) day[k] = def[k]
  return day
}

const DAYS = Object.values(DAY_BY_SECTION).map(resolve)

/** The sky the world is currently under. Written once a frame by `Daylight`. */
export const today: Day = resolve(DAY_BY_SECTION.intro)

/** `at` is a section index with a fraction: 1.25 is a quarter of the way from the second to the third. */
/**
 * ... and `night` pulls the result toward the last sky of the day, which is how the
 * opening gets from the runway to the dawn without passing through the hours between.
 */
export function sampleDay(at: number, night = 0) {
  const i = Math.min(DAYS.length - 1, Math.max(0, Math.floor(at)))
  const a = DAYS[i]
  const b = DAYS[Math.min(DAYS.length - 1, i + 1)]
  const t = Math.min(1, Math.max(0, at - i))
  for (const k of COLORS) today[k].lerpColors(a[k], b[k], t)
  for (const k of NUMBERS) today[k] = a[k] + (b[k] - a[k]) * t
  today.sunDir.lerpVectors(a.sunDir, b.sunDir, t).normalize()
  if (night <= 0) return
  const last = DAYS[DAYS.length - 1]
  for (const k of COLORS) today[k].lerp(last[k], night)
  for (const k of NUMBERS) today[k] += (last[k] - today[k]) * night
  today.sunDir.lerp(last.sunDir, night).normalize()
}
