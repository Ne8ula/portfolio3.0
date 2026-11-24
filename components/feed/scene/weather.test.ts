// Run with node --import tsx components/feed/scene/weather.test.ts (uppercase C: cwd), as shots.test.ts is.
import assert from 'node:assert/strict'

import * as THREE from 'three'

import { INK_DARK } from './inks'
import { ROOF, ROOF_SEQ, buildRoof, roofPlan, roofPose } from './roof'
import { createWeather, hull, inHull, weatherClock } from './weather'
import type { WeatherView } from './weather'

// round 4c, the awning (amendment 02 §B2's timings kept): at rest nothing; blueprint 1.6 s, wireframe 1.4 s, object 1.8 s, at 12 steps a second
const END = ROOF_SEQ.end
assert.equal(END, 2600)
// round 8: the clock's rule (amendment 07: it runs in MAIN only, and stands while a change is in flight), ahead of the two blocks below that fail (the roof's, the cycle's timings)
assert.deepEqual([weatherClock('MAIN', true, false, 16), weatherClock('MAIN', true, true, 16), weatherClock('MAIN', false, false, 16), weatherClock('CRATE', true, false, 16), weatherClock('DECK', true, false, 16)], [16, 0, 0, 0, 0])
console.log('weather.test.ts: the clock runs in MAIN only: ok')
assert.equal(roofPose(0).phase, 'none')
const steps = Array.from({ length: Math.round(END / ROOF_SEQ.step) + 1 }, (_, i) => roofPose((i + 1) * ROOF_SEQ.step + 1))
// direction 04 amendment 01 §8: the build is 2,600 ms on a 100 ms grid: the drawing to 1,900, then the cloth; the sides fill one at a time, never emptying
assert.deepEqual([...new Set(steps.map((p) => p.phase))], ['blueprint', 'object', 'done'])
assert.ok(steps.every((p, i) => !i || (p.fill >= steps[i - 1].fill && p.fill - steps[i - 1].fill <= 1 && p.solid >= steps[i - 1].solid)))
assert.ok(steps.every((p) => (p.fill === 0 || (p.under && p.solid === 2)) && (p.phase !== 'blueprint' || (p.solid === 0 && p.fill === 0))))
// the drawing holds 44 segments or more at its fullest, and loses none before 2,000 ms
const roofTest = buildRoof(roofPlan([[-600, 600, -200, 300]], -450), 270)
const segs = Array.from({ length: 21 }, (_, k) => roofTest.segments(k * 100))
assert.ok(Math.max(...segs) >= 44 && segs.every((n, k) => !k || n >= segs[k - 1]), `segments ${segs.join(' ')}`)
const done = roofPose(END)
assert.deepEqual([done.phase, done.solid, done.under, done.fill], ['done', 2, true, 4])
// round 5: the awning's outline on a frame is a hull: a square with a point inside it; in it, near it (pad), out of it
const square = hull([[0, 0], [10, 0], [5, 5], [10, 10], [0, 10]])
assert.equal(square.length, 4)
assert.deepEqual([inHull([5, 5], square), inHull([12, 5], square), inHull([12, 5], square, 4), inHull([-1, -1], square)], [true, false, true, false])
// round 5: ribs and a fabric edge: every side is cut into panels (two parts by turns) and carries a valance of six cuts a bay
// (round 8: this block fails on the roof as built, and has since round 6; it is still a fail, thrown at the file's end, so the cases after it run)
let roofFail: unknown = null
try {
  const roof = buildRoof(roofPlan([[-600, 600, -200, 300]], -450), 270)
  assert.ok(roof.sides.every((side) => side.ribs >= 4 && side.parts.length === 3 && side.parts[0].faces.length + side.parts[1].faces.length === side.ribs + 1 && side.parts[2].faces.length === side.ribs * ROOF.cuts && side.parts[2].both))
  // no face has three corners in a line or on a point (its normal is taken from the first, second and fourth)
  for (const f of roof.sides.flatMap((side) => side.parts.flatMap((part) => part.faces))) {
    const [a, b, d] = [f.p[0], f.p[1], f.p[3]]
    const n = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])]
    assert.ok(Math.hypot(...n) > 1)
  }
  // every plane's panels are on its plane: the cloth's corners stand between the edge's top and the ridge
  assert.ok(roof.sides.flatMap((side) => [...side.parts[0].faces.slice(1), ...side.parts[1].faces]).every((f) => f.p.every((q) => q[1] >= ROOF.eave + ROOF.band - 1e-6 && q[1] <= ROOF.eave + ROOF.band + ROOF.rise + 1e-6)))
  // the valance hangs from the edge's foot, 16 mm at a rib and 50 at the middle of a bay
  const hangs = roof.sides.flatMap((side) => side.parts[2].faces.flatMap((f) => f.p.map((q) => ROOF.eave - q[1])))
  assert.deepEqual([Math.min(...hangs), Math.round(Math.max(...hangs))], [0, ROOF.hem + ROOF.swag])
} catch (e) {
  roofFail = e
}

