/**
 * Builds public/models/plane.glb from the raw Sketchfab download in plane.glb/.
 *
 *   node scripts/build-plane.mjs
 *
 * The download is one exporter's idea of a mesh: split every 65k indices, so a
 * single `Object_N` holds half a wing and a wheel. But the parts were modelled
 * separately, and after welding they are still separate islands of triangles —
 * the propeller blades included. This finds each island by where it sits on the
 * aircraft, gives it a name and, if it moves, a pivot node on its real hinge.
 *
 * Source axes: x runs nose (−) to tail (+), y is the span, z is up.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, KHRMaterialsClearcoat } from '@gltf-transform/extensions'
import { dedup, meshopt, prune } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SRC = join(ROOT, 'plane.glb')
const OUT = join(ROOT, 'public/models/plane.glb')

const NAVY = [22, 34, 74]
const ACCENT = [75, 99, 255]

/* ---- read ----------------------------------------------------------------- */

const gltf = JSON.parse(readFileSync(join(SRC, 'scene.gltf'), 'utf8'))
const bin = readFileSync(join(SRC, 'scene.bin'))

function read(index) {
  const a = gltf.accessors[index]
  const v = gltf.bufferViews[a.bufferView]
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type]
  const size = a.componentType === 5123 ? 2 : 4
  const get = a.componentType === 5126 ? 'readFloatLE' : size === 2 ? 'readUInt16LE' : 'readUInt32LE'
  const stride = v.byteStride ?? n * size
  const start = (v.byteOffset ?? 0) + (a.byteOffset ?? 0)
  const out = []
  for (let i = 0; i < a.count; i++) {
    const item = []
    for (let k = 0; k < n; k++) item.push(bin[get](start + i * stride + k * size))
    out.push(n === 1 ? item[0] : item)
  }
  return out
}

/** Every triangle in the model as [vertex, vertex, vertex], keyed by material. */
const byMaterial = new Map()
for (const mesh of gltf.meshes) {
  for (const p of mesh.primitives) {
    const name = gltf.materials[p.material].name
    const P = read(p.attributes.POSITION)
    const N = read(p.attributes.NORMAL)
    const T = p.attributes.TEXCOORD_0 === undefined ? null : read(p.attributes.TEXCOORD_0)
    const index = read(p.indices)
    const list = byMaterial.get(name) ?? []
    for (let i = 0; i < index.length; i += 3) {
      list.push([0, 1, 2].map((k) => {
        const j = index[i + k]
        return { p: P[j], n: N[j], t: T ? T[j] : [0, 0] }
      }))
    }
    byMaterial.set(name, list)
  }
}

/* ---- islands -------------------------------------------------------------- */

function islands(triangles) {
  const ids = new Map()
  const parent = []
  const find = (x) => {
    while (parent[x] !== x) x = parent[x] = parent[parent[x]]
    return x
  }
  const id = (v) => {
    const key = v.p.map((c) => c.toFixed(4)).join()
    if (!ids.has(key)) {
      ids.set(key, parent.length)
      parent.push(parent.length)
    }
    return ids.get(key)
  }
  const first = triangles.map((t) => {
    const [a, b, c] = t.map(id)
    parent[find(b)] = find(a)
    parent[find(c)] = find(a)
    return a
  })
  const groups = new Map()
  triangles.forEach((t, i) => {
    const root = find(first[i])
    const g = groups.get(root) ?? { triangles: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }
    g.triangles.push(t)
    for (const v of t) {
      for (let k = 0; k < 3; k++) {
        g.lo[k] = Math.min(g.lo[k], v.p[k])
        g.hi[k] = Math.max(g.hi[k], v.p[k])
      }
    }
    groups.set(root, g)
  })
  return [...groups.values()]
}

/** Which part an exterior island belongs to, from its bounding box alone. */
function classify({ lo, hi, triangles }) {
  const n = triangles.length
  const mid = lo.map((v, k) => (v + hi[k]) / 2)
  if (hi[0] < -3.1 && n === 608) return 'blades'
  if (hi[0] < -3.1 && n === 544) return 'spinner'
  if (lo[0] > 2.4 && hi[1] - lo[1] > 3) return 'tailplane'
  if (lo[0] > 2.9 && hi[2] > 1.5) return 'rudder'
  if (hi[0] < -2.3 && hi[2] < -0.7 && Math.abs(mid[1]) < 0.1) return 'gear_nose'
  if (hi[2] < -0.65 && lo[0] > -1.2 && hi[0] < -0.5 && Math.abs(mid[1]) > 1.3) {
    return mid[1] > 0 ? 'gear_right' : 'gear_left'
  }
  return 'airframe'
}

