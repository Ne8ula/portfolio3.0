'use client'

// FEED TABLE stage (direction.md §2, §7, §14): the home page's glue between
// A's scene (canvas) and B's printed sheet (DOM). SSR renders the whole S0
// sheet; the scene mounts after a WebGL probe. No three.js import here.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'

import type { FeedScene, FeedState, SceneEvent } from '@/components/feed/contract'
import { Bail, ContactLinks, FormPerf, ListingTable, ProjectSheet, Sheet, SummarySheet, Tabs } from '@/components/print'
import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'

import css from './feed-stage.module.css'
import { loadScene } from './scene-loader'
import { navigateFeed, parseFeedState, stateName, useFeedState } from './url-state'

const CUE = {
  S0: 'PICK A RECORD FROM THE CRATE',
  S1: 'CHOOSE A SLEEVE — OR PRESS 1–6',
} as const

// -- WebGL probe (copied from components/cockpit/cockpit-entry.tsx) ----------
let webglProbe: boolean | null = null
function probeWebGL(): boolean {
  if (webglProbe === null) {
    try {
      const canvas = document.createElement('canvas')
      webglProbe = Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
    } catch {
      webglProbe = false
    }
  }
  return webglProbe
}
const noSubscribe = () => () => {}

function placeLabel(state: FeedState): string {
  if (state.record === null) return 'SHEET 00 — DESK'
  const number = String(state.record + 1).padStart(2, '0')
  return `SHEET ${number} / 06 — ${PROJECTS[state.record].title.toUpperCase()}`
}

