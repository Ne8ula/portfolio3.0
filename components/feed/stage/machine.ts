// The machine: A's scene plus the tape the stage prints on it (amendment §A8).
// One per mount of the home tree. Mirrors the scene's anchors into CSS variables on the
// stage root, so every DOM part that follows projected geometry is placed by CSS.
import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'

import type { Anchors, FeedScene, SceneEvent } from '@/components/feed/contract'
import { getRunHeadRows } from '@/components/print'
import type { RunHeadRows } from '@/components/print'
import { PROJECTS } from '@/lib/projects/catalog'

import { loadScene } from './scene-loader'
import { DEFAULT_ROWS, ROW_U, SCALE, SHEET_U, createPrinted, fitTitle, nameLayout, titleInk } from './tape'
import type { Rows } from './tape'

export type Machine = { scene: FeedScene; printed: HTMLCanvasElement; rows: Rows }
export type MachineHandlers = { onEvent(event: SceneEvent): void; onCreate(machine: Machine): void }

type Quad = NonNullable<Anchors['head']>

/** The bail's height: the document's fixed top furniture (print.css .bail). */
export const BAIL = 48
/** The held head's full height in u: four tape rows (amendment 02 §B3). */
export const HELD_U = 96
/** Join J in document px (the stage root is at the document's top), and the head panel's corners on the fall. Read at input time, not in render. */
export const geometry: { foldY: number; head: Quad | null; rows: Rows } = { foldY: 0, head: null, rows: DEFAULT_ROWS }
/** Fired on `window` when `geometry` has changed. */
export const GEOMETRY_EVENT = 'feed:geometry'
/** CSS px per u: globals.css `--u`. */
export const unit = () => Math.min(window.innerHeight / 1080, window.innerWidth / 1500)

// shortcut: reads the scene's debug `info()` for the four corners; remove once its `anchors()` carries `head` (contract.ts).
function debugHead(scene: FeedScene): Quad | null {
  type Pt = { x: number; y: number }
  const info = (scene as unknown as { info?: () => { canvas?: { w: number; u: number }; sheetU?: { lip?: Pt[]; perforation?: Pt[] } } }).info?.()
  const [lip, perforation, canvas] = [info?.sheetU?.lip, info?.sheetU?.perforation, info?.canvas]
  if (!lip || !perforation || !canvas) return null
  // info() gives u from the frame's centre line; back to CSS px from the canvas's left edge
  const css = (p: Pt) => ({ x: p.x * canvas.u + canvas.w / 2, y: p.y * canvas.u })
  return { tl: css(lip[0]), tr: css(lip[1]), bl: css(perforation[0]), br: css(perforation[1]) }
}

/** Document y of a point of the head panel (u from its top left) on the fall: the projective map of the unit square onto the panel's four projected corners. */
function fallY(q: Quad, x: number, y: number): number {
  const [s, t] = [x / SHEET_U, y / (geometry.rows.H * ROW_U)]
  const [dx1, dx2, sx] = [q.tr.x - q.br.x, q.bl.x - q.br.x, q.tl.x - q.tr.x + q.br.x - q.bl.x]
  const [dy1, dy2, sy] = [q.tr.y - q.br.y, q.bl.y - q.br.y, q.tl.y - q.tr.y + q.br.y - q.bl.y]
  const den = dx1 * dy2 - dx2 * dy1
  const [g, h] = [(sx * dy2 - dx2 * sy) / den, (dx1 * sy - sx * dy1) / den]
  return ((q.tr.y - q.tl.y + g * q.tr.y) * s + (q.bl.y - q.tl.y + h * q.bl.y) * t + q.tl.y) / (g * s + h * t + 1)
}

/** Where the printed title's ink stands on screen, in document px: its highest and lowest points. Null without the scene's corners. */
export function titleSpan(record: number): { top: number; bottom: number } | null {
  const q = geometry.head
  if (!q) return null
  const lines = titleInk(record)
  const ys = lines.flatMap((l) => [fallY(q, l.x0, l.top), fallY(q, l.x1, l.top), fallY(q, l.x0, l.bottom), fallY(q, l.x1, l.bottom)])
  return { top: Math.min(...ys), bottom: Math.max(...ys) }
}

/**
 * §B3: how many rows of the held head are out. d = J's distance below the bail; T = d at the
 * moment the printed title's top edge meets the bail (the design's 448u where the scene gives
 * no corners). The library's helper turns the two into whole rows.
 */
