// Run with node --import tsx components/feed/scene/weather.test.ts (uppercase C: cwd), as shots.test.ts is.
import assert from 'node:assert/strict'

import * as THREE from 'three'

import { FLOOR_Y } from './desk'
import { INK_DARK } from './inks'
import { ROOF, ROOF_SEQ, buildRoof, roofPlan, roofPose } from './roof'
import { LASTS, createWeather, hull, inHull, weatherClock } from './weather'
import type { WeatherView } from './weather'

// the awning: at rest nothing; its build is ROOF_SEQ.end, 2,600 ms (round 4c's 4.8 s of blueprint, wireframe and object went with amendment 01 §8)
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
assert.ok(steps.every((p) => p.phase !== 'blueprint' || (p.solid === 0 && p.fill === 0)))
// the drawing holds 44 segments or more at its fullest, and loses none before 2,000 ms
const roofTest = buildRoof(roofPlan([[-600, 600, -200, 300]], -450), 270)
const segs = Array.from({ length: 21 }, (_, k) => roofTest.segments(k * 100))
assert.ok(Math.max(...segs) >= 44 && segs.every((n, k) => !k || n >= segs[k - 1]), `segments ${segs.join(' ')}`)
const done = roofPose(END)
assert.deepEqual([done.phase, done.solid, done.fill], ['done', 2, 4])
// round 5: the awning's outline on a frame is a hull: a square with a point inside it; in it, near it (pad), out of it
const square = hull([[0, 0], [10, 0], [5, 5], [10, 10], [0, 10]])
assert.equal(square.length, 4)
assert.deepEqual([inHull([5, 5], square), inHull([12, 5], square), inHull([12, 5], square, 4), inHull([-1, -1], square)], [true, false, true, false])
// R41: the glazed lattice roof: two pillars that stand on the floor, five bays, a ring and an inner pane a bay, no wire and no bracket
let roofFail: unknown = null
try {
  const roof = buildRoof(roofPlan([[-600, 600, -200, 300]], -450), 270)
  assert.deepEqual([roof.counts.pillars, roof.counts.bays, roof.counts.panes, roof.counts.wires, roof.counts.brackets], [2, ROOF.bays, 2 * ROOF.bays, 0, 0])
  assert.ok(roof.posts.every(([a, b]) => a[1] === 270 && b[1] > ROOF.low - 100 && b[1] < ROOF.high))
  // no face has three corners in a line or on a point (its normal is taken from the first, second and fourth)
  for (const f of [...roof.perimeter, ...roof.lattice]) {
    const [a, b, d] = [f.p[0], f.p[1], f.p[3]]
    const n = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])]
    assert.ok(Math.hypot(...n) > 1)
  }
  // every pane lies between the roof's low and high edges, under the bars' tops
  assert.ok(roof.panes.every((q) => q.p.every((c) => c[1] > ROOF.low && c[1] < ROOF.high + ROOF.beam[1])))
} catch (e) {
  roofFail = e
}

