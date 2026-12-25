import { getLenis } from '../hooks/useLenis'
import { measureLayout } from './layout'
import { isReducedMotion, setScroll, setTrack } from './store'
import { buildTrack } from './track'

/**
 * Keeping a project row where the reader is looking while the page changes
 * height around it. Opening one closes another, and grows a section whose
 * content is centred: left alone, both carry the row off the screen.
 */

/** Outlasts the panel's own 0.65s (Work.css). */
const HOLD_MS = 800
const GLIDE_MS = 650
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** Where a row belongs in the document. Not a rect: that would fold in useSectionFlow's transform. */
function restTop(row: HTMLElement): number {
  let top = 0
  for (let node: HTMLElement | null = row; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop
  return top
}

const landingTop = (row: HTMLElement) => parseFloat(getComputedStyle(row).scrollMarginTop)

function scrollTo(y: number) {
  const lenis = getLenis()
  if (lenis) lenis.scrollTo(y, { immediate: true })
  else window.scrollTo({ top: y, behavior: 'instant' })
}

let release = () => {}

/** Holds `row` at `from` px down the screen, easing it to `to`, until the reader takes over. */
function hold(row: HTMLElement, from: number, to: number) {
  release()
  const start = performance.now()
  let frame = 0
  const step = () => {
    const ms = performance.now() - start
    const wanted = from + (to - from) * easeInOut(Math.min(1, ms / GLIDE_MS))
    const y = restTop(row) - wanted
    if (Math.abs(y - window.scrollY) >= 1) scrollTo(y)
    if (ms < HOLD_MS) frame = requestAnimationFrame(step)
    else release()
  }
  const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown']
  const stop = () => release()
  release = () => {
    cancelAnimationFrame(frame)
    inputs.forEach((name) => window.removeEventListener(name, stop))
    release = () => {}
  }
  inputs.forEach((name) => window.addEventListener(name, stop, { passive: true }))
  step()
}

/** A direct link: arrive at the row, and stay on it while its panel opens. */
export function landOn(slug: string) {
  const row = document.getElementById(slug)
  if (row) hold(row, landingTop(row), landingTop(row))
}

/**
 * Call before the open row changes; run what it returns once the DOM has. An
 * open panel above the new row closes at once, out of sight, and the page
 * is moved by the same amount in the same frame.
 */
export function prepareSwap(slug: string, closing: string | null): () => void {
  const row = document.getElementById(slug)
  if (!row) return () => {}
  const from = restTop(row) - window.scrollY
  const old = closing ? document.getElementById(closing) : null
  const panel = old && restTop(old) < restTop(row) ? old.querySelector<HTMLElement>('.project__panel') : null
  if (panel) panel.style.transition = 'none'

  return () => {
    if (panel) {
      scrollTo(restTop(row) - from)
      // the same place is now a different fraction of a shorter page
      getLenis()?.resize()
      const layout = measureLayout()
      setScroll(window.scrollY, layout.limit)
      setTrack(buildTrack(layout))
      panel.style.transition = ''
    }
    // bring it up far enough to see what opens; never pull the page back down
    hold(row, from, isReducedMotion() ? from : Math.min(from, landingTop(row)))
  }
}
