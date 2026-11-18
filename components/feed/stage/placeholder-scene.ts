// PLACEHOLDER for A's `createFeedScene` (components/feed/scene/feed-scene).
// Used only when that module is missing or throws on load, so the page works
// either way. Canvas 2D: the printed tape drawn flat above J. Not the scene, not a design.
import type { Anchors, CreateFeedScene } from '@/components/feed/contract'

const ROWS = { H: 14, F: 4 }

export const createPlaceholderScene: CreateFeedScene = (canvas, { printed, onEvent }) => {
  let sheet = { width: 0, left: -1 }

  const metrics = () => {
    const width = canvas.clientWidth
    const u = canvas.clientHeight / 1080 // the stage canvas is 100% x 1080u
    const sheetWidth = sheet.width || 760 * u
    return { width, u, sheetWidth, left: sheet.left >= 0 ? sheet.left : (width - sheetWidth) / 2, foldY: 840 * u }
  }

  const draw = () => {
    const { width, u, sheetWidth, left, foldY } = metrics()
    const dpr = window.devicePixelRatio || 1
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(canvas.clientHeight * dpr)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const top = foldY - (ROWS.H + ROWS.F) * 24 * u
    ctx.drawImage(printed, left, top, sheetWidth, foldY - top)
    ctx.fillStyle = '#13251E'
    ctx.font = `${Math.max(12, 13 * u)}px monospace`
    ctx.fillText('PLACEHOLDER SCENE — A’S MODULE NOT LOADED', left, top - 24 * u)
  }

  queueMicrotask(() => {
    draw()
    onEvent({ type: 'ready' })
  })

  return {
    setState() {},
    setHover() {},
    setFan() {},
    setHighlight() {},
    setLamp() {},
    reprint: draw,
    carriage() {},
    resize(sheetWidthPx, sheetLeftPx) {
      sheet = { width: sheetWidthPx, left: sheetLeftPx ?? -1 }
      draw()
    },
    anchors(): Anchors {
      const { sheetWidth, left, foldY } = metrics()
      return { foldY, sheetLeft: left, sheetRight: left + sheetWidth, objects: {}, rows: ROWS }
    },
    dispose() {},
  }
}
