/**
 * A pen that knows where it is. The strokes are laid end to end on one line, with
 * a short lift between them, so a single number from 0 to 1 is the whole act of
 * signing: how much of each stroke is on the page, and where the nib is now.
 */

export type Nib = { x: number; y: number; down: boolean }

/** A lift is quicker than writing over the same distance. */
const LIFT_PACE = 0.45

type Leg =
  | { from: number; length: number; stroke: number }
  | { from: number; length: number; a: DOMPoint; b: DOMPoint }

export function createPen(paths: SVGPathElement[]) {
  const lengths = paths.map((p) => p.getTotalLength())
  const legs: Leg[] = []
  let total = 0
  paths.forEach((path, i) => {
    if (i > 0) {
      const a = paths[i - 1].getPointAtLength(lengths[i - 1])
      const b = path.getPointAtLength(0)
      const length = Math.hypot(b.x - a.x, b.y - a.y) * LIFT_PACE
      legs.push({ from: total, length, a, b })
      total += length
    }
    legs.push({ from: total, length: lengths[i], stroke: i })
    total += lengths[i]
  })

  return {
    lengths,
    /** the nib, in the paths' own units */
    at(u: number): Nib {
      const s = Math.min(1, Math.max(0, u)) * total
      const leg = legs.find((l) => s <= l.from + l.length) ?? legs[legs.length - 1]
      const along = s - leg.from
      if ('stroke' in leg) {
        const { x, y } = paths[leg.stroke].getPointAtLength(along)
        return { x, y, down: true }
      }
      const t = leg.length ? along / leg.length : 1
      return { x: leg.a.x + (leg.b.x - leg.a.x) * t, y: leg.a.y + (leg.b.y - leg.a.y) * t, down: false }
    },
    /** how much of each stroke is written, in path units */
    written(u: number): number[] {
      const s = Math.min(1, Math.max(0, u)) * total
      const out = lengths.map(() => 0)
      for (const leg of legs) {
        if ('stroke' in leg) out[leg.stroke] = Math.min(leg.length, Math.max(0, s - leg.from))
      }
      return out
    },
  }
}

export type Pen = ReturnType<typeof createPen>
