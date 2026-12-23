import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  HalfFloatType,
  type HemisphereLight,
  LinearFilter,
  MathUtils,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  Scene as ThreeScene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three'
import { getTrack, isReducedMotion, state } from '../flight/store'
import { sampleDay, today } from './daycycle'
import { FOV, MOBILE_MAX_WIDTH } from './config'
import { RUNWAY_DROP, rollDistance, takeoffSpeed } from './takeoff'
import { cloudNoise } from './noise3d'
import { warmWith } from './warm'
import { CLOUDS, COMPOSITE, FULLSCREEN, LAMP_FRAGMENT, LAMP_VERTEX, RAIN, TARMAC_FRAGMENT, TARMAC_VERTEX } from './shaders'

/**
 * The sky, in two passes.
 *
 * Clouds are soft, so they are marched into a target a fraction of the screen's
 * size; the sun, the stars and the ground are sharp and cheap, so they are drawn
 * at full resolution with the clouds blended over them. That split is the whole
 * performance story: real volumes for less than the sprites they replaced.
 *
 * It is also where the time of day is resolved. `Daylight` is mounted first, so
 * everything that reads `today` in the same frame reads the same sky.
 */

/**
 * Cloud target width as a share of the CSS width, best first. The clouds are
 * most of the frame's cost, so a machine that cannot keep up steps down this
 * list, and never back up: a sky that keeps changing sharpness is worse than a
 * slightly softer one.
 */
const CLOUD_SCALES = [0.34, 0.26, 0.19]
const CLOUD_SCALES_MOBILE = [0.5, 0.38, 0.28]
/** Slower than this, sustained, is not keeping up. */
const SLOW_FRAME = 1 / 42
/** Seconds to judge over; also how long the page gets to settle first. */
const JUDGE_OVER = 2

/** World speed at cruise, and what a full-throttle scroll adds to it. */
const CRUISE = 0.55
const SCROLL_PUSH = 9
const DRIFT_PUSH = 0.9
const TAKEOFF_PUSH = 4

const FLASH_EVERY = 6.5

/** Lightning: one soft swell, no more than about once in six seconds. */
function flashAt(t: number): number {
  const n = Math.floor(t / FLASH_EVERY)
  const start = (Math.abs(Math.sin(n * 78.233)) % 1) * (FLASH_EVERY - 1.6)
  const u = t - n * FLASH_EVERY - start
  if (u < 0 || u > 1.3) return 0
  return Math.min(1, u / 0.12) * Math.exp(-u * 3.2)
}

/** Resolves the sky for this frame and lights the aircraft with it. */
export function Daylight() {
  const bounce = useRef<HemisphereLight>(null)
  useFrame(({ scene }) => {
    sampleDay(getTrack()?.dayAt(state.progress) ?? 0, state.opening.night)
    scene.environmentIntensity = today.reflections
    if (!bounce.current) return
    bounce.current.color.copy(today.bounceSky)
    bounce.current.groundColor.copy(today.bounceGround)
    bounce.current.intensity = today.bounce
  })
  return <hemisphereLight ref={bounce} />
}

