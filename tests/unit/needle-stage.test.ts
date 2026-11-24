import { describe, expect, it } from 'vitest'
import '@/components/feed/stage/needle-state.test'
import { answerRows, trackRows } from '@/components/feed/stage/needle-content'
import { PROJECTS } from '@/lib/projects/catalog'
import { PROFILE } from '@/lib/portfolio/profile'
import { readNeedle } from '@/components/feed/stage/needle-state'
import { clearPosition } from '@/components/feed/stage/header-layout'

describe('Needle Drop devices and facts', () => {
  it('restores only pressed sleeves, retaining the last played front', () => {
    expect(readNeedle('?view=crate', { raised: 8 }, 4).raised).toBe(4)
    expect(readNeedle('?view=crate', { raised: 5 }, 4).raised).toBe(5)
    expect(readNeedle('', undefined, 4).raised).toBe(4)
  })
  it('moves a contact-sized box clear of the lantern without resizing', () => {
    const card = { left: 1000, top: 132, right: 1680, bottom: 432 }
    const lantern = { left: 1400, top: 250, right: 1530, bottom: 520 }
    const placed = clearPosition(card, [lantern], { left: 20, top: 132, right: 1900, bottom: 1060 }, 80)!
    expect(placed).not.toBeNull()
    expect(placed.right - placed.left).toBe(680)
    expect(placed.bottom - placed.top).toBe(300)
    expect(Math.max(lantern.left - placed.right, placed.left - lantern.right, lantern.top - placed.bottom, placed.top - lantern.bottom)).toBeGreaterThanOrEqual(80)
  })
  it('runs the unchanged scene device assertions', async () => {
    await import('@/components/feed/scene/needle-devices.test')
  })
  it('keeps every pressed answer and track row equal to its named source', () => {
    const source = { projects: Object.fromEntries(PROJECTS.map(p => [p.slug, p])), profile: PROFILE }
    const rows = [1, 2, 3, 4, 5].flatMap(q => answerRows(q, null))
    PROJECTS.forEach((_, i) => {
      rows.push(...[6, 7, 8].flatMap(q => answerRows(q, i)))
      rows.push(...[0, 1, 2, 3, 4].flatMap(band => trackRows(i, band)))
    })
    for (const row of rows) {
      const value = row.fact.split('.').reduce<unknown>((at, key) => (at as Record<string, unknown>)[key], source)
      expect(row.text).toBe(value)
    }
  })
})
