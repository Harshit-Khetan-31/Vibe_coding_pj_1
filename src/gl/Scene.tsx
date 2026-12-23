import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, useProgress } from '@react-three/drei'
import { ACESFilmicToneMapping, BackSide } from 'three'
import { failLoader, setLoadPart } from '../flight/store'
import { Plane } from './Plane'
import { Daylight, RunwayLights, Sky } from './Sky'
import { CAMERA_Z, FOV } from './config'
import { warm } from './warm'

/**
 * The world. One canvas, fixed behind the DOM, never interactive.
 *
 * The camera is stationary by design: every sense of speed comes from the sky
 * moving past it. There is no post-processing — the glow is in the sky's own
 * shader and in the light sprites — so the canvas keeps its native antialiasing.
 */

/**
 * What the paint reflects: a pale sky over a dim floor with a bright band where
 * they meet. Deliberately colourless, because it is baked once and the day is
 * not; the time of day reaches the aircraft through its lights instead.
 */
const REFLECT_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const REFLECT_FRAGMENT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    float y = normalize(vDir).y;
    vec3 c = mix(vec3(0.16, 0.17, 0.2), vec3(0.5, 0.57, 0.7), smoothstep(-0.15, 0.25, y));
    c += vec3(1.0, 0.95, 0.88) * exp(-y * y * 60.0) * 0.9;
    c += vec3(0.9) * smoothstep(0.75, 0.95, y);
    gl_FragColor = vec4(c, 1.0);
  }
`

function Reflections() {
  return (
    <Environment frames={1} resolution={128} background={false}>
      <mesh>
        <sphereGeometry args={[10, 32, 24]} />
        <shaderMaterial
          vertexShader={REFLECT_VERTEX}
          fragmentShader={REFLECT_FRAGMENT}
          side={BackSide}
        />
      </mesh>
    </Environment>
  )
}

/**
 * The loader's two remaining signals, reported from inside the chunk that
 * actually knows them.
 *
 * `useProgress` is drei's view of three's loading manager, so it covers the
 * glTF and every texture it pulls in — and it lives here rather than in the
 * loader because importing it there would drag drei, and three behind it, into
 * the initial bundle that the whole lazy-chunk arrangement exists to keep small.
 */
function LoadProgress() {
  const { progress, errors } = useProgress()

  useEffect(() => {
    setLoadPart('assets', progress / 100)
  }, [progress])

  useEffect(() => {
    if (errors.length > 0) failLoader()
  }, [errors])

  return null
}

/**
 * Ready means drawn, not mounted. The canvas stands still while the shaders are
 * compiled off to the side, and two rendered frames past that is the earliest
 * moment the world is genuinely on screen.
 */
function WorldReady({ onWarm }: { onWarm: () => void }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const frames = useRef(0)

  useEffect(() => {
    let live = true
    const start = () => live && onWarm()
    // a driver that refuses is no reason to wait: drawing will compile them
    warm(gl, scene, camera).then(start, start)
    return () => {
      live = false
    }
  }, [gl, scene, camera, onWarm])

  useFrame(() => {
    if (frames.current > 2) return
    frames.current += 1
    if (frames.current === 2) setLoadPart('world', 1)
  })

  return null
}

export default function Scene({ frameloop }: { frameloop: 'always' | 'never' }) {
  const [warmed, setWarmed] = useState(false)
  const onWarm = useCallback(() => setWarmed(true), [])
  return (
    <>
      <LoadProgress />
      <Canvas
        frameloop={warmed ? frameloop : 'never'}
        dpr={[1, 1.5]}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          alpha: false,
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        camera={{ fov: FOV, near: 0.1, far: 500, position: [0, 0, CAMERA_Z] }}
      >
        {/* first, so everything after it reads this frame's sky */}
        <Daylight />
        <Sky />
        <RunwayLights />

        <Suspense fallback={null}>
          <Reflections />
          <Plane />
          <WorldReady onWarm={onWarm} />
        </Suspense>
      </Canvas>
    </>
  )
}
