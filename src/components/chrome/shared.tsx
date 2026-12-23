import { useEffect, useState, type ReactNode } from 'react'
import { profile } from '../../content/profile'
import type { SectionId } from '../../flight/profile'
import { goToContact, goToSection } from '../../flight/travel'
import { state, subscribeFrame } from '../../flight/store'

export const sections = profile.sections as { id: SectionId; label: string; sky: string }[]
export const sectionIds = sections.map((s) => s.id)
/** What a header lists: the name goes to INTRO and the button to CONTACT. */
export const menu = sections.filter((s) => s.id !== 'intro' && s.id !== 'contact')

export function Mark({ children }: { children?: ReactNode }) {
  return (
    <a className="mark" href="#intro" aria-label="Harshit, back to top" onClick={(e) => goToSection(e, 'intro')}>
      {children}
    </a>
  )
}

export function PlaneGlyph() {
  return (
    <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2c.9 0 1.4 1.3 1.4 3v4.2l8.1 4.7v1.9l-8.1-2.4v4.4l2.3 1.7v1.5L12 20l-3.7 1v-1.5l2.3-1.7v-4.4l-8.1 2.4v-1.9l8.1-4.7V5c0-1.7.5-3 1.4-3Z" />
    </svg>
  )
}

export function ContactButton() {
  return (
    <a className="touch" href="#contact" onClick={(e) => goToContact(e)}>
      Get in touch
    </a>
  )
}

/** True once the page is travelling down, false again on the way up or near the top. */
export function useGoingDown(): boolean {
  const [down, setDown] = useState(false)
  useEffect(() => {
    let anchor = window.scrollY
    let last = anchor
    let current = false
    return subscribeFrame(() => {
      const y = window.scrollY
      if (y !== last && y > last !== last > anchor) anchor = last
      last = y
      const next = y < 80 ? false : y - anchor > 24 ? true : anchor - y > 12 ? false : current
      if (next === current) return
      current = next
      setDown(next)
    })
  }, [])
  return down && !state.loader.active
}
