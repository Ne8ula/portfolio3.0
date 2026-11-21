// Run with node --import tsx components/feed/scene/weather.test.ts (uppercase C: cwd), as shots.test.ts is.
import assert from 'node:assert/strict'

import * as THREE from 'three'

import { INK_DARK } from './inks'
import { STEP_MS } from './marks'
import { awningPose, createWeather } from './weather'
import type { WeatherView } from './weather'

// amendment 01 §A5 awning: at rest nothing; the middle rib first, each pair two steps later; four panes flash for one
// step each, left to right, four steps apart (round 3d); the edge in three steps; out after 1 step + 0.5 + 0.67 + 0.3 s
const END = STEP_MS + 800 + 16 * STEP_MS
assert.deepEqual(awningPose(0), { rail: false, reach: [0, 0, 0, 0, 0], panes: 0, flash: -1, edge: 0 })
const early = awningPose(STEP_MS * 2.5).reach
assert.ok(early[2] > 0 && early[1] === 0 && early[3] === 0)
const steps = Array.from({ length: Math.ceil(END / STEP_MS) + 1 }, (_, i) => awningPose(i * STEP_MS + 1))
assert.deepEqual(steps.map((p) => p.flash).filter((f) => f >= 0), [0, 1, 2, 3])
assert.deepEqual([...new Set(steps.map((p) => p.edge))], [0, 1 / 3, 2 / 3, 1])
assert.deepEqual(awningPose(END), { rail: true, reach: [1, 1, 1, 1, 1], panes: 4, flash: -1, edge: 1 })
// round 3d: a pane, once set, stays: the count never falls on the way out
assert.deepEqual([...new Set(steps.map((p) => p.panes))], [0, 1, 2, 3, 4])

// the cycle on a 60 Hz clock: CLEAR (the first, 20 s), FOG 25, RAIN COMING 3, RAIN 30, CLEARING 4
const view = (): WeatherView => ({
  cam: [0, 1000, 2000],
  fwd: [0, 0, -1],
  f: 2000,
  near: 30,
  frame: { x0: 0, x1: 1776, h: 1080 },
  proj: (p) => [888 + p[0], 1080 - p[1]],
  floor: () => null,
  keep: [],
  zones: [],
  over: false,
  plinth: [0, 0, 0, 0],
  disc: [0, 0, 0, 0],
})
const run = (reduced = false) => {
  const sent: [string, boolean, number][] = []
  let now = 0
  const w = createWeather({ scene: new THREE.Scene(), pal: INK_DARK, reduced, foot: [], emit: (state, held) => sent.push([state, held, Math.round(now / 100) / 10]) })
  const go = (ms: number, busy = false) => {
    for (const end = now + ms; now < end; now += 1000 / 60) w.tick(now, busy ? 0 : 1000 / 60, 1000 / 60, view)
  }
  return { w, sent, go }
}
{
  const { w, sent, go } = run()
  go(83000)
  assert.deepEqual(sent, [['FOG', false, 20], ['RAIN COMING', false, 45], ['RAIN', false, 48], ['CLEARING', false, 78], ['CLEARING', false, 80.8], ['CLEAR', false, 82]]) // round 3d: CLEARING is sent again when the canopy has folded away
  assert.equal(w.info.awning, 0)
  assert.equal(w.canopy as unknown, null)
  // one control: a named state holds where it is (the clock stands), `auto` lets it go on
  w.set('clear', false)
  go(60000)
  assert.equal(w.info.state, 'CLEAR')
  assert.equal(w.info.held, true)
  // the way to a held state plays: the awning is out before RAIN, and RAIN stays
  w.set('rain', false)
  go(1000)
  assert.equal(w.info.state, 'RAIN COMING')
  go(3000)
  assert.equal(w.info.state, 'RAIN')
  assert.equal(w.info.awning, 1)
  assert.equal(w.canopy?.length, 4) // the canopy is a solid while rain is coming or falling
  assert.ok(w.info.landedWhenOut !== null && w.info.landedWhenOut <= 3)
  go(60000)
  assert.equal(w.info.state, 'RAIN')
  // while the scene is busy the clock stands
  w.set('auto', false)
  const t = w.info.t
  go(5000, true)
  assert.equal(w.info.t, t)
  // held clear from RAIN: it clears first, and the awning is back in by the end of CLEARING
  w.set('clear', false)
  go(4100)
  assert.equal(w.info.state, 'CLEAR')
  assert.equal(w.info.awning, 0)
  w.set('fog', true)
  assert.equal(w.info.fog, 1)
}
{
  // reduced motion: no cycle; every call cuts to a still
  const { w, sent, go } = run(true)
  go(30000)
  assert.equal(w.info.state, 'CLEAR')
  w.set('rain', true)
  assert.deepEqual([w.info.state, w.info.awning, w.info.held], ['RAIN', 1, true])
  w.set('auto', true)
  assert.deepEqual([w.info.state, w.info.awning, w.info.held], ['CLEAR', 0, false])
  assert.deepEqual(sent.map((s) => s[0]), ['RAIN', 'CLEAR'])
}
console.log('weather.test.ts: ok')