export function Sky() {
  const mesh = useRef<Mesh>(null)
  const rain = useRef<Mesh>(null)

  const pass = useMemo(() => {
    const noise = cloudNoise()
    const target = new WebGLRenderTarget(16, 16, {
      type: HalfFloatType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      depthBuffer: false,
    })
    const shared = {
      uNoise: { value: noise },
      uTan: { value: new Vector2() },
      uOffset: { value: new Vector3(3.1, 0, 0) },
      uSun: { value: today.sunDir },
      uHaze: { value: today.haze },
      uSunColor: { value: today.sun },
      uFlash: { value: 0 },
    }
    const clouds = new ShaderMaterial({
      vertexShader: FULLSCREEN,
      fragmentShader: CLOUDS,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        ...shared,
        uLit: { value: today.cloudLit },
        uShade: { value: today.cloudShade },
        uCover: { value: 0.5 },
      },
    })
    const composite = new ShaderMaterial({
      vertexShader: FULLSCREEN,
      fragmentShader: COMPOSITE,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        ...shared,
        uClouds: { value: target.texture },
        uTexel: { value: new Vector2() },
        uZenith: { value: today.zenith },
        uHigh: { value: today.high },
        uMid: { value: today.mid },
        uHorizon: { value: today.horizon },
        uGroundA: { value: today.groundA },
        uGroundB: { value: today.groundB },
        uGlow: { value: 1 },
        uLights: { value: 0 },
        uStars: { value: 0 },
        uTime: { value: 0 },
      },
    })
    const wet = new ShaderMaterial({
      vertexShader: FULLSCREEN,
      fragmentShader: RAIN,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
      uniforms: {
        uTime: { value: 0 },
        uRain: { value: 0 },
        uAspect: { value: 1 },
        uSlant: { value: 0.12 },
      },
    })
    const quad = new PlaneGeometry(2, 2)
    const scene = new ThreeScene()
    const sheet = new Mesh(quad, clouds)
    sheet.frustumCulled = false
    scene.add(sheet)
    return { noise, target, clouds, composite, wet, quad, scene, camera: new OrthographicCamera() }
  }, [])

  useEffect(() => warmWith(pass), [pass])
  useEffect(
    () => () => {
      pass.noise.dispose()
      pass.target.dispose()
      pass.clouds.dispose()
      pass.composite.dispose()
      pass.wet.dispose()
      pass.quad.dispose()
    },
    [pass],
  )

  const live = useRef(pass)
  useEffect(() => {
    live.current = pass
  }, [pass])

  const size = useThree((s) => s.size)
  const setDpr = useThree((s) => s.setDpr)
  const [level, setLevel] = useState(0)
  const pace = useRef({ time: -JUDGE_OVER, frames: 0 })
  useEffect(() => {
    const { target, clouds, composite, wet } = live.current
    const k = (size.width <= MOBILE_MAX_WIDTH ? CLOUD_SCALES_MOBILE : CLOUD_SCALES)[level]
    const w = Math.max(16, Math.round(size.width * k))
    const h = Math.max(16, Math.round(size.height * k))
    target.setSize(w, h)
    const tan = Math.tan(MathUtils.degToRad(FOV) / 2)
    clouds.uniforms.uTan.value.set((tan * size.width) / size.height, tan)
    composite.uniforms.uTexel.value.set(1 / w, 1 / h)
    wet.uniforms.uAspect.value = size.width / size.height
  }, [size, level])

  useEffect(() => {
    if (level === CLOUD_SCALES.length - 1) setDpr(1)
  }, [level, setDpr])

  useFrame(({ gl, clock }, delta) => {
    const { target, clouds, composite, wet, scene, camera } = live.current
    const dt = Math.min(delta, 0.05)
    const t = clock.elapsedTime

    // a gap this long is a hidden tab or a loading hitch, not a slow machine
    const p = pace.current
    if (delta < 0.25) {
      p.time += delta
      if (p.time > 0) p.frames++
      if (p.time > JUDGE_OVER) {
        if (p.time / p.frames > SLOW_FRAME && level < CLOUD_SCALES.length - 1) setLevel(level + 1)
        p.time = 0
        p.frames = 0
      }
    }

    // the uniforms the two materials share are the same objects, so once is enough
    const u = clouds.uniforms
    u.uOffset.value.z -= (CRUISE + state.velocity * SCROLL_PUSH + takeoffSpeed() * TAKEOFF_PUSH) * dt
    u.uOffset.value.x += state.driftX * DRIFT_PUSH * dt
    // a clear night to take off in: the cloud comes back with the dawn
    u.uCover.value = today.cover * (1 - 0.85 * MathUtils.smoothstep(state.opening.night, 0.5, 1))
    u.uFlash.value = isReducedMotion() ? 0 : today.rain * flashAt(t) * 0.55

    const c = composite.uniforms
    c.uGlow.value = today.glow
    c.uLights.value = today.lights
    c.uStars.value = today.stars
    c.uTime.value = t

    wet.uniforms.uRain.value = today.rain
    wet.uniforms.uTime.value = t
    if (rain.current) rain.current.visible = today.rain > 0.01

    gl.setRenderTarget(target)
    gl.render(scene, camera)
    gl.setRenderTarget(null)
  })

  return (
    <>
      <mesh ref={mesh} geometry={pass.quad} material={pass.composite} renderOrder={-1000} frustumCulled={false} />
      <mesh ref={rain} geometry={pass.quad} material={pass.wet} renderOrder={1000} frustumCulled={false} />
    </>
  )
}

