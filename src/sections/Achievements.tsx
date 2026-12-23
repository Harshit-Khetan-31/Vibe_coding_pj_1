import { achievements } from '../content/achievements'
import { victoryRoll } from '../flight/store'
import { Section } from './Section'
import './Achievements.css'

/**
 * Results first and large, taking part second and small. Pointing at a result
 * makes the aircraft roll, and the button does the same for a keyboard or a
 * phone.
 */
export function Achievements() {
  return (
    <Section id="achievements" heading={achievements.heading} lead={achievements.lead}>
      <ul className="results">
        {achievements.results.map((r) => (
          <li key={r.event} className="result" data-flow onPointerEnter={victoryRoll}>
            <span className="result__place">
              {r.place.slice(0, -2)}
              <sup>{r.place.slice(-2)}</sup>
              <span className="sr-only"> place</span>
            </span>
            <span className="result__event">{r.event}</span>
            {r.detail && <span className="result__detail">{r.detail}</span>}
          </li>
        ))}
      </ul>
      <h3 className="took__heading" data-flow>{achievements.tookPartHeading}</h3>
      <ul className="took">
        {achievements.tookPart.map((t) => (
          <li key={t.event} data-flow>
            <strong>{t.event}</strong>
            <span>{t.detail}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="button achievements__roll" onClick={victoryRoll}>
        {achievements.roll}
      </button>
    </Section>
  )
}
