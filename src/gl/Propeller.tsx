import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react'
import { createPortal, useFrame } from '@react-three/fiber'
import {
  Box3,
  Color,
  DoubleSide,
  Group,
  Mesh,
  type MeshStandardMaterial,
  type Object3D,
  Quaternion,
  ShaderMaterial,
  type ShaderMaterialParameters,
  Vector2,
  Vector3,
} from 'three'
import { state } from '../flight/store'
import { today } from './daycycle'
import { clamp } from './spring'
import {
  FINALE_DISC_OPACITY,
  PROP_BLUR_FROM,
  PROP_BLUR_TO,
  PROP_DISC_COLOR,
  PROP_DISC_OPACITY,
  PROP_IDLE_RPS,
  PROP_MAX_RPS,
  PROP_TIP_COLOR,
  PROP_VISIBLE_RPS,
} from './config'

/**
 * The propeller: the model's own two blades and spinner, turning on the model's
 * own shaft, with a shader disc for the speed a screen cannot show.
 *
 * `part` is the hinge node from scripts/build-plane.mjs. It sits exactly on the
 * shaft, with the source axes: +x runs aft along it.
 *
 * Blades and disc cross-fade on rpm, each carrying exactly the share the other
 * gives up, so nothing pops. The spinner never fades: a real one is a smooth
 * cone and looks the same at any speed.
 */

const DISC_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/**
 * The blur disc.
 *
 * It is a disc of *air* with blades somewhere inside it, so it is dark and it
 * is faint: it darkens what is behind it rather than painting over it. Three
 * things keep it from reading as a sheet of plastic when it fills the screen in
 * the finale — a radial falloff at the rim and the hub, the faint concentric
 * banding a camera picks up off a turning propeller, and a thin painted tip
 * ring at the edge, which is the one part of a spinning propeller a real eye
 * actually resolves. The sun side is a touch brighter, because the blades there
 * are catching the light on their way past.
 */
const DISC_FRAG = /* glsl */ `
  precision mediump float;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColor;
  uniform vec3 uTip;
  uniform vec2 uSun;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;

    // the ghost of the blades, and the banding a turning disc shows
    float lobes = 0.5 + 0.5 * sin(atan(p.y, p.x) * 2.0 + uTime * 26.0);
    float bands = 0.92 + 0.08 * sin(r * 46.0 - uTime * 8.0);

    float rim = smoothstep(1.0, 0.62, r);
    float hub = smoothstep(0.05, 0.22, r);

    // the painted tips, smeared into a ring by the rotation
    float ring = smoothstep(0.90, 0.955, r) * (1.0 - smoothstep(0.975, 1.0, r));

    // blades on the sun side are lit as they pass; the far side is in shadow
    float sun = 0.5 + 0.5 * dot(normalize(p + 1e-5), uSun);
    float lit = 0.86 + 0.28 * sun;

    float alpha = uOpacity * rim * hub * bands * (0.42 + 0.58 * lobes) * (0.45 + 0.55 * r);
    alpha = mix(alpha, max(alpha, uOpacity * 0.4), ring);

    vec3 color = mix(uColor * lit, uTip, ring * 0.6);
    gl_FragColor = vec4(color, alpha);
  }
`

export type FinaleRef = MutableRefObject<{ boost: number; grow: number; power: number }>

const smoothstep01 = (t: number) => {
  const x = clamp(t, 0, 1)
  return x * x * (3 - 2 * x)
}

