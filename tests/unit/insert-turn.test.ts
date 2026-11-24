import { describe, expect, it } from 'vitest'
import { LEAF_MS, LEAF_STAGGER, leafAngle } from '@/components/notes/insert-turn'
import { wholeLineWindow } from '@/components/notes/insert-scroll'

describe('the hinged insert body', () => {
  it('lifts at 60, reaches edge-on at 420, and finishes a three-part jump below 700', () => {
    expect([0, 60, 360, 420].map(leafAngle)).toEqual([0, 4, 88, 90])
    expect(leafAngle(120)).toBeLessThan(leafAngle(240))
    expect(LEAF_MS + 2 * LEAF_STAGGER).toBe(560)
  })
  it('places both scrollport edges between mixed-size glyph rows and reaches the last line', () => {
    const lines = [{ top: 3, bottom: 26 }, { top: 37, bottom: 68 }, { top: 83, bottom: 106 }, { top: 117, bottom: 148 }, { top: 163, bottom: 186 }]
    for (const scroll of [0, 15, 40, 75, 120, 999]) {
      const view = wholeLineWindow(lines, 100, scroll, 192)
      expect(view.height).toBeLessThanOrEqual(100)
      for (const edge of [view.top, view.top + view.height]) expect(lines.some(row => row.top < edge && row.bottom > edge)).toBe(false)
    }
    const last = wholeLineWindow(lines, 100, 999, 192)
    expect(last.top + last.height).toBe(192)
  })
})
