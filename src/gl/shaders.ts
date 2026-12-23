/** The sky's shaders. Colours are linear until the last line of the composite. */

export const FULLSCREEN = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`

const RAY = /* glsl */ `
  uniform vec2 uTan;
  vec3 ray(vec2 uv) { return normalize(vec3((uv * 2.0 - 1.0) * uTan, -1.0)); }
`

/**
 * The clouds: a slab of air the camera is flying through, marched at low
 * resolution. RGB is cloud light, A is how much of the sky still shows through.
 */
export const CLOUDS = /* glsl */ `
  precision highp float;
  precision highp sampler3D;
  varying vec2 vUv;
  uniform sampler3D uNoise;
  uniform vec3 uOffset;
  uniform vec3 uSun, uLit, uShade, uHaze, uSunColor;
  uniform float uCover, uFlash;
  ${RAY}

  const float LOW = -3.4;
  const float TOP = 1.7;
  const int STEPS = 24;

  float density(vec3 p) {
    float h = (p.y - LOW) / (TOP - LOW);
    // flat-ish bases, and tops that only the strongest cells reach
    float shape = smoothstep(0.0, 0.14, h) * (1.0 - smoothstep(0.22, 1.0, h) * 0.62);
    vec3 q = p + uOffset;
    float n = texture(uNoise, q * vec3(0.047, 0.075, 0.047)).r * 0.62
            + texture(uNoise, q * 0.171 + 0.37).r * 0.26
            + texture(uNoise, q * 0.523 + 0.71).r * 0.12;
    return clamp((n * shape - (0.66 - uCover * 0.42)) * 9.0, 0.0, 1.0) * step(p.y, TOP) * step(LOW, p.y);
  }

  void main() {
    vec3 d = ray(vUv);
    // four start depths in a 2x2 tile: breaks the step banding, and the 1-2-1
    // blur in the composite averages a 2x2 tile out exactly
    vec2 tile = mod(floor(gl_FragCoord.xy), 2.0);
    float jitter = (abs(tile.x - tile.y) * 2.0 + tile.y + 0.5) * 0.25;
    float phase = pow(max(dot(d, uSun), 0.0), 10.0);

    float through = 1.0;
    vec3 light = vec3(0.0);
    float last = 2.4;
    for (int i = 0; i < STEPS; i++) {
      float u = (float(i) + jitter) / float(STEPS);
      float t = 2.4 + 46.0 * u * u;
      float dt = t - last;
      last = t;
      vec3 p = d * t;
      // cloud right in the lens is a grey screen, not a sky
      float rho = density(p) * smoothstep(2.4, 7.0, t);
      if (rho < 0.004) continue;
      float occluded = density(p + uSun * 0.7) + density(p + uSun * 1.7) * 0.7;
      float lit = exp(-occluded * 1.25);
      float h = clamp((p.y - LOW) / (TOP - LOW), 0.0, 1.0);
      vec3 c = mix(uShade, uLit, lit * (0.35 + 0.65 * smoothstep(0.0, 0.6, h)));
      // the bright edge a cloud gets when the sun is behind it
      c += uSunColor * phase * lit * (1.0 - rho) * 0.9;
      c += vec3(0.55, 0.62, 0.8) * uFlash * (0.3 + 0.7 * rho);
      c = mix(c, uHaze, 1.0 - exp(-t * 0.026));
      float a = 1.0 - exp(-rho * dt * 1.5);
      light += c * a * through;
      through *= 1.0 - a;
      if (through < 0.02) break;
    }
    gl_FragColor = vec4(light, through);
  }
