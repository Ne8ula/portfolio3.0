// Run with node --import tsx components/feed/scene/needle-devices.test.ts.
import assert from 'node:assert/strict'

import { armYaw, RECORD } from './deck'
import { pickSleeve, type SleeveFace } from './pick'
import { SHOTS, shotPose } from './shots'
import { questionRadius, SINGLE } from './single'

assert.equal(SINGLE.r / RECORD.r, .59)
for (const count of [3, 5]) {
  const radii = Array.from({ length: count }, (_, i) => questionRadius(i, count))
  assert.ok(radii.every((r, i) => i === 0 || r < radii[i - 1]))
  for (const radius of radii) for (const progress of [0, 1]) assert.ok(Number.isFinite(armYaw(radius - progress * 3)))
}
assert.ok(Number.isFinite(armYaw(39)), 'blank band is reachable by the physical tonearm')
assert.equal(new Set(['T1', 'T2', 'T3', 'T4', 'T5'].map(s => JSON.stringify(shotPose(s as keyof typeof SHOTS)))).size, 5)
assert.equal(SHOTS.ASK, SHOTS.DECK, 'Ask keeps the accepted deck pose')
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
