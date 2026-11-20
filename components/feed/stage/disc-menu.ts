import { PROJECTS } from '@/lib/projects/catalog'

import type { FeedScene, FeedState, SceneEvent, ShotName } from '../contract'
// no three.js in shots.ts: the §3 rects and the §4 times have one source, shared with the scene
import { cutFor } from '../scene/shots'

export const TRACK_NAMES = ['WHAT IT IS', 'THE PROBLEM', 'THE WORK', 'OUTCOMES', 'MADE WITH'] as const
export const NUMERALS = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'] as const
export const SONG = PROJECTS.findIndex((project) => project.slug === 'songofmaka')
export const SHOTS: readonly ShotName[] = ['MAIN', 'CRATE', 'DECK', 'T1', 'T2', 'T3', 'T4', 'T5', 'ASK']

export type MenuPosition = {
  shot: ShotName
  record: number | null
  band: number | null
  track: number | null
  bar: number
  bars: number
  highlight: number
}
/**
 * Where a change stands (direction-02.md §4). The scene's clock leads: `flight` lasts until the scene reports
 * `busy: false` (the lettering is out), then the lettering arrives during `settle`. `opening` is Arrive, which the
 * lettering plays through; `bar` is a change of bar (only the body's lines arrive). `busy` is every phase but `rest`.
 */
export type MenuPhase = 'flight' | 'settle' | 'opening' | 'bar' | 'rest'
export type DiscMenuState = MenuPosition & {
  returnTo: MenuPosition | null
  phase: MenuPhase
  /** the band whose name shows lit: `band`, once the arm has reached it (§4 arm cursor) */
  lit: number | null
  busy: boolean
  instant: boolean
  arrival: number
  duration: number
}
export type MenuInput =
  | { type: 'key'; key: string }
  | { type: 'scene'; event: SceneEvent }
  | { type: 'focus-band' | 'drop-band'; index: number }
  | { type: 'press' | 'rest' | 'land' }
  | { type: 'bars'; count: number }
export type MenuEffect =
  | { type: 'setShot'; shot: ShotName; instant?: boolean }
  | { type: 'setBand'; band: number | null }
  | { type: 'setBar'; bar: number; bars: number; instant?: boolean }
  | { type: 'setFan'; on: boolean }
  | { type: 'setHighlight'; index: number | null }
  | { type: 'setState'; state: FeedState; instant?: boolean }
  | { type: 'shake'; index?: number }

/** The lettering's arrival after the scene has landed (§4: needle drop 0.4 s, text by 0.8 s), ms. */
export const SETTLE_MS = 400
const validBand = (n: number) => Number.isInteger(n) && n >= 0 && n < 5
const trackShot = (track: number): ShotName => `T${track + 1}` as ShotName
export const isTrack = (shot: ShotName) => /^T[1-5]$/.test(shot)

export function openingMenu(query = new URLSearchParams(), reduced = false): DiscMenuState {
  const requested = query.get('shot')?.toUpperCase() as ShotName
  let shot = SHOTS.includes(requested) ? requested : 'MAIN'
  const number = (key: string) => query.has(key) ? Number(query.get(key)) : NaN
  const band = number('band')
  const requestedTrack = number('track')
  const track = isTrack(shot) ? (validBand(requestedTrack) ? requestedTrack : Number(shot[1]) - 1) : null
  if (track !== null) shot = trackShot(track)
  const bar = Math.max(0, Math.min(999, Math.floor(number('bar')) || 0))
  const at = track ?? (validBand(band) ? band : null)
  return {
    shot, record: shot === 'MAIN' || shot === 'CRATE' ? null : SONG,
    band: at, lit: at, track,
    bar: track === null ? 0 : bar, bars: track === null ? 1 : bar + 1, highlight: SONG,
    returnTo: null, busy: !reduced, instant: reduced, arrival: 0,
    phase: reduced ? 'rest' : shot === 'MAIN' ? 'opening' : 'flight',
    duration: shot === 'MAIN' ? 2000 : 160,
  }
}
const atRest = (state: DiscMenuState): DiscMenuState => ({ ...state, busy: false, instant: true, phase: 'rest', lit: state.band })

export function sceneEffects(state: DiscMenuState, instant = state.instant): MenuEffect[] {
  return [
    { type: 'setState', state: { view: state.shot === 'CRATE' ? 'crate' : 'desk', record: state.record }, instant },
    { type: 'setFan', on: state.shot === 'CRATE' },
    { type: 'setHighlight', index: state.shot === 'CRATE' ? state.highlight : null },
    { type: 'setBand', band: state.band },
    { type: 'setBar', bar: state.bar, bars: state.bars, instant },
    { type: 'setShot', shot: state.shot, instant },
  ]
}

