import { Data3DTexture, LinearFilter, RedFormat, RepeatWrapping, UnsignedByteType } from 'three'

/**
 * A tiling block of cloud: smooth noise for the mass, inverted Worley for the
 * cauliflower edges. Built once, on the CPU, in well under a tenth of a second,
 * and sampled by the GPU with free trilinear filtering — which is what makes a
 * real volumetric sky affordable on integrated graphics.
 */
const N = 48

function hash(x: number, y: number, z: number, s: number): number {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}
const wrap = (v: number, n: number) => ((v % n) + n) % n
const ease = (t: number) => t * t * (3 - 2 * t)

function value(x: number, y: number, z: number, cells: number): number {
  const [xi, yi, zi] = [Math.floor(x), Math.floor(y), Math.floor(z)]
  const [u, v, w] = [ease(x - xi), ease(y - yi), ease(z - zi)]
  const at = (a: number, b: number, c: number) =>
    hash(wrap(xi + a, cells), wrap(yi + b, cells), wrap(zi + c, cells), cells)
  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  return mix(
    mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v),
    mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v),
    w,
  )
}

function worley(x: number, y: number, z: number, cells: number): number {
  const [xi, yi, zi] = [Math.floor(x), Math.floor(y), Math.floor(z)]
  let best = 9
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
    const [cx, cy, cz] = [wrap(xi + a, cells), wrap(yi + b, cells), wrap(zi + c, cells)]
    const dx = xi + a + hash(cx, cy, cz, 11) - x
    const dy = yi + b + hash(cx, cy, cz, 23) - y
    const dz = zi + c + hash(cx, cy, cz, 37) - z
    best = Math.min(best, dx * dx + dy * dy + dz * dz)
  }
  return 1 - Math.min(1, Math.sqrt(best))
}

export function cloudNoise(): Data3DTexture {
  const data = new Uint8Array(N * N * N)
  let i = 0
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [a, b, c] = [x / N, y / N, z / N]
    const smooth = value(a * 4, b * 4, c * 4, 4) * 0.65 + value(a * 9, b * 9, c * 9, 9) * 0.35
    const billow = worley(a * 5, b * 5, c * 5, 5)
    data[i++] = Math.min(255, Math.max(0, (smooth * 0.5 + billow * 0.5) * 255))
  }
  const texture = new Data3DTexture(data, N, N, N)
  texture.format = RedFormat
  texture.type = UnsignedByteType
  texture.minFilter = texture.magFilter = LinearFilter
  texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping
  texture.unpackAlignment = 1
  texture.needsUpdate = true
  return texture
}
