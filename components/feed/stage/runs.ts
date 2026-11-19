// The two printing runs (amendment §A3, §A5), each on the one stepper: the feed between
// records and the entry. Imperative on purpose: a step writes the tape, the scene and the
// DOM column together.
import type { FeedScene } from '@/components/feed/contract'

import { geometry } from './machine'
import type { Machine } from './machine'
import { paintDom } from './paint-dom'
import { runSteps, skipOnInput } from './stepper'
import type { Run } from './stepper'
import { LIP_ROWS, ROW_U, SCALE, SHEET_U, blit, buildStack, feedLength, paintRest } from './tape'
import type { Stack } from './tape'

const FEED_STEP_MS = 40
const PRINT_STEP_MS = 50
/** The captures slow the feeds (and the entry's name feed) with `window.__feedStepScale`; the product never sets it. */
const feedScale = () => (window as unknown as { __feedStepScale?: number }).__feedStepScale || 1

let cancelPrintIn = () => {}
const PRINT_IN_MAX_STEPS = 12

/**
 * What the tape did not carry prints in after the last feed step, instead of appearing with the
 * final DOM: the pictures in L9, then the forms below it, as far as the viewport shows them.
 * A line descends from the top of L9 in whole rows, one step per feed step (two steps at
 * scroll 0; at most twelve, of several rows each, when the sheet is scrolled). The stage's CSS
 * reads `data-feed-print` (the step) and `--printed-rows`; any input completes it.
 */
function printIn(root: HTMLElement, rest: Element | undefined, rowPx: number, onEnd: () => void): boolean {
  const top = rest?.getBoundingClientRect().top ?? Infinity
  // rows of the arriving page that the viewport shows, L8 included
  const rows = Math.ceil((window.innerHeight - top) / rowPx)
  if (rows < 2) return false
  const steps = Math.min(rows - 1, PRINT_IN_MAX_STEPS)
  const show = (step: number) => {
    root.dataset.feedPrint = String(step)
    root.style.setProperty('--printed-rows', String(1 + Math.ceil((step * (rows - 1)) / steps)))
  }
  const end = () => {
    delete root.dataset.feedPrint
    root.style.removeProperty('--printed-rows')
    remove()
    cancelPrintIn = () => {}
    onEnd()
  }
  show(0)
  const run = runSteps(steps, FEED_STEP_MS * feedScale(), show, end)
  const remove = skipOnInput(run)
  cancelPrintIn = () => {
    run.cancel()
    end()
  }
  return true
}

let parking: Run | null = null
const PARK_STEPS = 4
/** Where the stage last put the carriage along the bridge: 0 parked at the right end, 1 the left end. */
let carriagePlace = 0
/** Put it there. The capture scripts read the place from `<html data-feed-carriage>`. */
function placeCarriage(scene: FeedScene, t: number) {
  carriagePlace = t
  scene.carriageAt?.(t)
  document.documentElement.dataset.feedCarriage = t.toFixed(3)
}

/**
 * Move the carriage towards `to`, at most a quarter of the bridge per tick of the clock: the
 * pace of the fastest crossing and of the trip home. A run that starts with the carriage parked
 * is placed exactly as scheduled; one that starts while it is still going home (amendment 03)
 * takes it from where it is instead of snapping it to the schedule.
 */
function carry(scene: FeedScene, to: number, ticks: number) {
  const reach = ticks / PARK_STEPS
  placeCarriage(scene, carriagePlace + Math.max(-reach, Math.min(reach, to - carriagePlace)))
}

/**
 * The carriage after a run. It parks at the right end; left standing along the bridge, it goes
 * home at four steps a crossing (the lip is clean at rest). `now`: the skip rule. `then` runs
 * once it is home.
 */
function park(scene: FeedScene, ms: number, now: boolean, then?: () => void) {
  parking?.cancel()
  parking = null
  const from = carriagePlace
  const steps = Math.ceil(from * PARK_STEPS - 1e-6)
  if (!scene.carriageAt || now || steps <= 0) {
    if (scene.carriageAt) placeCarriage(scene, 0)
    else scene.carriage?.(0)
    return then?.()
  }
  parking = runSteps(
    steps,
    ms,
    (step) => placeCarriage(scene, from * (1 - step / steps)),
    () => {
      parking = null
      then?.()
    },
  )
}

