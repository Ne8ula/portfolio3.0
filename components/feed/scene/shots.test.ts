// Run with node --import tsx components/feed/scene/shots.test.ts (uppercase C: cwd).
// vitest.config.ts only includes tests/unit/, which is outside this spike's ownership.
import assert from 'node:assert/strict'

import { fade } from './marks'
import { cutFor } from './shots'

// amendment 01 §A3: every forward row has its own device and its Time; Back is the same device, backward
const forward = [cutFor('MAIN', 'CRATE'), cutFor('CRATE', 'DECK'), cutFor('DECK', 'T1'), cutFor('T1', 'T2'), cutFor('DECK', 'ASK')]
assert.deepEqual(forward.map((c) => c.kind), ['riffle', 'flight', 'drop', 'slip', 'leaf'])
assert.deepEqual(forward.map((c) => c.ms), [400, 700, 400, 400, 600])
assert.ok(forward.every((c) => !c.back))
assert.equal(cutFor('DECK', 'T1').pre, 100)
const back = [cutFor('CRATE', 'MAIN'), cutFor('DECK', 'CRATE'), cutFor('T1', 'DECK'), cutFor('ASK', 'DECK')]
assert.deepEqual(back.map((c) => [c.kind, c.back, c.ms]), [['riffle', true, 300], ['flight', true, 500], ['drop', true, 300], ['leaf', true, 400]])
// a change that is no row of the table is the lens alone
assert.equal(cutFor('MAIN', 'DECK').kind, 'travel')

// a mark shrinks to nothing over its last two steps
assert.deepEqual([0, 1, 2, 3].map((i) => fade(i, 4)), [1, 1, 2 / 3, 1 / 3])
console.log('shots.test.ts: ok')