/** No DOM, timers or history: all menu decisions, including skip, are testable here. */
export function transitionMenu(current: DiscMenuState, input: MenuInput, reduced = false): { state: DiscMenuState; effects: MenuEffect[] } {
  let state = current
  const effects: MenuEffect[] = []
  const pressed = input.type === 'key' || input.type === 'press' || input.type === 'drop-band' || (input.type === 'scene' && input.event.type === 'pick')
  const skipped = pressed && current.busy
  // A press while a change of shot is in flight lands it, and the press's own change is a cut too (§4 Skip).
  // A press while only the lettering is arriving (settle, bar, the opening) lands that; its own change then plays.
  const instant = reduced || (pressed && current.phase === 'flight')
  if (skipped) {
    state = atRest(state)
    effects.push({ type: 'setShot', shot: state.shot, instant: true })
  }
  const go = (position: Partial<MenuPosition>) => {
    const duration = cutFor(state.shot, position.shot ?? state.shot).ms
    state = { ...state, ...position, arrival: state.arrival + 1, duration, busy: !instant, instant, phase: instant ? 'rest' : 'flight' }
    state.lit = state.band
    effects.push(...sceneEffects(state))
  }
  const land = () => {
    if (state.phase === 'flight') state = { ...state, phase: 'settle', lit: state.band }
    else if (state.phase === 'opening') state = atRest(state)
    else if (state.lit !== state.band) state = { ...state, lit: state.band }
  }
  const shake = (index?: number) => effects.push({ type: 'shake', index })
  const focus = (index: number) => {
    if (state.shot !== 'DECK' || !validBand(index) || index === state.band) return
    // the name lights when the arm has made its third step: the scene says when (`land`)
    state = { ...state, band: index, lit: reduced ? index : null }
    effects.push({ type: 'setBand', band: index })
  }
  const drop = (index: number) => {
    if (state.shot !== 'DECK' || !validBand(index)) return
    go({ shot: trackShot(index), track: index, band: index, bar: 0, bars: 1 })
  }
  const choose = (index: number) => {
    if (index !== SONG) { shake(index); return }
    go({ shot: 'DECK', record: SONG, highlight: SONG, band: null, track: null, bar: 0, bars: 1 })
  }
  const ask = () => {
    if (state.shot === 'ASK') return
    state = { ...state, returnTo: { shot: state.shot, record: state.record, band: state.band, track: state.track, bar: state.bar, bars: state.bars, highlight: state.highlight } }
    go({ shot: 'ASK' })
  }
  const back = () => {
    if (state.shot === 'ASK') {
      const destination = state.returnTo ?? openingMenu(new URLSearchParams('shot=DECK'), true)
      state = { ...state, returnTo: null }
      go(destination)
    } else if (isTrack(state.shot)) {
      go({ shot: 'DECK', track: null, bar: 0, bars: 1 })
    } else if (state.shot === 'DECK') {
      go({ shot: 'CRATE', record: null, band: null, track: null, highlight: state.record ?? SONG })
    } else if (state.shot === 'CRATE') {
      go({ shot: 'MAIN', record: null, band: null, track: null })
    }
  }
  if (input.type === 'rest') state = atRest(state)
  if (input.type === 'land') land()
  if (input.type === 'bars') {
    const bars = Number.isFinite(input.count) ? Math.max(1, Math.floor(input.count)) : 1
    const bar = Math.min(state.bar, bars - 1)
    if (bars !== state.bars || bar !== state.bar) {
      state = { ...state, bars, bar }
      // the lettering has counted its bars: the stylus is stood where that puts it, not moved there
      effects.push({ type: 'setBar', bar, bars, instant: true })
    }
  }
  if (input.type === 'focus-band') focus(input.index)
  if (input.type === 'drop-band') drop(input.index)
  if (input.type === 'scene') {
    const event = input.event
    if (event.type === 'busy') {
      if (!event.busy) land()
    } else if (event.type === 'hover') {
      if (event.target === 'band' && event.index !== undefined) focus(event.index)
      if (event.target === 'sleeve' && state.shot === 'CRATE' && event.index !== undefined && event.index >= 0 && event.index < 9) {
        state = { ...state, highlight: event.index }
        effects.push({ type: 'setHighlight', index: event.index })
      }
    } else if (event.type === 'pick') {
      if (event.target === 'crate' && state.shot !== 'CRATE') go({ shot: 'CRATE', track: null, band: null, bar: 0, bars: 1 })
      if (event.target === 'sleeve' && event.index !== undefined) choose(event.index)
      if (event.target === 'band' && event.index !== undefined) drop(event.index)
      if (event.target === 'ask') ask()
    }
  }
  if (input.type === 'key') {
    const key = input.key.toLowerCase()
    if (key === 'escape') back()
    else if (key === 'q') ask()
    else if (key === 'n' || key === 'f' || /^[7-9]$/.test(key)) shake(/^[7-9]$/.test(key) ? Number(key) - 1 : undefined)
    else if (state.shot === 'MAIN' && (key === 'enter' || key === ' ')) go({ shot: 'CRATE' })
    else if (state.shot === 'CRATE') {
      if (/^[1-6]$/.test(key)) choose(Number(key) - 1)
      else if (key === 'enter' || key === ' ') choose(state.highlight)
      else if (key === 'arrowup' || key === 'arrowdown') {
        state = { ...state, highlight: (state.highlight + (key === 'arrowdown' ? 1 : 8)) % 9 }
        effects.push({ type: 'setHighlight', index: state.highlight })
      }
    } else if (state.shot === 'DECK') {
      if (/^[1-5]$/.test(key)) focus(Number(key) - 1)
      else if (key === 'arrowup' || key === 'arrowdown') focus(state.band === null ? (key === 'arrowdown' ? 0 : 4) : (state.band + (key === 'arrowdown' ? 1 : 4)) % 5)
      else if (key === 'enter' || key === ' ') drop(state.band ?? 0)
    } else if (isTrack(state.shot)) {
      if (key === 'arrowleft' || key === 'arrowright') {
        const track = ((state.track ?? 0) + (key === 'arrowright' ? 1 : 4)) % 5
        go({ shot: trackShot(track), track, band: track, bar: 0, bars: 1 })
      } else if (key === 'arrowdown' || key === 'arrowup') {
        const bar = Math.max(0, Math.min(state.bars - 1, state.bar + (key === 'arrowdown' ? 1 : -1)))
        // a bar is not a change of shot: the stylus steps (§5) and only the body's lines arrive
        if (bar !== state.bar) {
          state = { ...state, bar, busy: !instant, instant, phase: instant ? 'rest' : 'bar' }
          effects.push({ type: 'setBar', bar, bars: state.bars, instant })
        }
      }
    }
  }
  // a skip's own effect is at rest in the same frame (§4 Skip): whatever it set moving in the scene lands too
  if (skipped && current.phase === 'flight' && effects.length > 1 && effects.at(-1)?.type !== 'setShot') effects.push({ type: 'setShot', shot: state.shot, instant: true })
  return { state, effects }
}

