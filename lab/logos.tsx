/* eslint-disable react-refresh/only-export-components */
import { createRoot } from 'react-dom/client'
import { menu } from '../src/content/sections'
import { SKY_GRADIENTS } from '../src/flight/skies'
import { EXPLORER_MARKS, MARKS, type MarkOption } from './marks'
import '../src/styles/global.css'
import '../src/components/Header.css'
import './logos.css'

/** Development only: Vite builds index.html alone, so none of this ships. */

function Art({ mark, className, size, pad = 0 }: { mark: MarkOption; className?: string; size?: number; pad?: number }) {
  return (
    <svg
      className={className}
      viewBox={`${-pad} ${-pad} ${64 + pad * 2} ${64 + pad * 2}`}
      width={size}
      height={size}
      aria-hidden="true"
    >
      {mark.art}
    </svg>
  )
}

const Bar = ({ mark, small }: { mark: MarkOption; small: boolean }) => (
  <div className="top glass" data-small={small}>
    <span className="mark">
      <Art mark={mark} className="glyph" />
      <span>Harshit</span>
    </span>
    <span className="glass__here">Projects</span>
    <div className="glass__more">
      <nav aria-hidden="true">
        {menu.map((s) => (
          <a key={s.id}>{s.label}</a>
        ))}
      </nav>
      <span className="touch">Get in touch</span>
    </div>
  </div>
)

function Board() {
  return (
    <main>
      <h1 className="lab__title">Ten logos to choose from</h1>
      <p className="lab__intro">
        Each one is shown large on your night and day skies, then in your header at dawn, then at the size of a browser tab.
        The first four are about exploring and learning.
        Tell me a number. You can mix them too, like “1 with the sun from 4”.
      </p>
      {[...EXPLORER_MARKS, ...MARKS].map((m) => (
        <section className="lab__row" key={m.id} id={`logo-${m.id}`}>
          <div>
            <h2>
              <b>{m.id}</b>
              {m.name}
            </h2>
            <p>{m.idea}</p>
            <p>{m.small}</p>
          </div>
          <div className="lab__stage">
            <div className="lab__sky" style={{ backgroundImage: SKY_GRADIENTS.contact }}>
              <Art mark={m} />
            </div>
            <div className="lab__sky lab__sky--day" style={{ backgroundImage: SKY_GRADIENTS.work }}>
              <Art mark={m} />
            </div>
            <div className="lab__bars" style={{ backgroundImage: SKY_GRADIENTS.intro }}>
              <Bar mark={m} small={false} />
              <Bar mark={m} small />
              <div className="lab__sizes">
                <span className="lab__tab">
                  <Art mark={m} pad={8} />
                  Harshit Khetan
                </span>
                <Art mark={m} size={32} pad={8} className="lab__tile" />
                <Art mark={m} size={64} pad={8} className="lab__tile" />
              </div>
            </div>
          </div>
        </section>
      ))}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<Board />)
