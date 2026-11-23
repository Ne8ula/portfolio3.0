import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { FocusRecord } from '@/components/notes/focus-ring'
import { ListPlayer } from '@/components/notes/player'
import { TopLine } from '@/components/notes/chrome'
import { RecordBar } from '@/components/notes/record-bar'
import { ProjectSheet } from '@/components/notes/project-sheet'
import { PROJECTS } from '@/lib/projects/catalog'
import { barFoot, barLayout, barRadius } from '@/components/notes/bar-geometry'

describe('amendment 09 bar and sealed sleeve', () => {
  it('prints one record and needle on every place, with native destinations', () => {
    for (const current of ['DESK', 'CRATE', 'DECK', 'NOTES', 'PROJECTS', 'ABOUT', 'SUMMARY', 'ASK', 'CONTACT'] as const) {
      const html = renderToStaticMarkup(createElement(TopLine, { current, mainRest: current === 'DESK' }))
      expect(html.match(/data-bar="true"/g)).toHaveLength(1)
      expect(html.match(/data-place=/g)).toHaveLength(1)
      expect(html.match(/data-bar-head=/g)).toHaveLength(1)
      expect(renderToStaticMarkup(createElement(RecordBar, { current }))).not.toContain('data-form="side"')
      expect(html).toContain('class="notes-phone-topline"')
      for (const href of ['/projects', '/about', '#contact', '/?ask=1']) expect(html).toContain(`href="${href}"`)
      if (current === 'DESK') { expect(html).not.toContain('BACK TO THE'); expect(html).not.toContain('class="notes-record-index"') }
      else expect(html).toContain('BACK TO THE DESK')
    }
  })
  it('keeps rings concentric and fits whole control bands without shrinking targets', () => {
    expect(barRadius(48, 72)).toBeCloseTo(Math.hypot(368, 332))
    expect(barRadius(48)).toBeCloseTo(Math.hypot(368, 324))
    const html = renderToStaticMarkup(createElement(RecordBar, { current: 'DESK' }))
    expect(html).toContain('cx="-320" cy="-260"')
    for (const mark of ['label', 'hole', 'dead-wax']) expect(html).not.toContain(`data-bar-${mark}`)
    expect(barFoot()).toBe(barFoot())
    for (const [width, height] of [[1920,1080],[3440,1440],[3840,1080],[1280,900],[1024,768],[768,1024]]) {
      const c = Math.min(1, height / 1080, width / 1500)
      const layout = barLayout(c, width)
      expect(layout.gap).toBe(48)
      expect(layout.bands).toHaveLength(9)
      for (const band of layout.bands) expect(band.end * c).toBeLessThan(width)
      expect(layout.rings.filter(r => r.kind === 'rim')).toHaveLength(layout.height === 128 ? 2 : 4)
    }
  })
  it('reserves the same words without giving MAIN an empty wrapped index row', () => {
    const rest = barLayout(768 / 1080, 1366, false), deck = barLayout(768 / 1080, 1366, true)
    expect(rest.bands).toEqual(deck.bands)
    expect(rest.height).toBe(128)
    expect(deck.height).toBe(200)
    expect(rest.gap).toBe(deck.gap)
  })
  it('ends the rim at the last visible band without moving a word when the index joins', () => {
    for (const [width, height] of [[1920,1080],[3440,1440],[3840,1080],[1366,768],[1024,768]]) {
      const c = Math.min(1, height / 1080, width / 1500)
      const rest = barLayout(c, width, false), deck = barLayout(c, width, true)
      expect(rest.bands).toEqual(deck.bands)
      for (const layout of [rest, deck]) {
        const visible = layout.bands.filter(b => layout === deck || b.id !== 'records')
        for (const row of new Set(visible.map(b => b.y))) {
          const last = visible.filter(b => b.y === row).at(-1)!
          const rim = layout.rings.filter(r => r.row === row && r.kind === 'rim')
          const end = last.end - (last.id === 'records' ? Math.max(44, 44 / c) / 2 - 10 : 0)
          expect(-320 + Math.sqrt((rim[1].radius + rim[1].weight / 2) ** 2 - 260 ** 2)).toBeCloseTo(end + 28)
          expect(rim[1].radius - rim[0].radius).toBe(6)
          const bands = visible.filter(b => b.y === row)
          const gaps = bands.slice(1).filter(b => b.id !== 'day')
          expect(layout.rings.filter(r => r.row === row && r.kind !== 'rim').map(r => r.radius)).toEqual([barRadius(bands[0].post - 30, row - 8), ...gaps.map(b => barRadius((bands[bands.indexOf(b) - 1].end + b.post) / 2, row - 8))])
        }
      }
    }
  })
  it('draws the same grooved keyboard record, or a clear numeral label', () => {
    const mark = renderToStaticMarkup(createElement(FocusRecord, { x: 48, y: 72 }))
    expect(mark.match(/<circle/g)).toHaveLength(4)
    expect(mark).toContain('data-focus-label="true"')
    expect(mark).toContain('var(--nd-jadeDeep)')
    const numeral = renderToStaticMarkup(createElement(FocusRecord, { x: 48, y: 72, numeral: true }))
    expect(numeral.match(/<circle/g)).toHaveLength(2)
    expect(numeral).not.toContain('var(--nd-sheet)')
  })
  it('keeps the contact footer inside one compact list Player', () => {
    const html = renderToStaticMarkup(createElement(ListPlayer, { size: 96, tight: true, rows: [{ title: 'LINK', href: '#' }], footer: createElement('a', { href: '#', 'data-contact-close': true }, 'CLOSE') }))
    expect(html.match(/data-form="plinth"/g)).toHaveLength(1)
    expect(html).toContain('--side:96')
    expect(html).toContain('data-contact-close="true"')
  })
  it('prints Tencent’s sealed constraint and all four contributions once, without excerpts', () => {
    const project = PROJECTS.find(p => p.slug === 'tencentgames')!
    const html = renderToStaticMarkup(createElement(ProjectSheet, { project, askSheet: false }))
    expect(html.match(/data-sealed-sleeve=/g)).toHaveLength(1)
    for (const field of ['constraints.0', ...project.contributions.map((_, i) => `contributions.${i}`)]) {
      expect(html.split(`data-fact="projects.tencentgames.${field}"`)).toHaveLength(2)
    }
    expect(html).not.toContain('liner-own-trio')
  })
})
