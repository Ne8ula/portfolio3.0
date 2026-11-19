'use client'

// FEED TABLE stage (direction.md §7, amendment 01 §A1–A8): the home page's state machine
// between A's scene (canvas) and B's printed sheet (DOM). SSR renders the whole flat S0
// page; the scene mounts after a WebGL probe. No three.js import here.
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties, MouseEvent } from 'react'

import type { SceneEvent, SceneTarget } from '@/components/feed/contract'
import { Bail, RunHead, Sheet, SummarySheet, Tabs } from '@/components/print'
import type { BailProps, RunHeadRows } from '@/components/print'
import { PROJECTS } from '@/lib/projects/catalog'

import css from './feed-stage.module.css'
import { BAIL, GEOMETRY_EVENT, HELD_U, geometry, heldRows, reducedMotion, unit, useMachine } from './machine'
import type { Machine, MachineHandlers } from './machine'
import { runEntry, startFeed } from './runs'
import { Lip, ProofPlate, Rest, Twin, plainClick, sheetNumber } from './sheet-parts'
import { steppedScroll } from './stepper'
import { paintRest } from './tape'
import { LAMP_EVENT, compactTabs, probeWebGL, session, subscribeCompactTabs, subscribeLamp, useStageKeys } from './stage-input'
import { navigateStage, parseStageState, stageHref, stateName, useStageState } from './url-state'

const CUE = { S0: 'PICK A RECORD', S1: 'CHOOSE A SLEEVE · 1–6' } as const
const noSubscribe = () => () => {}
const noop = () => {}
/** The held head follows the scroll, and the geometry it is measured against (amendment 02 §B3). */
function subscribeScroll(notify: () => void): () => void {
  window.addEventListener('scroll', notify, { passive: true })
  window.addEventListener(GEOMETRY_EVENT, notify)
  return () => {
    window.removeEventListener('scroll', notify)
    window.removeEventListener(GEOMETRY_EVENT, notify)
  }
}
/** OPEN THE SHEET ends here: J stands under the bail and the whole held head. */
const openTop = () => Math.max(0, geometry.foldY - BAIL - HELD_U * unit())

/** Where the visitor is: the sheet on the fall, and the crate while it is being browsed. */
function placeLabel(record: number | null, inCrate: boolean): string {
  const sheet = record === null ? 'SHEET 00 — DESK' : `SHEET ${sheetNumber(record)} — ${PROJECTS[record].title.toUpperCase()}`
  return inCrate ? `${sheet} · RECORDS` : sheet
}

/** The road's own controls: focus on one of these (or on nothing) moves on with the state. */
const ROAD = '[data-feed-crate], [data-feed-open], [data-feed-proof], .bail-left > .stub'
const ROAD_FOCUS = { S0: '[data-feed-crate]', S1: '[data-feed-crate]', S2: '[data-feed-open]', S3: '.bail-left > .stub' } as const

