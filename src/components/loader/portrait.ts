/**
 * A face made of particles, and never anything but particles. Each one is a tile
 * the size of the light at that spot: whole on the bright side of the face, a
 * speck in the shadows, so it is a likeness and not a picture. Every tile is a
 * scrap of one of the skies the page flies through. They drift as stars, gather,
 * and leave to become the lights of the runway.
 *
 * Plain WebGL in its own small canvas: it has to be moving before three.js has
 * arrived, and it is gone before the page begins.
 */

const MAX_DPR = 1.75
/** Width of a cell, css px, and its height against that. */
const CELL = 5
const CELL_PHONE = 3.5
const FLAT = 0.8
/** Its height on the screen, and the most of the width it may take. */
const TALL = 0.94
const WIDE = 1.08
/** How far the nearest part moves with the pointer, css px. */
const PARALLAX = 26

/** The runway as the 3D scene draws it: camera height over it, half width, spacing, field of view. */
const RUNWAY = { drop: 2.5, half: 1.7, first: 3, spacing: 6, rows: 40, fov: 42 }

const VERTEX = `
precision highp float;
attribute vec2 aUv;
attribute vec2 aHome;
attribute vec2 aLamp;
attribute vec4 aLook; // light, depth, two random numbers
attribute float aSeen;
uniform vec2 uView;
uniform vec4 uBox;
uniform vec2 uTilt;
uniform vec3 uPointer; // where, and how much
uniform float uCell, uDpr, uTime, uGather, uLand, uFade;
varying vec3 vTop;
varying vec3 vLow;
varying float vSeen;
varying float vSize;
varying float vRound;
float ease(float t) { t = clamp(t, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
void main() {
  float light = aLook.x, rnd = aLook.z, rnd2 = aLook.w;
  vec2 mid = aUv - vec2(0.48, 0.38);
  // the face first, the shoulders and the edges after it
  float g = ease(uGather * 1.75 - 0.75 * clamp(length(mid) * 1.1 + rnd * 0.45 - 0.1, 0.0, 1.0));
  float l = ease(uLand * 1.7 - 0.7 * clamp((1.0 - aUv.y) * 0.6 + rnd * 0.4, 0.0, 1.0));

  vec2 home = aHome + vec2(sin(uTime * 0.35 + rnd * 40.0), cos(uTime * 0.3 + rnd2 * 40.0)) * 16.0;
  vec2 face = uBox.xy + aUv * uBox.zw + uTilt * (aLook.y - 0.4);
  // most sit on the grid, some never quite do, and a few have wandered off
  float loose = 0.05 + 0.35 * pow(rnd2, 5.0) + 9.0 * pow(rnd2, 60.0);
  face += vec2(sin(rnd * 91.0 + uTime * 0.7), cos(rnd * 57.0 + uTime * 0.6)) * uCell * loose;
  // a moving pointer ruffles them, and they settle when it stops
  vec2 gap = face - uPointer.xy;
  float push = exp(-dot(gap, gap) / 5200.0) * uPointer.z;
  face += vec2(sin(rnd * 63.0 + uTime * 3.0), cos(rnd2 * 71.0 + uTime * 3.0)) * push * (2.0 + 12.0 * rnd * rnd);

  vec2 way = face - home;
  // they come in on a curve, all turning the same way, like a flock
  vec2 p = mix(home, face, g) + vec2(-way.y, way.x) * sin(g * 3.1416) * (0.12 + 0.16 * rnd2);
  vec2 off = aLamp - p;
  p += off * vec2(l, l * l) + vec2(sin(aUv.y * 9.0 + uTime * 2.0), -0.6) * sin(l * 3.1416) * (30.0 + 60.0 * rnd);

  // where the picture was cropped they thin out, so there is no edge
  float within = smoothstep(0.0, 0.34, 1.0 - aUv.y + (rnd - 0.5) * 0.12) * smoothstep(0.0, 0.16, min(aUv.x, 1.0 - aUv.x));
  // a slow band of light crosses the face
  float band = fract(uTime * 0.16) * 2.2 - 0.6 - (aUv.x * 0.7 + aUv.y * 0.5);
  float glint = exp(-band * band * 60.0) * light;

  float star = 0.8 + 1.7 * rnd * rnd * rnd;
  float tile = uCell * (0.13 + 0.78 * pow(light, 0.62) * (0.92 + 0.14 * rnd2)) * mix(0.35, 1.0, within);
  float near = sin(g * 3.1416) * step(0.86, rnd2) * 4.0;
  float size = mix(star, tile * (1.0 + 0.06 * glint), g) + near;
  size = mix(size, 1.8, l);

  // the skies, dawn to night: most tiles are nearly white, the rest have a colour
  float pick = fract(rnd * 7.31 + rnd2 * 3.17);
  vec3 top = vec3(0.98, 0.96, 0.94), low = vec3(0.80, 0.84, 0.95);
  if (pick > 0.46) { top = vec3(0.62, 0.70, 1.00); low = vec3(0.93, 0.86, 0.95); }
  if (pick > 0.62) { top = vec3(0.68, 0.64, 1.00); low = vec3(0.98, 0.62, 0.52); }
  if (pick > 0.75) { top = vec3(1.00, 0.74, 0.40); low = vec3(1.00, 0.90, 0.68); }
  if (pick > 0.87) { top = vec3(0.42, 0.58, 1.00); low = vec3(0.60, 0.86, 1.00); }
  if (pick > 0.95) { top = vec3(0.50, 0.90, 0.84); low = vec3(0.86, 0.96, 0.84); }
  float shine = (0.34 + 0.7 * light) * (0.9 + 0.1 * sin(uTime * 2.0 + rnd * 50.0)) + 0.22 * glint;
  // as bright as each other, or the colours would draw over the features
  top *= 0.84 / dot(top, vec3(0.3, 0.59, 0.11));
  low *= 0.84 / dot(low, vec3(0.3, 0.59, 0.11));
  vec3 lamp = vec3(1.0, 0.86, 0.6);
  vTop = mix(mix(vec3(0.86, 0.9, 1.0), top * shine, g), lamp, l);
  vLow = mix(mix(vec3(0.86, 0.9, 1.0), low * shine, g), lamp, l);
  vRound = max(1.0 - smoothstep(0.35, 0.9, g), l);

  // the page opens on an empty sky and the stars come out
  vSeen = mix(0.12 + 0.7 * rnd * rnd * rnd, smoothstep(0.0, 0.3, within), g) * mix(1.0, aSeen, g);
  vSeen *= uFade * smoothstep(0.0, 0.5, uTime);
  vSize = size * uDpr;
  gl_PointSize = max(vSize, 1.0) + 1.0;
  gl_Position = vec4(p / uView * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`

