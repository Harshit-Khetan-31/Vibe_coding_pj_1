import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { profile } from '../content/profile'
import { menu, sections } from '../content/sections'
import { SKY_ACCENTS, SKY_GRADIENTS } from '../flight/skies'
import type { SectionId } from '../flight/profile'
import { state, subscribeFrame } from '../flight/store'
import { goToContact, goToSection } from '../flight/travel'
import { useGoingDown } from '../hooks/useGoingDown'
import { FullMenu } from './FullMenu'
import { Mark } from './Mark'
import './Header.css'

const name = profile.name.split(' ')[0]

const Glyph = () => (
  <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2c.9 0 1.4 1.3 1.4 3v4.2l8.1 4.7v1.9l-8.1-2.4v4.4l2.3 1.7v1.5L12 20l-3.7 1v-1.5l2.3-1.7v-4.4l-8.1 2.4v-1.9l8.1-4.7V5c0-1.7.5-3 1.4-3Z" />
  </svg>
)

/**
 * The gold rests on the current section and follows the pointer; pointing at a
 * link opens a window onto the sky that section is set in. Scrolling down folds
 * the bar to a tag, and pointing at the tag opens it again.
 */
export function Header({ active }: { active: SectionId }) {
  const down = useGoingDown()
  const [held, setHeld] = useState(false)
  const [pointed, setPointed] = useState<SectionId | null>(null)
  const root = useRef<HTMLElement>(null)
  const list = useRef<HTMLElement>(null)
  const progress = useRef<HTMLSpanElement>(null)
  const lit = pointed ?? active
  const [pill, setPill] = useState({ left: 0, width: 0 })
  const [windowAt, setWindowAt] = useState(0)
  // the window keeps showing the last sky while it closes
  const [view, setView] = useState<SectionId>('work')
  const peek = menu.find((s) => s.id === view) ?? menu[0]

  useLayoutEffect(() => {
    const measure = () => {
      const link = list.current?.querySelector<HTMLElement>(`[data-id="${lit}"]`)
      setPill((p) => (link ? { left: link.offsetLeft, width: link.offsetWidth } : { left: p.left, width: 0 }))
    }
    measure()
    // the web font can arrive after the first measurement
    document.fonts?.ready.then(measure)
  }, [lit])

  useEffect(
    () =>
      subscribeFrame(() => {
        if (progress.current) progress.current.style.transform = `scaleX(${state.progress.toFixed(4)})`
      }),
    [],
  )

  const point = (id: SectionId, link: HTMLElement) => {
    setPointed(id)
    setView(id)
    const box = link.getBoundingClientRect()
    setWindowAt(box.left + box.width / 2 - (root.current?.getBoundingClientRect().left ?? 0))
  }

  return (
    <header
      ref={root}
      className="top glass"
      data-small={down && !held}
      style={{ '--rim': SKY_ACCENTS[active] } as React.CSSProperties}
      onPointerEnter={(e) => e.pointerType !== 'touch' && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect()
        e.currentTarget.style.setProperty('--mx', `${e.clientX - box.left}px`)
      }}
      onFocus={(e) => e.target.matches(':focus-visible') && setHeld(true)}
      onBlur={() => {
        setHeld(false)
        setPointed(null)
      }}
    >
      <span className="glass__light" aria-hidden="true" />
      <span className="glass__progress" ref={progress} aria-hidden="true" />
      <a className="mark" href="#intro" aria-label={`${name}, back to top`} onClick={(e) => goToSection(e, 'intro')}>
        <Mark className="mark__logo" />
        <span>{name}</span>
      </a>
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
              onPointerEnter={(e) => point(s.id, e.currentTarget)}
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && point(s.id, e.currentTarget)}
              onClick={(e) => {
                setPointed(null)
                goToSection(e, s.id)
              }}
            >
              {s.label}
            </a>
          ))}
        </nav>
        <a className="touch" href="#contact" onClick={(e) => goToContact(e)}>
          Get in touch
        </a>
      </div>
      <div
        className="porthole"
        data-on={pointed !== null}
        style={{ '--at': `${windowAt}px` } as React.CSSProperties}
        aria-hidden="true"
      >
        <div className="porthole__pane">
          {menu.map((s) => (
            <div
              key={s.id}
              className="porthole__sky"
              data-sky={s.id}
              style={{ backgroundImage: SKY_GRADIENTS[s.id], opacity: s.id === view ? 1 : 0 }}
            />
          ))}
          <Glyph />
        </div>
        <em>{peek.sky}</em>
        <p className="porthole__line">{peek.peek}</p>
      </div>
      <FullMenu active={active} />
    </header>
  )
}
