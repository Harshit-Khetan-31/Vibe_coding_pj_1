/**
 * A photo made of light. Every dot is one cell of the picture, as large as that
 * cell is bright. They drift as stars, gather into the face, and a wave of light
 * turns them into the photo itself; leaving, it breaks up and the dots land as
 * the lights of the runway.
 *
 * Plain WebGL in its own small canvas: it has to be moving before three.js has
 * arrived, and it is gone before the page begins.
 */

const MAX_DPR = 1.75
/** Width of a cell, css px. */
const CELL = 4.5
const CELL_PHONE = 3.4
/** Its height on the screen, and the most of the width it may take. */
const TALL = 0.8
const WIDE = 0.98
/** How far the nearest part moves with the pointer, css px. */
const PARALLAX = 20

/** The runway as the 3D scene draws it: camera height over it, half width, spacing, field of view. */
const RUNWAY = { drop: 2.5, half: 1.7, first: 3, spacing: 6, rows: 40, fov: 42 }

/** The order the wave of light crosses the picture in, shared by dots and photo. */
const WAVE = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float wave(vec2 uv, vec2 cell, float develop) {
  float order = uv.x * 0.28 + uv.y * 0.5 + hash(cell) * 0.22;
  return smoothstep(order, order + 0.16, develop * 1.18);
}
/** 0 at the sides and the bottom, where the photo was cropped, so no straight edge ever shows. */
float inside(vec2 uv, vec2 cell) {
  float grit = (hash(cell + 7.0) - 0.5) * 0.08;
  return smoothstep(0.0, 0.3, 1.0 - uv.y + grit) * smoothstep(0.0, 0.14, min(uv.x, 1.0 - uv.x) + grit * 0.6);
}
/** Where the dots may close up into a picture. */
float closed(float within) { return smoothstep(0.78, 1.0, within); }`

const DOT_VERTEX = `
precision highp float;
attribute vec2 aUv;
attribute vec2 aHome;
attribute vec2 aLamp;
attribute vec4 aColor;
attribute vec4 aLook; // light, depth, two random numbers
uniform vec2 uView;
uniform vec4 uBox;
uniform vec2 uCells;
uniform vec2 uTilt;
uniform float uDpr, uTime, uGather, uDevelop, uLand, uFade;
varying vec4 vColor;
varying float vSize;
${WAVE}
float ease(float t) { t = clamp(t, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
void main() {
  float light = aLook.x, rnd = aLook.z, rnd2 = aLook.w;
  vec2 mid = aUv - vec2(0.5, 0.42);
  // the face first, the shoulders and the edges after it
  float g = ease(uGather * 1.75 - 0.75 * clamp(length(mid) * 1.1 + rnd * 0.45 - 0.1, 0.0, 1.0));
  float l = ease(uLand * 1.7 - 0.7 * clamp((1.0 - aUv.y) * 0.6 + rnd * 0.4, 0.0, 1.0));

  vec2 home = aHome + vec2(sin(uTime * 0.35 + rnd * 40.0), cos(uTime * 0.3 + rnd2 * 40.0)) * 16.0;
  vec2 face = uBox.xy + aUv * uBox.zw + uTilt * (aLook.y - 0.4);
  vec2 way = face - home;
  // they come in on a curve, all turning the same way, like a flock
  vec2 p = mix(home, face, g) + vec2(-way.y, way.x) * sin(g * 3.1416) * (0.12 + 0.16 * rnd2);
  vec2 out_ = aLamp - p;
  p += out_ * vec2(l, l * l) + vec2(sin(aUv.y * 9.0 + uTime * 2.0), -0.6) * sin(l * 3.1416) * (30.0 + 60.0 * rnd);

  vec2 spot = floor(aUv * uCells);
  float lit = wave(aUv, spot, uDevelop);
  float within = inside(aUv, spot);
  float front = lit * (1.0 - lit) * 4.0;
  float cell = uBox.z / uCells.x;
  float star = 0.7 + 1.5 * rnd * rnd * rnd;
  float grain = cell * (0.2 + 0.86 * sqrt(light)) * within;
  float near = sin(g * 3.1416) * step(0.86, rnd2) * 3.5;
  float size = mix(star, grain * (1.0 + 0.5 * front), g) + near;
  size = mix(size, 1.7, l);

  vec3 tone = mix(vec3(0.24, 0.32, 0.72), vec3(1.0, 0.74, 0.42), smoothstep(0.08, 0.5, light));
  tone = mix(tone, vec3(1.0, 0.95, 0.86), smoothstep(0.5, 0.95, light));
  tone = mix(tone, aColor.rgb, 0.25) * (0.62 + 0.5 * light);
  tone = mix(vec3(0.86, 0.9, 1.0), tone, g) + vec3(1.0, 0.72, 0.36) * front * 0.7;
  tone = mix(tone, vec3(1.0, 0.86, 0.6), l);
  float seen = mix(0.12 + 0.7 * rnd * rnd * rnd, 1.0, g) * aColor.a;
  seen *= 1.0 - lit * closed(within); // the photo is over it now
  // the page opens on an empty sky and the stars come out
  vColor = vec4(tone, seen * uFade * smoothstep(0.0, 0.5, uTime));
  vSize = size * uDpr;
  gl_PointSize = max(vSize, 1.0) + 1.0;
  gl_Position = vec4(p / uView * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`

const DOT_FRAGMENT = `
precision mediump float;
varying vec4 vColor;
varying float vSize;
void main() {
  float r = length(gl_PointCoord - 0.5) * (max(vSize, 1.0) + 1.0);
  float a = vColor.a * clamp(vSize * 0.5 + 0.5 - r, 0.0, 1.0);
  gl_FragColor = vec4(vColor.rgb * a, a);
}`

const PHOTO_VERTEX = `
attribute vec2 aCorner;
uniform vec2 uView;
uniform vec4 uBox;
varying vec2 vUv;
void main() {
  vUv = aCorner * 1.1 - 0.05;
  vec2 p = uBox.xy + vUv * uBox.zw;
  gl_Position = vec4(p / uView * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`

const PHOTO_FRAGMENT = `
precision highp float;
uniform sampler2D uPhoto;
uniform sampler2D uDepth;
uniform vec4 uBox;
uniform vec2 uCells;
uniform vec2 uTilt;
uniform float uDevelop;
varying vec2 vUv;
${WAVE}
void main() {
  // the near parts slide further than the far ones: a flat photo that turns
  vec2 uv = vUv - uTilt * (texture2D(uDepth, vUv).r - 0.4) / uBox.zw;
  uv = vUv - uTilt * (texture2D(uDepth, uv).r - 0.4) / uBox.zw;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
  vec2 cell = floor(uv * uCells);
  vec2 middle = (cell + 0.5) / uCells;
  float lit = wave(middle, cell, uDevelop);
  float front = lit * (1.0 - lit) * 4.0;
  // every dot swells until they touch and the picture closes; toward its edges they never do
  float within = inside(middle, cell);
  float radius = lit * mix(0.46 * within, 0.8, closed(within));
  float r = length(fract(uv * uCells) - 0.5);
  float a = smoothstep(radius, radius - 0.12, r) * step(0.02, radius);
  vec4 photo = texture2D(uPhoto, uv);
  vec3 rgb = photo.rgb / max(photo.a, 0.001);
  // evening light, so it belongs to the sky it is standing in
  float light = dot(rgb, vec3(0.299, 0.587, 0.114));
  rgb = mix(rgb, light * mix(vec3(0.72, 0.8, 1.2), vec3(1.12, 1.0, 0.84), smoothstep(0.1, 0.6, light)), 0.4);
  rgb += vec3(1.0, 0.7, 0.34) * front * 0.55;
  a *= photo.a;
  gl_FragColor = vec4(rgb * a, a);
}`

export type PortraitFrame = {
  time: number
  /** 0–1: stars into the face */
  gather: number
  /** 0–1: dots into the photo */
  develop: number
  /** 0–1: dots onto the runway */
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
  const cell = phone ? CELL_PHONE : Math.max(CELL, high / 190)
  const cols = Math.round((high * aspect) / cell)
  const rows = Math.round(high / cell)
  const box = [(w - cols * cell) / 2, h * (phone ? 0.86 : 0.98) - rows * cell, cols * cell, rows * cell]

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

  /* ---- one dot for every cell with something in it ----------------------- */
  const focal = h / 2 / Math.tan((RUNWAY.fov * Math.PI) / 360)
  const data: number[] = []
  for (let i = 0; i < alpha.length; i += 1) {
    if (alpha[i] < 0.12) continue
    const [r, g, b] = [px[i * 4] / 255, px[i * 4 + 1] / 255, px[i * 4 + 2] / 255]
    const away = RUNWAY.first + (Math.floor(Math.random() ** 1.5 * RUNWAY.rows) + 1) * RUNWAY.spacing
    const side = [-1, 1, 0][i % 3]
    data.push(((i % cols) + 0.5) / cols, (Math.floor(i / cols) + 0.5) / rows)
    data.push(Math.random() * w, Math.random() * h)
    data.push(w / 2 + (side * RUNWAY.half * focal) / away, h / 2 + (RUNWAY.drop * focal) / away)
    data.push(r, g, b, alpha[i])
    data.push(0.299 * r + 0.587 * g + 0.114 * b, depth[i], Math.random(), Math.random())
  }
  const STRIDE = 14
  const count = data.length / STRIDE

  const dots = program(gl, DOT_VERTEX, DOT_FRAGMENT)
  const photo = program(gl, PHOTO_VERTEX, PHOTO_FRAGMENT)
  const dotBuffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, dotBuffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
  const cornerBuffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW)

  const texture = (unit: number, upload: () => void) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    upload()
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  }
  // drawn at the size it is shown, so it stays sharp without mipmaps
  const shown = document.createElement('canvas')
  shown.width = Math.round(Math.min(image.naturalWidth, box[2] * dpr))
  shown.height = Math.round(shown.width / aspect)
  const shownCtx = shown.getContext('2d')!
  shownCtx.imageSmoothingQuality = 'high'
  shownCtx.drawImage(image, 0, 0, shown.width, shown.height)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  texture(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, shown))
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  const bytes = Uint8Array.from(depth, (v) => v * 255)
  texture(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, cols, rows, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes))

  gl.viewport(0, 0, canvas.width, canvas.height)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

  const attribute = (from: WebGLProgram, name: string, size: number, stride: number, offset: number) => {
    const at = gl.getAttribLocation(from, name)
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, offset * 4)
  }

  /* ---- the pointer turns it a little; without one it sways ---------------- */
  const aim = [0, 0]
  const tilt = [0, 0]
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    aim[0] = (event.clientX / w) * 2 - 1
    aim[1] = (event.clientY / h) * 2 - 1
  }
  window.addEventListener('pointermove', onMove)
  host.append(canvas)

  return {
    draw({ time, gather, develop, land, fade }) {
      tilt[0] += (aim[0] + Math.sin(time * 0.9) * 0.45 - tilt[0]) * 0.07
      tilt[1] += (aim[1] * 0.6 + Math.cos(time * 0.7) * 0.2 - tilt[1]) * 0.07
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      if (fade <= 0) return
      for (const p of [dots, photo]) {
        if (p === photo && develop <= 0) continue
        gl.useProgram(p.made)
        gl.uniform2f(p.at('uView'), w, h)
        gl.uniform4f(p.at('uBox'), box[0], box[1], box[2], box[3])
        gl.uniform2f(p.at('uCells'), cols, rows)
        gl.uniform2f(p.at('uTilt'), tilt[0] * PARALLAX, tilt[1] * PARALLAX)
        gl.uniform1f(p.at('uDevelop'), develop)
        if (p === dots) {
          gl.uniform1f(p.at('uDpr'), dpr)
          gl.uniform1f(p.at('uTime'), time)
          gl.uniform1f(p.at('uGather'), gather)
          gl.uniform1f(p.at('uLand'), land)
          gl.uniform1f(p.at('uFade'), fade)
          gl.bindBuffer(gl.ARRAY_BUFFER, dotBuffer)
          attribute(p.made, 'aUv', 2, STRIDE, 0)
          attribute(p.made, 'aHome', 2, STRIDE, 2)
          attribute(p.made, 'aLamp', 2, STRIDE, 4)
          attribute(p.made, 'aColor', 4, STRIDE, 6)
          attribute(p.made, 'aLook', 4, STRIDE, 10)
          gl.drawArrays(gl.POINTS, 0, count)
        } else {
          gl.uniform1i(p.at('uPhoto'), 0)
          gl.uniform1i(p.at('uDepth'), 1)
          gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuffer)
          attribute(p.made, 'aCorner', 2, 2, 0)
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        }
      }
    },
    dispose() {
      window.removeEventListener('pointermove', onMove)
      canvas.remove()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
