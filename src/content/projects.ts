/**
 * PROJECTS. Edit, add or reorder freely: the page builds itself from this list.
 *
 * Anything optional that is missing is simply not shown, so nothing here ever
 * has to be padded out.
 */

export type DemoId = 'attendance' | 'scrap' | 'queue' | 'hash'

export type Project = {
  /** also the link to it: /#campusmate */
  slug: string
  title: string
  summary: string
  status?: string
  problem: string
  answer: string
  next?: string
  /** the small working model beside the text, from src/components/demos */
  demo?: DemoId
  // TODO: the three below are waiting on Harshit
  role?: string
  tech?: string[]
  links?: Array<{ label: string; url: string }>
}

export const projects: Project[] = [
  {
    slug: 'campusmate',
    title: 'CampusMate',
    summary: 'One place for everything a student has to keep track of.',
    status: 'Building now',
    problem: 'College life is scattered. Attendance is in one place, deadlines in another, and the plan is in your head.',
    answer: 'A planner, an attendance calculator and a list of pending work, together on one site.',
    next: 'It started as a Java class project. The next version runs on real data, beginning with a few classes at my own college.',
    demo: 'attendance',
  },
  {
    slug: 'scrappy',
    title: 'Scrappy',
    summary: "One industry's scrap is another's raw material.",
    problem: 'Industries sell scrap to local buyers for less than it is worth, while recyclers are out looking for that same material.',
    answer: 'A marketplace where industries sell directly to recyclers and disposal services. Sellers earn more, and buyers find what they need.',
    demo: 'scrap',
  },
  {
    slug: 'opdesk',
    title: 'OPDesk',
    summary: 'A patient queue for clinics that still run on paper.',
    problem: 'Many small clinics in India write every patient down by hand. It is slow, and the owner never quite knows what the month earned.',
    answer: 'A digital queue that takes patients in, calls them in turn and keeps the totals as it goes.',
    demo: 'queue',
  },
  {
    slug: 'pakka-saboot',
    title: 'Pakka Saboot',
    summary: 'Video evidence that shows if anyone has touched it.',
    problem: 'A video is easy to doubt as evidence, because it could have been edited.',
    answer: 'Record through the app and every part of the video is fingerprinted with a hash. Change or add anything later and the app shows exactly where.',
    next: 'With official support, it could help real cases hold up.',
    demo: 'hash',
  },
]

export const projectsCopy = {
  heading: 'Projects',
  lead: 'Some began in a classroom, some at a hackathon. Open one and try the idea.',
  demoNote: 'A small model of the idea, with sample data.',
}
