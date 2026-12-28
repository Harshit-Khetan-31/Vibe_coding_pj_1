/**
 * PROJECTS. Edit, add or reorder freely: the page builds itself from this list.
 *
 * Anything optional that is missing is simply not shown, so nothing here ever
 * has to be padded out.
 */

export type DemoId = 'attendance' | 'scrap' | 'queue' | 'hash' | 'cipher'

/** Real screens of the project, stacked top to bottom in one image, 1280x800 each. */
export type ProjectView = {
  src: string
  /** a name for each screen, in order */
  screens: string[]
  alt: string
}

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
  view?: ProjectView
  links?: Array<{ label: string; url: string }>
  /** said beside the links */
  linkNote?: string
  role?: string
  /** taken from each project's own code, main pieces only */
  tech?: string[]
}

export const projects: Project[] = [
  {
    slug: 'campusmate',
    title: 'CampusMate',
    summary: 'One place for everything a student has to keep track of.',
    status: 'Building now',
    problem: 'College life is scattered. Attendance is in one place, deadlines in another, and the plan is in your head.',
    answer: 'It tells you how many classes you can miss, which days you can take off, what is due and the marks you need for the CGPA you want. Or just ask Mate, its chat assistant. Tell it your new attendance and it shows the old and new numbers, then saves only when you tap.',
    next: 'It started as a Java class project. The next version runs on real data, beginning with a few classes at my own college.',
    demo: 'attendance',
    role: 'A solo project. I built all of it, from the pages to the database.',
    tech: ['Java', 'Spring Boot', 'TypeScript', 'React', 'Tailwind CSS', 'PostgreSQL', 'Claude Code'],
    view: {
      src: '/media/projects/campusmate.webp',
      screens: ['Home', 'Today', 'Attendance', 'Bunk planner', 'Ask Mate'],
      alt: 'CampusMate: a chalkboard asking if you can bunk today, the classes of the day marked can bunk or must go, attendance for each subject, a calendar with the days you can take off, and the Mate chat offering to update a subject from 27 of 40 classes to 30 of 42.',
    },
    // campusmate-frontend.vercel.app is newer, but its server refuses logins from that address
    links: [{ label: 'Open CampusMate', url: 'https://campusmate-app-silk.vercel.app/' }],
    linkNote: 'It runs on a free server that sleeps, so the first load can take a minute.',
  },
  {
    slug: 'scrappy',
    title: 'Scrappy',
    summary: "One industry's scrap is another's raw material.",
    problem: 'Industries sell scrap to local buyers for less than it is worth, while recyclers are out looking for that same material.',
    answer: 'A marketplace where industries sell directly to recyclers and disposal services. Sellers earn more, and buyers find what they need.',
    demo: 'scrap',
    role: 'A solo project. I built all of it, from the pages to the database.',
    tech: ['JavaScript', 'React', 'Tailwind CSS', 'Node.js', 'Express', 'MongoDB', 'LangChain', 'Claude Code'],
    view: {
      src: '/media/projects/scrappy.webp',
      screens: ['Home', 'Marketplace', 'Map'],
      alt: 'Scrappy: the home page, a marketplace of scrap listings with prices, and a map of recyclers around Chennai.',
    },
    links: [{ label: 'Open Scrappy', url: 'https://scrappy-dun.vercel.app/' }],
    linkNote: 'It runs on a free server that sleeps, so the first load can take a minute.',
  },
  {
    slug: 'opdesk',
    title: 'OPDesk',
    summary: 'A patient queue for clinics that still run on paper.',
    problem: 'Many small clinics in India write every patient down by hand. It is slow, and the owner never quite knows what the month earned.',
    answer: 'A digital queue that takes patients in, calls them in turn and keeps the totals as it goes.',
    demo: 'queue',
    role: 'A solo project. I built all of it, from the pages to the database.',
    tech: ['TypeScript', 'Next.js', 'React', 'Tailwind CSS', 'Node.js', 'Express', 'PostgreSQL', 'Claude Code'],
    view: {
      src: '/media/projects/opdesk.webp',
      screens: ['Home', 'Doctors', 'Billing'],
      alt: 'OPDesk: the home page with a token register, the weekly hours of each doctor, and a list of invoices.',
    },
    links: [{ label: 'Open OPDesk', url: 'https://opdesk-nine.vercel.app/' }],
    linkNote: 'It runs on a free server that sleeps, so the first load can take a minute.',
  },
  {
    slug: 'pakka-saboot',
    title: 'Pakka Saboot',
    summary: 'Video evidence that shows if anyone has touched it.',
    problem: 'A video is easy to doubt as evidence, because it could have been edited.',
    answer: 'Record through the app and every part of the video is fingerprinted with a hash. Change or add anything later and the app shows exactly where.',
    next: 'With official support, it could help real cases hold up.',
    demo: 'hash',
    role: 'Built as a team at the Hack4SDG hackathon. I made the page where you upload a video and it checks for edits, and gave input on the design.',
    tech: ['TypeScript', 'Next.js', 'React', 'Tailwind CSS', 'Supabase', 'Claude Code'],
    view: {
      src: '/media/projects/pakka-saboot.webp',
      screens: ['Home', 'Check a video'],
      alt: 'Pakka Saboot: the home page with its seal, and the page for checking a video.',
    },
    links: [{ label: 'Open Pakka Saboot', url: 'https://pakka-saboot.vercel.app/' }],
  },
  {
    slug: 'secure-messenger',
    title: 'Secure Messenger',
    summary: 'A chat app whose own server cannot read your messages.',
    problem: 'Many chat and team apps can read what you send. If their server is hacked, so can the thief.',
    answer: 'Messages and files are locked on your device and opened only on the other person\'s. It has private chats, team channels, messages that disappear, and sealed texts you can send through Telegram. The server still sees who writes to whom, but never the words.',
    next: 'We attack it ourselves: 20 automated attacks run against it and against a deliberately unsafe version. In the latest run it held against all 20. Next come fresh keys as a chat goes on, so one stolen key cannot open old messages.',
    demo: 'cipher',
    role: 'A team project for a cyber security lab. I took our first version further: the accounts, the new design, the team channels, the Telegram app and putting it online.',
    tech: ['Python', 'FastAPI', 'JavaScript', 'SQLite', 'libsodium', 'Docker', 'Claude Code'],
    view: {
      src: '/media/projects/secure-messenger.webp',
      screens: ['Home', 'A chat', 'What the server sees'],
      alt: 'Secure Messenger: the home page, a chat between two people, and the same chat as the server stores it, with every message scrambled.',
    },
    links: [
      { label: 'Open Secure Messenger', url: 'https://secure-messenger-cipherbridge.onrender.com/v2/' },
    ],
    linkNote: 'It runs on a free server that sleeps, so the first load can take a minute.',
  },
  {
    slug: 'passport',
    title: 'Passport',
    summary: 'A checkpoint between an AI agent and the things it can do.',
    problem: 'AI assistants now read your email and act for you. Someone can hide an instruction inside an email, and the assistant may follow it as if you had asked.',
    answer: 'Before the assistant does anything, Passport checks where each detail came from. An address you typed can pass. One planted in an email is stopped, and you see the exact line it came from. We wrote 16 attacks to test it: all 16 worked without it, and none got through with it.',
    next: 'It cannot stop everything, and the project says openly what it misses. Next is trying it on a real inbox.',
    role: 'Built as a team at the Parallax hackathon. I helped with the idea, the design, the frontend, the testing and the pitch.',
    tech: ['Python', 'FastAPI', 'TypeScript', 'React', 'SQLite', 'MCP', 'Claude Code'],
    view: {
      src: '/media/projects/passport.webp',
      screens: ['Attack blocked', 'Without it', 'Results'],
      alt: 'Passport: an attack hidden in an email stamped as denied, the same attack getting through with the shield off, and the measured results of the tests.',
    },
    links: [{ label: 'See the code', url: 'https://github.com/samrat-tech30/passport-cybercell' }],
  },
]

export const projectsCopy = {
  heading: 'Projects',
  lead: 'Some began in a classroom, some at a hackathon. Open one and try the idea.',
  demoNote: 'A small model of the idea, with sample data.',
}
