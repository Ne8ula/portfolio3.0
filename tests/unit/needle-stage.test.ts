import { describe, expect, it } from 'vitest'
import '@/components/feed/stage/needle-state.test'
import { answerRows, trackRows } from '@/components/feed/stage/needle-content'
import { PROJECTS } from '@/lib/projects/catalog'
import { PROFILE } from '@/lib/portfolio/profile'

describe('Needle Drop devices and facts', () => {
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
