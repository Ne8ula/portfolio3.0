import { PROJECTS, type Project } from '@/lib/projects/catalog'

export type FixturePosition = 'first' | 'middle' | 'last'
export type FixtureCover = 'generated' | 'image'
export const fixtureSlug = 'testpressing'

/** Synthetic records used only by the tests and the local capture runner. */
export function makeFixture(cover: FixtureCover = 'generated'): Project {
  return {
    id: fixtureSlug,
    slug: fixtureSlug,
    title: 'Test Pressing',
    category: 'fixture',
    date: '0000',
    status: 'concept',
    tagline: 'A fixture for a record sleeve.',
    summary: 'This fixture exercises the default pressing.',
    role: 'Fixture role',
    problem: 'This fixture has no custom artwork.',
    contributions: ['Set the fixture title.', 'Print the fixture sleeve.'],
    outcomes: ['The fixture supplies its own test copy.'],
    tools: ['Fixture tool'],
    skills: ['Fixture skill'],
    links: [],
    cover: cover === 'image'
      ? {kind: 'image', src: '/vinyl-covers/song-of-maka.png', alt: 'Fixture image borrowed from an existing sleeve.'}
      : {kind: 'generated', alt: '', decorative: true},
  }
}

/** Keep the original six in order. Place the primary fixture at the requested index of the final list. */
export function makeCatalogue(count: number, position: FixturePosition = 'last', cover: FixtureCover = 'generated'): Project[] {
  if (!Number.isInteger(count) || count < PROJECTS.length) throw new RangeError('Fixture catalogue must include the public catalogue')
  const result = [...PROJECTS]
  if (count === result.length) return result
  const fixture = makeFixture(cover)
  for (let number = 2; result.length < count - 1; number++) {
    const slug = fixture.slug + number
    result.push({...fixture, slug, id: slug, title: fixture.title + ' ' + number})
  }
  const index = position === 'first' ? 0 : position === 'middle' ? Math.floor(count / 2) : count - 1
  result.splice(index, 0, fixture)
  return result
}
