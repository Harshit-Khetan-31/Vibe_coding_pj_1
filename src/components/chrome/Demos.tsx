import { useState, type ComponentType } from 'react'
import { useActiveSection } from '../../hooks/useActiveSection'
import { Header } from '../Header'
import { Nav } from '../Nav'
import { Hud } from '../hud/Hud'
import { GlassHeader, MenuHeader, OpenHeader } from './Headers'
import { Route, SunDial } from './Sides'
import { sectionIds } from './shared'
import './Chrome.css'

/**
 * TEMPORARY. Every header and sidebar option on the real page, with a switch to
 * compare them. Never built for production (see App.tsx); goes once one of each
 * is chosen.
 */

type Part = ComponentType<{ active: string }>
const OldSide = () => (
  <>
    <Hud />
    <Nav />
  </>
)

const HEADERS: Record<string, [string, Part]> = {
  a: ['Glass bar', GlassHeader],
  b: ['Open', OpenHeader],
  c: ['Full menu', MenuHeader],
  old: ['Current', Header],
}
const SIDES: Record<string, [string, Part]> = {
  '1': ['Route', Route],
  '2': ['Sun dial', SunDial],
  '3': ['None', () => null],
  old: ['Current', OldSide],
}

const start = (key: string, options: Record<string, unknown>, fallback: string) => {
  const value = new URLSearchParams(window.location.search).get(key)
  return value && value in options ? value : fallback
}

export default function Demos() {
  const active = useActiveSection(sectionIds)
  const [header, setHeader] = useState(() => start('header', HEADERS, 'a'))
  const [side, setSide] = useState(() => start('side', SIDES, '1'))
  const Top = HEADERS[header][1]
  const Side = SIDES[side][1]

  const pick = (key: 'header' | 'side', value: string) => {
    if (key === 'header') setHeader(value)
    else setSide(value)
    const params = new URLSearchParams({ header, side, [key]: value })
    history.replaceState(null, '', `?${params}${window.location.hash}`)
  }

  return (
    <>
      <Top active={active} />
      <Side active={active} />
      <div className="switcher">
        <Group label="Header" options={HEADERS} value={header} onPick={(v) => pick('header', v)} />
        <Group label="Sidebar" options={SIDES} value={side} onPick={(v) => pick('side', v)} />
      </div>
    </>
  )
}

function Group({
  label,
  options,
  value,
  onPick,
}: {
  label: string
  options: Record<string, [string, Part]>
  value: string
  onPick: (value: string) => void
}) {
  return (
    <div role="group" aria-label={label}>
      <span>{label}</span>
      {Object.entries(options).map(([id, [text]]) => (
        <button key={id} type="button" aria-pressed={id === value} onClick={() => onPick(id)}>
          {text}
        </button>
      ))}
    </div>
  )
}