// the cycle on a 60 Hz clock: CLEAR (the first, 20 s), RAIN COMING 3, RAIN 30, CLEARING 4: no fog (round 5)
const view = (): WeatherView => ({
  cam: [0, 1000, 2000],
  fwd: [0, 0, -1],
  right: [1, 0, 0],
  up: [0, 1, 0],
  f: 2000,
  near: 30,
  frame: { x0: 0, x1: 1776, h: 1080 },
  proj: (p) => [888 + p[0], 1080 - p[1]],
  ray: () => [0, 0, -1],
  keep: [],
  zones: [],
  awn: 'object',
  plinth: [0, 0, 0, 0],
  disc: [0, 0, 0, 0],
})
void view // (amendment 01 §7: `tick` no longer asks for the lens; `draw` does)
const run = (reduced = false) => {
  const sent: [string, boolean, number][] = []
  let now = 0
  const w = createWeather({ scene: new THREE.Scene(), pal: INK_DARK, reduced, foot: [], emit: (state, held) => sent.push([state, held, Math.round(now / 100) / 10]) })
  const go = (ms: number, busy = false) => {
    for (const end = now + ms; now < end; now += 1000 / 60) w.tick(now, busy ? 0 : 1000 / 60, 1000 / 60)
  }
  return { w, sent, go }
}
{
  const { w, sent, go } = run()
  go(58000)
  assert.deepEqual(sent, [['RAIN COMING', false, 20], ['RAIN', false, 23], ['CLEARING', false, 53], ['CLEARING', false, 56.6], ['CLEAR', false, 57]]) // CLEARING is sent again when the roof has gone (from 0.4 s, in 3.2 s)
  // the second CLEAR lasts 40 s, and the cycle goes round
  go(41000)
  assert.deepEqual(sent[5], ['RAIN COMING', false, 97])
  go(37000)
  assert.equal(w.info.state, 'CLEAR')
  assert.equal(w.info.awning, 0)
  assert.equal(w.roofSolids as unknown, null)
  // one control: a named state holds where it is (the clock stands), `auto` lets it go on
  w.set('clear', false)
  go(60000)
  assert.equal(w.info.state, 'CLEAR')
  assert.equal(w.info.held, true)
  // the way to a held state plays: the roof is up before RAIN (its 4.8 s arrival in 2.8 s, from 0.2 s in), and RAIN stays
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
  assert.deepEqual([w.roofSolids?.eave.length, w.roofSolids?.post.length], [4, 4]) // the awning's solids while rain is coming or falling
  assert.ok(w.info.landedWhenOut !== null && w.info.landedWhenOut <= 3)
  go(60000)
  assert.equal(w.info.state, 'RAIN')
  // while the scene is busy the clock stands
  w.set('auto', false)
  const t = w.info.t
  go(5000, true)
  assert.equal(w.info.t, t)
  // amendment 07: and outside MAIN: a minute on DECK, in a track or in ASK is no time at all, so the state and its second stand
  assert.deepEqual([weatherClock('MAIN', true, false, 16), weatherClock('MAIN', true, true, 16), weatherClock('MAIN', false, false, 16)], [16, 0, 0])
  for (const shot of ['CRATE', 'DECK', 'T1', 'ASK']) {
    const before: unknown[] = [w.info.state, w.info.t]
    go(60000, weatherClock(shot, true, false, 1000 / 60) === 0)
    assert.deepEqual([w.info.state, w.info.t], before, `the weather stands in ${shot}`)
  }
  // held clear from RAIN: it clears first, and the roof has gone by the end of CLEARING
  w.set('clear', false)
  go(4100)
  assert.equal(w.info.state, 'CLEAR')
  assert.equal(w.info.awning, 0)
  // round 5: fog is no state: nothing of it is left in what the weather reports
  assert.ok(!sent.some((e) => /fog/i.test(e[0])) && !('fog' in w.info))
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
if (roofFail) {
  console.log('weather.test.ts: every case after the roof block passed; the roof block fails:')
  throw roofFail
}
console.log('weather.test.ts: ok')
