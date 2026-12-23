import { useId } from 'react'

/**
 * The logo: an H with a ring around it. The ring is heavy where it is near and
 * fine where it is far, and everything it crosses is cut back, so the mark needs
 * no background colour of its own.
 *
 * `public/favicon.svg` is the same drawing with its colours written in.
 */

const TILT = 'rotate(-24 32 32)'
const RING =
  'M1.5 32a30.5 11.5 0 0 0 61 0a30.5 11.5 0 0 0-61 0ZM4 30.8a28 8.3 0 0 1 56 0a28 8.3 0 0 1-56 0Z'
const EVERYWHERE = 'M-20-20H84V84H-20Z'
const AREA = { maskUnits: 'userSpaceOnUse', x: -20, y: -20, width: 104, height: 104 } as const

export function Mark({ className }: { className?: string }) {
  // two marks on a page must not share their masks: a hidden one would take
  // the visible one's with it
  const id = useId().replace(/:/g, '')
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <mask id={`${id}h`} {...AREA}>
          <path d={EVERYWHERE} fill="#fff" />
          <path d="M2.7 31.5a29.3 9.4 0 0 0 58.6 0" transform={TILT} fill="none" stroke="#000" strokeWidth="8.6" />
          <circle cx="58.5" cy="27.2" r="7.8" transform={TILT} />
        </mask>
        <mask id={`${id}r`} {...AREA}>
          <path d={EVERYWHERE} fill="#fff" />
          <circle cx="58.5" cy="27.2" r="8.2" transform={TILT} />
        </mask>
      </defs>
      <g mask={`url(#${id}r)`}>
        <path d={RING} transform={TILT} fill="var(--glow)" fillRule="evenodd" />
      </g>
      <path d="M14 7h12.500v18h11V7H50v50H37.500V37h-11v20H14Z" fill="currentColor" mask={`url(#${id}h)`} />
      <circle cx="58.5" cy="27.2" r="5.8" transform={TILT} fill="var(--glow)" />
    </svg>
  )
}
