// Run with node --import tsx components/feed/stage/disc-menu.test.ts (uppercase C: cwd).
// vitest.config.ts only includes tests/unit/, which is outside this spike's ownership.
import assert from 'node:assert/strict'

import type { FeedScene } from '../contract'
import { applyMenuEffects, bindDiscMenu, forwardSpikeSceneEvent, openingMenu, SONG, transitionMenu, type DiscMenuState, type MenuInput } from './disc-menu'

const key = (state: DiscMenuState, value: string, reduced = true) => transitionMenu(state, { type: 'key', key: value }, reduced)
const input = (state: DiscMenuState, value: MenuInput) => transitionMenu(state, value, true)
let state = openingMenu(undefined, true)
state = key(state, 'Enter').state
assert.equal(state.shot, 'CRATE')
assert.deepEqual(key(state, '2').effects, [{ type: 'shake', index: 1 }])
state = key(state, String(SONG + 1)).state
assert.equal(state.shot, 'DECK')
assert.equal(state.record, SONG)
assert.equal(key(state, '5').state.band, 4)
state = key(state, 'ArrowDown').state
assert.equal(state.band, 0)
state = key(state, ' ').state
assert.equal(state.shot, 'T1')
state = input(state, { type: 'bars', count: 3 }).state
state = key(state, 'ArrowDown').state
assert.equal(state.bar, 1)
const beforeAsk = state
state = key(state, 'q').state
assert.equal(state.shot, 'ASK')
state = key(state, 'Escape').state
assert.equal(state.shot, beforeAsk.shot)
assert.equal(state.bar, beforeAsk.bar)
state = key(state, 'ArrowRight').state
assert.equal(state.shot, 'T2')
assert.equal(state.bar, 0)
assert.equal(key(state, 'ArrowLeft').state.shot, 'T1')
for (const expected of ['DECK', 'CRATE', 'MAIN']) {
  state = key(state, 'Escape').state
  assert.equal(state.shot, expected)
}
for (const value of ['n', 'f', '7', '8', '9']) {
  const result = key(state, value)
  assert.equal(result.state.shot, state.shot)
  assert.equal(result.effects[0]?.type, 'shake')
}
state = openingMenu(new URLSearchParams('shot=DECK'), true)
assert.equal(input(state, { type: 'focus-band', index: 2 }).state.band, 2)
assert.equal(input(state, { type: 'focus-band', index: 9 }).state.band, null)
state = input(state, { type: 'scene', event: { type: 'pick', target: 'band', index: 2 } }).state
assert.equal(state.shot, 'T3')
state = { ...state, busy: true, instant: false, phase: 'flight' }
const skipped = key(state, 'ArrowRight', false)
assert.equal(skipped.state.shot, 'T4')
assert.equal(skipped.state.busy, true)
assert.equal(skipped.state.instant, false)
assert.equal(skipped.state.from, 'T3')
assert.deepEqual(skipped.effects[0], { type: 'setShot', shot: 'T3', instant: true })
assert.equal(key(state, 'a', false).state.busy, false)
// A3: the display lands inside the change; body arrival does not extend busy.
const landed = transitionMenu(state, { type: 'scene', event: { type: 'busy', busy: false } }, false).state
assert.equal(landed.phase, 'rest')
assert.equal(transitionMenu(landed, { type: 'rest' }, false).state.busy, false)
// a press while only the lettering settles lands it, and the press's own change still plays
const next = key(landed, 'ArrowRight', false)
assert.equal(next.state.phase, 'flight')
assert.equal(next.state.shot, 'T4')
// a bar is not a change of shot: the stylus steps and no arrival is counted
const bars = transitionMenu(transitionMenu(landed, { type: 'bars', count: 3 }, false).state, { type: 'key', key: 'ArrowDown' }, false)
assert.equal(bars.state.phase, 'bar')
assert.equal(bars.state.arrival, landed.arrival)
assert.deepEqual(bars.effects.at(-1), { type: 'setBar', bar: 1, bars: 3, instant: false })
// the arm cursor: the band's name lights when the scene says the arm is there
const deck = openingMenu(new URLSearchParams('shot=DECK'), true)
const armed = transitionMenu({ ...deck }, { type: 'focus-band', index: 3 }, false).state
assert.equal(armed.lit, null)
assert.equal(transitionMenu(armed, { type: 'land' }, false).state.lit, 3)
// the opening plays through: a press lands it and its change is not a bare cut
const opening = key(openingMenu(undefined, false), 'Enter', false)
assert.equal(opening.state.shot, 'CRATE')
assert.equal(opening.state.phase, 'flight')
assert.equal(openingMenu(new URLSearchParams('shot=bad&band=90&bar=-4'), true).shot, 'MAIN')
assert.equal(openingMenu(new URLSearchParams('shot=T3&track=4&bar=2'), true).shot, 'T5')
assert.doesNotThrow(() => applyMenuEffects(null, skipped.effects, () => {}))
import { fogPatches, protectSilk, splitSilk, type Point } from './silk'
import { faceFrom, headFrom, weatherFrom, weatherHan, weightFrom, WEATHER_STATES } from './labels'

