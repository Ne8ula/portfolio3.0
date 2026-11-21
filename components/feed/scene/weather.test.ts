// Run with node --import tsx components/feed/scene/weather.test.ts (uppercase C: cwd), as shots.test.ts is.
import assert from 'node:assert/strict'

import * as THREE from 'three'

import { INK_DARK } from './inks'
import { ROOF_SEQ, roofPose } from './roof'
import { createWeather } from './weather'
import type { WeatherView } from './weather'

// amendment 02 §B2 roof: at rest nothing; blueprint 1.6 s, wireframe 1.4 s, object 1.8 s, at 12 steps a second
const END = ROOF_SEQ.end
assert.equal(END, 4800)
assert.equal(roofPose(0).phase, 'none')
const steps = Array.from({ length: Math.round(END / ROOF_SEQ.step) + 1 }, (_, i) => roofPose((i + 1) * ROOF_SEQ.step + 1))
assert.deepEqual([...new Set(steps.map((p) => p.phase))], ['blueprint', 'wireframe', 'object', 'done'])
assert.deepEqual(['blueprint', 'wireframe', 'object'].map((ph) => steps.filter((p) => p.phase === ph).length), [19, 16, 22]) // 1.6, 1.4 and 1.8 s on a 83 ms grid: the phases turn at steps 20 (1.67 s) and 36 (3.0 s)
// posts rise the far pair first; planes fill the lower roof first and never empty; slabs light one a step, after the bands
const wire = roofPose(1700)
assert.ok(wire.posts[0] > 0 && wire.posts[1] === 0)
assert.ok(steps.every((p, i) => !i || (p.fillLower >= steps[i - 1].fillLower && p.fillUpper >= steps[i - 1].fillUpper && p.slabs - steps[i - 1].slabs <= 1 && p.slabs >= steps[i - 1].slabs)))
assert.ok(steps.every((p) => (p.fillUpper === 0 || p.fillLower === 8) && (p.slabs === 0 || (p.bandLower && p.bandUpper))))
// between two steps nothing moves
assert.deepEqual(roofPose(2010), roofPose(2080))
const done = roofPose(END)
assert.deepEqual([done.phase, done.fillLower, done.fillUpper, done.bandLower, done.bandUpper, done.slabs], ['done', 8, 8, true, true, 4])

// the cycle on a 60 Hz clock: CLEAR (the first, 20 s), FOG 25, RAIN COMING 6, RAIN 30, CLEARING 6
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
  go(88000)
  assert.deepEqual(sent, [['FOG', false, 20], ['RAIN COMING', false, 45], ['RAIN', false, 51], ['CLEARING', false, 81], ['CLEARING', false, 86.2], ['CLEAR', false, 87]]) // CLEARING is sent again when the roof has gone (from 2 s, in 3.2 s)
  assert.equal(w.info.awning, 0)
  assert.equal(w.roofSolids as unknown, null)
  // one control: a named state holds where it is (the clock stands), `auto` lets it go on
  w.set('clear', false)
  go(60000)
  assert.equal(w.info.state, 'CLEAR')
  assert.equal(w.info.held, true)
  // the way to a held state plays: the roof is up before RAIN (4.8 s from 0.4 s in), and RAIN stays
  w.set('rain', false)
  go(1000)
  assert.equal(w.info.state, 'RAIN COMING')
  assert.ok(w.info.awning > 0 && w.info.awning < 1)
  // amendment 02 §B2: `W` (or a shot change) while the roof moves cuts it to the pose it was heading for
  w.set('rain', false)
  assert.equal(w.info.awning, 1)
  go(6000)
  assert.equal(w.info.state, 'RAIN')
  assert.equal(w.info.awning, 1)
  assert.deepEqual([w.roofSolids?.eave.length, w.roofSolids?.stack.length, w.roofSolids?.post.length], [8, 4, 4]) // the roof's solids while rain is coming or falling
  assert.ok(w.info.landedWhenOut !== null && w.info.landedWhenOut <= 3)
  go(60000)
  assert.equal(w.info.state, 'RAIN')
  // while the scene is busy the clock stands
  w.set('auto', false)
  const t = w.info.t
  go(5000, true)
  assert.equal(w.info.t, t)
  // held clear from RAIN: it clears first, and the roof has gone by the end of CLEARING
  w.set('clear', false)
  go(6100)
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
