import { useEffect, type RefObject } from 'react'
import { SECTION_IDS, type SectionId } from '../flight/profile'
import { getTrack, isReducedMotion, subscribeFrame } from '../flight/store'

/**
 * What joins one section to the next. The aircraft flies toward the viewer, so
 * the world falls away behind it: a section that has been read recedes into the
 * sky while the next one climbs into place, nearest parts first.
 *
 * Everything is a function of the scroll position, so it runs backwards by
 * itself. Only what is *inside* `.section__inner` moves: that box is what the
 * aircraft steers around (`flight/layout.ts`), and both movements pull away
 * from the gap it crosses through, never into it.
 */

/** Lines of the viewport, 0 = top, between which each movement happens. */
const ENTER = { from: 1.02, to: 0.62 }
const ROW_ENTER = { from: 1.02, to: 0.76 }
const LEAVE = { from: 0.44, to: 0.06 }

/** How far below its place each part starts, as a fraction of the viewport. */
const RISE = [0.05, 0.1, 0.15]
const ROW_RISE = 0.09
/** How much smaller a section is by the time it has gone. */
const RECEDE = 0.2

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth = (t: number) => t * t * (3 - 2 * t)
const between = (line: { from: number; to: number }, v: number) =>
  smooth(clamp01((line.from - v) / (line.from - line.to)))

export function useSectionFlow(ref: RefObject<HTMLElement>, id: SectionId) {
  useEffect(() => {
    const flow = ref.current
    if (!flow) return
    const index = SECTION_IDS.indexOf(id)
    const parts = [...flow.children] as HTMLElement[]
    const rows = [...flow.querySelectorAll<HTMLElement>('[data-flow]')]
    const shifts = rows.map(() => 0)
    let last = ''

    return subscribeFrame(() => {
      const layout = getTrack()?.layout
      if (!layout || isReducedMotion()) return
      const vh = window.innerHeight
      const text = layout.sections[index].text
      const top = (text.top - window.scrollY) / vh
      const bottom = (text.bottom - window.scrollY) / vh
      // out of sight, and already told so
      const key = top > 1.1 ? 'below' : bottom < -0.1 ? 'above' : `${top.toFixed(4)} ${bottom.toFixed(4)}`
      if (key === last && (key === 'below' || key === 'above' || rows.length === 0)) return
      last = key

      const tops = rows.map((row, i) => (row.getBoundingClientRect().top - shifts[i]) / vh)

      // the Intro is where the page begins: it has nowhere to arrive from
      const enter = index === 0 ? 1 : between(ENTER, top)
      const leave = between(LEAVE, bottom)
      const scale = 1 - RECEDE * leave
      // shrinks toward the top edge of the screen, however tall the section is
      const pull = -top * vh * (1 - scale)
      flow.style.transform = `translate3d(0, ${(pull).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
      flow.style.opacity = (1 - leave).toFixed(3)

      parts.forEach((part, i) => {
        const rise = RISE[Math.min(i, RISE.length - 1)] * vh * (1 - enter)
        part.style.translate = `0 ${rise.toFixed(2)}px`
      })
      rows.forEach((row, i) => {
        const arrived = between(ROW_ENTER, tops[i])
        shifts[i] = ROW_RISE * vh * (1 - arrived)
        row.style.translate = `0 ${shifts[i].toFixed(2)}px`
        row.style.opacity = arrived.toFixed(3)
      })
    })
  }, [ref, id])
}
