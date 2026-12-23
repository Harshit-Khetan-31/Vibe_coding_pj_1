import { AIRCRAFT_CANOPY, AIRCRAFT_OUTLINE, AIRCRAFT_SPINE } from '../flight/aircraft'
import { SECTION_IDS } from '../flight/profile'
import { useActiveSection } from '../hooks/useActiveSection'
import { SKY_GRADIENTS } from '../flight/skies'
import './SkyFallback.css'

const ids = [...SECTION_IDS]

/**
 * The same day, painted: for reduced motion, for no WebGL, and for the moment
 * before the 3D sky has loaded. One still sky per section, cross-fading as you
 * reach it, and a line drawing of the aircraft.
 */
export function SkyFallback() {
  const active = useActiveSection(ids)
  return (
    <div className="skyfall" aria-hidden="true">
      {ids.map((id) => (
        <div
          key={id}
          className="skyfall__sky"
          style={{ backgroundImage: SKY_GRADIENTS[id], opacity: id === active ? 1 : 0 }}
        />
      ))}
      <svg className="skyfall__craft" viewBox="-40 -40 80 80" fill="none">
        <g transform="rotate(-12)">
          <path className="skyfall__outline" d={AIRCRAFT_OUTLINE} />
          <path className="skyfall__spine" d={AIRCRAFT_SPINE} />
          <path className="skyfall__canopy" d={AIRCRAFT_CANOPY} />
        </g>
      </svg>
    </div>
  )
}
