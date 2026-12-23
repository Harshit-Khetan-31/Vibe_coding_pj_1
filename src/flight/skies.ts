import type { SectionId } from './profile'

/**
 * The palette of the day, one sky per section. Plain data with no three.js in
 * it, because the painted fallback uses it before three.js has loaded.
 */

type Hex = string

export type DayDef = {
  zenith: Hex
  high: Hex
  mid: Hex
  horizon: Hex
  /** what distance dissolves into, clouds and ground alike */
  haze: Hex
  sun: Hex
  /** degrees; azimuth 0 is dead ahead, positive to the right */
  elevation: number
  azimuth: number
  glow: number
  cloudLit: Hex
  cloudShade: Hex
  /** 0 clear … 1 overcast */
  cover: number
  groundA: Hex
  groundB: Hex
  /** towns lit up below, and stars above */
  lights: number
  stars: number
  rain: number
  /** light on the aircraft */
  key: Hex
  keyIntensity: number
  bounceSky: Hex
  bounceGround: Hex
  bounce: number
  reflections: number
}

const DAWN: DayDef = {
  zenith: '#1c2d66', high: '#5069ad', mid: '#eaa79c', horizon: '#ffcf9c', haze: '#eeb9a4',
  sun: '#ffe2b8', elevation: 5.5, azimuth: 21, glow: 1,
  cloudLit: '#ffdcc4', cloudShade: '#7f7fb0', cover: 0.5,
  groundA: '#3a4668', groundB: '#5a5f7c', lights: 0.25, stars: 0.12, rain: 0,
  key: '#ffd0a6', keyIntensity: 2.6, bounceSky: '#ffd3bd', bounceGround: '#8387b5', bounce: 1.5, reflections: 0.7,
}

const DAY: DayDef = {
  zenith: '#0f4da6', high: '#2f7fd6', mid: '#7fbaf0', horizon: '#cfe7f9', haze: '#bcd9f0',
  sun: '#fffaf0', elevation: 52, azimuth: 132, glow: 0.25,
  cloudLit: '#ffffff', cloudShade: '#8fa9cc', cover: 0.44,
  groundA: '#47683f', groundB: '#a29c5f', lights: 0, stars: 0, rain: 0,
  key: '#fff6e6', keyIntensity: 3.4, bounceSky: '#cfe4ff', bounceGround: '#8fa07e', bounce: 1.5, reflections: 1,
}

const AFTERNOON: DayDef = {
  zenith: '#23458f', high: '#6388c8', mid: '#f0cb98', horizon: '#ffe3a8', haze: '#f4d3a2',
  sun: '#fff0cc', elevation: 13, azimuth: -19, glow: 1.1,
  cloudLit: '#fff1d4', cloudShade: '#9a93b8', cover: 0.52,
  groundA: '#5d6b48', groundB: '#b59a5c', lights: 0, stars: 0, rain: 0,
  key: '#ffe2ae', keyIntensity: 3, bounceSky: '#ffe9c9', bounceGround: '#9c93a6', bounce: 1.5, reflections: 0.9,
}

const STORM: DayDef = {
  zenith: '#0c1118', high: '#1a232e', mid: '#33404c', horizon: '#5f6d78', haze: '#3f4c58',
  sun: '#9fb0bf', elevation: 30, azimuth: 40, glow: 0,
  cloudLit: '#7d8b99', cloudShade: '#1b232e', cover: 0.82,
  groundA: '#1c2622', groundB: '#2c342f', lights: 0.12, stars: 0, rain: 1,
  key: '#b9cbdc', keyIntensity: 1.3, bounceSky: '#8fa2b5', bounceGround: '#3a4450', bounce: 1.3, reflections: 0.5,
}

const SUNSET: DayDef = {
  zenith: '#12184a', high: '#57417f', mid: '#e8735a', horizon: '#ffae55', haze: '#e08a6a',
  sun: '#ffd9a0', elevation: 3.2, azimuth: 20, glow: 1.25,
  cloudLit: '#ffb885', cloudShade: '#54457a', cover: 0.46,
  groundA: '#33304e', groundB: '#55425a', lights: 0.4, stars: 0.18, rain: 0,
  key: '#ffb47a', keyIntensity: 2.7, bounceSky: '#ffb898', bounceGround: '#6d5f92', bounce: 1.4, reflections: 0.65,
}

const NIGHT: DayDef = {
  zenith: '#04060e', high: '#091229', mid: '#172650', horizon: '#46466f', haze: '#1c2646',
  sun: '#8c7fae', elevation: -5, azimuth: 24, glow: 0.35,
  cloudLit: '#3d4a7a', cloudShade: '#0a0f20', cover: 0.3,
  groundA: '#070a14', groundB: '#0d1220', lights: 1, stars: 1, rain: 0,
  key: '#a9b8e6', keyIntensity: 1.5, bounceSky: '#5a6aa0', bounceGround: '#2a2f4a', bounce: 1.2, reflections: 0.35,
}

export const DAY_BY_SECTION: Record<SectionId, DayDef> = {
  intro: DAWN,
  work: DAY,
  achievements: AFTERNOON,
  experiments: STORM,
  about: SUNSET,
  contact: NIGHT,
}

/** The same skies as CSS, for the page with no WebGL. */
const gradient = (d: DayDef) =>
  `linear-gradient(to bottom, ${d.zenith} 0%, ${d.high} 24%, ${d.mid} 42%, ${d.horizon} 50%, ${d.haze} 60%, ${d.cloudShade} 100%)`

export const SKY_GRADIENTS = Object.fromEntries(
  Object.entries(DAY_BY_SECTION).map(([id, d]) => [id, gradient(d)]),
) as Record<SectionId, string>

/** One clear colour per sky, for the trail on the route and the rim of the header. */
export const SKY_ACCENTS: Record<SectionId, string> = {
  intro: '#ffc08a',
  work: '#8fcbff',
  achievements: '#ffdf8f',
  experiments: '#a9bccd',
  about: '#ff9466',
  contact: '#a3a8ff',
}
