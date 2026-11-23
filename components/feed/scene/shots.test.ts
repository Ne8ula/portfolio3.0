// Run with node --import tsx components/feed/scene/shots.test.ts (uppercase C: cwd).
// vitest.config.ts only includes tests/unit/, which is outside this spike's ownership.
import assert from 'node:assert/strict'

import { fade } from './marks'
import { SHOTS, cutFor, fitPose } from './shots'

// amendment 01 §A3: every forward row has its own device and its Time; Back is the same device, backward
const forward = [cutFor('MAIN', 'CRATE'), cutFor('CRATE', 'DECK'), cutFor('DECK', 'T1'), cutFor('T1', 'T2'), cutFor('DECK', 'ASK')]
assert.deepEqual(forward.map((c) => c.kind), ['riffle', 'flight', 'drop', 'slip', 'leaf'])
assert.deepEqual(forward.map((c) => c.ms), [400, 700, 400, 400, 1350]) // direction 04 §8: the one camera move to ASK ends at 1,350 ms
assert.ok(forward.every((c) => !c.back))
assert.equal(cutFor('DECK', 'T1').pre, 100)
const back = [cutFor('CRATE', 'MAIN'), cutFor('DECK', 'CRATE'), cutFor('T1', 'DECK'), cutFor('ASK', 'DECK')]
assert.deepEqual(back.map((c) => [c.kind, c.back, c.ms]), [['riffle', true, 300], ['flight', true, 500], ['drop', true, 300], ['leaf', true, 600]])
// a change that is no row of the table is the lens alone
assert.equal(cutFor('MAIN', 'DECK').kind, 'travel')

// a mark shrinks to nothing over its last two steps
assert.deepEqual([0, 1, 2, 3].map((i) => fade(i, 4)), [1, 1, 2 / 3, 1 / 3])
// round 4b: the fitted pose keeps the view direction, holds every point in the frame by its margin, and is the shot's own when that already holds
{
  const m = SHOTS.MAIN
  const pts = [[-1200, 0, -390], [900, 0, 600], [-1200, 1700, 600], [900, 1700, -390]].map((p) => ({ p: p as [number, number, number], m: 24 }))
  const fit = fitPose(m, pts, 1920, 0)
  const dir = (s: typeof m) => s.t.map((v, i) => v - s.c[i])
  assert.deepEqual(dir(fit).map((v) => Math.round(v * 1e6)), dir(m).map((v) => Math.round(v * 1e6)))
  assert.ok(fit.c[1] > m.c[1], 'MAIN backs off upward')
  // already fitted: asked again, it stands
  const again = fitPose(fit, pts, 1920, 0)
  assert.ok(Math.hypot(...again.c.map((v, i) => v - fit.c[i])) < 1)
  assert.equal(fitPose(m, [{ p: m.t, m: 24 }], 1920, 0), m)
  // round 5: points asked to keep 480u clear on the left (the name block) all stand there, and the view direction holds
  const clear = fitPose(m, pts.map((q) => ({ ...q, left: 480 })), 1920, 0)
  const fwd = dir(clear).map((v) => v / Math.hypot(...dir(clear)))
  const right = [-fwd[2], 0, fwd[0]].map((v) => v / Math.hypot(fwd[0], fwd[2]))
  const f = 540 / Math.tan((m.fov * Math.PI) / 360)
  const xs = pts.map(({ p }) => {
    const r = p.map((v, i) => v - clear.c[i])
    return 960 + (f * r.reduce((s, v, i) => s + v * right[i], 0)) / r.reduce((s, v, i) => s + v * fwd[i], 0)
  })
  assert.ok(Math.min(...xs) >= 480 - 0.5 && Math.max(...xs) <= 1920 - 24 + 0.5, `x ${xs.map(Math.round)}`)
  assert.deepEqual(dir(clear).map((v) => Math.round(v * 1e6)), dir(m).map((v) => Math.round(v * 1e6)))
}
console.log('shots.test.ts: ok')
