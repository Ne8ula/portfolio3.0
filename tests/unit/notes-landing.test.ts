import { describe, expect, it } from 'vitest'
import { LANDING, landingParts } from '@/components/feed/stage/notes-landing'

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
  it('seats the disc at nine and finishes the unfold at twelve', () => {
    const seated = landingParts({ k: 9, box, record }, 1920, 1080, 128)
    expect(seated.disc).toEqual({ left: 148, top: 931, size: 200 })
    const end = landingParts({ k: 12, box, record }, 1920, 1080, 128)
    expect(end.sheet).toEqual({ left: 0, top: 128, right: 1920, bottom: 1080 })
    expect(end.thumb).toBe(0)
    expect(end.text).toBe(true)
  })
})
