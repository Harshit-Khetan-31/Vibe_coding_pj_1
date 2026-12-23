import { useLayoutEffect, useRef, useState } from 'react'
import { profile } from '../../content/profile'
import { goToSection } from '../../flight/travel'
import { FullMenu } from './FullMenu'
import { ContactButton, Mark, PlaneGlyph, menu, sections, useGoingDown } from './shared'

const name = profile.name.split(' ')[0]

/** A. A floating bar. The gold rests on the current section and follows the pointer. */
export function GlassHeader({ active }: { active: string }) {
  const down = useGoingDown()
  const [held, setHeld] = useState(false)
  const [pointed, setPointed] = useState<string | null>(null)
  const list = useRef<HTMLElement>(null)
  const lit = pointed ?? active
  const [pill, setPill] = useState({ left: 0, width: 0 })

  useLayoutEffect(() => {
    const measure = () => {
      const link = list.current?.querySelector<HTMLElement>(`[data-id="${lit}"]`)
      setPill((p) => (link ? { left: link.offsetLeft, width: link.offsetWidth } : { left: p.left, width: 0 }))
    }
    measure()
    // the web font can arrive after the first measurement
    document.fonts?.ready.then(measure)
  }, [lit])

  const small = down && !held
  return (
    <header
      className="top glass"
      data-small={small}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <Mark>
        <PlaneGlyph />
        <span className="glass__name">{name}</span>
      </Mark>
      <span className="glass__here" aria-hidden="true">
        {sections.find((s) => s.id === active)?.label}
      </span>
      <div className="glass__more">
        <nav ref={list} aria-label="Sections" onPointerLeave={() => setPointed(null)}>
          <span
            className="glass__pill"
            data-on={pill.width > 0}
            style={{ transform: `translateX(${pill.left}px)`, width: pill.width }}
          />
          {menu.map((s) => (
            <a
              key={s.id}
              data-id={s.id}
              data-lit={s.id === lit}
              href={`#${s.id}`}
              aria-current={s.id === active ? 'true' : undefined}
              onPointerEnter={() => setPointed(s.id)}
              onClick={(e) => goToSection(e, s.id)}
            >
              {s.label}
            </a>
          ))}
        </nav>
        <ContactButton />
      </div>
      <FullMenu active={active} />
    </header>
  )
}

/** B. No bar at all: a signature on the left, plain links that roll into gold. */
export function OpenHeader({ active }: { active: string }) {
  const down = useGoingDown()
  return (
    <header className="top open" data-away={down}>
      <Mark>{name}</Mark>
      <nav aria-label="Sections">
        {menu.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            aria-label={s.label}
            aria-current={s.id === active ? 'true' : undefined}
            onClick={(e) => goToSection(e, s.id)}
          >
            {[...s.label].map((c, i) => (
              <span key={i} className="roll" data-c={c} style={{ '--i': i } as React.CSSProperties} aria-hidden="true">
                <span>{c}</span>
              </span>
            ))}
          </a>
        ))}
      </nav>
      <ContactButton />
      <FullMenu active={active} />
    </header>
  )
}

/** C. Only a name and a button; the menu is the whole screen. */
export function MenuHeader({ active }: { active: string }) {
  return (
    <header className="top bare">
      <Mark>
        <PlaneGlyph />
        <span>{name}</span>
      </Mark>
      <FullMenu active={active} />
    </header>
  )
}
