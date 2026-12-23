import type { MouseEvent } from 'react'
import { SECTION_IDS, type SectionId } from './profile'
import { getTrack, isReducedMotion, revealSection, state } from './store'
import { getLenis } from '../hooks/useLenis'

/** Flying to a section from a menu, rather than cutting to it. */

/** Long enough to read as travel, not a cut. */
const SECONDS = 1.4
/** Leaves and arrives slowly, at speed in the middle. */
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
/** Where CONTACT's headline comes to rest, as a fraction of the viewport. */
const CONTACT_HEADLINE_TOP = 0.15

const isPlainClick = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)

/**
 * How far past the top of CONTACT to land. `offsetTop` rather than a rect,
 * because a rect would fold in the reveal's transform, and the chain is walked
 * because the headline's offset parent is not the section.
 */
function contactOffset(section: HTMLElement): number {
  let node = section.querySelector<HTMLElement>('.contact__heading')
  if (!node) return 0
  let top = 0
  while (node && node !== section) {
    top += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  return top - window.innerHeight * CONTACT_HEADLINE_TOP
}

function travel(section: HTMLElement, offset: number, onArrive?: () => void) {
  const lenis = getLenis()
  if (isReducedMotion() || !lenis) {
    window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY + offset, behavior: 'auto' })
    onArrive?.()
    return
  }
  lenis.start()
  lenis.scrollTo(section, { offset, duration: SECONDS, easing: easeInOut, onComplete: onArrive })
}

/**
 * "Get in touch" arrives somewhere specific: the end of the flight, headline
 * high in the frame, its reveal force-completed (Contact.tsx listens for the
 * event) and focus on the headline so the keyboard ends up where the eye does.
 */
export function goToContact(event: MouseEvent, onLeave?: () => void) {
  if (!isPlainClick(event)) return
  const section = document.getElementById('contact')
  if (!section) return
  event.preventDefault()
  revealSection(SECTION_IDS.indexOf('contact'))
  window.dispatchEvent(new Event('contact:jump'))
  onLeave?.()
  travel(section, contactOffset(section), () => {
    onLeave?.()
    document.querySelector<HTMLElement>('#contact .contact__heading')?.focus({ preventScroll: true })
  })
}

export function goToSection(event: MouseEvent, id: SectionId) {
  if (id === 'contact') return goToContact(event)
  if (!isPlainClick(event)) return
  const section = document.getElementById(id)
  if (!section) return
  event.preventDefault()
  // a menu click passes the aircraft, so the section must not wait for it
  revealSection(SECTION_IDS.indexOf(id))
  history.replaceState(null, '', `${window.location.search}#${id}`)
  travel(section, 0)
}

/* ---- the page as a route -------------------------------------------------- */

/** Scroll position of each stop. The last is the end of the page, where the flight ends. */
function stops(): number[] {
  const layout = getTrack()?.layout
  if (!layout) return [0, 1]
  const last = layout.sections.length - 1
  return layout.sections.map((s, i) => (i === last ? layout.limit : Math.min(s.top, layout.limit)))
}

/** How far along the route the page is, 0-1, with the stops evenly spaced. */
export function routeAt(): number {
  const at = stops()
  const y = state.progress * at[at.length - 1]
  for (let i = 1; i < at.length; i++) {
    if (y <= at[i]) return (i - 1 + (y - at[i - 1]) / Math.max(1, at[i] - at[i - 1])) / (at.length - 1)
  }
  return 1
}

/** The other way round: put the page at a point on the route. */
export function flyTo(t: number) {
  const at = stops()
  const u = Math.min(1, Math.max(0, t)) * (at.length - 1)
  const i = Math.min(at.length - 2, Math.floor(u))
  const y = at[i] + (at[i + 1] - at[i]) * (u - i)
  const lenis = getLenis()
  if (lenis) lenis.scrollTo(y, { immediate: true })
  else window.scrollTo({ top: y, behavior: 'auto' })
}