export function FeedStage() {
  const state = useStageState()
  // null on the server and during hydration: SSR always paints the stage (§A5 E1).
  const webgl = useSyncExternalStore<boolean | null>(noSubscribe, probeWebGL, () => null)
  const lampOn = useSyncExternalStore(subscribeLamp, () => session.get('feed:lamp') !== 'off', () => true)
  const compact = useSyncExternalStore(subscribeCompactTabs, compactTabs, () => false)
  // whole rows of the held head, from the scroll position alone: it never pops with a state
  const held = useSyncExternalStore<RunHeadRows>(subscribeScroll, () => heldRows(state.record), () => 0)
  const name = stateName(state)
  const inCrate = name === 'S1'

  const [print, setPrint] = useState<'in' | 'live' | null>(null)
  const [entered, setEntered] = useState(false)
  const [hot, setHot] = useState<SceneTarget>(null)
  const [highlight, setHighlight] = useState<number | null>(null)
  const [wasCrate, setWasCrate] = useState(false)
  const [tape, setTape] = useState(state.record)
  const [feed, setFeed] = useState<{ from: number | null; to: number | null } | null>(null)
  // after a feed: the sheet whose rows still stand under the print-in line (amendment 03)
  const [trail, setTrail] = useState<{ from: number | null } | null>(null)

  // Entering S1 highlights the loaded record, else 01; leaving clears the plate and the lift.
  if (wasCrate !== inCrate) {
    setWasCrate(inCrate)
    setHighlight(inCrate ? (state.record ?? 0) : null)
  }

  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const columnRef = useRef<HTMLDivElement>(null)
  const oldRef = useRef<HTMLCanvasElement>(null)
  const cratePushed = useRef(false)
  const swapped = useRef(false)
  const entryShort = useRef(false)

  // -- §7 transitions ------------------------------------------------------
  const enterCrate = () => {
    if (name !== 'S0' && name !== 'S2') return
    cratePushed.current = name === 'S0'
    navigateStage({ view: 'crate', record: state.record }, name === 'S0' ? 'push' : 'replace')
  }
  const leaveCrate = () => {
    // our own push is undone rather than replaced, so browser back never repeats the desk
    if (cratePushed.current) window.history.back()
    else navigateStage({ view: 'desk', record: state.record }, 'replace')
    cratePushed.current = false
  }
  const pick = (record: number | null) => {
    setHighlight(null)
    if (name === 'S3' && record !== null) {
      swapped.current = true
      navigateStage({ view: 'desk', record, open: true }, 'push')
    } else {
      // S0 -> S2 and any -> S0 push; S1 -> S2 and record swaps replace.
      navigateStage({ view: 'desk', record }, name === 'S0' || name === 'S3' || record === null ? 'push' : 'replace')
    }
  }
  const openSheet = () => {
    // S2, and S1 with a record loaded: its lip, stub included, is still on the paper
    if (state.record === null || state.open) return
    swapped.current = false
    navigateStage({ view: 'desk', record: state.record, open: true }, 'push')
  }
  const back = () => {
    if (name === 'S1') leaveCrate()
    else if (name === 'S2') enterCrate()
    else if (name === 'S3') {
      // E10: back to this record's S2. After an in-place swap the entry behind us is another sheet.
      if (swapped.current) navigateStage({ view: 'desk', record: state.record }, 'push')
      else window.history.back()
    }
  }
  const hoverSleeve = (index: number | null) => {
    if (index !== null) setHighlight(index)
    else if (!inCrate) setHighlight(null)
  }
  const toggleLamp = () => {
    session.set('feed:lamp', lampOn ? 'off' : 'on')
    window.dispatchEvent(new Event(LAMP_EVENT))
  }

  // What listeners and the scene's callbacks read: always the latest render's.
  const live = useRef({ state, name, highlight, enterCrate, pick, openSheet, back, hoverSleeve, toggleLamp, setHighlight })
  useLayoutEffect(() => {
    live.current = { state, name, highlight, enterCrate, pick, openSheet, back, hoverSleeve, toggleLamp, setHighlight }
  })

  const handlers = useRef<MachineHandlers>({
    onCreate(machine: Machine) {
      const now = live.current.state
      entryShort.current = reducedMotion() || session.get('feed:seen') === '1' || now.record !== null || now.view === 'crate'
      // first visit: the fall is blank until the machine prints the name itself (§A5)
      paintRest(machine.printed, machine.rows, entryShort.current ? now.record : undefined)
      machine.scene.setState({ view: now.view, record: now.record }, { instant: true })
    },
    onEvent(event: SceneEvent) {
      const now = live.current
      if (event.type === 'hover') {
        setHot(event.target)
        // only the fanned crate answers the pointer sleeve by sleeve (§A2); at rest the crate is one target
        if (event.target === 'sleeve' && event.index !== undefined && now.name === 'S1') now.hoverSleeve(event.index)
      } else if (event.type === 'pick') {
        if (event.target === 'lamp') now.toggleLamp()
        else if (event.target !== 'crate' && event.target !== 'sleeve') return
        else if (now.name !== 'S1') now.enterCrate()
        // the scene's pick names the sleeve its hover showed (capture-c3-road.cjs `picking` checks all six)
        else if (event.target === 'sleeve' && event.index !== undefined) now.pick(event.index)
      }
    },
  })
  const { machine, ready, lost } = useMachine(webgl, rootRef, canvasRef, handlers)
  useStageKeys(live)

  // The tape changes only by feeding (§A0). No feed when it would not be seen: not printed
  // yet, context lost, reduced motion, or the fall scrolled out of view (§A3); then everything swaps at once.
  if (tape !== state.record) {
    setTape(state.record)
    // the fall is in view when J stands clear of the bail and of the held head under it
    const seen = print === 'live' && !lost && !reducedMotion() && geometry.foldY - window.scrollY - BAIL - held * 24 * unit() > 1
    setFeed(seen ? { from: tape, to: state.record } : null)
    setTrail(null)
  }

  // -- entry (§A5) ---------------------------------------------------------
  useEffect(() => {
    const root = rootRef.current
    if (!ready || !machine.current || !root) return
    const done = () => {
      session.set('feed:seen', '1')
      setPrint('live')
      setEntered(true)
    }
    if (reducedMotion()) return done()
    return runEntry({ machine: machine.current, root, short: entryShort.current, record: () => live.current.state.record, setPrint, onDone: done })
  }, [ready, machine])

  // -- the scene follows the state ------------------------------------------
  const lastRecord = useRef(state.record)
  useEffect(() => {
    const swappedUnseen = lastRecord.current !== state.record && !feed
    lastRecord.current = state.record
    machine.current?.scene.setState({ view: state.view, record: state.record }, { instant: swappedUnseen })
    // `feed` is read as of this change and deliberately not a dependency
  }, [state.view, state.record, machine])
  useEffect(() => {
    // a swap without a feed, and the rest state after one: the tape is this record's
    if (!entered || feed || !machine.current) return
    paintRest(machine.current.printed, machine.current.rows, state.record)
    machine.current.scene.reprint?.()
  }, [entered, feed, state.record, machine])
  // guarded: the page works while the scene's side of amendment A8 lands
  useEffect(() => void machine.current?.scene.setFan?.(inCrate), [inCrate, ready, machine])
  useEffect(() => void machine.current?.scene.setHighlight?.(highlight), [highlight, ready, machine])
  useEffect(() => void machine.current?.scene.setLamp?.(lampOn), [lampOn, ready, machine])

  // -- the feed (§A3) ------------------------------------------------------
  useLayoutEffect(() => {
    if (!feed) return
    const [root, column, old] = [rootRef.current, columnRef.current, oldRef.current]
    if (!machine.current || !root || !column || !old) return setFeed(null)
    const { scene } = machine.current
    return startFeed({
      machine: machine.current,
      root,
      column,
      old,
      from: feed.from,
      to: feed.to,
      onSkip: () => scene.setState({ view: live.current.state.view, record: live.current.state.record }, { instant: true }),
      onDone(printing) {
        setTrail(printing ? { from: feed.from } : null)
        setFeed(null)
      },
      onPrinted: () => setTrail(null),
    })
  }, [feed, machine])

  // -- open and back (§A4): the sheet is the road, opening is a scripted scroll ---------
  const wasOpen = useRef(false)
  useEffect(() => {
    const top = openTop()
    if (state.open === wasOpen.current) {
      if (state.open) window.scrollTo(0, top) // a sheet swapped in place starts at its top
      return
    }
    wasOpen.current = state.open
    steppedScroll(state.open ? top : 0, reducedMotion(), 24 * unit())
  }, [state.open, state.record])
  useEffect(() => {
    // the stage scrolls back itself, in steps; the browser must not jump first
    window.history.scrollRestoration = 'manual'
    return () => {
      window.history.scrollRestoration = 'auto'
    }
  }, [])

  // -- focus follows the road: after a transition it stands on the next state's control.
  // Focus the visitor put elsewhere (a tab, the nav, a link in the sheet) is left alone.
  const focusName = useRef(name)
  useEffect(() => {
    if (focusName.current === name) return
    focusName.current = name
    const root = rootRef.current
    const active = document.activeElement
    // not before the entry has finished: a restored record is not the visitor's move
    if (!root || root.dataset.feedEntered === undefined || (active && active !== document.body && !active.matches(ROAD))) return
    root.querySelector<HTMLElement>(ROAD_FOCUS[name])?.focus({ preventScroll: true })
  }, [name])

  // -- sessionStorage['feed:last'] (§7): `/` restores the last record ----------------
  const restored = useRef(false)
  useEffect(() => {
    if (!restored.current) {
      restored.current = true
      const last = parseStageState('/', `?record=${session.get('feed:last') ?? ''}`).record
      if (last !== null && window.location.pathname === '/' && !window.location.search) {
        navigateStage({ view: 'desk', record: last }, 'replace')
        return
      }
    }
    if (state.record === null) session.remove('feed:last')
    else session.set('feed:last', PROJECTS[state.record].slug)
  }, [state.record])

  // PREV / NEXT and the page's own return, when the sheet is a record's: stay on the stage.
  const onSheetClick = (event: MouseEvent<HTMLDivElement>) => {
    if (state.record === null || event.defaultPrevented || !plainClick(event)) return
    const link = (event.target as HTMLElement).closest('a')
    if (!link || new URL(link.href).origin !== window.location.origin) return
    const url = new URL(link.href)
    const next = parseStageState(url.pathname, url.search)
    if (next.open && next.record !== null) {
      event.preventDefault()
      pick(next.record)
    } else if (url.pathname === '/' && next.record === state.record) {
      event.preventDefault()
      if (name === 'S3') back()
      else steppedScroll(0, reducedMotion(), 24 * unit())
    }
  }

  // No WebGL: `/` is the summary sheet (§7 S7, §A5).
  if (webgl === false) return <SummarySheet offline />

  const intercept = (run: () => void) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (!plainClick(event)) return
    event.preventDefault()
    run()
  }
  const returnTo: BailProps['returnTo'] =
    name === 'S1'
      ? { href: stageHref({ view: 'desk', record: state.record }), label: 'Back to desk', onClick: intercept(back) }
      : name === 'S2'
        ? { href: stageHref({ view: 'crate', record: state.record }), label: 'Back to records', onClick: intercept(back) }
        : name === 'S3'
          ? { href: stageHref({ view: 'desk', record: state.record }), label: 'Back to the desk', onClick: intercept(back) }
          : undefined
  const sceneHover = (target: SceneTarget) => () => machine.current?.scene.setHover(target)

  return (
    <div
      ref={rootRef}
      className={css.root}
      data-feed-stage=""
      data-feed-state={name}
      data-feed-js={webgl ? '' : undefined}
      data-feed-ready={ready ? 'true' : 'false'}
      data-print={lost ? undefined : (print ?? undefined)}
      data-feed-lost={lost ? '' : undefined}
      data-feed-entered={entered ? '' : undefined}
      data-feed-lamp={lampOn ? 'on' : 'off'}
      data-hot={hot ?? undefined}
      style={{ '--run-head-height': `calc(${held * 24} * var(--u))` } as CSSProperties}
    >
      <a className={css.skip} href="#sheet">
        Skip to the sheet
      </a>
      <Bail place={placeLabel(state.record, inCrate)} desk={name === 'S0'} returnTo={returnTo} />
      <main className={css.main}>
        <div className={css.plate} aria-hidden="true">
          <canvas ref={canvasRef} className={css.canvas} />
        </div>
        {/* E1: the empty plate box and the parked head line (§A5) */}
        <div className={css.ticks} aria-hidden="true">
          <i className="tick tick-tl" />
          <i className="tick tick-tr" />
          <i className="tick tick-bl" />
          <i className="tick tick-br" />
        </div>
        <i className={css.headLine} aria-hidden="true" />
        <div className={css.flat} data-feed-flat="">
          <span className="sheet-edge sheet-edge-left" aria-hidden="true" />
          <span className="sheet-edge sheet-edge-right" aria-hidden="true" />
          <Twin record={state.record} />
        </div>
        {/* S1: the pointer passes through to the sleeves (CSS); the button keeps the keyboard's
            focus on the crate and Enter plays the highlighted sleeve */}
        {name !== 'S3' && (
          <button type="button" className={css.crateHit} data-feed-crate="" onClick={inCrate ? () => highlight !== null && pick(highlight) : enterCrate} onPointerEnter={sceneHover('crate')} onPointerLeave={sceneHover(null)} onFocus={sceneHover('crate')} onBlur={sceneHover(null)}>
            <span className={css.srOnly}>{inCrate && highlight !== null ? `Crate — play sleeve ${sheetNumber(highlight)}, ${PROJECTS[highlight].title}` : 'Crate — six records'}</span>
          </button>
        )}
        {/* the one cue, beside the thing it describes; S2's cue is the OPEN THE SHEET stub */}
        {(name === 'S0' || name === 'S1') && (
          <div className={css.callout}>
            <p className={`label ${css.calloutStub}`} data-feed-cue="">
              {CUE[name]}
            </p>
            <i className={css.leader} aria-hidden="true" />
            <i className={css.dot} aria-hidden="true" />
          </div>
        )}
        <button type="button" className={css.lamp} data-feed-lamp-button="" aria-pressed={lampOn} onClick={toggleLamp} onPointerEnter={sceneHover('lamp')} onPointerLeave={sceneHover(null)} onFocus={sceneHover('lamp')} onBlur={sceneHover(null)}>
          <span className={css.srOnly}>Lamp</span>
        </button>
        <div className={css.lampTag} aria-hidden="true">
          <p className={`label ${css.calloutStub}`}>LAMP · PULL THE CHAIN</p>
          <i className={css.leader} />
          <i className={css.dot} />
        </div>
        {highlight !== null && <ProofPlate record={highlight} onPick={pick} />}
        <Sheet id="sheet" className={css.sheet} data-feed-sheet="">
          <div className={css.clip}>
            <div ref={columnRef} className={css.column} onClick={onSheetClick}>
              <Lip record={state.record} onOpen={name === 'S3' ? undefined : openSheet} cue={!inCrate} />
              <div className={css.rest} data-feeding={feed ? '' : undefined}>
                <Rest record={state.record} />
              </div>
              {/* the sheet that was here: fed down the column, then left under the print-in line */}
              {(feed ?? trail) && (
                <div aria-hidden="true" inert className={feed ? undefined : css.trail}>
                  <div className={css.slack} />
                  <canvas ref={oldRef} className={css.oldHead} />
                  <Lip record={(feed ?? trail)!.from} onOpen={noop} />
                  <div className={`${css.rest} ${css.spent}`}>
                    <Rest record={(feed ?? trail)!.from} />
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="sheet-tabs-rail">
            <Tabs current={state.record} hrefFor={(i) => stageHref({ view: 'desk', record: i })} onPick={pick} onHover={hoverSleeve} highlighted={highlight} compact={compact} />
          </div>
        </Sheet>
      </main>
      {/* The held head (§B3): fixed under the bail, outside every feeding surface. After `main` in the
          tree, so the scene's canvas stays the stage's first canvas. S0 has no record and no held head. */}
      {state.record !== null && <RunHead project={PROJECTS[state.record]} rows={held} />}
    </div>
  )
}
