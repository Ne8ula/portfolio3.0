import { describe, expect, it } from 'vitest'
import { LANDING, landingParts, sleeveHandoff } from '@/components/feed/stage/notes-landing'

describe('twelve-step inner sleeve', () => {
  const box = { left: 120, top: 232, right: 560, bottom: 672 }
  const record = { left: 148, top: 931, right: 348, bottom: 1131 }
  it('holds a square-height blank sleeve before the unfold, with half a record at step six', () => {
    expect(LANDING).toEqual({ steps: 12, ms: 1000 / 24 })
    for (let k = 1; k <= 10; k++) {
      const p = landingParts({ k, box, record }, 1920, 1080, 128)
      expect(p.sheet.bottom - p.sheet.top).toBe(440)
      expect(p.text).toBe(false)
    }
    const half = landingParts({ k: 6, box, record }, 1920, 1080, 128)
    expect((half.disc.left + half.disc.size - box.right) / half.disc.size).toBeCloseTo(.5)
    expect((half.sheet.right - box.right) / (1920 - box.right)).toBeGreaterThan(.35)
    expect((half.sheet.right - box.right) / (1920 - box.right)).toBeLessThan(.65)
    expect(half.thumb).toBe(52.8)
  })
  it('travels square from the handoff to the cover slot in three reversible steps', () => {
    const handoff = sleeveHandoff(box)
    const frames = Array.from({ length: 4 }, (_, k) => landingParts({ k, box, handoff, record }, 1920, 1080, 128))
    expect(frames[0].cover).toEqual(handoff)
    expect(frames[3].cover).toEqual(box)
    for (let k = 1; k <= 3; k++) {
      const { cover, sheet, text } = frames[k]
      expect(cover.left).toBeLessThan(frames[k - 1].cover.left)
      expect(cover.left + cover.right).toBeLessThan(frames[k - 1].cover.left + frames[k - 1].cover.right)
      expect(cover.top).toBeLessThan(frames[k - 1].cover.top)
      expect(cover.right - cover.left).toBeCloseTo(cover.bottom - cover.top)
      expect(sheet).toEqual(cover)
      expect(text).toBe(false)
    }
    expect([3, 2, 1, 0].map(k => landingParts({ k, box, handoff, record }, 1920, 1080, 128))).toEqual([...frames].reverse())
  })
  it('seats the disc at nine and finishes the unfold at twelve', () => {
    const seated = landingParts({ k: 9, box, record }, 1920, 1080, 128)
    expect(seated.disc).toEqual({ left: 148, top: 931, size: 200 })
    const end = landingParts({ k: 12, box, record }, 1920, 1080, 128)
    expect(end.sheet).toEqual({ left: 0, top: 128, right: 1920, bottom: 1080 })
    expect(end.thumb).toBe(0)
    expect(end.text).toBe(true)
  })
})
