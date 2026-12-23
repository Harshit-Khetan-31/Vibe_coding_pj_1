export type Result = { place: string; event: string; detail?: string }

export const achievements = {
  heading: 'Achievements',
  lead: 'Hackathons and ideathons, and where I finished.',
  results: [
    { place: '4th', event: 'Hack4SDG', detail: 'National level' },
    { place: '2nd', event: 'Signals and Stethoscope', detail: 'Ideathon' },
    { place: '2nd', event: 'Web Recon' },
  ] satisfies Result[] as Result[],
  tookPartHeading: 'Also took part in',
  tookPart: [
    { event: 'Parallax', detail: 'National-level hackathon, 24 hours' },
    { event: 'Neural Nexus', detail: 'Hackathon, 10 hours' },
    { event: 'TCS Technology Day', detail: 'AI hackathon' },
  ],
  roll: 'Do a victory roll',
}
