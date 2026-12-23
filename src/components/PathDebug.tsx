import { useEffect, useRef } from 'react'
import { getTrack, state, subscribeFrame } from '../flight/store'
import { plane } from '../gl/planeBox'

/**
 * Development only (`?debug=path`). The text blocks, the aircraft's outline, and
 * the smallest gap there has been between them. Negative is an overlap, and the
 * points turn red.
 */
export default function PathDebug() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let least = Infinity
    const report = { gap: Infinity, section: -1, roll: 0, yaw: 0, seen: false }
    // for scripted checks
    Object.assign(window, { __flight: { state, getTrack, report, plane } })
    return subscribeFrame(() => {
      const el = canvas.current
      const ctx = el?.getContext('2d')
      const layout = getTrack()?.layout
      if (!el || !ctx || !layout) return
      if (el.width !== window.innerWidth || el.height !== window.innerHeight) {
        el.width = window.innerWidth
        el.height = window.innerHeight
        least = Infinity
      }
      ctx.clearRect(0, 0, el.width, el.height)
      ctx.font = '14px monospace'
      report.gap = Infinity
      ctx.strokeStyle = '#6fe3ff'
      // CONTACT is flown through on purpose
      layout.sections.slice(0, -1).forEach(({ text }, i) => {
        const top = text.top - window.scrollY
        const bottom = text.bottom - window.scrollY
        ctx.strokeRect(text.left, top, text.right - text.left, bottom - top)
        for (const [x, y] of plane.points) {
          const gap = Math.max(text.left - x, x - text.right, top - y, y - bottom)
          if (gap < report.gap) Object.assign(report, { gap, section: i })
        }
      })
      Object.assign(report, { roll: plane.roll, yaw: plane.yaw, seen: plane.seen })
      if (!plane.seen) return
      least = Math.min(least, report.gap)
      ctx.fillStyle = report.gap < 0 ? '#ff4d4d' : '#ffcb7d'
      for (const [x, y] of plane.points) ctx.fillRect(x - 1, y - 1, 2, 2)
      ctx.fillStyle = '#fff'
      const bank = Math.round((plane.roll * 180) / Math.PI)
      ctx.fillText(`gap ${Math.round(report.gap)}px   least ${Math.round(least)}px   bank ${bank}`, 12, el.height - 16)
    })
  }, [])

  return (
    <canvas ref={canvas} aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 99, pointerEvents: 'none' }} />
  )
}
