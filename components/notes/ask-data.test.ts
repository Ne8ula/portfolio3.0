import { expect, it } from 'vitest'
import { PROJECTS } from '@/lib/projects/catalog'
import { PROFILE } from '@/lib/portfolio/profile'
import { pressedQuestions } from './ask-data'

it('every pressed field resolves to one whole canonical string, for every scope', () => {
  for (const project of [undefined, ...PROJECTS]) for (const answer of pressedQuestions(project)) {
    expect(answer.fields.length).toBeGreaterThan(0)
    for (const field of answer.fields) {
      const [root, ...parts] = field.fact.split('.')
      let source: unknown = root === 'profile' ? PROFILE : Object.fromEntries(PROJECTS.map(item => [item.slug, item]))
      for (const part of parts) source = (source as Record<string, unknown>)[part]
      expect(field.text).toBe(source)
    }
  }
})
