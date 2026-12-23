import { Component, type ReactNode } from 'react'
import { failLoader } from '../flight/store'
import { SkyFallback } from './SkyFallback'

/**
 * If the world cannot be drawn (the model never arrives, the graphics context is
 * refused) the page carries on over the painted sky. Without this, React would
 * take the whole page down with it.
 */
export class WorldBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    failLoader()
  }

  render() {
    return this.state.failed ? <SkyFallback /> : this.props.children
  }
}
