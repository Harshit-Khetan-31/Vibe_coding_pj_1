import type { Pen } from './pen'

/**
 * The particle version of the opening: dots that drift, gather into the
 * signature, then fall into the two rows of lights on the runway. Plain 2D
 * canvas, so it costs nothing before three.js has arrived.
 */

const COUNT = 1500
/** Asking a path for a point is slow, so the dots share this many and sit between them. */
const POINTS = 260
const COUNT_PHONE = 700
const MAX_DPR = 1.75

/** The runway as the 3D scene draws it: camera height over it, half width, spacing, field of view. */
const RUNWAY = { drop: 2.5, half: 1.7, first: 3, spacing: 6, rows: 40, fov: 42 }

type Dot = {
  /** where it drifts, where it writes and where it lands, all css px */
  home: [number, number]
  word: [number, number]
  lamp: [number, number]
  late: number
  size: number
  warm: boolean
  phase: number
}

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const ease = (t: number) => t * t * (3 - 2 * t)

export function createDust(canvas: HTMLCanvasElement, pen: Pen, toScreen: (x: number, y: number) => [number, number]) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const w = window.innerWidth
  const h = window.innerHeight
  const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1)
  canvas.width = w * dpr
  canvas.height = h * dpr
  ctx.scale(dpr, dpr)

  const focal = h / 2 / Math.tan((RUNWAY.fov * Math.PI) / 360)
  const count = w < 768 ? COUNT_PHONE : COUNT
  const line = Array.from({ length: POINTS }, (_, i) => pen.at(i / (POINTS - 1)))
  /** Neighbours with the pen down at both ends: a dot cannot sit where it was lifted. */
  const spans = line.slice(1).flatMap((b, i) => (b.down && line[i].down ? [[line[i], b] as const] : []))
  const dots: Dot[] = Array.from({ length: count }, (_, i) => {
    const along = (i / count) * spans.length
    const [a, b] = spans[Math.floor(along)]
    const k = along % 1
    const [x, y] = toScreen(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k)
    const row = Math.floor(Math.random() ** 1.5 * RUNWAY.rows) + 1
    const depth = RUNWAY.first + row * RUNWAY.spacing
    const side = [-1, 1, 0][i % 3]
    return {
      home: [Math.random() * w, Math.random() * h],
      word: [x + (Math.random() - 0.5) * 2.4, y + (Math.random() - 0.5) * 2.4],
      lamp: [w / 2 + (side * RUNWAY.half * focal) / depth, h / 2 + (RUNWAY.drop * focal) / depth],
      late: Math.random(),
      size: 0.6 + Math.random() * 0.9,
      warm: Math.random() < 0.7,
      phase: Math.random() * 6.28,
    }
  })

  return {
    /** `gather` 0–1 into the signature, `land` 0–1 onto the runway, `fade` 1–0 */
    draw(time: number, gather: number, land: number, fade: number) {
      ctx.clearRect(0, 0, w, h)
      if (fade <= 0) return
      ctx.globalCompositeOperation = 'lighter'
      for (const d of dots) {
        const g = ease(clamp(gather * 1.6 - d.late * 0.6))
        const l = ease(clamp(land * 1.5 - d.late * 0.5))
        const loose = 1 - g
        const swirl = Math.sin(time * 0.5 + d.phase)
        const x0 = d.home[0] + swirl * 22 * loose
        const y0 = d.home[1] + Math.cos(time * 0.4 + d.phase) * 18 * loose
        const x1 = x0 + (d.word[0] - x0) * g + Math.sin(g * Math.PI) * swirl * 40
        const y1 = y0 + (d.word[1] - y0) * g
        const x = x1 + (d.lamp[0] - x1) * l + Math.sin(l * Math.PI) * swirl * 60
        const y = y1 + (d.lamp[1] - y1) * l * l
        const twinkle = 0.75 + 0.25 * Math.sin(time * 3 + d.phase)
        ctx.globalAlpha = fade * twinkle * (0.25 + 0.75 * g)
        ctx.fillStyle = d.warm ? '#ffcb7d' : '#fdfaf3'
        ctx.beginPath()
        ctx.arc(x, y, d.size * (1 + 0.5 * g), 0, 6.2832)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    },
  }
}