const FRAGMENT = `
precision mediump float;
varying vec3 vTop;
varying vec3 vLow;
varying float vSeen;
varying float vSize;
varying float vRound;
void main() {
  vec2 at = (gl_PointCoord - 0.5) * (max(vSize, 1.0) + 1.0);
  float half_ = vSize * 0.5 + 0.5;
  vec2 side = clamp(vec2(half_, half_ - vSize * ${((1 - FLAT) / 2).toFixed(3)}) - abs(at), 0.0, 1.0);
  float a = vSeen * mix(side.x * side.y, clamp(half_ - length(at), 0.0, 1.0), vRound);
  gl_FragColor = vec4(mix(vTop, vLow, gl_PointCoord.y) * a, a);
}`

export type PortraitFrame = {
  time: number
  /** 0–1: stars into the face */
  gather: number
  /** 0–1: tiles onto the runway */
  land: number
  fade: number
}

export type PortraitView = { draw(frame: PortraitFrame): void; dispose(): void }

function program(gl: WebGLRenderingContext, vertex: string, fragment: string) {
  const made = gl.createProgram()!
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(made, shader)
  }
  gl.linkProgram(made)
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(`portrait: ${gl.getProgramInfoLog(made)}`)
  const names = new Map<string, WebGLUniformLocation | null>()
  return {
    made,
    at(name: string) {
      if (!names.has(name)) names.set(name, gl.getUniformLocation(made, name))
      return names.get(name)!
    },
  }
}

/** The outline, blurred: enough of a depth map for a head and shoulders. */
function depthFrom(alpha: Float32Array, cols: number, rows: number) {
  let from = alpha
  for (const reach of [Math.round(cols * 0.1), Math.round(cols * 0.07), Math.round(cols * 0.05)]) {
    for (const [step, count, lines, stride] of [
      [1, cols, rows, cols],
      [cols, rows, cols, 1],
    ]) {
      const to = new Float32Array(from.length)
      for (let line = 0; line < lines; line += 1) {
        let sum = 0
        const at = (i: number) => (i < 0 || i >= count ? 0 : from[line * stride + i * step])
        for (let i = -reach; i < reach; i += 1) sum += at(i)
        for (let i = 0; i < count; i += 1) {
          sum += at(i + reach)
          to[line * stride + i * step] = sum / (reach * 2 + 1)
          sum -= at(i - reach)
        }
      }
      from = to
    }
  }
  return from
}