`

/** Everything behind the clouds, at full resolution, with the clouds laid over it. */
export const COMPOSITE = /* glsl */ `
  precision highp float;
  precision highp sampler3D;
  varying vec2 vUv;
  uniform sampler2D uClouds;
  uniform sampler3D uNoise;
  uniform vec2 uTexel;
  uniform vec3 uOffset;
  uniform vec3 uSun, uZenith, uHigh, uMid, uHorizon, uHaze, uSunColor, uGroundA, uGroundB;
  uniform float uGlow, uLights, uStars, uTime, uFlash;
  ${RAY}

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  vec3 ground(vec3 d, float below) {
    float t = 7.0 / max(below, 0.01);
    vec2 p = d.xz * t + uOffset.xz * vec2(1.0, 1.0);
    float n = texture(uNoise, vec3(p * 0.011, 0.3)).r;
    float m = texture(uNoise, vec3(p * 0.045, 0.7)).r;
    // fields: a grid whose cells each take their own tone, bent by the noise
    vec2 cell = floor(p * 0.16 + (n - 0.5) * 3.0);
    float tone = hash(cell);
    vec3 c = mix(uGroundA, uGroundB, clamp(tone * 0.75 + (m - 0.5) * 0.7, 0.0, 1.0));
    c *= 0.75 + 0.5 * n;
    // rivers: lines of longitude bent by the noise, but never enough to close a loop
    float river = 1.0 - smoothstep(0.006, 0.014, abs(fract(p.x * 0.011 + (n - 0.5) * 0.62) - 0.5));
    c = mix(c, uHaze, river * 0.75);
    // towns after dark, clustered rather than sprinkled
    vec2 g = p * 1.6;
    float lamp = step(0.93, hash(floor(g))) * smoothstep(0.32, 0.0, length(fract(g) - 0.5));
    c += vec3(1.0, 0.72, 0.38) * lamp * uLights * smoothstep(0.5, 0.62, n) * 2.4
       * smoothstep(16.0, 46.0, t);
    return mix(uHaze, c, exp(-t * 0.0085));
  }

  void main() {
    vec3 d = ray(vUv);
    float up = max(d.y, 0.0);
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.075, up));
    col = mix(col, uHigh, smoothstep(0.05, 0.19, up));
    col = mix(col, uZenith, smoothstep(0.15, 0.38, up));

    // stars, brighter overhead and never through the horizon glow
    vec2 s = d.xy / -d.z * 210.0;
    float star = hash(floor(s));
    float twinkle = 0.75 + 0.25 * sin(uTime * 1.7 + star * 900.0);
    col += step(0.9965, star) * smoothstep(0.42, 0.0, length(fract(s) - 0.5))
         * uStars * twinkle * smoothstep(0.03, 0.2, up) * (0.35 + fract(star * 731.0));

    if (d.y < 0.0) col = mix(uHorizon, ground(d, -d.y), smoothstep(0.0, 0.07, -d.y));

    // the sun's glow is in the air, so it spills below the horizon too; only the
    // disc itself is cut by it
    float c = max(dot(d, uSun), 0.0);
    float glow = pow(c, 900.0) * 1.1 + pow(c, 90.0) * 0.34 + pow(c, 9.0) * 0.2;
    // screened rather than added, or an orange sky plus a gold sun goes lime
    col = mix(col, max(col, uSunColor), min(1.0, glow * uGlow * (d.y < 0.0 ? exp(d.y * 9.0) : 1.0)));
    col = mix(col, vec3(1.0, 0.985, 0.94),
      smoothstep(0.99972, 0.99982, c) * min(1.0, uGlow) * smoothstep(-0.002, 0.002, d.y));

    // a small gaussian: one texel apart, where it cancels the marching noise
    vec4 cloud = vec4(0.0);
    for (int x = -1; x <= 1; x++)
      for (int y = -1; y <= 1; y++) {
        vec2 o = vec2(float(x), float(y));
        cloud += texture2D(uClouds, vUv + uTexel * o) * (0.25 / ((1.0 + abs(o.x)) * (1.0 + abs(o.y))));
      }
    col = col * cloud.a + cloud.rgb;
    col += vec3(0.10, 0.12, 0.17) * uFlash;

    // the corners fall away, and a grain finer than 8 bits hides the banding
    vec2 q = vUv - 0.5;
    col *= 1.0 - dot(q, q) * 0.42;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    gl_FragColor.rgb += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 110.0;
  }
