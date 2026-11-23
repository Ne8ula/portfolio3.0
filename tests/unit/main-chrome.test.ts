import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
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
    expect(barFoot()).toBe(barFoot())
    for (const [width, height] of [[1920,1080],[3440,1440],[3840,1080],[1280,900],[1024,768],[768,1024]]) {
      const c = Math.min(1, height / 1080, width / 1500)
      const layout = barLayout(c, width, true)
      expect(layout.bands).toHaveLength(9)
      for (const band of layout.bands) expect(band.end * c).toBeLessThan(width)
      expect(layout.rings.filter(r => r.kind === 'rim')).toHaveLength(layout.height === 128 ? 2 : 4)
    }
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