/* ---- the runway ----------------------------------------------------------- */

const LAMP_SPACING = 6
const ROWS = 52
const HALF_WIDTH = 1.7
const TARMAC_HALF = 1.95
/** Lined up on the gap between CONTACT's two columns, as if on final approach. */
const RUNWAY_YAW = -0.05

function runwayGeometry(): BufferGeometry {
  const position: number[] = []
  const lamp: number[] = []
  const size: number[] = []
  const add = (x: number, z: number, hex: string, s: number) => {
    position.push(x, 0, z)
    const c = new Color(hex)
    lamp.push(c.r, c.g, c.b)
    size.push(s)
  }
  for (let i = 0; i < ROWS; i++) {
    const z = -i * LAMP_SPACING
    // edge lights turn amber over the far end, as they do on a real runway
    const edge = i > ROWS * 0.62 ? '#ffb347' : '#fff0cf'
    add(-HALF_WIDTH, z, edge, 0.4)
    add(HALF_WIDTH, z, edge, 0.4)
    add(0, z, '#ffffff', 0.24)
    add(0, z - LAMP_SPACING / 2, '#ffffff', 0.24)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  geometry.setAttribute('lamp', new BufferAttribute(new Float32Array(lamp), 3))
  geometry.setAttribute('size', new BufferAttribute(new Float32Array(size), 1))
  return geometry
}

/** Where the flight is going: the lights come up as night falls on CONTACT. */
export function RunwayLights() {
  const points = useRef<Points>(null)
  const geometry = useMemo(() => runwayGeometry(), [])
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: LAMP_VERTEX,
        fragmentShader: LAMP_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        toneMapped: false,
        uniforms: {
          uOn: { value: 0 },
          uScale: { value: 900 },
          uFlow: { value: 0 },
          uNear: { value: 7 },
          uSpacing: { value: LAMP_SPACING },
        },
      }),
    [],
  )
  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  const surface = useRef<Mesh>(null)
  const tarmac = useMemo(() => {
    const plane = new PlaneGeometry(TARMAC_HALF * 2, 320)
    plane.rotateX(-Math.PI / 2)
    plane.translate(0, -0.02, -158)
    return {
      geometry: plane,
      material: new ShaderMaterial({
        vertexShader: TARMAC_VERTEX,
        fragmentShader: TARMAC_FRAGMENT,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        uniforms: { uOn: { value: 0 }, uFlow: { value: 0 }, uHalf: { value: TARMAC_HALF } },
      }),
    }
  }, [])
  useEffect(
    () => () => {
      tarmac.geometry.dispose()
      tarmac.material.dispose()
    },
    [tarmac],
  )

  useFrame(({ size, viewport }) => {
    const live = points.current
    if (!live) return
    // stars only come out fully over CONTACT, which makes them the clock here
    const on = MathUtils.smoothstep(today.stars, 0.55, 1)
    live.visible = on > 0.01
    const u = (live.material as ShaderMaterial).uniforms
    u.uOn.value = on
    const { stage, t } = state.opening
    // straight ahead for the takeoff, lined up between the columns on CONTACT
    const rolling = stage === 'runway'
    live.rotation.y = rolling ? 0 : RUNWAY_YAW
    u.uNear.value = rolling ? 2.2 : 7
    if (surface.current) {
      const ground = (surface.current.material as ShaderMaterial).uniforms
      surface.current.visible = rolling
      // it stays behind as the night does
      ground.uOn.value = MathUtils.smoothstep(state.opening.night, 0.6, 1)
      ground.uFlow.value = rollDistance(t)
    }
    u.uFlow.value = state.progress * 260 + rollDistance(t)
    u.uScale.value = (size.height * viewport.dpr) / (2 * Math.tan(MathUtils.degToRad(FOV) / 2))
  })

  return (
    <>
      <mesh
        ref={surface}
        geometry={tarmac.geometry}
        material={tarmac.material}
        position={[0, RUNWAY_DROP, 0]}
        renderOrder={-900}
        visible={false}
        frustumCulled={false}
      />
      <points
        ref={points}
        geometry={geometry}
        material={material}
        position={[0, RUNWAY_DROP, -3]}
        rotation={[0, RUNWAY_YAW, 0]}
        frustumCulled={false}
      />
    </>
  )
}
