import { Suspense, lazy, useState } from 'react'
import { useLenis } from './hooks/useLenis'
import { Loader } from './components/loader/Loader'
import { Nav } from './components/Nav'
import { Header } from './components/Header'
import { World } from './gl/World'
import { Hud } from './components/hud/Hud'
import { Intro } from './sections/Intro'
import { Work } from './sections/Work'
import { Achievements } from './sections/Achievements'
import { About, Learnings } from './sections/Simple'
import { Contact } from './sections/Contact'
import { loaderShouldPlay } from './flight/store'

/** Header and sidebar options to choose between. Development only; the build drops it. */
const Demos = import.meta.env.DEV ? lazy(() => import('./components/chrome/Demos')) : null

export default function App() {
  useLenis()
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
      {Demos ? (
        <Suspense fallback={null}>
          <Demos />
        </Suspense>
      ) : (
        <>
          <Hud />
          <Header />
          <Nav />
        </>
      )}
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