export function FeedStage() {
  const state = useFeedState()
  // null on the server and during hydration: SSR always paints the stage (§9 E1).
  const webgl = useSyncExternalStore<boolean | null>(noSubscribe, probeWebGL, () => null)
  const [ready, setReady] = useState(false)

  const rootRef = useRef<HTMLDivElement>(null)
  const plateRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const nameRef = useRef<HTMLHeadingElement>(null)
  const sceneRef = useRef<FeedScene | null>(null)
  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
  }, [state])

  // §7 transitions the stage can already make; C2 adds S3, Escape, digits and feed:last.
  const go = useCallback((next: FeedState) => {
    const from = stateName(stateRef.current)
    // S0 -> S1/S2 and any -> S0 push; S1 <-> S2 and record swaps replace.
    const push = from === 'S0' || (next.view === 'desk' && next.record === null)
    navigateFeed(next, push ? 'push' : 'replace')
  }, [])

  // Scene lifetime: one per mount of the home tree.
  useEffect(() => {
    const root = rootRef.current
    const plate = plateRef.current
    const canvas = canvasRef.current
    const sheet = root?.querySelector<HTMLElement>('[data-feed-sheet]')
    if (!webgl || !root || !plate || !canvas || !sheet) return
    let scene: FeedScene | null = null
    let disposed = false

    // The scene solves its strip width from the DOM sheet's px width (§3 Fold J)
    // and reports J back; the lip then hangs from --fold-y.
    const sync = () => {
      if (!scene) return
      scene.resize(sheet.getBoundingClientRect().width)
      const anchors = scene.anchors()
      if (Number.isFinite(anchors.foldY) && anchors.foldY > 0) {
        root.style.setProperty('--fold-y', `${anchors.foldY}px`)
      }
      // Read by the capture script to measure the mismatch at J.
      root.dataset.anchors = JSON.stringify({ foldY: anchors.foldY, sheetLeft: anchors.sheetLeft, sheetRight: anchors.sheetRight })
    }
    const onEvent = (event: SceneEvent) => {
      if (disposed) return
      if (event.type === 'ready') {
        sync()
        setReady(true)
      } else if (event.type === 'pick') {
        const current = stateRef.current
        if (event.target === 'crate') go({ view: 'crate', record: current.record })
        else if (event.target === 'sleeve' && event.index !== undefined) go({ view: 'desk', record: event.index })
      }
      // 'hover' (callout, cursor) and 'busy' (skip rule) are C2.
    }

    void loadScene().then(({ createFeedScene, paintCover, placeholder }) => {
      if (disposed) return
      root.dataset.scene = placeholder ? 'placeholder' : 'live'
      scene = createFeedScene(canvas, {
        paintCover,
        onEvent,
        reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      })
      sceneRef.current = scene
      scene.setState(stateRef.current, { instant: true })
      sync()
    })
    // The plate is 100% x 1080u, so it changes with either viewport dimension.
    const observer = new ResizeObserver(sync)
    observer.observe(plate)
    return () => {
      disposed = true
      observer.disconnect()
      sceneRef.current = null
      scene?.dispose()
    }
  }, [webgl, go])

  useEffect(() => {
    sceneRef.current?.setState(state)
  }, [state])

  // Fit the name to 648u (§2). The factor is in u, so it survives every resize.
  useEffect(() => {
    let cancelled = false
    void document.fonts.ready.then(() => {
      const root = rootRef.current
      const name = nameRef.current
      const sheet = root?.querySelector<HTMLElement>('[data-feed-sheet]')
      if (cancelled || !root || !name || !sheet) return
      const u = sheet.getBoundingClientRect().width / 760
      const width = name.getBoundingClientRect().width
      const size = parseFloat(getComputedStyle(name).fontSize)
      if (u > 0 && width > 0 && size > 0) {
        root.style.setProperty('--name-k', ((size / u) * ((648 * u) / width)).toFixed(2))
      }
    })
    return () => {
      cancelled = true
    }
  }, [state.record])

  // B's tabs are real route links (`/projects/<slug>`, `/`); on the stage a plain
  // click plays that record instead (§7 S0/S2). Modified clicks keep the route link.
  const onTabClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const link = (event.target as HTMLElement).closest('a')
    if (!link) return
    const url = new URL(link.href)
    if (url.origin !== window.location.origin) return
    const slug = url.pathname.match(/^\/projects\/([^/]+)\/?$/)?.[1] ?? null
    if (slug === null && url.pathname !== '/') return
    event.preventDefault()
    go({ view: 'desk', record: slug === null ? null : parseFeedState(`?record=${slug}`).record })
  }

  // No WebGL: `/` is the summary sheet (§7 S7, §9). Stage 3 finishes this path.
  if (webgl === false) return <SummarySheet offline />

  const name = stateName(state)
  const project = state.record === null ? null : PROJECTS[state.record]

  return (
    <div
      ref={rootRef}
      className={css.root}
      data-feed-stage=""
      data-feed-state={name}
      data-feed-ready={ready ? 'true' : 'false'}
    >
      <a className={css.skip} href="#sheet">
        Skip to the sheet
      </a>
      <Bail place={placeLabel(state)} desk={project === null} />
      <main className={css.main}>
        <div ref={plateRef} className={css.plate} aria-hidden="true">
          <canvas ref={canvasRef} className={css.canvas} />
          <div className={css.plateBox}>
            <i className="tick tick-tl" />
            <i className="tick tick-tr" />
            <i className="tick tick-bl" />
            <i className="tick tick-br" />
          </div>
        </div>
        <Sheet id="sheet" className={css.sheet} data-feed-sheet="">
          <section className={css.lip} data-feed-lip={project ? 'project' : 'name'}>
            {project ? (
              <ProjectSheet project={project} mode="lip" />
            ) : (
              <>
                <h1 ref={nameRef} className={`display ${css.name}`}>
                  {PROFILE.name}
                </h1>
                <p className={`label ${css.role}`}>{PROFILE.targetRole}</p>
              </>
            )}
            {/* S2's cue is B's OPEN THE SHEET stub in the project head (§10 E5c); no second line. */}
            {name !== 'S2' && (
              <p className={`label ${css.cue}`} data-feed-cue="">
                {CUE[name]}
              </p>
            )}
          </section>
          <FormPerf label="01 Projects" id="projects" />
          <div className="sheet-inset">
            <ListingTable compact />
          </div>
          <FormPerf label="02 Contact" id="contact" />
          <div className={`sheet-inset ${css.foot}`}>
            <ContactLinks />
          </div>
          <FormPerf label="End of sheet" />
          <div className="sheet-tabs-rail" onClick={onTabClick}>
            <Tabs current={state.record} />
          </div>
        </Sheet>
      </main>
    </div>
  )
}
