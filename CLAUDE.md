# CLAUDE.md — Harshit / Portfolio

Personal portfolio for Harshit: a college student with an engineering background who works across technology, robotics, film/content and experiments.

Core idea: *"I am still figuring out what I want to build — so I keep building things."* The site reveals who Harshit is through interaction, not explanation.

Tone: intelligent, creative, slightly mysterious, technically curious. Not corporate, not a résumé.

## References = inspiration only
Orage Studio (console/HUD details, windowed media), Active Theory (WebGL work gallery), Alche (smooth scroll, shader transitions, spatial feel). Borrow techniques and the level of craft. Never copy their layouts, logos, copy, fonts or signature compositions. If a component looks like it came straight from one of them, change it.

## Concept: a 2D editorial site over one continuous flight
Not a 3D website with some text on it. Editorial typography carries the content; one persistent world behind it changes state as you scroll. That world is a flight: the page is a single flight profile, and the **aircraft** is the persistent object — it replaces the abstract "artifact" this spec originally described.

```
INTRO         dawn      climb, gear still down
PROJECTS      day       cruise over fields; opening a project sends the aircraft further off
ACHIEVEMENTS  afternoon pointing at a result makes it roll
LEARNINGS     storm     rain, turbulence, soft lightning
ABOUT         sunset    calm and sparse
CONTACT       night     through the camera, then the lit runway: a deliberate ending
```
Since Phase 2A the flight is real 3D and the route is invisible: no drawn path, no waypoint markers. The aircraft is a glTF model flying through one full day. Its path is **steered around the text**: in every section it holds the empty side of the screen with a slow drift, and it changes sides only through the gap between two blocks of text, riding that gap up the screen. Facing follows travel: scrolling down it flies **toward** the viewer (three-quarter front, propeller turning), scrolling up it flies **away** (tail toward you). A sustained reversal turns it through 180° in a little over a second. Bank and heading come from the curve of the path, so it turns through a crossing like a real aircraft and is level at rest. Scroll progress drives altitude, so every HUD number is a function of it and never arbitrary.

## Sections (in order)
`01 INTRO` · `02 PROJECTS` (id `work`) · `03 ACHIEVEMENTS` · `04 LEARNINGS` (id `experiments`) · `05 ABOUT` · `06 CONTACT`. One page; no detail routes.
- PROJECTS: rows that expand in place, each with a hash address and a lazy working demo (`src/components/demos`). No cards. Each opens on an aircraft window (`CabinWindow.tsx`): the shade lifts and its real screens pass underneath, one tall image per project in `public/media/projects`. Never a gallery; the live link does the rest. `flight/hold.ts` keeps the opened row in place while the page changes height.
- ACHIEVEMENTS: results large, participation small.
- EXPERIMENTS: small, lightweight interactive pieces (01 particles, 02 physics, 03 type, …). Never a giant WebGL app.
- ABOUT: personal and factual only (engineering, robotics, film, experiments; "some work, some doesn't"). Large type, lots of negative space.
- CONTACT: email, GitHub, LinkedIn, Instagram (optional). Extremely large type, minimal footer.

## Stack (no new packages without a reason in the plan)
- Vite + React 18 + TypeScript (strict), React Router
- Tailwind CSS v4; tokens as CSS variables in `src/styles/tokens.css`
- three + @react-three/fiber + @react-three/drei: ONE shared `<Canvas>` for the whole app
- GSAP + ScrollTrigger; Lenis (synced to ScrollTrigger, off on touch)
- GLSL files in `src/gl/shaders/` (vite-plugin-glsl)
- Deploy: Vercel (static)

## Commands
`npm run dev` · `npm run build` · `npm run preview` · `npm run typecheck` · `npm run lint`

## Publishing
`main` is the live site. Nothing is pushed or merged to it directly: a local `pre-push` hook refuses any commit Harshit has not approved. Content updates go through `/portfolio-update` (draft, test, preview, approval, publish). Other finished work is published with that skill's steps 5 to 7. Never use `--no-verify`.