`

export const RAIN = /* glsl */ `
  precision mediump float;
  varying vec2 vUv;
  uniform float uTime, uRain, uAspect, uSlant;

  float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }

  float sheet(vec2 uv, float columns, float speed, float len) {
    uv.x += uv.y * uSlant;
    float x = uv.x * columns;
    float id = floor(x);
    float r = hash(id + columns);
    float y = fract(uv.y * (0.7 + r * 0.5) + uTime * speed * (0.8 + r * 0.4) + r * 7.0);
    float drop = smoothstep(0.0, len, y) * (1.0 - smoothstep(len, len + 0.012, y));
    return drop * smoothstep(0.5, 0.08, abs(fract(x) - 0.5)) * step(0.45, hash(id * 1.7 + 3.0));
  }

  void main() {
    vec2 uv = vec2(vUv.x * uAspect, vUv.y);
    float a = sheet(uv, 120.0, 2.1, 0.13) * 0.30
            + sheet(uv + 0.37, 210.0, 1.7, 0.09) * 0.22
            + sheet(uv + 0.71, 340.0, 1.3, 0.06) * 0.14;
    gl_FragColor = vec4(vec3(0.78, 0.86, 0.95), a * uRain);
  }
`

export const LAMP_VERTEX = /* glsl */ `
  attribute vec3 lamp;
  attribute float size;
  uniform float uScale, uFlow, uSpacing, uNear;
  varying vec3 vLamp;
  varying float vFade;
  void main() {
    vLamp = lamp;
    vec3 p = position;
    p.z += mod(uFlow, uSpacing);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vFade = smoothstep(uNear, uNear * 2.8, -mv.z) * exp(mv.z * 0.0045);
    gl_PointSize = clamp(size * uScale / -mv.z, 1.6, 64.0);
    gl_Position = projectionMatrix * mv;
  }
`

/** The tarmac under the lights: dark, a little worn, with a dashed centre line. */
export const TARMAC_VERTEX = /* glsl */ `
  varying vec2 vAt;
  varying float vDepth;
  void main() {
    vAt = position.xz;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`

export const TARMAC_FRAGMENT = /* glsl */ `
  precision mediump float;
  uniform float uOn, uFlow, uHalf;
  varying vec2 vAt;
  varying float vDepth;
  void main() {
    float across = abs(vAt.x) / uHalf;
    float along = vAt.y - uFlow;
    float edge = 1.0 - smoothstep(0.96, 1.0, across);
    vec3 c = mix(vec3(0.030, 0.034, 0.052), vec3(0.046, 0.050, 0.072), 0.5 + 0.5 * sin(along * 0.9) * sin(along * 0.23));
    // tyre marks either side of the middle
    c *= 1.0 - 0.35 * smoothstep(0.12, 0.0, abs(across - 0.2));
    float dash = step(0.5, fract(along / 6.0)) * (1.0 - smoothstep(0.014, 0.022, across));
    float side = smoothstep(0.012, 0.004, abs(across - 0.9));
    c += vec3(0.42, 0.42, 0.40) * max(dash, side * 0.7);
    gl_FragColor = vec4(c, edge * uOn * exp(-vDepth * 0.012));
  }
`

export const LAMP_FRAGMENT = /* glsl */ `
  precision mediump float;
  uniform float uOn;
  varying vec3 vLamp;
  varying float vFade;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float core = smoothstep(0.34, 0.12, r);
    float halo = pow(max(0.0, 1.0 - r), 2.4) * 0.5;
    gl_FragColor = vec4(mix(vLamp, vec3(1.0), core * 0.6), (core + halo) * vFade * uOn);
  }
`