export function applyMenuEffects(scene: FeedScene | null, effects: MenuEffect[], shake: (index?: number) => void) {
  for (const effect of effects) {
    switch (effect.type) {
      case 'setShot': scene?.setShot?.(effect.shot, { instant: effect.instant }); break
      case 'setBand': scene?.setBand?.(effect.band); break
      case 'setBar': scene?.setBar?.(effect.bar, effect.bars, { instant: effect.instant }); break
      case 'setFan': scene?.setFan(effect.on); break
      case 'setHighlight': scene?.setHighlight(effect.index); break
      case 'setState': scene?.setState(effect.state, { instant: effect.instant }); break
      case 'shake':
        shake(effect.index)
        if (effect.index !== undefined) scene?.shake?.(effect.index)
        break
    }
  }
}

/** The harness forwards its existing createFeedScene.onEvent here; no second scene subscription. */
export function forwardSpikeSceneEvent(event: SceneEvent) {
  window.dispatchEvent(new CustomEvent('needle-drop:scene', { detail: event }))
}

export function bindDiscMenu({ scene, initial, reducedMotion, change, shake }: {
  scene: FeedScene | null
  initial: DiscMenuState
  reducedMotion: boolean
  change: (state: DiscMenuState) => void
  shake: (index?: number) => void
}) {
  let state = initial
  let timer: ReturnType<typeof setTimeout> | undefined
  let pointerSkipped = false
  let pendingBack = false
  let pointerTimer: ReturnType<typeof setTimeout> | undefined
  const key = 'needleDrop'
  const level = (s: DiscMenuState): number => s.shot === 'ASK' ? level({ ...s, ...(s.returnTo ?? { shot: 'DECK' }) }) + 1 : s.shot === 'MAIN' ? 0 : s.shot === 'CRATE' ? 1 : s.shot === 'DECK' ? 2 : 3
  const save = (push = false) => window.history[push ? 'pushState' : 'replaceState']({ ...window.history.state, [key]: state }, '', window.location.href)
  // One clock (§4): the scene's. Its `busy: false` lands a change; these timers only stand in for it where there is
  // no scene (/v4-lettering), where the scene had nothing to fly, or if it never reports. The settle is the lettering's own.
  const flying = () => scene?.busy?.() ?? false
  const schedule = () => {
    clearTimeout(timer)
    const wait = (ms: number) => (flying() ? ms + 400 : scene ? 0 : ms)
    if (state.phase === 'flight' || state.phase === 'opening') timer = setTimeout(() => dispatch({ type: 'land' }, false), wait(state.duration))
    else if (state.phase === 'settle' || state.phase === 'bar') timer = setTimeout(() => dispatch({ type: 'rest' }, false), SETTLE_MS)
    else if (state.lit !== state.band) timer = setTimeout(() => dispatch({ type: 'land' }, false), wait(120))
  }
  const dispatch = (input: MenuInput, history = true) => {
    const before = state
    const result = transitionMenu(state, input, reducedMotion || pointerSkipped)
    state = result.state
    applyMenuEffects(scene, result.effects, shake)
    if (state === before) return
    if (history) {
      if (level(state) < level(before)) {
        pendingBack = true
        window.history.go(level(state) - level(before))
      } else save(level(state) > level(before))
    }
    change(state)
    schedule()
  }
  const keyboard = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || (event.target instanceof HTMLElement && (event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)))) return
    if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLElement && event.target.closest('a, button') && !event.target.closest('.nd-track')) {
      press()
      return
    }
    const handled = /^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Enter| |Escape|[1-9qQnNfF])$/.test(event.key)
    if (handled) event.preventDefault()
    dispatch({ type: 'key', key: event.key })
  }
  const press = () => {
    pointerSkipped = state.phase === 'flight'
    dispatch({ type: 'press' })
    clearTimeout(pointerTimer)
    // Keep skip through the focus/click sequence of a touch or mouse press.
    pointerTimer = setTimeout(() => { pointerSkipped = false }, 500)
  }
  const sceneEvent = (event: Event) => {
    const detail = (event as CustomEvent<SceneEvent>).detail
    dispatch({ type: 'scene', event: detail }, detail.type !== 'busy' && detail.type !== 'ready')
  }
  const pop = (event: PopStateEvent) => {
    if (pendingBack) { pendingBack = false; save(); return }
    const saved = event.state?.[key] as DiscMenuState | undefined
    if (!saved || !SHOTS.includes(saved.shot)) return
    if (level(saved) < level(state)) dispatch({ type: 'key', key: 'Escape' }, false)
    else {
      state = { ...atRest(saved), arrival: state.arrival + 1 }
      applyMenuEffects(scene, sceneEffects(state, true), shake)
      change(state)
      schedule()
    }
    save()
  }
  // Direct tooling links get the same parent chain as entering from MAIN.
  if (!window.history.state?.[key]) {
    const target = state
    const depth = level(target)
    const parents: ShotName[] = ['MAIN', 'CRATE', 'DECK']
    if (target.shot === 'ASK' && target.returnTo && isTrack(target.returnTo.shot)) parents.push(target.returnTo.shot)
    for (let i = 0; i < depth; i++) {
      state = openingMenu(new URLSearchParams(`shot=${parents[i] ?? 'DECK'}`), true)
      save(i > 0)
    }
    state = target
    save(depth > 0)
  } else save()
  applyMenuEffects(scene, sceneEffects(state), shake)
  if (state.phase !== 'rest') scene?.arrive?.()
  change(state)
  schedule()
  window.addEventListener('keydown', keyboard)
  window.addEventListener('pointerdown', press, true)
  window.addEventListener('needle-drop:scene', sceneEvent)
  window.addEventListener('popstate', pop)
  return {
    dispatch,
    dispose() {
      clearTimeout(timer)
      clearTimeout(pointerTimer)
      window.removeEventListener('keydown', keyboard)
      window.removeEventListener('pointerdown', press, true)
      window.removeEventListener('needle-drop:scene', sceneEvent)
      window.removeEventListener('popstate', pop)
    },
  }
}