export function Propeller({ part, finale }: { part: Object3D; finale: FinaleRef }) {
  const discMesh = useRef<Mesh>(null)
  const disc = useRef<ShaderMaterial>(null)
  const grower = useRef<Group>(null)

  /**
   * The disc hangs off the hinge's parent, not the hinge, so it does not turn.
   * The blades get a material of their own because they are the only painted
   * thing on the aircraft that ever fades.
   */
  const rig = useMemo(() => {
    const mesh = part.getObjectByName('propeller_paint') as Mesh | undefined
    if (!mesh || !part.parent) return null
    mesh.geometry.computeBoundingBox()
    const size = (mesh.geometry.boundingBox ?? new Box3()).getSize(new Vector3())
    const blade = (mesh.material as MeshStandardMaterial).clone()
    blade.transparent = true
    return {
      mesh,
      blade,
      home: mesh.scale.clone(),
      radius: (Math.max(size.y, size.z) * mesh.scale.y) / 2,
      parent: part.parent,
    }
  }, [part])

  // everything below writes to the model, so it goes through a ref
  const turning = useRef<typeof rig>(null)
  useLayoutEffect(() => {
    turning.current = rig
    const live = turning.current
    if (!live) return
    const original = live.mesh.material
    live.mesh.material = live.blade
    return () => {
      live.mesh.material = original
      live.mesh.scale.copy(live.home)
      live.blade.dispose()
    }
  }, [rig])

  const discArgs = useMemo<[ShaderMaterialParameters]>(
    () => [
      {
        vertexShader: DISC_VERT,
        fragmentShader: DISC_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0 },
          uColor: { value: new Color(PROP_DISC_COLOR) },
          uTip: { value: new Color(PROP_TIP_COLOR) },
          uSun: { value: new Vector2(1, 0) },
        },
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
      },
    ],
    [],
  )

  const sunLocal = useRef(new Vector3())
  const worldQuaternion = useRef(new Quaternion())

  useFrame((_, delta) => {
    const live = turning.current
    if (!live) return
    const dt = clamp(delta, 1 / 240, 1 / 20)
    const drive = Math.max(state.throttle, finale.current.boost, finale.current.power)
    // idle is a floor: the engine is running the whole way down the page
    const rps = PROP_IDLE_RPS + (PROP_MAX_RPS - PROP_IDLE_RPS) * drive

    // clockwise from the pilot's seat, as nearly every light single turns
    hingeOf(live.mesh).rotation.x -= Math.min(rps, PROP_VISIBLE_RPS) * Math.PI * 2 * dt

    const blur = smoothstep01((rps - PROP_BLUR_FROM) / (PROP_BLUR_TO - PROP_BLUR_FROM))
    live.blade.opacity = 1 - blur
    live.mesh.visible = live.blade.opacity > 0.004
    live.mesh.castShadow = live.blade.opacity > 0.5

    // the finale swells the blades and the disc together, never the spinner
    const grow = finale.current.grow
    live.mesh.scale.copy(live.home).multiplyScalar(grow)
    grower.current?.scale.setScalar(grow)

    if (disc.current) {
      const uniforms = disc.current.uniforms
      uniforms.uTime.value += dt

      // the sun, in the disc's own space, so the lit side stays lit as the
      // aircraft turns rather than being baked into the texture
      if (discMesh.current) {
        discMesh.current.getWorldQuaternion(worldQuaternion.current)
        const local = sunLocal.current
          .copy(today.sunDir)
          .applyQuaternion(worldQuaternion.current.invert())
        const length = Math.hypot(local.x, local.y)
        if (length > 1e-4) uniforms.uSun.value.set(local.x / length, local.y / length)
      }

      // the finale opens the disc all the way: it is the last thing on screen
      const base = PROP_DISC_OPACITY * blur
      uniforms.uOpacity.value = base + (FINALE_DISC_OPACITY - base) * finale.current.boost
    }
  })

  if (!rig) return null

  return createPortal(
    <group ref={grower} position={part.position} rotation={[0, -Math.PI / 2, 0]}>
      <mesh ref={discMesh}>
        <circleGeometry args={[rig.radius, 64]} />
        <shaderMaterial ref={disc} args={discArgs} />
      </mesh>
    </group>,
    rig.parent,
  )
}

/** The hinge a part's mesh hangs from. */
const hingeOf = (mesh: Mesh): Object3D => mesh.parent ?? mesh
