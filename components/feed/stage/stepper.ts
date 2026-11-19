// The one stepper (amendment §A0 rule 3). A timer chain, not requestAnimationFrame and not
// CSS `steps()`: each step writes the tape, the scene and the DOM in one task, so they are
// presented in the same frame whether the scene draws at once or on its next animation frame.

export type Run = {
  /** Jump to the last step now (the skip rule) and call `onDone`. */
  finish(): void
  /** Stop without reaching the end state (the owner is going away). */
  cancel(): void
}

/**
 * Call `onStep(1) … onStep(steps)` every `ms`, then `onDone()`. Late timers skip steps
 * instead of drifting: `onStep` always receives the step the clock is at.
 */
export function runSteps(steps: number, ms: number, onStep: (step: number) => void, onDone: () => void): Run {
  const stepMs = ms
  const start = performance.now()
  let step = 0
  let timer = 0
  let over = false
  const end = () => {
    over = true
    window.clearTimeout(timer)
  }
  const tick = () => {
    if (over) return
    step = Math.min(steps, Math.max(step + 1, Math.floor((performance.now() - start) / stepMs)))
    onStep(step)
    if (step >= steps) {
      end()
      onDone()
    } else {
      timer = window.setTimeout(tick, Math.max(0, start + (step + 1) * stepMs - performance.now()))
    }
  }
  if (steps <= 0) {
    over = true
    onDone()
  } else {
    timer = window.setTimeout(tick, stepMs)
  }
  return {
    finish() {
      if (over) return
      end()
      onStep(steps)
      onDone()
    },
    cancel: end,
  }
}

const SKIP_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const

/** §7 skipping: any click, key or wheel finishes the run. Returns the remover. */
export function skipOnInput(run: Run): () => void {
  const skip = () => run.finish()
  for (const type of SKIP_EVENTS) window.addEventListener(type, skip, { capture: true, passive: true })
  return () => {
    for (const type of SKIP_EVENTS) window.removeEventListener(type, skip, { capture: true })
  }
}

let scrollRun: Run | null = null
let removeScrollSkip: (() => void) | null = null

/** One row a step up to this many rows (OPEN is about 29); a longer scroll takes several rows a step. */
const SCROLL_MAX_STEPS = 32

/**
 * §A4, amendment 03: scroll to `top` in whole tape rows (`row` px): one row per step, the odd
 * part of a row first, so every later step and the arrival stand a whole number of rows from
 * `top` and the held head comes out on a step. 25 ms a row, 600 ms at most; a jump under
 * reduced motion; skippable.
 */
export function steppedScroll(top: number, reducedMotion: boolean, row: number) {
  scrollRun?.cancel()
  removeScrollSkip?.()
  const from = window.scrollY
  if (reducedMotion || Math.abs(top - from) < 1 || !(row > 0)) {
    window.scrollTo(0, top)
    return
  }
  const rows = Math.ceil(Math.abs(top - from) / row - 1e-6)
  const stride = Math.ceil(rows / SCROLL_MAX_STEPS) * row * Math.sign(top - from)
  const steps = Math.ceil(rows / Math.ceil(rows / SCROLL_MAX_STEPS))
  const run = runSteps(
    steps,
    // the captures slow the scroll like the feed, with `window.__feedStepScale`; the product never sets it
    Math.min(25, 600 / steps) * ((window as unknown as { __feedStepScale?: number }).__feedStepScale || 1),
    (step) => window.scrollTo(0, Math.round(top - (steps - step) * stride)),
    () => {
      removeScrollSkip?.()
      removeScrollSkip = scrollRun = null
    },
  )
  scrollRun = run
  removeScrollSkip = skipOnInput(run)
}