const parts = new Map()
const add = (part, material, triangles) => {
  if (!triangles.length) return
  const list = parts.get(part) ?? []
  list.push({ material, triangles })
  parts.set(part, list)
}

/**
 * The cabin door is modelled standing open, skin and trim both. Swing it shut
 * about its front edge before anything else looks at it.
 */
const DOOR = { x: -1.7, y: 0.58, free: [-1.05, 1.4] }
{
  const open = Math.atan2(DOOR.free[1] - DOOR.y, DOOR.free[0] - DOOR.x)
  const [c, s] = [Math.cos(-open), Math.sin(-open)]
  const turn = ([x, y, z], ox = 0, oy = 0) =>
    [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c, z]
  for (const [name, list] of byMaterial) {
    for (const g of islands(list)) {
      if (!(g.hi[1] > 1.2 && g.hi[1] < 1.45 && g.lo[1] > 0.4 && g.hi[0] < -1 && g.lo[2] > -0.75)) continue
      console.log(`door: ${name} ${g.triangles.length}`, g.lo.map((v) => v.toFixed(2)), g.hi.map((v) => v.toFixed(2)))
      const seen = new Set()
      for (const t of g.triangles) for (const v of t) {
        if (seen.has(v)) continue
        seen.add(v)
        v.p = turn(v.p, DOOR.x, DOOR.y)
        v.n = turn(v.n)
      }
    }
  }
}

for (const island of islands(byMaterial.get('DefaultWhite'))) {
  add(classify(island), 'paint', island.triangles)
}

/* ---- ailerons --------------------------------------------------------------- */

/** Split triangles by a half-space, interpolating every attribute at the cut. */
function clip(triangles, distance) {
  const inside = []
  const outside = []
  const lerp = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t)
  const fan = (poly, out) => {
    for (let i = 1; i + 1 < poly.length; i++) out.push([poly[0], poly[i], poly[i + 1]])
  }
  for (const t of triangles) {
    const d = t.map((v) => distance(v.p))
    if (d.every((v) => v >= 0)) { inside.push(t); continue }
    if (d.every((v) => v <= 0)) { outside.push(t); continue }
    const a = []
    const b = []
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3
      ;(d[i] >= 0 ? a : b).push(t[i])
      if (d[i] >= 0 !== d[j] >= 0) {
        const u = d[i] / (d[i] - d[j])
        const cut = { p: lerp(t[i].p, t[j].p, u), n: lerp(t[i].n, t[j].n, u), t: lerp(t[i].t, t[j].t, u) }
        a.push(cut)
        b.push(cut)
      }
    }
    fan(a, inside)
    fan(b, outside)
  }
  return [inside, outside]
}

const AILERON = { from: 2.75, to: 4.35, chord: 0.74 }
const HINGES = {}

/**
 * The ailerons are the one moving part that is not already an island: they are
 * drawn onto the wing. So they are cut out of it — outboard panel, the last
 * quarter of the chord — along a hinge line measured from the wing itself.
 */
{
  const shell = parts.get('airframe').reduce((a, b) => (b.triangles.length > a.triangles.length ? b : a))
  /** Leading edge, trailing edge and mid-thickness of the wing at a span station. */
  const section = (y) => {
    const [, cut] = clip(shell.triangles, (p) => p[1] - y)
    const [ring] = clip(cut, (p) => p[1] - y + 1e-3)
    const points = ring.flat().map((v) => v.p)
    const xs = points.map((p) => p[0])
    const le = Math.min(...xs)
    const te = Math.max(...xs)
    const x = le + (te - le) * AILERON.chord
    // thickness exactly at the hinge: the ring's edges that straddle it
    const zs = []
    for (const t of ring) for (let i = 0; i < 3; i++) {
      const [a, b] = [t[i].p, t[(i + 1) % 3].p]
      if ((a[0] - x) * (b[0] - x) > 0 || a[0] === b[0]) continue
      zs.push(a[2] + ((b[2] - a[2]) * (x - a[0])) / (b[0] - a[0]))
    }
    console.log(`wing at y=${y}: chord ${le.toFixed(2)}..${te.toFixed(2)}`)
    return [x, y, (Math.min(...zs) + Math.max(...zs)) / 2]
  }
  const inner = section(AILERON.from)
  const outer = section(AILERON.to)
  for (const [name, side] of [['aileron_left', -1], ['aileron_right', 1]]) {
    const hinge = (p) => p[0] - (inner[0] + ((outer[0] - inner[0]) * (p[1] * side - inner[1])) / (outer[1] - inner[1]))
    let keep = []
    let cut = shell.triangles
    for (const plane of [(p) => p[1] * side - AILERON.from, (p) => AILERON.to - p[1] * side, hinge]) {
      const [a, b] = clip(cut, plane)
      cut = a
      keep = keep.concat(b)
    }
    shell.triangles = keep
    add(name, 'paint', cut)
    // local +Y runs along the hinge, out toward +y on both wings
    const d = [outer[0] - inner[0], outer[1] - inner[1], outer[2] - inner[2]]
    const l = Math.hypot(...d)
    HINGES[name] = {
      origin: [inner[0], inner[1] * side, inner[2]],
      axis: [(d[0] / l) * side, d[1] / l, (d[2] / l) * side],
    }
  }
}

