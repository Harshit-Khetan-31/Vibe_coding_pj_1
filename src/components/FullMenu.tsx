import { useEffect, useRef, useState } from 'react'
import { SKY_GRADIENTS } from '../flight/skies'
import { goToSection } from '../flight/travel'
import { getLenis } from '../hooks/useLenis'
import { sections } from '../content/sections'
import { Mark } from './Mark'
import './FullMenu.css'

/**
 * Every section by name, at full size, each over its own sky. A native dialog,
 * so the focus trap and Escape are the browser's.
 */
export function FullMenu({ active }: { active: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [shown, setShown] = useState(active)

  const open = () => {
    setShown(active)
    getLenis()?.stop()
    dialog.current?.showModal()
  }
  const close = () => {
    dialog.current?.close()
    getLenis()?.start()
  }
  useEffect(() => () => getLenis()?.start(), [])

  return (
    <>
      <button type="button" className="menu-button" onClick={open}>
        Menu
        <span className="menu-button__bars" aria-hidden="true" />
      </button>
      <dialog ref={dialog} className="fullmenu" aria-label="Menu" onClose={() => getLenis()?.start()}>
        {sections.map((s) => (
          <div
            key={s.id}
            className="fullmenu__sky"
            style={{ backgroundImage: SKY_GRADIENTS[s.id], opacity: s.id === shown ? 1 : 0 }}
          />
        ))}
        <Mark className="fullmenu__logo" />
        <button type="button" className="menu-button fullmenu__close" onClick={close}>
          Close
        </button>
        <ul>
          {sections.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                data-on={s.id === shown}
                onPointerEnter={() => setShown(s.id)}
                onFocus={() => setShown(s.id)}
                onClick={(e) => {
                  close()
                  goToSection(e, s.id)
                }}
              >
                {s.label}
                <span className="fullmenu__time">{s.sky}</span>
              </a>
            </li>
          ))}
        </ul>
      </dialog>
    </>
  )
}
