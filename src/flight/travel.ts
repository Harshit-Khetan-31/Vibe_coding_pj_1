import type { MouseEvent } from 'react'
import { SECTION_IDS, type SectionId } from './profile'
import { isReducedMotion, revealSection } from './store'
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
