import { LOADER_STYLE, LOADER_STYLES } from './style'

/** Development only: change between the openings, or play this one again. */
export default function LoaderSwitch() {
  const names = { sign: '1 Sign, then take off', trail: '2 Plane writes it', particles: '3 Particles' }
  return (
    <nav className="loader-switch" aria-label="Loading page options">
      {LOADER_STYLES.map((s) => (
        <a key={s} href={`?loader=${s}`} aria-current={s === LOADER_STYLE ? 'true' : undefined}>
          {names[s]}
        </a>
      ))}
      <a href={`?loader=${LOADER_STYLE}`}>Replay</a>
    </nav>
  )
}
