import { useRef, type CSSProperties, type ReactNode } from 'react'
import { SECTION_IDS, TEXT_SIDE, type SectionId } from '../flight/profile'
import { useSectionReveal } from '../hooks/useSectionReveal'
import { useSectionFlow } from '../hooks/useSectionFlow'
import { Headline } from '../components/Headline'
import './Section.css'

/**
 * The shape every section shares: which side its column sits on, and arriving
 * when the aircraft passes rather than when an observer happens to fire.
 *
 * `data-side` comes from the flight profile, so the text and the aircraft are
 * on opposite sides by construction.
 */
export function Section({
  id,
  heading,
  lead,
  level = 'h2',
  eyebrow,
  children,
}: {
  id: SectionId
  heading: string
  lead?: string
  level?: 'h1' | 'h2'
  eyebrow?: string
  children?: ReactNode
}) {
  const revealed = useSectionReveal(SECTION_IDS.indexOf(id))
  const flow = useRef<HTMLDivElement>(null)
  useSectionFlow(flow, id)
  return (
    <section
      id={id}
      className={`section section--${id}`}
      data-side={TEXT_SIDE[id]}
      data-revealed={revealed ? 'true' : 'false'}
      aria-label={heading}
    >
      <div className="section__inner">
        <div ref={flow} className="section__flow">
          {eyebrow && <p className="section__eyebrow rise">{eyebrow}</p>}
          <Headline as={level}>{heading}</Headline>
          {lead && <p className="section__lead rise">{lead}</p>}
          {children && (
            <div className="section__content rise" style={{ '--delay': '180ms' } as CSSProperties}>
              {children}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
