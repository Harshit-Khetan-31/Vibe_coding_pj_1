import { state } from '../flight/store'

/**
 * The opening's takeoff, as functions of its own clock `t` (0–1). The camera
 * stays on the threshold; the lights run toward it as the speed builds, and the
 * aircraft pulls ahead, rotates and leaves through the top of the frame.
 */

/** The runway's surface below the camera, world units. */
export const RUNWAY_DROP = -2.5
/** Aircraft scale on the runway, against its size in the sky: it has to fit between the lights. */
export const RUNWAY_SIZE = 0.36

const ROTATE_AT = 0.4
const LIFT_AT = 0.5

const ramp = (a: number, b: number, v: number) => Math.min(1, Math.max(0, (v - a) / (b - a)))
const ease = (t: number) => t * t * (3 - 2 * t)

export const rollDistance = (t: number) => 150 * t * t
export const takeoffSpeed = () => (state.opening.stage === 'runway' ? state.opening.t : 0)

export function takeoffPose(t: number) {
  const climb = ramp(LIFT_AT, 1, t)
  return {
    /** height of the wheels over the runway */
    height: 9.5 * climb ** 2,
    z: -8.6 - 5.4 * ease(t),
    pitch: 0.2 * ease(ramp(ROTATE_AT, 0.66, t)),
    roll: -0.1 * ease(ramp(0.72, 1, t)),
    /** the rumble of the wheels, gone as they leave the ground */
    rumble: 0.012 * ramp(0.03, 0.35, t) * (1 - ramp(LIFT_AT - 0.06, LIFT_AT, t)),
  }
}
