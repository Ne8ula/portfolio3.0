import { expect, it } from 'vitest'
import { leadInRadii } from './lead-in'

it('starts at 0.62 D and widens by 1.32 from 20u until the gap holds at 88u', () => {
  const radii = leadInRadii(100, 1000), gaps = radii.slice(1).map((r, i) => r - radii[i]!)
  expect(radii[0]).toBeCloseTo(62)
  expect(gaps[0]).toBeCloseTo(20)
  gaps.slice(1).forEach((gap, i) => expect(gap).toBeCloseTo(Math.min(88, gaps[i]! * 1.32)))
  expect(Math.max(...gaps)).toBe(88)
  expect(radii.at(-1)).toBeLessThanOrEqual(1000)
})
