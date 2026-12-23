/** Names of the sections, in page order. The menu, the rail and the instruments all read these. */
export const profile = {
  name: 'Harshit Khetan',
  displayName: 'HARSHIT',
  greeting: 'Howdyy!!',
  statement: "I'm still figuring out what I want to build, so I keep building things.",
  /** shown under the route when it is pointed at */
  routeHint: 'Drag the plane',
  /** `sky` is the time of day each section is set in, `peek` the line in the header's window */
  sections: [
    { id: 'intro', label: 'Intro', sky: 'Dawn' },
    { id: 'work', label: 'Projects', sky: 'Bright day', peek: 'Four things to try' },
    { id: 'achievements', label: 'Achievements', sky: 'Afternoon', peek: 'Where I finished' },
    { id: 'experiments', label: 'Learnings', sky: 'Storm', peek: 'What I am studying' },
    { id: 'about', label: 'About', sky: 'Sunset', peek: 'Who is flying' },
    { id: 'contact', label: 'Contact', sky: 'Night' },
  ],
}
