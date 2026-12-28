import { about, learnings } from '../content/about'
import { Section } from './Section'

/** LEARNINGS and ABOUT: a headline and a lead, then a few words or a short letter. */

export function Learnings() {
  return (
    <Section id="experiments" heading={learnings.heading} lead={learnings.lead}>
      <ul className="tags">
        {learnings.items.map((item) => (
          <li key={item} data-flow>{item}</li>
        ))}
      </ul>
    </Section>
  )
}

export function About() {
  return (
    <Section id="about" heading={about.heading} lead={about.lead}>
      <p className="letter__name" data-flow>{about.greeting}</p>
      {about.body.map((text) => (
        <p key={text} className="section__body letter__part" data-flow>{text}</p>
      ))}
      <p className="letter__name" data-flow>{about.signature}</p>
    </Section>
  )
}
