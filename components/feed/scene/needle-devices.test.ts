// Run with node --import tsx components/feed/scene/needle-devices.test.ts.
import assert from 'node:assert/strict'

import { armYaw, RECORD } from './deck'
import { pickSleeve, type SleeveFace } from './pick'
import { add, cross, dot, unit } from './camera'
import { askPose, SHOTS, shotPose, type V3 } from './shots'
import { questionRadius, SINGLE } from './single'

assert.equal(SINGLE.r / RECORD.r, .59)
for (const count of [3, 5]) {
  const radii = Array.from({ length: count }, (_, i) => questionRadius(i, count))
  assert.ok(radii.every((r, i) => i === 0 || r < radii[i - 1]))
  for (const radius of radii) for (const progress of [0, 1]) assert.ok(Number.isFinite(armYaw(radius - progress * 3)))
}
assert.ok(Number.isFinite(armYaw(39)), 'blank band is reachable by the physical tonearm')
assert.equal(new Set(['T1', 'T2', 'T3', 'T4', 'T5'].map(s => JSON.stringify(shotPose(s as keyof typeof SHOTS)))).size, 5)
// Direction 04 §8: ASK is its own pose, lower and nearer than MAIN, level or up to 5 degrees upward, the gourd's mouth
// at 60% of the frame's width and 72% of its height, the figure's top under the bar.
assert.notDeepEqual(SHOTS.ASK, SHOTS.DECK, 'Ask is its own pose, no longer the deck pose')
{
  const [mouth, figureH, w] = [[465, 838, 70] as V3, 552, 1920]
  const pose = askPose(SHOTS.ASK, mouth, figureH, w)
  const fwd = unit(add(pose.t, pose.c, -1)), right = unit(cross(fwd, [0, 1, 0])), up = cross(right, fwd)
  const f = 540 / Math.tan((pose.fov * Math.PI) / 360)
  const at = (p: V3) => { const r = add(p, pose.c, -1); return [(w / 2 + (f * dot(r, right)) / dot(r, fwd)) / w, (540 - (f * dot(r, up)) / dot(r, fwd)) / 1080] }
  const [x, y] = at(mouth)
  assert.ok(Math.abs(x - .6) < .002 && Math.abs(y - .72) < .002, `the mouth stands at 60% and 72% (${x}, ${y})`)
  const pitch = (Math.asin(fwd[1]) * 180) / Math.PI
  assert.ok(pitch >= 0 && pitch <= 5, `level or up to 5 degrees upward (${pitch})`)
  assert.ok(pose.c[1] < SHOTS.MAIN.c[1], 'lower than MAIN')
  // MAIN's distance is fitted in feed-scene.ts; §3 rules its most: the 1,780 mm table at 64% of the frame's width
  assert.ok(f / dot(add(mouth, pose.c, -1), fwd) > (.64 * w) / 1780, 'nearer than MAIN: more u a mm at the gourd')
  const top = at([mouth[0], mouth[1] + figureH, mouth[2]])[1] * 1080
  assert.ok(top > 100 && top < 260, `the figure's top stands under the bar (${top}u)`)
}
// A raised front cover used to steal a rear seat, then lose it on click after the new lift.
const seats: SleeveFace[] = Array.from({ length: 6 }, (_, i) => ({ o: [i * 20, i * 30, -i * 10], up: [0, 1, 0], normal: [0, 0, 1] }))
for (let i = 0; i < 6; i++) for (let raised = 0; raised < 6; raised++) {
  const origin: [number, number, number] = [i * 20, 90 + i * 30, 100]
  const out = { index: raised, face: { ...seats[raised], o: [raised * 20, 150, -raised * 10] as [number, number, number] } }
  const hover = pickSleeve(origin, [0, 0, -1], seats, out, 100)
  assert.equal(hover?.index, i)
  assert.equal(pickSleeve(origin, [0, 0, -1], seats, { index: i, face: { ...seats[i], o: [i * 20, 150, -i * 10] } }, 100)?.index, hover.index)
}
console.log('needle-devices.test.ts: ok')
