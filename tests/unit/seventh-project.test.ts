import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { InsertHead, InsertPart, ProjectInsert } from '@/components/notes/project-insert'
import { ProjectSheet } from '@/components/notes/project-sheet'
import { ProjectsListing } from '@/components/notes/projects-listing'
import { TopLine } from '@/components/notes/chrome'
import { NUMERALS } from '@/components/notes/labels'
import { listLayout } from '@/components/notes/list-layout'
import { numeralAt, recordNumberParts } from '@/lib/projects/record-number'
import { PROJECTS } from '@/lib/projects/catalog'
import { fixtureSlug, makeCatalogue, makeFixture } from './fixtures/seventh-project'

describe('amendment 13, an uncustomized pressing', () => {
  it('composes the first contribution and prints the remaining rows once', () => {
    const project = makeFixture()
    const html = renderToStaticMarkup(createElement(InsertPart, {project, part: 2}))
    expect(html).toContain('data-own="default"')
    expect(html.match(new RegExp('data-fact="projects.' + fixtureSlug + '.contributions.0"', 'g'))).toHaveLength(1)
    const caption = html.match(/<figcaption>([\s\S]+?)<\/figcaption>/)?.[1] ?? ''
    expect(caption).toContain(project.contributions[0]!)
    expect(caption).toContain(project.contributions[1]!)
    expect(caption).toContain('class="liner-rows"')
  })

  it('pairs the tenth and later Han labels with their catalogue numbers', () => {
    expect([8,9,10,11,19,20].map(numeralAt)).toEqual(['玖','拾 10','拾壹 11','拾贰 12','贰拾 20','贰拾壹 21'])
    const catalogue = makeCatalogue(12)
    const listing = renderToStaticMarkup(createElement(ProjectsListing,{catalogue}))
    const bar = renderToStaticMarkup(createElement(TopLine,{current:'DECK',catalogue}))
    for (const text of [listing, bar]) {
      expect(text.match(/class="notes-record-number"/g)).toHaveLength(3)
      for (const i of [9,10,11]) {
        const { han, figures } = recordNumberParts(i)
        expect(text).toContain('<span>'+han+'</span><span class="notes-record-figures">'+figures+'</span>')
      }
    }
  })

  it('deals just the first six covers for a seven-, eight- or nine-record list', () => {
    for (const count of [6,7,8,9,12]) {
      const { columns, firstRowOnly } = listLayout(count)
      expect(columns).toBe(6)
      expect(firstRowOnly).toBe([7,8,9].includes(count))
      const listing = renderToStaticMarkup(createElement(ProjectsListing,{catalogue:makeCatalogue(count)}))
      expect(listing).toContain('--record-columns:6')
    }
  })

  it('omits the link block when no links exist', () => {
    const project = makeFixture()
    const html = renderToStaticMarkup(createElement(InsertHead, {project}))
    expect(html).not.toContain('class="insert-links"')
  })

  it('uses the standard 176c cover on an unfamiliar sleeve', () => {
    const project = makeCatalogue(7)[6]!
    const html = renderToStaticMarkup(createElement(InsertPart, {project, part: 0, frontispiece:true}))
    expect(html).toContain('data-cover-size="176"')
  })

  it('prints every fixture fact with its source and no empty parts on both surfaces', () => {
    const project = makeFixture()
    const catalogue = [...PROJECTS,project]
    for (const html of [
      renderToStaticMarkup(createElement(ProjectInsert,{project,catalogue})),
      renderToStaticMarkup(createElement(ProjectSheet,{project,catalogue})),
    ]) {
      expect(html.match(/data-own="default"/g)).toHaveLength(1)
      expect(html.match(/class="insert-part-title"/g)).toHaveLength(5)
      expect(html).not.toMatch(/NOTHING PRESSED YET|<ul[^>]*><\/ul>|class="insert-links"/)
      for (const field of ['title','role','date','category','status','tagline','summary','problem'] as const)
        expect(html).toContain(`data-fact="projects.${project.slug}.${field}">${project[field]}<`)
      for (const field of ['contributions','outcomes','tools','skills'] as const) {
        project[field].forEach((value,i)=>{
          expect(html).toContain(`data-fact="projects.${project.slug}.${field}.${i}">${value}<`)
        })
      }
      for (const part of html.split('class="insert-part"').slice(1)) {
        const facts = Array.from(part.split('</section>')[0].matchAll(/data-fact="([^"]+)"/g), m=>m[1])
        expect(new Set(facts).size).toBe(facts.length)
      }
      expect(html).toContain('>柒<')
    }
  })

  it('handles a single long contribution, team, and constraints', () => {
    const project = {
      ...makeFixture(),
      team: 'Fixture team',
      constraints: ['Fixture constraint'],
      contributions: ['This fixture supplies a long contribution to exercise the full measure below the printed side.'] as const,
    }
    const catalogue = [...PROJECTS,project]
    const work = renderToStaticMarkup(createElement(InsertPart,{project,part:2,catalogue}))
    expect(work).toContain('data-long')
    expect(work).not.toContain('<ul')
    const context = renderToStaticMarkup(createElement(InsertPart,{project,part:1,catalogue}))
    expect(context).toContain('>Fixture team<')
    expect(context).toContain('>Fixture constraint<')
  })

  for (const count of [7,8,9,12]) {
    for (const position of ['first','middle','last'] as const) {
      it('lists and navigates '+count+' records with a '+position+' insertion', () => {
        const catalogue = makeCatalogue(count,position,'image')
        const at = catalogue.findIndex(project=>project.slug===fixtureSlug)
        expect(at).toBe(position === 'first' ? 0 : position === 'middle' ? Math.floor(count/2) : count-1)
        expect(new Set(catalogue.map(p=>p.slug)).size).toBe(count)
        const listing = renderToStaticMarkup(createElement(ProjectsListing,{catalogue}))
        const listed = [...listing.matchAll(/href="\/projects\/([^"]+)"/g)].map(m=>m[1])
        expect(listed).toEqual(catalogue.map(p=>p.slug))
        expect(listing.match(/NOT YET PRESSED/g) ?? []).toHaveLength(Math.max(0,9-count))
        const bar = renderToStaticMarkup(createElement(TopLine,{current:'TRACK',record:fixtureSlug,catalogue}))
        const index = bar.match(/<nav[^>]*aria-label="Records"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? ''
        expect(index.match(/<a /g) ?? []).toHaveLength(count)
        expect(index.match(/aria-disabled="true"/g) ?? []).toHaveLength(Math.max(0,9-count))
        expect(index.match(/data-current="true"/g)).toHaveLength(1)
        expect(index).toContain('aria-label="Test Pressing"')
        const project = catalogue[at]!
        const html = renderToStaticMarkup(createElement(ProjectSheet,{project,catalogue}))
        expect(html).toContain('data-own="default"')
        expect(html).toContain('data-artwork')
        const number = recordNumberParts(at)
        expect(html).toContain('>'+number.han+'<')
        if (number.figures) expect(html).toContain('>'+number.figures+'<')
        const links = [...html.matchAll(/<a\b[^>]*data-neighbour="[-\d]+"[^>]*>/g)].map(m=>m[0].match(/href="([^"]+)"/)?.[1])
        expect(links).toEqual([-1,1].map(delta=>'/projects/'+catalogue[(at+delta+count)%count]!.slug))
        for (const original of PROJECTS) {
          const work = renderToStaticMarkup(createElement(InsertPart,{project:original,catalogue,part:2}))
          expect(work).toContain('data-own="'+original.slug+'"')
          if (original.slug==='chuyuhong') expect(work).toContain('>'+NUMERALS[catalogue.indexOf(original)]+'<')
        }
      })
    }
  }
})
