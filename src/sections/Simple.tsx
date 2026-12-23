import { about, learnings } from '../content/about'
import { Section } from './Section'

/** LEARNINGS and ABOUT: a headline, a lead and very little else. */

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
      <p className="section__body">{about.body}</p>
    </Section>
  )
}
