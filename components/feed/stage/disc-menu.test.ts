// Run with node --import tsx components/feed/stage/disc-menu.test.ts (uppercase C: cwd).
// vitest.config.ts only includes tests/unit/, which is outside this spike's ownership.
import assert from 'node:assert/strict'

import { applyMenuEffects, openingMenu, SONG, transitionMenu, type DiscMenuState, type MenuInput } from './disc-menu'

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
import { splitSilk } from './silk'
import { headFrom, weatherFrom } from './labels'

assert.equal(headFrom('b'), 'b')
assert.equal(headFrom('invalid'), 'a')
assert.equal(weatherFrom('rain'), 'rain')
assert.equal(weatherFrom('RAIN'), 'auto')
const fallback = splitSilk(300, 150)
assert.equal(fallback.sharp, .62)
assert.equal(fallback.line[0].y, 93)
const crossing = splitSilk(300, 150, [[{ x: 180, y: -10 }, { x: 180, y: 170 }]])
assert.equal(crossing.source, 'edge')
assert.equal(crossing.sharp, .6)
assert.equal(splitSilk(300, 150, [[{ x: 150, y: -10 }, { x: 150, y: 170 }]]).source, '62%')
assert.equal(splitSilk(300, 150, [[{ x: -10, y: -10 }, { x: -10, y: 170 }]]).source, '62%')
// Pointer motion never lands a change, and press + click preserves the new flight.
assert.equal(transitionMenu(state, { type: 'scene', event: { type: 'hover', target: 'band', index: 2 } }, false).state.busy, true)
const pressed = transitionMenu(state, { type: 'press' }, false).state
assert.equal(pressed.busy, false)
assert.equal(key(pressed, 'ArrowRight', false).state.busy, true)
console.log('disc-menu: menu, A3 skip, query validation and silk geometry assertions passed')