type PrintArgs = {
  scene: FeedScene
  printed: HTMLCanvasElement
  stack: Stack
  /** Rows to feed: the clock ticks once per row. */
  steps: number
  ms: number
  /** The tape has just jumped to this step: move what moves with it. */
  onRest?(rest: number): void
  /** Every tick of the clock, after the tape and the carriage. */
  onTick?(step: number, rest: number): void
  skipped(): boolean
  /** `onDone` waits for the carriage's trip home (the entry: it is over when the machine is at rest). */
  home?: boolean
  onDone(): void
}

/**
 * Print, then feed, on clean cuts (amendment 02 §B9). The clock ticks once per row as before,
 * `steps` x `ms` in all, but the tape rests only where its cut at the bridge lip is clean
 * (tape.ts): a jump of n rows is a hold of n ticks, then one jump. The carriage crosses the
 * bridge only inside holds (once in a hold of four ticks or more, there and back in one of
 * eight or more) and stands at a bridge end on every jump.
 */
function printRun({ scene, printed, stack, steps, ms, onRest, onTick, skipped, home, onDone }: PrintArgs): Run {
  const rests = [...new Set([0, ...stack.clean.map((row) => steps - row).filter((step) => step > 0 && step < steps), steps])].sort((a, b) => a - b)
  /** Per clock step: the step the tape rests on, and the carriage's place along the bridge (0 right, 1 left). */
  const restAt: number[] = [0]
  const along: number[] = [0]
  let side = 0
  for (let i = 1; i < rests.length; i++) {
    const [from, n] = [rests[i - 1], rests[i] - rests[i - 1]]
    const crossings = n >= 8 ? 2 : n >= 4 ? 1 : 0
    const out = crossings === 2 ? Math.ceil(n / 2) : n
    for (let j = 1; j <= n; j++) {
      restAt[from + j] = j < n ? from : from + n
      const k = crossings === 0 ? 0 : j <= out ? j / out : 1 - (j - out) / (n - out)
      along[from + j] = side ? 1 - k : k
    }
    if (crossings === 1) side = 1 - side
  }
  parking?.cancel()
  parking = null
  let shown = 0
  let tick = 0
  const run = runSteps(
    steps,
    ms,
    (step) => {
      if (restAt[step] !== shown) {
        shown = restAt[step]
        blit(printed, stack.canvas, steps - shown)
        scene.reprint?.()
        onRest?.(shown)
      }
      if (scene.carriageAt) carry(scene, along[step], step - tick)
      else scene.carriage?.(step)
      tick = step
      onTick?.(step, shown)
    },
    () => {
      park(scene, ms, skipped(), home ? onDone : undefined)
      if (!home) onDone()
    },
  )
  if (!home) return run
  // the trip home is part of this run: the skip rule and the cancel reach it too
  return {
    finish() {
      run.finish()
      parking?.finish()
    },
    cancel() {
      run.cancel()
      parking?.cancel()
    },
  }
}

type FeedArgs = {
  machine: Machine
  root: HTMLElement
  /** The DOM column: [new lip rows][L8-L9 of the new page][slack][old head canvas][old lip and page]. */
  column: HTMLElement
  /** The old head and floor rows as a flat canvas inside the column. */
  old: HTMLCanvasElement
  from: number | null
  to: number | null
  /** The skip rule: put the scene's objects in their end state. */
  onSkip(): void
  /** The tape is at rest. `printing`: the rest of the page is printing in, and `onPrinted` follows. */
  onDone(printing: boolean): void
  /** The print-in is over (or was cut short): the old rows under its line can go. */
  onPrinted(): void
}

/**
 * Feed `D` rows: resting on step i the 3D sheet shows the stack's rows from `D - i` and the DOM
 * column stands `D - i` rows above its place, so both are one tape at one row index, and both
 * make the same jumps on the same ticks (`printRun`).
 * Returns the cancel (unmount, or another feed taking over).
 */