/** Resolves to null when there is nothing to show: no photo, no WebGL. */
export async function createPortrait(host: HTMLElement, src: string): Promise<PortraitView | null> {
  const image = new Image()
  image.src = src
  try {
    await image.decode()
  } catch {
    return null
  }
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true })
  if (!gl) return null

  const w = window.innerWidth
  const h = window.innerHeight
  const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1)
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)

  /* ---- the picture, one pixel to a cell ---------------------------------- */
  const phone = w < 768
  const aspect = image.naturalWidth / image.naturalHeight
  const high = Math.min(h * TALL, (w * WIDE) / aspect)
  const cell = phone ? CELL_PHONE : Math.max(CELL, high / 170)
  const cols = Math.round((high * aspect) / cell)
  const rows = Math.round(high / (cell * FLAT))
  const box = [(w - cols * cell) / 2, h * (phone ? 0.88 : 1) - rows * cell * FLAT, cols * cell, rows * cell * FLAT]

  const small = document.createElement('canvas')
  small.width = cols
  small.height = rows
  const ctx = small.getContext('2d', { willReadFrequently: true })!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, 0, 0, cols, rows)
  const px = ctx.getImageData(0, 0, cols, rows).data
  const alpha = new Float32Array(cols * rows)
  for (let i = 0; i < alpha.length; i += 1) alpha[i] = px[i * 4 + 3] / 255
  const depth = depthFrom(alpha, cols, rows)

  /* ---- one tile for every cell with something in it ----------------------- */
  const focal = h / 2 / Math.tan((RUNWAY.fov * Math.PI) / 360)
  const data: number[] = []
  for (let i = 0; i < alpha.length; i += 1) {
    if (alpha[i] < 0.12) continue
    const away = RUNWAY.first + (Math.floor(Math.random() ** 1.5 * RUNWAY.rows) + 1) * RUNWAY.spacing
    const side = [-1, 1, 0][i % 3]
    data.push(((i % cols) + 0.5) / cols, (Math.floor(i / cols) + 0.5) / rows)
    data.push(Math.random() * w, Math.random() * h)
    data.push(w / 2 + (side * RUNWAY.half * focal) / away, h / 2 + (RUNWAY.drop * focal) / away)
    data.push(px[i * 4] / 255, depth[i], Math.random(), Math.random(), alpha[i])
  }
  const STRIDE = 11
  const count = data.length / STRIDE

  const tiles = program(gl, VERTEX, FRAGMENT)
  gl.useProgram(tiles.made)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
  let offset = 0
  for (const [name, size] of [
    ['aUv', 2],
    ['aHome', 2],
    ['aLamp', 2],
    ['aLook', 4],
    ['aSeen', 1],
  ] as const) {
    const at = gl.getAttribLocation(tiles.made, name)
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, STRIDE * 4, offset * 4)
    offset += size
  }
  gl.uniform2f(tiles.at('uView'), w, h)
  gl.uniform4f(tiles.at('uBox'), box[0], box[1], box[2], box[3])
  gl.uniform1f(tiles.at('uCell'), cell)
  gl.uniform1f(tiles.at('uDpr'), dpr)

  gl.viewport(0, 0, canvas.width, canvas.height)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

  /* ---- the pointer turns it a little; without one it sways ---------------- */
  const aim = [0, 0]
  const tilt = [0, 0]
  const pointer = [w / 2, h / 2, 0]
  let touched = false
  let stir = 0
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    aim[0] = (event.clientX / w) * 2 - 1
    aim[1] = (event.clientY / h) * 2 - 1
    if (!touched) pointer.splice(0, 2, event.clientX, event.clientY)
    touched = true
    stir = 1
  }
  window.addEventListener('pointermove', onMove)
  host.append(canvas)

  return {
    draw({ time, gather, land, fade }) {
      tilt[0] += (aim[0] + Math.sin(time * 0.9) * 0.45 - tilt[0]) * 0.07
      tilt[1] += (aim[1] * 0.6 + Math.cos(time * 0.7) * 0.2 - tilt[1]) * 0.07
      pointer[0] += ((aim[0] + 1) * 0.5 * w - pointer[0]) * 0.16
      pointer[1] += ((aim[1] + 1) * 0.5 * h - pointer[1]) * 0.16
      stir *= 0.95
      pointer[2] += (stir - pointer[2]) * 0.12
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      if (fade <= 0) return
      gl.uniform2f(tiles.at('uTilt'), tilt[0] * PARALLAX, tilt[1] * PARALLAX)
      gl.uniform3f(tiles.at('uPointer'), pointer[0], pointer[1], pointer[2])
      gl.uniform1f(tiles.at('uTime'), time)
      gl.uniform1f(tiles.at('uGather'), gather)
      gl.uniform1f(tiles.at('uLand'), land)
      gl.uniform1f(tiles.at('uFade'), fade)
      gl.drawArrays(gl.POINTS, 0, count)
    },
    dispose() {
      window.removeEventListener('pointermove', onMove)
      canvas.remove()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
