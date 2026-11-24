import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ProjectSheet } from '@/components/notes/project-sheet'
import { InsertHead, InsertPart, ProjectInsert } from '@/components/notes/project-insert'
import { INSERT_BANDS, InsertEmblem } from '@/components/notes/insert-emblems'
import { PROJECTS } from '@/lib/projects/catalog'
import { PROFILE } from '@/lib/portfolio/profile'
import { SleeveInsert } from '@/components/feed/stage/sleeve-insert'
import { ContactCard, TopLine } from '@/components/notes/chrome'

/** Frozen before the b5 insert build: duplicate labels count once, their text stays exact. */
function facts(html: string) {
  return [...new Set([...html.matchAll(/<([a-z][\w-]*)\b[^>]*data-fact="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)].map(([, , key, text]) => `${key}=${text.replace(/<[^>]+>/g, '')}`))].sort()
}

describe('b5 insert: the pre-build project page fact set', () => {
  for (const project of PROJECTS) {
    it(`${project.slug} retains every fact key and its unmodified text`, () => {
      const html = renderToStaticMarkup(createElement(ProjectSheet, { project, askSheet: false }))
      // The cartridge adds only the two approved names; the pre-build snapshot is never refreshed.
      const added = [`profile.chineseName=${PROFILE.chineseName}`, `profile.name=${PROFILE.name}`]
      expect(facts(html).filter(value => added.includes(value))).toEqual(added)
      expect(facts(html).filter(value => !added.includes(value))).toMatchSnapshot()
      const sleeve = renderToStaticMarkup(createElement(SleeveInsert, { project, part: 2, home: true, reduced: true, onPart: () => {} }))
      const chrome = renderToStaticMarkup(createElement(TopLine, { current: 'DECK', record: project.slug })) + renderToStaticMarkup(createElement(ContactCard))
      expect(facts(sleeve + chrome)).toEqual(facts(html))
      expect(sleeve.match(/role="tabpanel"/g)).toHaveLength(5)
      expect(sleeve.match(/ hidden=""/g)).toHaveLength(4)
      expect(sleeve).toContain('BAR 3/5')
      expect(facts(html).length).toBeGreaterThan(20)
      const allKeys = [...new Set([...html.matchAll(/data-fact="([^"]+)"/g)].map(([, key]) => key))].sort()
      expect(facts(html).map(fact => fact.split('=')[0])).toEqual(allKeys)
      expect(html).not.toContain('<canvas')
    })
    it(`${project.slug} shares its head and complete five parts with the sleeve`, () => {
      const html = renderToStaticMarkup(createElement(ProjectInsert, { project }))
      const parts = INSERT_BANDS.map((_, part) => renderToStaticMarkup(createElement(InsertPart, { project, part })))
      const shared = renderToStaticMarkup(createElement(InsertHead, { project })) + parts.join('')
      const ownFacts = (text: string) => facts(text).filter(fact => fact.startsWith(`projects.${project.slug}.`))
      expect(ownFacts(shared)).toEqual(ownFacts(html))
      expect(html.match(/class="insert-part-title"/g)).toHaveLength(5)
      for (const [i, band] of INSERT_BANDS.entries()) {
        expect(html).toContain(`href="#track-${i + 1}"`)
        expect(html).toContain(`id="track-${i + 1}"`)
        expect(html).toContain(band)
        expect(parts[i]).toContain('data-fact=')
      }
      expect(parts[2]).toContain(`data-own="${project.slug}"`)
      expect(parts[3]).toContain(`data-fact="projects.${project.slug}.outcomes.0"`)
      expect(html.match(/data-neighbour=/g)).toHaveLength(2)
    })
  }
  it('prints five distinct single-ink objects without lettering or invented facts', () => {
    const emblems = INSERT_BANDS.map((_, part) => renderToStaticMarkup(createElement(InsertEmblem, { part })))
    expect(new Set(emblems.map(html => html.match(/ d="([^"]+)"/)?.[1])).size).toBe(5)
    for (const html of emblems) {
      expect(html).toContain('aria-hidden="true"')
      expect(html).toContain('fill="currentColor"')
      expect(html).not.toMatch(/<text|<image|data-fact|<canvas/)
    }
  })
})
