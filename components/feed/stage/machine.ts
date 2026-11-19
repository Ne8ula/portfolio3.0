// The machine: A's scene plus the tape the stage prints on it (amendment §A8).
// One per mount of the home tree. Mirrors the scene's anchors into CSS variables on the
// stage root, so every DOM part that follows projected geometry is placed by CSS.
import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'

import type { FeedScene, SceneEvent } from '@/components/feed/contract'
import { PROJECTS } from '@/lib/projects/catalog'

import { loadScene } from './scene-loader'
import { DEFAULT_ROWS, ROW_U, SCALE, createPrinted, fitName, fitTitle } from './tape'
import type { Rows } from './tape'

export type Machine = { scene: FeedScene; printed: HTMLCanvasElement; rows: Rows }
export type MachineHandlers = { onEvent(event: SceneEvent): void; onCreate(machine: Machine): void }

/** The bail's height: the document's fixed top furniture (print.css .bail). */
export const BAIL = 48
/** Join J in document px (the stage root is at the document's top). Read at input time, not in render. */
export const geometry = { foldY: 0 }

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
      // Read by the capture scripts.
      root.dataset.anchors = JSON.stringify(anchors)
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
      root.style.setProperty('--name-k', fitName().toFixed(2))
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
