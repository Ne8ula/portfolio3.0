// Run with node --import tsx components/feed/scene/breaks.test.ts (uppercase C: cwd).
// vitest.config.ts only includes tests/unit/, which is outside the scene's ownership.
import assert from 'node:assert/strict'

import { BREAK_SEEDS, BREAK_SPAN, LINES, bandOf, crossing, cv, drySlits } from './breaks'

// amendment 06 §1: 4 to 9 slits, their lengths, widths and gaps each varying, their ends staggered
for (const [name, seed] of Object.entries(BREAK_SEEDS)) {
  const [span, reach] = BREAK_SPAN[name as keyof typeof BREAK_SPAN]
  const slits = drySlits(seed, span, reach)
  assert.deepEqual(slits, drySlits(seed, span, reach), `${name}: static`)
  assert.ok(bandOf(slits).x[1] - bandOf(slits).x[0] <= span, `${name}: within ${span}u across`)
  assert.ok(slits.length >= 4 && slits.length <= 9, `${name}: ${slits.length} slits`)
  const gaps = slits.slice(1).map((s, i) => s.x - s.wide / 2 - (slits[i].x + slits[i].wide / 2))
  for (const [what, list, lo, hi] of [['lengths', slits.map((s) => s.len), 30, 240], ['widths', slits.map((s) => s.wide), 2, 16], ['gaps', gaps, 6, 90]] as const) {
    assert.ok(Math.min(...list) >= lo && Math.max(...list) <= hi, `${name}: ${what} within ${lo} to ${hi}u`)
    assert.ok(cv([...list]) >= 0.45, `${name}: ${what} vary (CV ${cv([...list]).toFixed(2)})`)
  }
  assert.ok(Math.max(...slits.map((s) => Math.abs(s.turn))) <= 8, `${name}: within 8 degrees of the bearing`)
  const far = slits.map((s) => s.y - s.len / 2)
  assert.ok(Math.max(...far) - Math.min(...far) >= Math.min(60, 0.3 * reach), `${name}: ends staggered over 60u (the crate's short break: over 33u)`)
  assert.ok(Math.abs(bandOf(slits).y[0] + 8) < 1e-9, `${name}: the longest pokes 8u past the edge`)
  for (const k of LINES) assert.ok(crossing(slits, k).widths.length >= 4, `${name}: a line at ${k} of the depth meets four slits`)
  console.log(name, slits.length, 'slits; CV of lengths, widths, gaps:', [slits.map((s) => s.len), slits.map((s) => s.wide), gaps].map((l) => cv(l).toFixed(2)).join(', '))
}
console.log('breaks: ok')
