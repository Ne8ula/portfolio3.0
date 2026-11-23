import { describe, expect, it } from 'vitest'
import { PROJECTS } from '@/lib/projects/catalog'

// Amendment 06 §5 names these exact fields; a missing string is not permission to substitute one.
const required: Record<string, readonly string[]> = {
  songofmaka: Array.from({ length: 6 }, (_, i) => `outcomes.${i}`),
  chuyuhong: ['constraints.0', 'team'],
  tencentgames: ['constraints.0', 'contributions.0', 'contributions.1', 'contributions.2'],
  nyuwelcome: ['outcomes.0', 'outcomes.1'],
  shanghainoir: ['outcomes.0'],
  procgendungeon: Array.from({ length: 5 }, (_, i) => `contributions.${i}`),
}

describe('record-specific compositions', () => {
  for (const [slug, fields] of Object.entries(required)) it(`${slug} has every whole string required by its composition`, () => {
    const project = PROJECTS.find(item => item.slug === slug)
    expect(project).toBeDefined()
    for (const field of fields) {
      const value = field.split('.').reduce<unknown>((value, key) => (value as Record<string, unknown> | undefined)?.[key], project)
      expect(typeof value, field).toBe('string')
      expect(value, field).not.toBe('')
    }
  })
})