/* Inside the cabin: only what reads through glass from the outside. Dials the
   size of a coin are a few pixels wide at best and most of the triangle count. */
const CABIN = {
  'DefaultWhite_Seat.png': 'seat',
  'DefaultWhite_interior.png': 'interior',
  'DefaultWhite_colors.png.001': 'panel',
  'DefaultWhite_yoke.png': 'yoke',
}
for (const [source, name] of Object.entries(CABIN)) add('airframe', name, byMaterial.get(source))
add('airframe', 'glass', byMaterial.get('transparent'))
add('airframe', 'lens', byMaterial.get('transparentExt'))

/* ---- pivots ---------------------------------------------------------------- */

/** Bounding box centre of everything in a part. */
function bounds(part) {
  const lo = [1e9, 1e9, 1e9]
  const hi = [-1e9, -1e9, -1e9]
  for (const { triangles } of parts.get(part)) for (const t of triangles) for (const v of t) {
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], v.p[k])
      hi[k] = Math.max(hi[k], v.p[k])
    }
  }
  return { lo, hi, mid: lo.map((v, k) => (v + hi[k]) / 2) }
}

for (const name of ['blades', 'spinner', 'tailplane', 'rudder', 'gear_nose', 'gear_left', 'gear_right']) {
  if (!parts.has(name)) throw new Error(`build-plane: no island matched "${name}"`)
}

const blades = bounds('blades')
const tail = bounds('tailplane')
const rudder = bounds('rudder')
const nose = bounds('gear_nose')
const main = bounds('gear_right')

const PIVOTS = {
  // blades and spinner share one shaft, so they are one part from here on
  propeller: [blades.mid[0], blades.mid[1], blades.mid[2]],
  // all-moving tail: it pivots about its quarter chord
  tailplane: [tail.lo[0] + (tail.hi[0] - tail.lo[0]) * 0.4, 0, tail.mid[2]],
  rudder: [rudder.lo[0] + 0.03, 0, rudder.mid[2]],
  gear_nose: [nose.mid[0], 0, nose.hi[2]],
  gear_left: [main.mid[0], -main.mid[1], main.hi[2]],
  gear_right: [main.mid[0], main.mid[1], main.hi[2]],
}
parts.set('propeller', [...parts.get('blades'), ...parts.get('spinner').map((s) => ({ ...s, material: 'spinner' }))])
parts.delete('blades')
parts.delete('spinner')

/* ---- paint ------------------------------------------------------------------ */

const S = 2048
const source = await sharp(join(SRC, 'textures/DefaultWhite_baseColor.png'))
  .removeAlpha().resize(S, S, { kernel: 'lanczos3' }).raw().toBuffer()

/** The old registration, as atlas boxes at 1024: [x0, y0, x1, y1]. */
const LETTERING = [
  [230, 604, 362, 640], [686, 760, 814, 796], // fuselage sides
  [126, 464, 250, 500], // under the wing
  [682, 630, 726, 646], [306, 788, 354, 800], // type name by the cowling
  [84, 704, 142, 788], [894, 862, 946, 944], // badge on the fin
]
const inBox = (x, y) => LETTERING.some((b) => x >= b[0] * 2 && x < b[2] * 2 && y >= b[1] * 2 && y < b[3] * 2)
/** Atlas regions that are photographs of metal, rubber and the blades. */
const isPhoto = (x, y) => (y < 440 && x < 520) || (y < 380 && x > 1030) || (x > 1900 && y < 800)

