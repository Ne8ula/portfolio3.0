// The two printing runs (amendment §A3, §A5), each on the one stepper: the feed between
// records and the entry. Imperative on purpose: a step writes the tape, the scene and the
// DOM column together.
import { geometry } from './machine'
import type { Machine } from './machine'
import { paintDom } from './paint-dom'
import { runSteps, skipOnInput } from './stepper'
import type { Run } from './stepper'
import { LIP_ROWS, ROW_U, SCALE, SHEET_U, blit, buildStack, feedLength, paintRest } from './tape'

const FEED_STEP_MS = 40
const PRINT_STEP_MS = 50
/** The J-agreement capture slows the feed between records with `window.__feedStepScale`; the product never sets it. */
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
function printIn(root: HTMLElement, rest: Element | undefined, rowPx: number) {
  const top = rest?.getBoundingClientRect().top ?? Infinity
  // rows of the arriving page that the viewport shows, L8 included
  const rows = Math.ceil((window.innerHeight - top) / rowPx)
  if (rows < 2) return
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
  }
  show(0)
  const run = runSteps(steps, FEED_STEP_MS * feedScale(), show, end)
  const remove = skipOnInput(run)
  cancelPrintIn = () => {
    run.cancel()
    end()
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
  onDone(): void
}

/**
 * Feed `D` rows: at step i the 3D sheet shows the stack's rows from `D - i` and the DOM
 * column stands `D - i` rows above its place, so both are one tape at one row index.
 * Returns the cancel (unmount, or another feed taking over).
 */
export function startFeed({ machine, root, column, old, from, to, onSkip, onDone }: FeedArgs): () => void {
  const { scene, printed, rows } = machine
  const steps = feedLength(rows)
  const box = column.getBoundingClientRect()
  const u = box.width / SHEET_U
  // the arriving lip rows, painted from their own DOM boxes (the column is already laid out)
  const lipRoots = [column.children[0], column.children[1]].filter(Boolean)
  const stack = buildStack(rows, steps, to, from, (ctx) => paintDom(ctx, lipRoots, box, u, LIP_ROWS * ROW_U))
  old.width = stack.width
  old.height = printed.height
  old.getContext('2d')?.drawImage(stack, 0, steps * ROW_U * SCALE, old.width, old.height, 0, 0, old.width, old.height)

  // Moved by `top`, not by a transform: a transform would make the column a stacking context
  // and drop its perforations' notches under the sheet's cut edges until the last step.
  const place = (step: number) => {
    column.style.position = step < steps ? 'relative' : ''
    column.style.top = step < steps ? `calc(var(--rw) * ${step - steps})` : ''
  }
  cancelPrintIn()
  place(0)
  root.dataset.feedStep = '0'
  let skipped = false
  const run = runSteps(
    steps,
    FEED_STEP_MS * feedScale(),
    (step) => {
      blit(printed, stack, steps - step)
      scene.reprint?.()
      scene.carriage?.(step)
      place(step)
      root.dataset.feedStep = String(step)
    },
    () => {
      scene.carriage?.(0)
      delete root.dataset.feedStep
      remove()
      // set before the final DOM mounts, so that mount changes nothing on screen
      if (!skipped) printIn(root, lipRoots[1], ROW_U * u)
      onDone()
    },
  )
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
    scene.carriage?.(0)
    root.style.removeProperty('--print-y')
    remove()
    onDone()
  }
  const printHead = () => {
    setPrint('live')
    if (short) return end()
    // the head feeds onto blank paper; the lip does not move (blank rows feed invisibly)
    const stack = buildStack(rows, rows.H, record(), undefined)
    run = runSteps(
      rows.H,
      FEED_STEP_MS,
      (step) => {
        blit(printed, stack, rows.H - step)
        scene.reprint?.()
        scene.carriage?.(step)
      },
      end,
    )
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
