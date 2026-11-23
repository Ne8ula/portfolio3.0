import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ContactLinks, TopLine } from '@/components/notes/chrome'
import { RecordBar } from '@/components/notes/record-bar'
import { ProjectSheet } from '@/components/notes/project-sheet'
import { AskRows } from '@/components/notes/ask-sheet'
import { pressedQuestions } from '@/components/notes/ask-data'
import { PROJECTS } from '@/lib/projects/catalog'

const render = renderToStaticMarkup

describe('direction 04: one pointer, quiet pages and literal answers', () => {
  it('prints one pointer, a turning label and the separate window in every place', () => {
    for (const current of ['DESK', 'CRATE', 'DECK', 'NOTES', 'PROJECTS', 'ABOUT', 'SUMMARY', 'ASK'] as const) {
      const html = render(createElement(TopLine, { current }))
      expect(html.match(/data-pointer="true"/g)).toHaveLength(1)
      expect(html.match(/data-bar-label="true"/g)).toHaveLength(1)
      expect(html.match(/data-theme-window="true"/g)).toHaveLength(1)
      expect(html).not.toContain('data-bar-ring')
      expect(html).not.toContain('data-form="arm"')
      for (const href of ['/projects', '/about', '#contact', '/?ask=1']) expect(html).toContain(`href="${href}"`)
      expect(html.includes('class="notes-record-index"')).toBe(['DECK', 'NOTES'].includes(current))
    }
  })
  it('keeps the place unchanged when contact takes the pointer', () => {
    const html = render(createElement(RecordBar, { current: 'DESK', contact: true }))
    expect(html).toContain('data-place="DESK"')
    expect(html).toContain('data-current-band="contact"')
    const card = render(createElement(ContactLinks, { insert: true }))
    expect(card).not.toContain('CONTACT')
    expect(card).not.toContain('data-device="player"')
    expect(card.match(/ESC CLOSE/g)).toHaveLength(1)
  })
  it('leaves no page arm, middle neighbour or scroll device', () => {
    for (const project of PROJECTS) {
      const html = render(createElement(ProjectSheet, { project, askSheet: false }))
      expect(html.match(/data-pointer="true"/g)).toHaveLength(1)
      expect(html).not.toContain('data-form="arm"')
      expect(html).not.toContain('data-neighbour="0"')
      expect(html).not.toContain('data-device="scroll-thumb"')
    }
  })
  it('opens one answer and retains every canonical answer string and fact key', () => {
    for (const project of [undefined, ...PROJECTS]) {
      const questions = pressedQuestions(project)
      for (let active = 0; active < questions.length; active++) {
        const html = render(createElement(AskRows, { slug: project?.slug, active }))
        expect(html.match(/aria-expanded="true"/g)).toHaveLength(1)
        for (const field of questions[active].fields) {
          expect(html).toContain(`data-fact="${field.fact}"`)
          expect(html).toContain(render(createElement('span', null, field.text)).slice(6, -7))
        }
      }
      const unavailable = render(createElement(AskRows, { slug: project?.slug, active: questions.length }))
      expect(unavailable).toContain('ASK YOUR OWN')
      expect(unavailable).toContain('NOT AVAILABLE YET')
    }
  })
  it('prints Tencent’s sealed constraint and all four contributions once, without excerpts', () => {
    const project = PROJECTS.find(p => p.slug === 'tencentgames')!
    const html = render(createElement(ProjectSheet, { project, askSheet: false }))
    expect(html.match(/data-sealed-sleeve=/g)).toHaveLength(1)
    for (const field of ['constraints.0', ...project.contributions.map((_, i) => `contributions.${i}`)]) expect(html.split(`data-fact="projects.tencentgames.${field}"`)).toHaveLength(2)
    expect(html).not.toContain('liner-own-trio')
  })
})
