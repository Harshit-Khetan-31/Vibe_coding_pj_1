/**
 * Every number the 3D layer is tuned by, in one place. Nothing below is
 * duplicated in a component.
 */

/* ---- model --------------------------------------------------------------- */

export const MODEL_URL = '/models/plane.glb'

/**
 * Which local axis the model's nose points down, before normalization.
 * `Plane.tsx` rotates this onto −Z, so swapping the model means changing this
 * line and nothing else.
 *
 * Socata ST 10: the instrument panel and windshield sit at −X, the tail at +X,
 * and the 9.6m wingspan runs along Z.
 */
export const MODEL_NOSE_AXIS: 'x' | '-x' | 'z' | '-z' = '-x'

/** Wingspan as a fraction of viewport width. */
export const SPAN_FRACTION_DESKTOP = 0.3
export const SPAN_FRACTION_MOBILE = 0.55
export const MOBILE_MAX_WIDTH = 768

/* ---- camera + world ------------------------------------------------------ */

export const FOV = 42
/** The camera never moves. The world streams past it. */
export const CAMERA_Z = 0
/** Depth the aircraft holds, world units in front of the camera. */
export const PLANE_DEPTH = 22

/* ---- the view ------------------------------------------------------------ */

/**
 * The facing model. The camera never moves, so the *aircraft* turns, and it
 * points the way it is really travelling.
 *
 * Travel has two components: a depth one, which is which way you are scrolling
 * (down = flying toward you, up = flying away), and the sideways speed it has at
 * this moment. `CRUISE_SPEED` is the depth one, in half-viewports a second, so a
 * faster crossing turns the nose further. `VIEW_SWEEP` is the limit: it is never
 * a flat side profile. With no sideways speed it rests `REST_YAW` toward the
 * text, which is the three-quarter view.
 */
export const CRUISE_SPEED = 1.5
export const VIEW_SWEEP = (44 * Math.PI) / 180
export const REST_YAW = (20 * Math.PI) / 180

/** Nose at the camera, and nose away from it. */
export const HEADING_AT_CAMERA = Math.PI
export const HEADING_AWAY = 0

/**
 * The reversal gate. Scroll velocity (progress per second) has to exceed this
 * *and* hold its sign for this long before the aircraft commits to turning
 * around — so jitter, a trackpad bounce or the settle at the end of a flick can
 * never start a U-turn. `OMEGA_HEADING` then sets how long the turn itself
 * takes, which is a little under a second.
 */
export const SCROLL_REVERSAL_SPEED = 0.02
export const REVERSAL_DWELL = 0.22

/**
 * Below this much progress the aircraft settles facing the viewer whatever the
 * last scroll direction was, so the top of the page always opens on the front
 * of the aeroplane with its propeller turning.
 */
export const TOP_SETTLE = 0.035

/* ---- the finale ---------------------------------------------------------- */

/**
 * The last stretch before CONTACT, as fractions of the finale's own window
 * (see `route.ts` for where that window sits in the scroll).
 *
 * It is written as a pure function of progress and then chased by springs, so
 * scrolling back up plays it backwards with no second code path — the only
 * thing that is *not* symmetric is the heading, because an aircraft receding
 * from the camera has to be pointing away from it.
 */
export const FINALE_TURN_END = 0.3
export const FINALE_PASS_START = 0.3
export const FINALE_PASS_END = 0.86
/** Where the aircraft ends up: behind the camera. */
export const FINALE_PASS_Z = 3.2
/** Slightly in front of the near plane — past this it is simply not drawn. */
export const FINALE_HIDE_Z = -0.15
/** Extra propeller scale at the pass-through, so the disc covers any aspect. */
export const FINALE_PROP_GROW = 1.35

/* ---- flight model -------------------------------------------------------- */

/** Spring frequencies, rad/s. Lower = heavier. */
/**
 * Position. The path is already smooth, so these only take the edge off it:
 * fast enough to stay between the text, slow enough to soften a hard flick.
 */
export const OMEGA_ZONE_X = 7.0
export const OMEGA_ZONE_Y = 7.0
/**
 * A spring following a moving point trails it by a fixed time. The aircraft looks
 * this far ahead along the path to cancel that, or it would still be crossing
 * when the gap it was aiming for has gone. Seconds, and the most it may look, in
 * screens of scroll.
 */
export const LOOK_AHEAD = 0.36
export const LOOK_AHEAD_MAX = 0.6
export const OMEGA_ROLL = 3.4 // roll leads the turn it is banking into
export const OMEGA_PITCH = 2.6
/**
 * Heading: a 180 degree reversal settles in a little over a second. The target
 * is eased by a spring of its own first, so the turn also *begins* gently.
 */
export const OMEGA_HEADING = 6.0
export const OMEGA_HEADING_LEAD = 6.5
/** Depth, used only by the finale's fly-through. */
export const OMEGA_Z = 5.5

/**
 * Bank, from what the aircraft is really doing. `ROLL_PER_ACCEL` leans it into
 * a sideways push, so it rolls into a crossing, levels in the middle of it and
 * rolls the other way to stop. `ROLL_PER_SPEED` holds a little lean for as long
 * as it is sliding. `ROLL_PER_TURN` is the lean of a U-turn, per rad/s of heading.
 * At rest all three are zero and the wings are level.
 */
export const ROLL_PER_ACCEL = 0.075
export const ROLL_PER_SPEED = 0.17
/** Smoothing on the measured acceleration, seconds. */
export const ACCEL_TAU = 0.09
export const ROLL_PER_TURN = 0.16
export const ROLL_MAX = 0.9
/** Pointer influence on roll — desktop only, and never while manoeuvring. */
export const ROLL_PER_POINTER = 0.16

