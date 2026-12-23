import type { SectionId } from '../flight/profile'
import { profile } from './profile'

export type SectionInfo = { id: SectionId; label: string; sky: string; peek?: string }

export const sections = profile.sections as SectionInfo[]
export const sectionIds = sections.map((s) => s.id)
/** What the header lists: the name goes to INTRO and the button to CONTACT. */
export const menu = sections.filter((s) => s.id !== 'intro' && s.id !== 'contact')
