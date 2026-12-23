import { Suspense, lazy, useState } from 'react'
import { sectionIds } from './content/sections'
import { useActiveSection } from './hooks/useActiveSection'
import { useLenis } from './hooks/useLenis'
import { Loader } from './components/loader/Loader'
import { COMPARING } from './components/loader/style'
import { Route } from './components/Route'
import { Header } from './components/Header'
import { World } from './gl/World'
import { Intro } from './sections/Intro'
import { Work } from './sections/Work'
import { Achievements } from './sections/Achievements'
import { About, Learnings } from './sections/Simple'
import { Contact } from './sections/Contact'
import { loaderShouldPlay } from './flight/store'

/** `?debug=path`, development only: where the aircraft is against the text. */
const PathDebug =
  import.meta.env.DEV && new URLSearchParams(window.location.search).get('debug') === 'path'
    ? lazy(() => import('./components/PathDebug'))
    : null

const LoaderSwitch = COMPARING ? lazy(() => import('./components/loader/LoaderSwitch')) : null

export default function App() {
  useLenis()
  const active = useActiveSection(sectionIds)
  /**
   * The takeoff plays once per session, and the decision is the store's so that
   * the masthead asks the same question and gets the same answer. The overlay
   * unmounts itself through `onDone`; everything underneath it is mounted from
   * the first frame and loads behind it.
   */
  const [loading, setLoading] = useState(loaderShouldPlay)

  return (
    <>
      {loading && <Loader onDone={() => setLoading(false)} />}
      <World />
      {PathDebug && (
        <Suspense fallback={null}>
          <PathDebug />
        </Suspense>
      )}
      {LoaderSwitch && (
        <Suspense fallback={null}>
          <LoaderSwitch />
        </Suspense>
      )}
      <Header active={active} />
      <Route active={active} />
      <main className="content">
        <Intro />
        <Work />
        <Achievements />
        <Learnings />
        <About />
        <Contact />
      </main>
    </>
  )
}