/** Nose-up per unit of scroll progress/s, radians. */
export const PITCH_PER_VELOCITY = 0.16
export const PITCH_MAX = 0.3
/** Nose follows the vertical component of the manoeuvre too. */
export const PITCH_PER_VERTICAL = 0.05
/** Idle hover: amplitude in world units, and its frequency. */
export const BOB_AMPLITUDE = 0.5
export const BOB_RATE = 0.62
/**
 * Low-frequency wander. It is gated on idle and on turbulence rather than left
 * running: while the aircraft is flying the serpentine, a second unrelated
 * drift on top of it only reads as slop.
 */
export const WANDER_AMPLITUDE = 0.9
export const WANDER_IDLE = 0.22
export const WANDER_ROLL = 0.1
export const WANDER_PITCH = 0.045

/** Propeller: revolutions per second at idle, and the throttle's contribution. */
export const PROP_IDLE_RPS = 7
export const PROP_MAX_RPS = 34
/**
 * The fastest the blades are ever *drawn* turning. Two blades look identical
 * every half turn, so on a 60Hz screen anything past 15 rev/s appears to run
 * backwards, and it already looks ragged well before that. Six is a tenth of a
 * turn a frame: clearly forwards, even at 30fps. The disc carries the rest.
 */
export const PROP_VISIBLE_RPS = 6
/**
 * The blades read as blades below the first figure and as a blurred disc above
 * the second; between them they cross-fade, which is what a real propeller does
 * as it spools up. Idle sits just inside the range, so there is always a ghost
 * of a disc behind the blades.
 */
export const PROP_BLUR_FROM = 4
export const PROP_BLUR_TO = 20
export const PROP_TIP_COLOR = '#ffa40a'

/**
 * The blur disc. It is a disc of *air* with blades somewhere inside it, so it
 * is dark and it is faint — a bright one reads as a plastic plate stuck on the
 * nose. The finale is the one place it opens up (see `FINALE_DISC_OPACITY`).
 */
export const PROP_DISC_OPACITY = 0.22
export const PROP_DISC_COLOR = '#2a2b33'
export const FINALE_DISC_OPACITY = 0.95

/* ---- control surfaces and undercarriage ---------------------------------- */

/** Radians of deflection per radian the attitude still has to travel. */
export const AILERON_GAIN = 1.5
export const ELEVATOR_GAIN = 1.8
export const RUDDER_GAIN = 0.5
export const SURFACE_MAX = 0.36
/** The small constant corrections a pilot makes even in smooth air. */
export const SURFACE_TRIM = 0.05
export const OMEGA_SURFACE = 9
/** Progress over which the wheels come up after takeoff. */
export const GEAR_UP_FROM = 0.015
export const GEAR_UP_TO = 0.07
export const OMEGA_GEAR = 2.2
/** How far the nose leg is drawn up into the cowling, model units. */
export const NOSE_GEAR_STOW = 0.22
export const LANDING_LIGHT_COLOR = '#fff4dc'

/* ---- light on the aircraft ------------------------------------------------ */

export const KEY_DISTANCE = 40
/**
 * Self-shadowing. It costs several frames a second on integrated graphics, so
 * it stays off; the changing daylight does more for the airframe's shape.
 */
export const AIRFRAME_SHADOWS: boolean = false
/** Half-width of the shadow camera: wingspan plus a little, world units. */
export const SHADOW_EXTENT = 7

/* ---- nav lights ---------------------------------------------------------- */

/**
 * Red left, green right, white tail strobe — the standard arrangement, and the
 * cheapest possible cue that the aircraft is a real machine rather than a prop.
 * The glow is in the sprite, not in a post-processing pass.
 */
export const NAV_LIGHT_RED = '#ff2d2d'
export const NAV_LIGHT_GREEN = '#37ff6a'
export const NAV_LIGHT_WHITE = '#ffffff'
/** Sprite diameter as a fraction of the wingspan. */
export const NAV_LIGHT_SIZE = 0.022
/** Brightness of the steady wingtip lights and of the strobe at full flash. */
export const NAV_LIGHT_INTENSITY = 1.06
export const NAV_STROBE_INTENSITY = 1.35
/** Double flash: two pulses this far apart, repeating on this period. */
export const NAV_STROBE_PERIOD = 1.4
export const NAV_STROBE_GAP = 0.13
export const NAV_STROBE_WIDTH = 0.05

/* ---- livery -------------------------------------------------------------- */

/**
 * The paint. Both strings are projected onto the airframe mesh as decals, one
 * per side, so they wrap the fuselage and the fin instead of floating beside
 * them. Navy on the white fin, white on the navy belly.
 */
export const LIVERY_TITLE = 'HARSHIT'
export const LIVERY_REGISTRATION = 'VT-HRS'
export const LIVERY_INK = '#14213f'
/** The name sits on the navy half of the fuselage, so it is painted white. */
export const LIVERY_TITLE_INK = '#f6f3ea'

/**
 * Where the strings sit, as fractions of the airframe's own bounding box —
 * never as model units, so a different aircraft still gets a sensible layout.
 * `Livery.tsx` measures the fuselage and turns these into decal boxes.
 */
export const LIVERY_TITLE_STATION = 0.45 // 0 = wing trailing edge, 1 = fin root
export const LIVERY_TITLE_HEIGHT = 0.34 // fraction of the fuselage's own depth
export const LIVERY_REG_STATION = 0.935 // fraction of the airframe length, from the nose
export const LIVERY_REG_HEIGHT = 0.2

/* ---- giving way ----------------------------------------------------------- */

/** How much further off the aircraft sits while a project is open. */
export const RECEDE_DEPTH = 13
/** Victory roll: the spring that carries it round, rad/s. */
export const OMEGA_VICTORY = 4.2