const isBrown = (r, g, b) => r - b > 26 && r > 60 && r < 190 && g < r
const isGrey = (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b) < 14

const base = Buffer.from(source)
const height = new Float32Array(S * S)
const metalRough = Buffer.alloc(S * S * 3)

for (let y = 0; y < S; y++) {
  for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 3
    let [r, g, b] = [source[i], source[i + 1], source[i + 2]]
    let rough = 0.34
    let metal = 0
    if (isPhoto(x, y)) {
      rough = r + g + b > 380 ? 0.32 : 0.6
      metal = x < 520 && r + g + b > 330 ? 0.8 : 0
      height[y * S + x] = 128
    } else {
      if (inBox(x, y)) {
        // Borrow the paint from the row above the lettering, which is always the
        // colour it was printed on. The fuselage boxes graze the white pinstripe,
        // which runs at a slight angle, so they stop short of it.
        const box = LETTERING.find((q) => x >= q[0] * 2 && x < q[2] * 2 && y >= q[1] * 2 && y < q[3] * 2)
        const u = x / 2
        const stripe = box[0] === 230 ? 661 - (u - 60) * 0.0955 : box[0] === 686 ? 746 + (u - 262) * 0.095 : 1e9
        if (y / 2 < stripe) {
          const from = ((box[1] * 2 - 3) * S + x) * 3
          ;[r, g, b] = [source[from], source[from + 1], source[from + 2]]
        }
      }
      const light = (r + g + b) / 3
      height[y * S + x] = light
      let out
      if (isBrown(r, g, b)) {
        const k = light / 93
        out = NAVY.map((c) => c * k)
        height[y * S + x] = light + 105
        rough = 0.24
      } else if (isGrey(r, g, b) && light > 58 && light < 118 && y > 1080 && (y < 1940 || x > 1700)) {
        out = ACCENT.map((c) => c * (light / 84)) // the cheat line
        height[y * S + x] = light + 114
        rough = 0.24
      } else {
        // the source white is a flat 78% grey; lift it to real gloss white
        const v = Math.min(1, Math.max(0, (light - 20) / 178))
        out = [240 * v, 241 * v, 244 * v]
      }
      for (let k = 0; k < 3; k++) base[i + k] = Math.min(255, Math.max(0, out[k]))
      rough += (1 - Math.min(1, light / 198)) * 0.25
    }
    metalRough[i] = 255
    metalRough[i + 1] = Math.min(255, rough * 255)
    metalRough[i + 2] = metal * 255
  }
}

/* The panel lines and rivets are painted on as dark pixels. Read as depth they
   become grooves the light catches; clamping keeps colour borders from turning
   into cliffs. */
const normal = Buffer.alloc(S * S * 3)
const at = (x, y) => height[Math.min(S - 1, Math.max(0, y)) * S + Math.min(S - 1, Math.max(0, x))]
const slope = (d) => Math.max(-0.5, Math.min(0.5, (Math.abs(d) > 70 ? 0 : d) * 0.014))
for (let y = 0; y < S; y++) {
  for (let x = 0; x < S; x++) {
    const nx = slope(at(x - 1, y) - at(x + 1, y))
    const ny = slope(at(x, y - 1) - at(x, y + 1))
    const l = Math.hypot(nx, ny, 1)
    const i = (y * S + x) * 3
    normal[i] = (nx / l * 0.5 + 0.5) * 255
    normal[i + 1] = (-ny / l * 0.5 + 0.5) * 255
    normal[i + 2] = (1 / l * 0.5 + 0.5) * 255
  }
}

const raw = { raw: { width: S, height: S, channels: 3 } }
const webp = (buffer, quality, size = S) =>
  sharp(buffer, raw).resize(size, size).webp({ quality, effort: 6 }).toBuffer()

/* ---- write ------------------------------------------------------------------- */

const doc = new Document()
const buffer = doc.createBuffer()
const clearcoat = doc.createExtension(KHRMaterialsClearcoat)
const texture = (name, image) => doc.createTexture(name).setImage(image).setMimeType('image/webp')
const small = async (name) =>
  sharp(join(SRC, 'textures', name)).resize(256, 256, { fit: 'inside' }).webp({ quality: 80 }).toBuffer()

const paintMap = texture('paint', await webp(base, 88))
const normalMap = texture('paint_normal', await webp(normal, 82))
const ormMap = texture('paint_orm', await webp(metalRough, 70, 1024))

