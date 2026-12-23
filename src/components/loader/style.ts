/**
 * Which opening plays. While one is being chosen, `?loader=trail` and friends
 * pick it in development; the live site always gets the first.
 */
export const LOADER_STYLES = ['sign', 'trail', 'particles'] as const
export type LoaderStyle = (typeof LOADER_STYLES)[number]

const asked = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('loader') : null
/** Someone is comparing them, so the opening plays on every visit. */
export const COMPARING = asked !== null
export const LOADER_STYLE: LoaderStyle = LOADER_STYLES.find((s) => s === asked) ?? 'sign'
