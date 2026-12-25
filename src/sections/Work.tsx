import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { projects, projectsCopy, type Project } from '../content/projects'
import { landOn, prepareSwap } from '../flight/hold'
import { isLoaderActive, revealSection, setRecede, subscribeLoader } from '../flight/store'
import { CabinWindow } from '../components/CabinWindow'
import { Section } from './Section'
import './Work.css'

const Demo = lazy(() => import('../components/demos/Demo'))

/**
 * PROJECTS. One row each, opening in place: the page is the only page, so a
 * recruiter never has to find their way back from anywhere. Opening one also
 * sends the aircraft further off, to give it the room.
 *
 * Each has its own address (`/#campusmate`) that lands with it already open.
 */
export function Work() {
  const [open, setOpen] = useState<string | null>(null)

  // what has to happen to the page once a newly opened row is in the DOM
  const settle = useRef<(() => void) | null>(null)
  useLayoutEffect(() => {
    settle.current?.()
    settle.current = null
  }, [open])

  useEffect(() => setRecede(open ? 1 : 0), [open])

  useEffect(() => {
    const go = () => {
      const slug = window.location.hash.slice(1)
      if (!projects.some((p) => p.slug === slug)) return
      revealSection(1)
      setOpen(slug)
      requestAnimationFrame(() => landOn(slug))
    }
    window.addEventListener('hashchange', go)
    // the takeoff holds the page at the top, so a deep link waits for it
    let unsubscribe = () => {}
    if (isLoaderActive()) {
      unsubscribe = subscribeLoader(() => {
        if (isLoaderActive()) return
        unsubscribe()
        go()
      })
    } else go()
    return () => {
      window.removeEventListener('hashchange', go)
      unsubscribe()
    }
  }, [])

  const toggle = (slug: string) => {
    const next = open === slug ? null : slug
    if (next) settle.current = prepareSwap(next, open)
    setOpen(next)
    history.replaceState(null, '', next ? `#${next}` : window.location.pathname + window.location.search)
  }

  return (
    <Section id="work" heading={projectsCopy.heading} lead={projectsCopy.lead}>
      <ol className="projects">
        {projects.map((p) => (
          <Row key={p.slug} project={p} open={open === p.slug} onToggle={() => toggle(p.slug)} />
        ))}
      </ol>
    </Section>
  )
}

function Row({ project, open, onToggle }: { project: Project; open: boolean; onToggle: () => void }) {
  const { slug, title, summary, status, problem, answer, next, demo, role, tech, links, linkNote, view } = project
  // once opened, the panel stays mounted: closing should not reset the demo
  const [seen, setSeen] = useState(false)
  if (open && !seen) setSeen(true)

  return (
    <li id={slug} className="project" data-open={open}>
      <h3 className="project__head" data-flow>
        <button
          type="button"
          className="project__button"
          aria-expanded={open}
          aria-controls={`${slug}-panel`}
          onClick={onToggle}
          onPointerEnter={() => {
            // so the shade has something to lift on
            if (view && !seen) new Image().src = view.src
          }}
        >
          <span className="project__title">{title}</span>
          <span className="project__summary">
            {summary}
            {status && <span className="project__status">{status}</span>}
          </span>
          <span className="project__sign" aria-hidden="true" />
        </button>
      </h3>
      <div className="project__panel" id={`${slug}-panel`}>
        <div className="project__clip">
          {seen && (
            <div className="project__body">
              {view && <CabinWindow view={view} title={title} url={links?.[0]?.url} open={open} />}
              <div className="project__text">
                <h4>The problem</h4>
                <p>{problem}</p>
                <h4>What it does</h4>
                <p>{answer}</p>
                {next && (
                  <>
                    <h4>Where it is going</h4>
                    <p>{next}</p>
                  </>
                )}
                {role && (
                  <>
                    <h4>My part</h4>
                    <p>{role}</p>
                  </>
                )}
                {tech && tech.length > 0 && (
                  <>
                    <h4>Built with</h4>
                    <p>{tech.join(', ')}</p>
                  </>
                )}
                {links?.map((l) => (
                  <a key={l.url} className="button" href={l.url} target="_blank" rel="noreferrer noopener">
                    {l.label}
                  </a>
                ))}
                {linkNote && <p className="project__note">{linkNote}</p>}
              </div>
              {demo && (
                <div className="project__demo">
                  <Suspense fallback={null}>
                    <Demo id={demo} />
                  </Suspense>
                  <p className="project__note">{projectsCopy.demoNote}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  )
}
