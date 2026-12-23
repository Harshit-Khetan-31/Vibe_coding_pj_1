import { profile } from '../content/profile'
import { contact } from '../content/contact'
import { revealSection } from '../flight/store'
import { Section } from './Section'
import './Intro.css'

export function Intro() {
  return (
    <Section
      id="intro"
      level="h1"
      eyebrow={profile.greeting}
      heading={profile.displayName}
      lead={profile.statement}
    >
      <div className="intro__actions">
        <a className="button button--solid" href="#work" onClick={() => revealSection(1)}>
          See projects
        </a>
        <a className="button" href={`mailto:${contact.email}`}>
          Email me
        </a>
      </div>
    </Section>
  )
}
