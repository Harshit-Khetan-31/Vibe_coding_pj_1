/**
 * CONTACT copy and links. The CC BY credit in the footer is in `credits.ts`.
 *
 * To switch a link on, give it a `url` (and a `handle` to show beside it).
 * Without one it is listed as coming soon, never as a link that goes nowhere.
 */

export type SocialLink = { label: string; handle?: string; url?: string }

export const contact: {
  heading: string
  lead: string
  email: string
  timeZone: string
  soon: string
  socials: SocialLink[]
} = {
  heading: "Let's build something crazy",
  lead: 'Got an idea, a team or a problem worth solving? Write to me.',
  email: 'harshitkhetann@gmail.com',
  timeZone: 'Asia/Kolkata',
  soon: 'Boarding soon',
  socials: [
    { label: 'GitHub', handle: 'Harshit-Khetan-31', url: 'https://github.com/Harshit-Khetan-31' },
    { label: 'LinkedIn', handle: 'harshit-khetan', url: 'https://www.linkedin.com/in/harshit-khetan' },
    { label: 'Instagram', handle: 'harshit_.khetan', url: 'https://www.instagram.com/harshit_.khetan/' },
    // the web copy: the same resume without the phone number
    { label: 'Resume', handle: 'Open PDF', url: '/harshit-khetan-resume.pdf' },
  ],
}
