// Run with node --import tsx components/feed/scene/needle-devices.test.ts.
import assert from 'node:assert/strict'

import { armYaw, RECORD } from './deck'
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
console.log('needle-devices.test.ts: ok')