// the cycle on a 60 Hz clock (direction 03 §5): CLEAR (the first, 20 s; 40 after it), RAIN COMING 6, RAIN 30, CLEARING 6: no fog (round 5).
// (R41: this file still held round 5's 3 s and 4 s passages and a 3.2 s removal; the cycle below is the product's, unchanged)
assert.deepEqual(LASTS, { CLEAR: 40000, 'RAIN COMING': 6000, RAIN: 30000, CLEARING: 6000 })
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
  go(63000)
  // CLEARING is sent again when the roof has gone: it leaves from 2 s into CLEARING, in ROOF_SEQ.back
  assert.equal(ROOF_SEQ.back, 1500)
  assert.deepEqual(sent, [['RAIN COMING', false, 20], ['RAIN', false, 26], ['CLEARING', false, 56], ['CLEARING', false, 59.5], ['CLEAR', false, 62]])
  // the second CLEAR lasts 40 s, and the cycle goes round
  go(41000)
  assert.deepEqual(sent[5], ['RAIN COMING', false, 102])
  go(42000) // (RAIN at 108, CLEARING at 138, the roof gone at 141.5, CLEAR at 144)
  assert.equal(w.info.state, 'CLEAR')
  assert.equal(w.info.awning, 0)
  assert.equal(w.roofSolids as unknown, null)
  // one control: a named state holds where it is (the clock stands), `auto` lets it go on
  w.set('clear', false)
  go(60000)
  assert.equal(w.info.state, 'CLEAR')
  assert.equal(w.info.held, true)
  // the way to a held state plays: the roof goes up before RAIN (its build starts 0.4 s into RAIN COMING and takes ROOF_SEQ.end, 2.6 s), and RAIN stays
  w.set('rain', false)
  go(1000)
  assert.equal(w.info.state, 'RAIN COMING')
  assert.ok(w.info.awning > 0 && w.info.awning < 1)
  // amendment 02 §B2: `W` (or a shot change) while the roof moves cuts it to the pose it was heading for
  w.set('rain', false)
  assert.equal(w.info.awning, 1)
  // §A8 test 18, as the clock is: the rain comes on as the build starts (0.4 s in) and a stream lands about every 8 ms, so some 75 had landed when the roof was cut
  // to standing, 1 s in (round 5's roof stood before the first stream: `<= 3`). That count is `landedWhenOut`, and it is kept while more land
  const out = w.info.landed
  assert.ok(Math.abs(out - 600 / 8) <= 4, `landed at the cut: ${out}`)
  go(6000)
  assert.equal(w.info.state, 'RAIN')
  assert.equal(w.info.awning, 1)
  assert.deepEqual([w.roofSolids?.eave.length, w.roofSolids?.post.length], [4, 2]) // the awning's solids while rain is coming or falling
  assert.ok(w.info.landedWhenOut !== null && Math.floor(w.info.landedWhenOut) === out && w.info.landed > out)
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
  // held clear from RAIN: it clears first (CLEARING plays its 6 s), and the roof has gone before the end of it (from 2 s, in 1.5 s)
  w.set('clear', false)
  go(3600)
  assert.deepEqual([w.info.state, w.info.awning], ['CLEARING', 0])
  go(2500)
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
{
  // R42 (briefs/r42-rain-contact.md): where a ring is a wave of the water, a quiet box over the whole frame keeps no drop off the water; and with a shore's water
  // given, a drop a turn comes down inside it, stronger where the pass draws a far ring fainter (four times at most), the others as they were
  const depth = (2000 * (1000 - FLOOR_Y)) / 520 // (so the place stands 520u under the frame's principal point: in the frame)
  const quad: [number, number, number][] = [[-300, FLOOR_Y, 1900 - depth], [-100, FLOOR_Y, 1900 - depth], [-100, FLOOR_Y, 2100 - depth], [-300, FLOOR_Y, 2100 - depth]]
  const rings = (shore: boolean) => {
    const w = createWeather({ scene: new THREE.Scene(), pal: INK_DARK, reduced: false, foot: [], emit: () => {}, waves: true })
    w.set('rain', true)
    const seen = new Map<string, number[]>()
    for (let now = 0; now < 6000; now += 1000 / 60) {
      w.tick(now, 0, 1000 / 60)
      w.draw(() => ({ ...view(), awn: 'none', quiet: [[-1e5, -1e5, 1e5, 1e5]], px: 0.2, ...(shore ? { shore: [[quad]] } : {}) }))
      for (const d of w.waves.drops) seen.set(`${d[0]},${d[1]}`, d)
    }
    return [...seen.values()]
  }
  const [plain, aimed] = [rings(false), rings(true)]
  const inQuad = (d: number[]) => d[0] > -300 && d[0] < -100 && d[1] > 1900 - depth && d[1] < 2100 - depth
  assert.ok(plain.length > 8 && plain.every((d) => d[3] === 1), `rings under a quiet box: ${plain.length}`)
  const strong = aimed.filter((d) => d[3] > 1)
  assert.ok(strong.length >= 3 && strong.every((d) => inQuad(d) && d[3] === 4), `a shore's drops: ${strong.length}`)
  assert.ok(aimed.filter((d) => d[3] === 1).length > 8)
  console.log(`weather.test.ts: the shore's drops (${strong.length} in 6 s, each inside its water): ok`)
}
{
  // R42 (briefs/r42-ring-origin.md): a drop keeps its place in the world for its life, whatever the shore's water is said to be from one frame to the next (a
  // label that changes under the pointer every 220 ms, or none). Each ring, told by the ms of the clock it landed at, is one place in every frame that holds it
  const depth = (2000 * (1000 - FLOOR_Y)) / 520
  const quadAt = (x: number): [number, number, number][] => [[x, FLOOR_Y, 1900 - depth], [x + 200, FLOOR_Y, 1900 - depth], [x + 200, FLOOR_Y, 2100 - depth], [x, FLOOR_Y, 2100 - depth]]
  const w = createWeather({ scene: new THREE.Scene(), pal: INK_DARK, reduced: false, foot: [], emit: () => {}, waves: true })
  w.set('rain', true)
  const places = new Map<string, string>()
  const moved = new Set<string>()
  const aimed = new Set<string>()
  for (let n = 0; n < 720; n++) {
    const now = (n * 1000) / 60
    w.tick(now, 0, 1000 / 60)
    const shore = [[[quadAt(-300)]], [[quadAt(100)]], null][Math.floor(n / 13) % 3]
    w.draw(() => ({ ...view(), awn: 'none', px: 0.2, ...(shore ? { shore } : {}) }))
    for (const [x, z, age, k] of w.waves.drops) {
      const id = `${Math.round((now - age * 1000) * 100)}/${k}`
      if (places.has(id) && places.get(id) !== `${x},${z}`) moved.add(id)
      places.set(id, `${x},${z}`)
      if (k > 1) aimed.add(id)
    }
  }
  assert.ok(aimed.size >= 4, `the shore's drops while its water changes: ${aimed.size}`)
  assert.equal(moved.size, 0, `rings that left their landing: ${[...moved].join(' ')}`)
  console.log(`weather.test.ts: ${places.size} rings in 12 s of changing shore water (${aimed.size} of them the shore's), each at one place for its life: ok`)
}
if (roofFail) {
  console.log('weather.test.ts: every case after the roof block passed; the roof block fails:')
  throw roofFail
}
console.log('weather.test.ts: ok')
