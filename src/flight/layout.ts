import { SECTION_IDS, type SectionId } from './profile'

/**
 * The bridge between the DOM and the flight.
 *
 * Since Phase 2A there is no drawn route, so this no longer measures lanes or
 * corridors — only where each section and its text actually sit in the document,
 * which is what turns a scroll position into a phase, and what the aircraft
 * steers around.
 */

/** A section, and the block of text inside it. All document px. */
export type SectionBox = {
  id: SectionId
  top: number
  height: number
  text: { left: number; right: number; top: number; bottom: number }
}

export type Layout = {
  width: number
  viewport: number
  docHeight: number
  /** the scrollable range, px — the denominator of `progress` */
  limit: number
  sections: SectionBox[]
  signature: string
}

/** Equal division fallback for the first paint, before the sections exist. */
function fallbackSections(docHeight: number, width: number): SectionBox[] {
  const h = docHeight / SECTION_IDS.length
  return SECTION_IDS.map((id, i) => ({
    id,
    top: i * h,
    height: h,
    text: { left: width * 0.1, right: width * 0.6, top: (i + 0.2) * h, bottom: (i + 0.8) * h },
  }))
}

export function measureLayout(): Layout {
  const root = document.documentElement
  const width = root.clientWidth
  const viewport = window.innerHeight
  const scrollY = window.scrollY

  const boxes: SectionBox[] = []
  for (const id of SECTION_IDS) {
    const el = document.getElementById(id)
    if (!el) break
    const rect = el.getBoundingClientRect()
    const inner = el.querySelector('.section__inner') ?? el
    const text = inner.getBoundingClientRect()
    boxes.push({
      id,
      top: rect.top + scrollY,
      height: rect.height,
      text: {
        left: text.left,
        // a long headline can run past its column
        right: Math.max(text.right, text.left + inner.scrollWidth),
        top: text.top + scrollY,
        bottom: text.bottom + scrollY,
      },
    })
  }

  const complete = boxes.length === SECTION_IDS.length
  const last = complete ? boxes[boxes.length - 1] : null
  const docHeight = Math.max(last ? last.top + last.height : root.scrollHeight, viewport)
  const sections = complete ? boxes : fallbackSections(docHeight, width)

  return {
    width,
    viewport,
    docHeight,
    limit: Math.max(1, docHeight - viewport),
    sections,
    signature: [
      Math.round(width),
      Math.round(viewport),
      Math.round(docHeight),
      sections.map((s) => [s.top, s.height, s.text.left, s.text.right, s.text.top, s.text.bottom].map(Math.round).join(':')).join(','),
    ].join('|'),
  }
}

/** Anchor → document y. */
export function anchorY(layout: Layout, s: number, u: number): number {
  const box = layout.sections[Math.max(0, Math.min(layout.sections.length - 1, s))]
  return box.top + u * box.height
}

/**
 * Anchor → scroll progress, 0–1.
 *
 * An anchor is "reached" when it crosses the middle of the viewport, which is
 * the same rule `useActiveSection` uses — so the HUD and the DOM can never
 * disagree about which section you are in.
 */
export function anchorProgress(layout: Layout, s: number, u: number): number {
  const y = anchorY(layout, s, u) - layout.viewport / 2
  return Math.min(1, Math.max(0, y / layout.limit))
}
