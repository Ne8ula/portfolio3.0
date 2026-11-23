// Run with node --import tsx components/feed/scene/breaks.test.ts (uppercase C: cwd).
// vitest.config.ts only includes tests/unit/, which is outside the scene's ownership.
import assert from 'node:assert/strict'

import { BREAK_SEEDS, BREAK_SPAN, LINES, bandOf, crossing, cv, drySlits, passSlits, widthAt } from './breaks'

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

// amendment 07 §1(d): a pass's slits: half or more open through the end edge and cover 30 to 60% of the band there; under 10% at its start
{
  for (const [span, reach] of [[240, 232], [120, 150], [70, 90], [30, 60]]) {
    const slits = passSlits(37, span, reach)
    const band = Math.max(...slits.map((s) => s.x + s.wide / 2)) - Math.min(...slits.map((s) => s.x - s.wide / 2))
    const open = slits.filter((s) => s.y - s.len / 2 < 0)
    const at = (y: number) => slits.reduce((t, s) => t + widthAt(s, y), 0) / band
    assert.deepEqual(slits, passSlits(37, span, reach))
    assert.ok(band <= span && open.length >= slits.length / 2, `pass ${span}: ${open.length} of ${slits.length} open through the end`)
    assert.ok(at(0.02 * reach) >= 0.3 && at(0.02 * reach) <= 0.6 && at(0.94 * reach) < 0.1, `pass ${span}: ground ${at(0.02 * reach).toFixed(2)} at the end, ${at(0.94 * reach).toFixed(2)} at the start`)
    console.log('pass', span, slits.length, 'slits,', open.length, 'open; ground at the end', at(0.02 * reach).toFixed(2))
  }
}
