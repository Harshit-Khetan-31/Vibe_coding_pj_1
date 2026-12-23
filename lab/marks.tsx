import type { ReactNode } from 'react'

/**
 * The logo options, all on a 64 grid. `currentColor` is the letter and `--hot`
 * the one warm part, so a mark can also be shown in a single colour.
 */
export type MarkOption = { id: number; name: string; idea: string; small: string; art: ReactNode }

const hot = 'var(--hot)'

export const MARKS: MarkOption[] = [
  {
    id: 1,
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
    id: 2,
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
    id: 3,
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
    id: 4,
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
    id: 5,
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
    id: 6,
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
