/**
 * The portrait the loading page is made of: a cut-out with a transparent
 * background, head and shoulders, about 900px tall.
 */
type Portrait = { src: string | null; alt: string }

export const portrait: Portrait = {
  // TODO: Harshit's photo goes in public/media/. Until then development shows a
  // mannequin and the live site opens straight on the runway.
  src: import.meta.env.DEV ? '/lab/portrait-stand-in.webp' : null,
  alt: 'Harshit Khetan',
}
