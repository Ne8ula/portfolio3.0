// PLACEHOLDER for A's `createFeedScene` (components/feed/scene/feed-scene).
// Used only when that module is missing or throws on load, so the page works
// either way. Canvas 2D, §2's numbers drawn flat: not the scene, not a design.
import type { Anchors, CreateFeedScene } from '@/components/feed/contract'

export const createPlaceholderScene: CreateFeedScene = (canvas, { onEvent }) => {
  let sheetWidth = 0

  const metrics = () => {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    const u = height / 1080 // the stage canvas is 100% x 1080u
    return { width, height, u, sheet: sheetWidth || 760 * u }
  }

  const draw = () => {
    const { width, height, u, sheet } = metrics()
    const dpr = window.devicePixelRatio || 1
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const cx = width / 2
    // desk top: front edge 900u wide at y = 396u
    ctx.fillStyle = '#C3D8C8'
    ctx.fillRect(cx - 450 * u, 300 * u, 900 * u, 96 * u)
    ctx.fillStyle = '#9DB8A5'
    ctx.fillRect(cx - 450 * u, 396 * u, 900 * u, 26 * u)
    // sheet: ~725u at the desk edge, the DOM sheet's width at J (744u)
    ctx.beginPath()
    ctx.moveTo(cx - 362.5 * u, 396 * u)
    ctx.lineTo(cx + 362.5 * u, 396 * u)
    ctx.lineTo(cx + sheet / 2, 744 * u)
    ctx.lineTo(cx - sheet / 2, 744 * u)
    ctx.closePath()
    ctx.fillStyle = '#FAF8F0'
    ctx.fill()
    ctx.strokeStyle = '#13251E'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.fillStyle = '#13251E'
    ctx.font = `${Math.max(12, 13 * u)}px monospace`
    ctx.fillText('PLACEHOLDER SCENE — A’S MODULE NOT LOADED', cx - 430 * u, 360 * u)
  }

  queueMicrotask(() => {
    draw()
    onEvent({ type: 'ready' })
  })

  return {
    setState() {},
    setHover() {},
    feed() {},
    printIn() {},
    resize(sheetWidthPx) {
      sheetWidth = sheetWidthPx
      draw()
    },
    anchors(): Anchors {
      const { width, u, sheet } = metrics()
      return { foldY: 744 * u, sheetLeft: (width - sheet) / 2, sheetRight: (width + sheet) / 2, objects: {} }
    },
    dispose() {},
  }
}