for (const value of [null, '', ' ', 'bad', 'Infinity']) assert.equal(weightFrom(value), 500)
for (const value of [100, 400, 500, 600, 800]) assert.equal(weightFrom(String(value)), value)
assert.equal(weightFrom('99'), 100)
assert.equal(weightFrom('801'), 800)

assert.equal(faceFrom(null), '4')
assert.equal(faceFrom('bad'), '4')
for (const face of ['1', '2', '3', '4']) assert.equal(faceFrom(face), face)

assert.equal(headFrom('b'), 'b')
assert.equal(headFrom('invalid'), 'b')
assert.equal(headFrom(null), 'b')
assert.equal(headFrom('a'), 'a')
assert.equal(headFrom('c'), 'c')
assert.equal(weatherFrom('rain'), 'rain')
assert.equal(weatherFrom('RAIN'), 'auto')
assert.deepEqual(WEATHER_STATES.map(weatherHan), ['晴', '雾', '雨', '雨', '雨'])
const fogName = { left: 0, top: 0, right: 300, bottom: 200 }
const fogCharacters = [0, 100, 200].map(left => ({ ...fogName, left, right: left + 100 }))
const fogArea = (p: Point[]) => Math.abs(p.reduce((sum, a, i) => { const b = p[(i + 1) % p.length]; return sum + a.x * b.y - b.x * a.y }, 0)) / 2
const fullFog = [{ x: -100, y: -100 }, { x: 400, y: -100 }, { x: 400, y: 300 }, { x: -100, y: 300 }]
for (const polygons of [[], [fullFog], [fullFog, fullFog]]) {
  const samples = Array.from({ length: 101 }, (_, i) => fogPatches(polygons, fogCharacters, fogName, i * 100))
  for (const sample of samples) {
    const areas = sample.map(ps => ps.reduce((sum, p) => sum + fogArea(p), 0))
    assert.ok(areas.every(a => a / 20000 <= .6))
    assert.ok(areas.reduce((sum, a) => sum + a, 0) / 60000 <= .35)
  }
  for (let start = 0; start <= 40; start++) for (let char = 0; char < 3; char++) assert.ok(samples.slice(start, start + 60).some(s => !s[char].length))
  assert.deepEqual(fogPatches(polygons, fogCharacters, fogName, null), fogPatches(polygons, fogCharacters, fogName, null))
}
const fallback = splitSilk(300, 150, [], 3)
assert.equal(fallback.source, 'patches')
assert.equal(fallback.line, null)
const legible = (split: ReturnType<typeof splitSilk>) => {
  assert.ok(split.sharp >= .65 && split.sharp <= .8, `sharp ${split.sharp}`)
  assert.ok(split.characterSoft.every(share => share <= .5))
  assert.ok(split.patches.length >= 1 && split.patches.length <= 2)
}
legible(fallback)
for (const x of [10, 75, 150, 180, 290]) {
  const crossing = splitSilk(300, 150, [[{ x, y: -10 }, { x: x + 5, y: 170 }]], 3)
  assert.equal(crossing.source, 'edge', `panel at ${x}`)
  legible(crossing)
}
legible(splitSilk(96, 96))
for (const text of ['熊浩辰', '壹', '问']) for (const x of [-10, 10, 75, 180, 290]) {
  const split = protectSilk(splitSilk(300, 150, [[{ x, y: -10 }, { x: x + 5, y: 170 }]], text.length), 300, 150, text)
  assert.equal(split.cellSoft?.length, text.length * 9)
  assert.ok(split.cellSoft?.every(share => share <= .500001))
  if (text.startsWith('熊')) assert.deepEqual(split.cellSoft?.slice(6, 9), [0, 0, 0])
}
assert.equal(splitSilk(300, 150, [[{ x: -10, y: -10 }, { x: -10, y: 170 }]], 3).source, 'patches')
// Pointer motion never lands a change, and press + click preserves the new flight.
assert.equal(transitionMenu(state, { type: 'scene', event: { type: 'hover', target: 'band', index: 2 } }, false).state.busy, true)
const pressed = transitionMenu(state, { type: 'press' }, false).state
assert.equal(pressed.busy, false)
assert.equal(key(pressed, 'ArrowRight', false).state.busy, true)
import { boxesMeet, clearPosition, headerSolids } from './header-layout'
const viewport = { left: 12, top: 12, right: 1908, bottom: 1068 }
const label = { left: 120, top: 20, right: 520, bottom: 64 }
const hardware = { left: 300, top: 0, right: 600, bottom: 400 }
const clear = clearPosition(label, [hardware], viewport, 16)!
assert.ok(clear && !boxesMeet(clear, hardware, 15.99))
assert.ok(clear.left >= 12 && clear.top >= 12 && clear.right <= 1908 && clear.bottom <= 1068)
assert.deepEqual(clearPosition(label, [], viewport, 16), label)
assert.equal(clearPosition(label, [viewport], viewport, 16), null)
assert.deepEqual(headerSolids(null), [])
const solids = ['deck', 'roof-eave', 'roof-stack', 'roof-post', 'canopy'].map(name => ({ name, ...hardware }))
const sceneAnchors = { solids, objects: {}, foldY: 0, sheetLeft: 0, sheetRight: 0, rows: { H: 14, F: 4 } }
assert.deepEqual(headerSolids(sceneAnchors, true), [solids[0]])
assert.deepEqual(headerSolids(sceneAnchors), solids)
// Ready is synchronous when bound, and is not lost when it precedes the React handle binding.
const events = Object.assign(new EventTarget(), { history: { state: {}, replaceState() {}, pushState() {} }, location: { href: 'http://localhost:3000/v4-lettering' } })
Object.defineProperty(globalThis, 'window', { value: events, configurable: true })
Object.defineProperty(globalThis, 'document', { value: { querySelector: () => ({ dataset: {} }) }, configurable: true })
let arrivals = 0
const fake = { setState() {}, setFan() {}, setHighlight() {}, arrive() { arrivals++ } } as unknown as FeedScene
const bind = (scene: FeedScene) => bindDiscMenu({ scene, initial: openingMenu(undefined, true), reducedMotion: true, change() {}, shake() {} })
const bound = bind(fake)
assert.equal(arrivals, 0)
forwardSpikeSceneEvent({ type: 'ready' })
assert.equal(arrivals, 1)
forwardSpikeSceneEvent({ type: 'ready' })
assert.equal(arrivals, 1)
bound.dispose()
const rebound = bind(fake)
assert.equal(arrivals, 1)
rebound.dispose()
const late = bind({ ...fake })
assert.equal(arrivals, 2)
late.dispose()
Reflect.deleteProperty(globalThis, 'window')
Reflect.deleteProperty(globalThis, 'document')
console.log('disc-menu: menu, skip, validation, placement, silk and ready callback assertions passed')
