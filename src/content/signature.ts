/**
 * The signature on the loading page: pen strokes in the order they are written,
 * as centre lines in a `width` by `height` box.
 */
type Signature = { width: number; height: number; strokes: string[] }

/** The real one lives in `signature.private.ts`, which git ignores, and is read in development only. */
const own = import.meta.env.DEV
  ? Object.values(import.meta.glob<Signature>('./signature.private.ts', { eager: true, import: 'own' }))[0]
  : undefined

// TODO: once Harshit approves it for the public site, put the real strokes here. Until then
// the live loader writes no signature.
export const signature: Signature = own ?? { width: 600, height: 296, strokes: [] }
