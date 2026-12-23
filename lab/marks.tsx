import type { ReactNode } from 'react'

/**
 * The logo options, all on a 64 grid. `currentColor` is the letter and `--hot`
 * the one warm part, so a mark can also be shown in a single colour.
 */
export type MarkOption = { id: string; name: string; idea: string; small: string; art: ReactNode }

const hot = 'var(--hot)'

export const MARKS: MarkOption[] = [
  {
    id: '1',
    name: 'Wing K',
    idea: 'H and K share the middle upright. The arms of the K are a pair of swept wings.',
    small: 'Very clear when tiny.',
    art: (
      <>
        <path d="M5 7h10v20h11V7h10v50H26V37H15v20H5Z" fill="currentColor" />
        <path d="M39 27 61 7v13L49 32l12 12v13L39 37Z" fill={hot} />
      </>
    ),
  },
  {
    id: '2',
    name: 'Takeoff',
    idea: 'The bar of the H is a runway. It runs through the K and lifts off as its upper arm.',
    small: 'Clear when small, a little busy at 16px.',
    art: (
      <>
        <path d="M3 8h8v48H3ZM21 8h8v48h-8ZM35 8h8v15.5c-2 3-4.600 5.200-8 6.200ZM35 38.500c3-.4 5.700-1.300 8-2.800L59 56H48.500L43 48.500V56h-8Z" fill="currentColor" />
        <path d="M11 30.500h20C43 30.500 47 22 53 8h9C55 27 48 37.500 31 37.500H11Z" fill={hot} />
      </>
    ),
  },
  {
    id: '3',
    name: 'Tail fin',
    idea: "HK cut out of an aircraft's tail, the way an airline paints its mark.",
    small: 'The letters close up at 16px.',
    art: (
      <path
        fillRule="evenodd"
        fill={hot}
        d="M2 59 30 8q2-3 5.500-3H59q3 0 2.700 3L57 59ZM21 26v26h5.500V41.500h5V52H37V26h-5.500v10.500h-5V26ZM41 26v26h5.500v-9L50 52h6l-5.500-13.500L56 26h-6l-3.500 8.500V26Z"
      />
    ),
  },
  {
    id: '4',
    name: 'Horizon H',
    idea: 'The bar of the H is the horizon, with the sun coming up between the uprights.',
    small: 'Very clear when tiny.',
    art: (
      <>
        <path d="M6 7h12v50H6ZM46 7h12v50H46ZM18 36h28v7H18Z" fill="currentColor" />
        <path d="M21 32.500a11 11 0 0 1 22 0Z" fill={hot} />
      </>
    ),
  },
  {
    id: '5',
    name: 'Folded H',
    idea: 'A paper plane from above. Look at the gaps and the two wings become an H.',
    small: 'Clear as a plane, but at first glance it can read as an A.',
    art: (
      <>
        <path d="M27 5v23h5v9h-5v13L4 60Z" fill="currentColor" />
        <path d="M37 5v23h-5v9h5v13l23 10Z" fill={hot} />
      </>
    ),
  },
  {
    id: '6',
    name: 'One line',
    idea: 'An H written without lifting the pen. It would match your signature on the loading page.',
    small: 'Thin, so it is the weakest at 16px.',
    art: (
      <path
        d="M9 17c5-7 12-9 12-2 0 11-3 24-8 36-2 5-7 5-6 0 2-9 15-15 27-19 10-3 18-12 18-21 0-5-5-5-7 1-3 9-6 22-6 32 0 11 9 12 18 1"
        fill="none"
        stroke={hot}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
]

/** The second round: curiosity, learning, still building. */
export const EXPLORER_MARKS: MarkOption[] = [
  {
    id: '7',
    name: 'Compass',
    idea: 'The bar of the H is a compass needle. You are always heading somewhere new.',
    small: 'Clear when small.',
    art: (
      <>
        <path d="M5 7h11v50H5ZM48 7h11v50H48Z" fill="currentColor" />
        <path d="M18.500 41 28.300 25.800 35.700 38.200Z" fill="currentColor" />
        <path d="M45.500 23 28.300 25.800 35.700 38.200Z" fill={hot} />
      </>
    ),
  },
  {
    id: '8',
    name: 'Still building',
    idea: 'An H made of blocks, with the last one just being placed. “So I keep building things.”',
    small: 'Clear, and the loose block still shows at 16px.',
    art: (
      <>
        <path
          d="M4 9h10v10H4ZM4 20.500h10v10H4ZM4 32h10v10H4ZM4 43.500h10v10H4ZM15.500 26.300h10v10h-10ZM27 26.300h10v10H27ZM38.500 20.500h10v10h-10ZM38.500 32h10v10h-10ZM38.500 43.500h10v10h-10Z"
          fill="currentColor"
        />
        <path d="M46 5h10.500v10.500H46Z" transform="rotate(20 51 10)" fill={hot} />
      </>
    ),
  },
  {
    id: '9',
    name: 'Orbit',
    idea: 'An H with something always circling it: the next thing you are curious about.',
    small: 'The ring gets thin at 16px.',
    art: (
      <>
        <defs>
          <mask id="orbit-gap" maskUnits="userSpaceOnUse" x="-20" y="-20" width="104" height="104">
            <path d="M-20-20H84V84H-20Z" fill="#fff" />
            <path d="M3 32a29 10 0 0 0 58 0" transform="rotate(-24 32 32)" fill="none" stroke="#000" strokeWidth="9" />
          </mask>
        </defs>
        <path d="M15 8h11v18.500h12V8h11v48H38V37H26v19H15Z" fill="currentColor" mask="url(#orbit-gap)" />
        <g transform="rotate(-24 32 32)">
          <path d="M9 26C5 28 3 30 3 32a29 10 0 0 0 58 0c0-2-2-4-6-6" fill="none" stroke={hot} strokeWidth="4" strokeLinecap="round" />
          <circle cx="60" cy="31" r="5.500" fill={hot} />
        </g>
      </>
    ),
  },
  {
    id: '10',
    name: 'Connect the dots',
    idea: 'HK as a star map. Each dot is something you learned, and the gold line reaches for the next one.',
    small: 'A little busy at 16px.',
    art: (
      <>
        <path d="M8 9v46M8 32h26M34 9v46M34 32l21 22" fill="none" stroke="currentColor" strokeWidth="4.500" />
        <path d="M34 32 54 12" fill="none" stroke={hot} strokeWidth="4.500" />
        <g fill="currentColor">
          <circle cx="8" cy="9" r="5" />
          <circle cx="8" cy="55" r="5" />
          <circle cx="34" cy="9" r="5" />
          <circle cx="34" cy="55" r="5" />
          <circle cx="55" cy="54" r="5" />
          <circle cx="34" cy="32" r="5" />
        </g>
        <path d="M54 0q1.500 10.500 10 12-8.500 1.500-10 12-1.500-10.500-10-12 8.500-1.500 10-12Z" fill={hot} />
      </>
    ),
  },
]