const flat = (name, color, rough, metal = 0) =>
  doc.createMaterial(name).setBaseColorFactor([...color, 1]).setRoughnessFactor(rough).setMetallicFactor(metal)
const mapped = async (name, file, rough) =>
  doc.createMaterial(name).setBaseColorTexture(texture(name, await small(file)))
    .setRoughnessFactor(rough).setMetallicFactor(0).setDoubleSided(true)

const materials = {
  paint: doc.createMaterial('paint').setDoubleSided(true)
    .setBaseColorTexture(paintMap).setNormalTexture(normalMap).setMetallicRoughnessTexture(ormMap)
    .setRoughnessFactor(1).setMetallicFactor(1)
    .setExtension('KHR_materials_clearcoat',
      clearcoat.createClearcoat().setClearcoatFactor(0.7).setClearcoatRoughnessFactor(0.12)),
  spinner: flat('spinner', [0.82, 0.83, 0.86], 0.2, 1),
  seat: await mapped('seat', 'DefaultWhite_Seat.png_baseColor.png', 0.85),
  interior: await mapped('interior', 'DefaultWhite_interior.png_baseColor.png', 0.9),
  panel: await mapped('panel', 'DefaultWhite_colors.png.001_baseColor.png', 0.8),
  yoke: flat('yoke', [0.03, 0.03, 0.035], 0.5),
  glass: flat('glass', [0.05, 0.08, 0.13], 0.04).setAlphaMode('BLEND').setAlpha(0.42).setDoubleSided(true),
  lens: flat('lens', [0.9, 0.92, 1], 0.08).setAlphaMode('BLEND').setAlpha(0.4).setDoubleSided(true),
}

function primitive(triangles, material, pivot) {
  const ids = new Map()
  const P = []
  const N = []
  const T = []
  const index = []
  for (const t of triangles) for (const v of t) {
    const key = [...v.p, ...v.n, ...v.t].map((c) => c.toFixed(4)).join()
    if (!ids.has(key)) {
      ids.set(key, ids.size)
      P.push(v.p[0] - pivot[0], v.p[1] - pivot[1], v.p[2] - pivot[2])
      N.push(...v.n)
      T.push(...v.t)
    }
    index.push(ids.get(key))
  }
  const accessor = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer)
  const prim = doc.createPrimitive().setMaterial(materials[material])
    .setIndices(accessor('SCALAR', new Uint32Array(index)))
    .setAttribute('POSITION', accessor('VEC3', new Float32Array(P)))
    .setAttribute('NORMAL', accessor('VEC3', new Float32Array(N)))
  if (materials[material].getBaseColorTexture()) {
    prim.setAttribute('TEXCOORD_0', accessor('VEC2', new Float32Array(T)))
  }
  return prim
}

// the source's own −90° about X, which takes z-up to y-up
const root = doc.createNode('aircraft').setRotation([-Math.SQRT1_2, 0, 0, Math.SQRT1_2])
doc.createScene('plane').addChild(root)

let total = 0
for (const [name, chunks] of parts) {
  const pivot = PIVOTS[name] ?? HINGES[name]?.origin ?? [0, 0, 0]
  // the pivot is an empty node, so meshopt's quantization (which rescales the
  // mesh's own node) can never disturb the hinge
  const hinge = doc.createNode(name).setTranslation(pivot)
  // the hinge line, for the parts whose hinge is not an axis of the aircraft
  if (HINGES[name]) hinge.setExtras({ axis: HINGES[name].axis })
  root.addChild(hinge)
  const merged = new Map()
  for (const c of chunks) merged.set(c.material, [...(merged.get(c.material) ?? []), ...c.triangles])
  for (const [material, triangles] of merged) {
    total += triangles.length
    console.log(`${name.padEnd(12)} ${material.padEnd(9)} ${triangles.length}`)
    hinge.addChild(doc.createNode(`${name}_${material}`).setMesh(
      doc.createMesh(`${name}_${material}`).addPrimitive(primitive(triangles, material, pivot)),
    ))
  }
}

await MeshoptEncoder.ready
await doc.transform(dedup(), prune({ keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const glb = await io.writeBinary(doc)
if (process.env.PAINT_PREVIEW) await sharp(base, raw).resize(1024).png().toFile(process.env.PAINT_PREVIEW)
writeFileSync(OUT, glb)
console.log(`${total} triangles, ${(glb.length / 1024).toFixed(0)} KB`)