## Structure
```
src/
  content/          # intro.ts, projects.ts, experiments.ts: ALL copy and data. No hardcoded content in components.
  styles/           # tokens.css, fonts.css, global.css
  components/       # Mark (the logo), Header, Route, FullMenu, Headline, Flap, demos/, loader/
  sections/         # Intro, Work, Experiments, About, Contact
  flight/           # profile.ts (the flight as data), track.ts (progress -> phase/section), store.ts (one rAF loop)
  flight/route.ts   # lanes beside the text, crossings through the gaps, the finale window
  gl/               # World.tsx (lazy canvas + fallback), Scene.tsx (sky/light/fog), Plane.tsx, Propeller.tsx, Sky.tsx, shaders.ts, daycycle.ts
  hooks/            # useLenis, useSectionState, useReducedMotion, useIsTouch
  pages/            # Home.tsx, Project.tsx
public/fonts/       # self-hosted woff2 (see FONTS.md)
public/media/       # webp/avif images, mp4 + webm videos, posters
```

## Design system
- Colors: `--bg #070708`, `--fg #ECEAE4` (off-white), `--dim #7A7873`, `--line rgb(236 234 228 / .1)`, `--title` (headlines), `--glow` (warm highlight), `--accent #4B63FF` ( used rarely: active state, focus, one key word per view at most)
- Type: `Big Shoulders Display` (giant editorial headlines, tight tracking), `Inter Tight` (body), `Instrument Serif` italic (the one line under each headline), `Departure Mono` (loader counter and the hash demo only). Self-host woff2 and preload.
- Layout: asymmetric editorial grid (12 columns, generous margins), large-scale type, deliberate negative space, a subtle film grain overlay, depth from the 3D layer.
- Chrome: the floating `Header` (gold highlight, a window onto each section's sky, folds to a tag on scroll) and `Route` (the page as a flight route; the small aircraft is the scroll position and can be dragged). Both use Inter Tight in normal case; no instrument readouts. `FullMenu` is the phone menu. Menu clicks go through `flight/travel.ts`.
- Motion: restrained. One orchestrated moment per section. Headlines use line-mask reveals; mono labels decode/scramble. Eases `expo.out` (UI) and `power3.inOut` (world transitions). No fade-up on everything, no SaaS cards, no gradient blobs, no emoji icons.

## Rules
- Content only in `src/content/*`. Missing data → typed placeholder marked `// TODO`. Never invent achievements.
- One fixed canvas behind the DOM. World state is driven by the active section (`useSectionState`) and interpolated, never swapped abruptly. DOM media that needs shader effects registers its rect so GL planes follow it.
- The site must feel intentional with the 3D disabled (fallback: a painted gradient per section and a still aircraft glyph — `src/gl/SkyFallback.tsx`).
- Performance: 60fps on a mid laptop, LCP < 2.5s, initial JS < 250KB gz (three.js lazy-loaded), DPR capped at 1.75, pause rendering when the tab is hidden, dispose GL resources on unmount, lazy-load experiments only when in view.
- Mobile/touch: simplified world (fewer particles, cheaper shaders), no cursor effects, native scroll, video posters.
- `prefers-reduced-motion`: no boot sequence, no scroll-driven distortion, world stays static, fades only.
- A11y: semantic landmarks, visible focus (accent outline), full keyboard navigation, alt text from content, contrast ≥ 4.5:1.
- Prefer subtraction over addition. Don't add complexity just to look impressive.

## Working protocol (every "PHASE X" prompt)
1. Inspect: read only the files relevant to the phase; reuse what exists.
2. Plan: at most 8 bullets (goal, files, interaction approach, performance, risks). Then implement immediately; only ask if something is truly ambiguous or risks destroying work.
3. Implement only that phase. Don't touch unrelated sections or rewrite working code.
4. Test: `npm run typecheck && npm run build`, check the dev console, check 375 / 768 / 1440px widths, fix the issues you introduced.
5. Report only: IMPLEMENTED (3–5 bullets), FILES, TESTED, ISSUES (unresolved only).
- Be terse. No tutorials, no restating requirements, no docs or features that weren't asked for.
- Commit at the end of each phase: `feat(phase-X): <summary>`.

## Plan
Build order and architecture live in PLAN.md. Read only the phase you are asked for.
There is **no visible flight path**. The aircraft flies freely in a raymarched sky that
moves through one day: one lazy R3F canvas behind the DOM, palettes in `src/flight/skies.ts`, clouds in a
low-resolution target that steps down on slow machines (`CLOUD_SCALES`).
The world moves, the camera does not. All motion is critically damped springs — never keyframes — so
nothing snaps on a fast flick or a reversed scroll.
`src/flight/store.ts` stays the single source of truth (progress, velocity, phase, section, reveals);
the GL layer reads it and writes the aircraft's attitude and lateral drift back for the HUD and clouds.

The flight (current):
- **Steered around the text.** `layout.ts` measures each section's text block; `src/flight/route.ts` gives
  every section a lane in the empty side beside it. The page is one long glide: each crossing sinks *while* it
  turns, level with the gap between two blocks halfway over, and floats back up a little less in between. Never
  make it wait for the gap and ride it up the screen: that read as fall, turn, float. Pure functions of progress,
  so scrolling up is the same line, climbed.
- **Look-ahead.** The position springs trail a moving target by a fixed time; `LOOK_AHEAD` cancels it.
- **Lean and heading come from the curve.** `route.courseAt` gives the path's direction, bend and climb, so the
  aircraft banks in, crosses nose-first and rolls out the other way at any scroll speed, or parked halfway.
  On a straight it rests three-quarters toward the text.
- **Reversal.** A hysteresis gate (speed threshold + dwell, `stepGate` in `src/gl/spring.ts`) decides
  a reversal is real before the aircraft commits; two springs in a row then carry it round.
- **Phones.** The text is full width, so it flies above short sections and passes behind the long lists.
- **Checking it.** `?debug=path` (development only) draws the text blocks, the aircraft's outline and the
  smallest gap between them. It should stay positive on desktop at ordinary scroll speeds.
- **Section reveal.** Line-mask + fade, triggered by the store when the aircraft passes the section.
  Sticky. Nav clicks reveal instantly (`revealSection`); reduced motion reveals with no transition.
- **Section flow.** `hooks/useSectionFlow.ts` moves what is inside `.section__inner` with the scroll: the
  section being left shrinks and fades upward, the next one rises. Never transform `.section__inner` itself;
  the route measures it.
- **The opening.** `components/loader/Loader.tsx`: while the world loads, stars gather into a likeness of
  Harshit made only of small tiles (`loader/portrait.ts`, plain WebGL so it needs no three.js). **The photo
  itself is never shown and is not on the site**: `public/media/portrait.webp` is a small grey map of where
  the light falls, and tile size follows it. The tiles then land as the runway's lights, the real aircraft
  takes off (`gl/takeoff.ts`, `state.opening`) and comes down from above onto the Intro (`state.entry`).
  Skippable, once per visit (`?loader` replays it in development); under reduced motion the face is simply
  there, then fades.
- **Nothing draws until its shaders are compiled** (`gl/warm.ts`), or the portrait freezes while it forms.
  `gl/WorldBoundary.tsx` keeps the page alive on the painted sky if the model or WebGL fails.
- **Finale.** The last ~15% of the scroll: the aircraft dips under ABOUT's text, curves in, swings a little
  past the centreline and back onto it (`ALIGN`, `OVERSHOOT` in `route.ts`), and flies through the camera with its propeller disc filling the frame, clearing the
  screen for CONTACT. A pure function of progress, so scrolling back up replays it in reverse —
  nose *away* while receding.
- **Text over the sky.** No scrims. Contrast comes from `--text-scrim` text-shadows plus one
  edgeless full-width gradient band per section, overlapping its neighbours so no stripe shows between them.
  Reveal transforms stay `translate3d` in both states, which keeps the type on its own layer with
  grayscale antialiasing. There is no
  postprocessing pass; the sun's glow is in the sky shader.
- **Reduced motion.** The canvas is never mounted; the painted fallback stands in. If it ever
  is, `isReducedMotion()` zeroes the weave and the aircraft holds a calm pose.
