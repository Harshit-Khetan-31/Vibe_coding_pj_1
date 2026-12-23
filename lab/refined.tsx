/* eslint-disable react-refresh/only-export-components */
import type { ReactNode } from 'react'
import type { MarkOption } from './marks'

/** The third round: the orbit and the blocks, drawn with more care. */

const hot = 'var(--hot)'
const TILT = 'rotate(-24 32 32)'

/** Hides what the gap shapes cover, so crossings stay open on any background. */
const Cut = ({ id, children }: { id: string; children: ReactNode }) => (
  <mask id={id} maskUnits="userSpaceOnUse" x="-20" y="-20" width="104" height="104">
    <path d="M-20-20H84V84H-20Z" fill="#fff" />
    {children}
  </mask>
)

/** A ring that is heavy where it is near and fine where it is far. */
const RING =
  'M1.500 32a30.500 11.500 0 0 0 61 0a30.500 11.500 0 0 0-61 0ZM4 30.800a28 8.300 0 0 1 56 0a28 8.300 0 0 1-56 0Z'
const NEAR = 'M2.700 31.500a29.300 9.400 0 0 0 58.600 0'

const block = (x: number, y: number, s: number, r = 1.6) => (
  <rect key={`${x}-${y}`} x={x} y={y} width={s} height={s} rx={r} />
)

export const REFINED_MARKS: MarkOption[] = [
  {
    id: '9A',
    name: 'Orbit, refined',
    idea: 'Your orbit with a heavier H and a ring that is thick in front and thin behind, so it has real depth.',
    small: 'Clear when small.',
    art: (
      <>
        <defs>
          <Cut id="o-a-near">
            <path d={NEAR} transform={TILT} fill="none" stroke="#000" strokeWidth="8.600" />
            <circle cx="58.500" cy="27.200" r="7.800" transform={TILT} fill="#000" />
          </Cut>
          <Cut id="o-a-planet">
            <circle cx="58.500" cy="27.200" r="8.200" transform={TILT} fill="#000" />
          </Cut>
        </defs>
        <g mask="url(#o-a-planet)">
          <path d={RING} transform={TILT} fill={hot} fillRule="evenodd" />
        </g>
        <path d="M14 7h12.500v18h11V7H50v50H37.500V37h-11v20H14Z" fill="currentColor" mask="url(#o-a-near)" />
        <circle cx="58.500" cy="27.200" r="5.800" transform={TILT} fill={hot} />
      </>
    ),
  },
  {
    id: '9B',
    name: 'Orbit is the bar',
    idea: 'The H has no bar of its own. The ring passes in front of one upright and behind the other, and completes the letter.',
    small: 'Clear. The most original of the orbits.',
    art: (
      <>
        <defs>
          <Cut id="o-b-left">
            <path d={NEAR} transform={`translate(0 -4) ${TILT}`} fill="none" stroke="#000" strokeWidth="9" />
          </Cut>
          <Cut id="o-b-right">
            <circle cx="57" cy="26.500" r="7.600" transform={`translate(0 -4) ${TILT}`} fill="#000" />
          </Cut>
          <Cut id="o-b-ring">
            <path d="M39.300-10h15.400v84H39.300Z" fill="#000" />
            <circle cx="57" cy="26.500" r="7.600" transform={`translate(0 -4) ${TILT}`} fill="#000" />
          </Cut>
        </defs>
        <g mask="url(#o-b-ring)">
          <path d={RING} transform={`translate(0 -4) ${TILT}`} fill={hot} fillRule="evenodd" />
        </g>
        <path d="M11 6h11.500v52H11Z" fill="currentColor" mask="url(#o-b-left)" />
        <path d="M41.500 6H53v52H41.500Z" fill="currentColor" mask="url(#o-b-right)" />
        <circle cx="57" cy="26.500" r="5.300" transform={`translate(0 -4) ${TILT}`} fill={hot} />
      </>
    ),
  },
  {
    id: '9C',
    name: 'Orbit badge',
    idea: 'The H sits inside a clean round orbit with the planet on its edge. The calmest, most formal version.',
    small: 'Clear, and a natural fit for round profile pictures.',
    art: (
      <>
        <path d="M20 17h8.500v11h7V17H44v30h-8.500V36h-7v11H20Z" fill="currentColor" />
        <path d="M44.900 6A29 29 0 1 0 58 19.100" fill="none" stroke={hot} strokeWidth="3.800" strokeLinecap="round" />
        <circle cx="52.500" cy="11.500" r="5.200" fill={hot} />
      </>
    ),
  },
  {
    id: '8A',
    name: 'Blocks, refined',
    idea: 'Seven bold blocks instead of eleven small ones, with soft corners. The gold one is on its way in.',
    small: 'Very clear when tiny.',
    art: (
      <>
        <g fill="currentColor">
          {[
            [4, 10], [4, 28], [4, 46], [22, 28], [40, 28], [40, 46],
          ].map(([x, y]) => block(x, y, 16.5))}
        </g>
        <rect x="44.500" y="3.500" width="16" height="16" rx="1.600" transform="rotate(16 52.500 11.500)" fill={hot} />
      </>
    ),
  },
  {
    id: '8B',
    name: 'Last piece',
    idea: 'A solid H with one clean cut. The gold piece is about to slide into place.',
    small: 'Very clear when tiny. The most corporate of the set.',
    art: (
      <>
        <path d="M6 12h15.500v16.500H54V61H38.500V44h-17v17H6Z" fill="currentColor" />
        <path d="M43 3h15.500v18H43Z" fill={hot} />
      </>
    ),
  },
  {
    id: '11',
    name: 'Both together',
    idea: 'The H is missing its corner, and that gold piece is in orbit around it: still exploring, still building.',
    small: 'Clear at 32px. At 16px the ring gets thin.',
    art: (
      <>
        <defs>
          <Cut id="o-d-near">
            <path d={NEAR} transform={TILT} fill="none" stroke="#000" strokeWidth="8.600" />
          </Cut>
          <Cut id="o-d-block">
            <rect x="42" y="1" width="19.500" height="19.500" rx="2.500" transform="rotate(16 51.700 10.700)" fill="#000" />
          </Cut>
        </defs>
        <g mask="url(#o-d-block)">
          <path d={RING} transform={TILT} fill={hot} fillRule="evenodd" />
        </g>
        <path d="M14 8h12.500v17.500H50V58H37.500V38.500h-11V58H14Z" fill="currentColor" mask="url(#o-d-near)" />
        <rect x="45" y="4" width="13.500" height="13.500" transform="rotate(16 51.700 10.700)" fill={hot} />
      </>
    ),
  },
]