export function startFeed({ machine, root, column, old, from, to, onSkip, onDone, onPrinted }: FeedArgs): () => void {
  const { scene, printed, rows } = machine
  const steps = feedLength(rows)
  const box = column.getBoundingClientRect()
  const u = box.width / SHEET_U
  // the arriving lip rows, painted from their own DOM boxes (the column is already laid out)
  const lipRoots = [column.children[0], column.children[1]].filter(Boolean)
  const stack = buildStack(rows, steps, to, from, (ctx) => paintDom(ctx, lipRoots, box, u, LIP_ROWS * ROW_U))
  old.width = stack.canvas.width
  old.height = printed.height
  old.getContext('2d')?.drawImage(stack.canvas, 0, steps * ROW_U * SCALE, old.width, old.height, 0, 0, old.width, old.height)

  // Moved by `top`, not by a transform: a transform would make the column a stacking context
  // and drop its perforations' notches under the sheet's cut edges until the last step.
  const place = (step: number) => {
    column.style.top = step < steps ? `calc(var(--rw) * ${step - steps})` : ''
  }
  cancelPrintIn()
  place(0)
  root.dataset.feedStep = root.dataset.feedRest = '0'
  let skipped = false
  const run = printRun({
    scene,
    printed,
    stack,
    steps,
    ms: FEED_STEP_MS * feedScale(),
    onRest: place,
    // the clock's step and the step the tape rests on: read by the capture scripts
    onTick(step, rest) {
      root.dataset.feedStep = String(step)
      root.dataset.feedRest = String(rest)
    },
    skipped: () => skipped,
    onDone() {
      delete root.dataset.feedStep
      delete root.dataset.feedRest
      remove()
      // set before the final DOM mounts, so that mount changes nothing on screen
      onDone(!skipped && printIn(root, lipRoots[1], ROW_U * u, onPrinted))
    },
  })
  const remove = skipOnInput({
    finish() {
      skipped = true
      onSkip()
      run.finish()
    },
    cancel() {},
  })
  return () => {
    run.cancel()
    remove()
    place(steps)
    delete root.dataset.feedStep
    delete root.dataset.feedRest
  }
}

type EntryArgs = {
  machine: Machine
  root: HTMLElement
  /** Repeat visit, or a direct load into S1 or S2: 450 ms, the panel already on the fall. */
  short: boolean
  record(): number | null
  setPrint(print: 'in' | 'live'): void
  onDone(): void
}

/**
 * Print-in: the head line (--print-y) descends from the box's top edge to J, one row per
 * 50 ms; the canvas is printed above it and the flat sheet stands below it. Then the name
 * feeds out of the bridge in H steps. Any input completes it. Returns the cancel.
 */
export function runEntry({ machine, root, short, record, setPrint, onDone }: EntryArgs): () => void {
  const { scene, printed, rows } = machine
  const u = (root.querySelector('[data-feed-sheet]')?.getBoundingClientRect().width ?? SHEET_U) / SHEET_U
  const top = 96 * u
  const fold = geometry.foldY
  const lines = short ? 9 : Math.ceil((fold - top) / (ROW_U * u))
  let run: Run
  let skipped = false

  const end = () => {
    paintRest(printed, rows, record())
    scene.reprint?.()
    root.style.removeProperty('--print-y')
    remove()
    onDone()
  }
  const printHead = () => {
    setPrint('live')
    if (short) {
      scene.carriage?.(0)
      return end()
    }
    // the head feeds onto blank paper, on the same clean cuts as any feed (the name and its role
    // in one jump); the lip does not move (blank rows feed invisibly)
    run = printRun({ scene, printed, stack: buildStack(rows, rows.H, record(), undefined), steps: rows.H, ms: FEED_STEP_MS * feedScale(), skipped: () => skipped, home: true, onDone: end })
    if (skipped) run.finish()
  }

  setPrint('in')
  root.style.setProperty('--print-y', `${top}px`)
  run = runSteps(
    lines,
    PRINT_STEP_MS,
    (step) => root.style.setProperty('--print-y', `${Math.min(fold, short ? top + ((fold - top) * step) / lines : top + step * ROW_U * u).toFixed(2)}px`),
    printHead,
  )
  const remove = skipOnInput({
    finish() {
      skipped = true
      run.finish()
    },
    cancel() {},
  })
  return () => {
    run.cancel()
    remove()
  }
}