export function heldRows(record: number | null): RunHeadRows {
  if (record === null || geometry.foldY <= 0) return 0
  const u = unit()
  const span = titleSpan(record)
  const threshold = span ? geometry.foldY - span.top : 448 * u
  return getRunHeadRows(geometry.foldY - window.scrollY - BAIL, threshold, u, reducedMotion())
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function useMachine(
  webgl: boolean | null,
  rootRef: RefObject<HTMLDivElement | null>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  handlers: RefObject<MachineHandlers>,
): { machine: RefObject<Machine | null>; ready: boolean; lost: boolean } {
  const machine = useRef<Machine | null>(null)
  const [ready, setReady] = useState(false)
  const [lost, setLost] = useState(false)

  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    const sheet = root?.querySelector<HTMLElement>('[data-feed-sheet]')
    if (!webgl || !root || !canvas || !sheet) return
    let scene: FeedScene | null = null
    let disposed = false
    const set = (name: string, px: number | undefined) => {
      if (px !== undefined && Number.isFinite(px)) root.style.setProperty(name, `${px.toFixed(2)}px`)
    }

    // The scene stands its camera where the 3D sheet's last stretch is exactly the DOM sheet's
    // width and position, and reports join J and its objects back.
    const sync = () => {
      if (!scene) return
      const box = sheet.getBoundingClientRect()
      scene.resize(box.width, box.left - canvas.getBoundingClientRect().left)
      const anchors = scene.anchors()
      if (Number.isFinite(anchors.foldY) && anchors.foldY > 0) {
        set('--fold-y', anchors.foldY)
        geometry.foldY = anchors.foldY
      }
      set('--sheet-right', anchors.sheetRight)
      set('--cue-x', anchors.objects.crate?.x)
      set('--cue-y', anchors.objects.crate?.y)
      set('--lamp-x', anchors.objects.lamp?.x)
      set('--lamp-y', anchors.objects.lamp?.y)
      // the DOM buttons over the lamp and the crate: their projected boxes, at least 44 x 44 px
      for (const name of ['lamp', 'crate']) {
        const [min, max, mid] = [anchors.objects[`${name}Min`], anchors.objects[`${name}Max`], anchors.objects[name]]
        if (!mid) continue
        const width = Math.max(44, min && max ? max.x - min.x : 96)
        const height = Math.max(44, min && max ? max.y - min.y : 96)
        const [cx, cy] = min && max ? [(min.x + max.x) / 2, (min.y + max.y) / 2] : [mid.x, mid.y]
        set(`--${name}-l`, cx - width / 2)
        set(`--${name}-t`, cy - height / 2)
        set(`--${name}-w`, width)
        set(`--${name}-h`, height)
      }
      set('--plate-x0', anchors.plate?.left)
      set('--plate-x1', anchors.plate?.right)
      geometry.head = anchors.head ?? debugHead(scene)
      geometry.rows = anchors.rows ?? DEFAULT_ROWS
      // Read by the capture scripts: the anchors, each printed title's span on screen (§B3) and the head panel's corners.
      root.dataset.anchors = JSON.stringify(anchors)
      root.dataset.titles = JSON.stringify(PROJECTS.map((_, i) => titleSpan(i)))
      root.dataset.head = JSON.stringify(geometry.head)
      window.dispatchEvent(new Event(GEOMETRY_EVENT))
    }

    const onLost = (event: Event) => {
      event.preventDefault()
      setLost(true)
    }
    // The context is back (three.js rebuilds its GL state on this same event). The scene prints
    // on demand, so ask it for a whole frame: the tape re-uploaded, and the park call re-bakes the
    // shadows. The stage goes live again only once that frame has been drawn (§A1).
    const onRestored = () => {
      scene?.reprint()
      scene?.carriage(0)
      requestAnimationFrame(() => requestAnimationFrame(() => !disposed && setLost(false)))
    }
    canvas.addEventListener('webglcontextlost', onLost)
    canvas.addEventListener('webglcontextrestored', onRestored)

    void loadScene().then(({ createFeedScene, placeholder }) => {
      if (disposed) return
      root.dataset.scene = placeholder ? 'placeholder' : 'live'
      // the twin's fits, from the painter's own measure (fonts are loaded: loadScene waited)
      const name = nameLayout()
      root.style.setProperty('--name-k', name.size.toFixed(2))
      root.style.setProperty('--name-y', name.nameTop.toFixed(2))
      root.style.setProperty('--role-y', name.roleTop.toFixed(2))
      PROJECTS.forEach((project, i) => root.style.setProperty(`--title-k-${i}`, fitTitle(project.title).toFixed(2)))

      const printed = createPrinted(DEFAULT_ROWS)
      scene = createFeedScene(canvas, {
        printed,
        reducedMotion: reducedMotion(),
        onEvent(event) {
          if (disposed) return
          if (event.type === 'ready') {
            sync()
            setReady(true)
          }
          handlers.current.onEvent(event)
        },
      })
      // the scene owns the fall's length; the tape follows it before the first frame is drawn
      const reported = scene.anchors().rows
      const rows = reported && reported.H > 0 && reported.F >= 0 ? reported : DEFAULT_ROWS
      printed.height = (rows.H + rows.F) * ROW_U * SCALE
      root.style.setProperty('--rows-h', String(rows.H))
      root.style.setProperty('--rows-f', String(rows.F))
      machine.current = { scene, printed, rows }
      handlers.current.onCreate(machine.current)
      sync()
    })
    // The plate is 100% x 1080u, so it changes with either viewport dimension.
    const observer = new ResizeObserver(sync)
    observer.observe(canvas)
    return () => {
      disposed = true
      observer.disconnect()
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      machine.current = null
      scene?.dispose()
    }
  }, [webgl, rootRef, canvasRef, handlers])

  return { machine, ready, lost }
}
