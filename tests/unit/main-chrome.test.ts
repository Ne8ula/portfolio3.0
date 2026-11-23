import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DeskList, TopLine } from '@/components/notes/chrome'
import { ProjectSheet } from '@/components/notes/project-sheet'
import { PROJECTS } from '@/lib/projects/catalog'

describe('amendment 08 chrome and sealed sleeve', () => {
  it('renders five desk rows with one place Side and keeps destinations one click away', () => {
    const html = renderToStaticMarkup(createElement(DeskList))
    expect(html.match(/class="notes-desk-row"/g)).toHaveLength(5)
    expect(html.match(/data-form="side"/g)).toHaveLength(1)
    expect(html).toContain('data-place="DESK"')
    for (const href of ['/projects', '/about', '#contact', '/?ask=1']) expect(html).toContain(`href="${href}"`)
    for (const word of ['DESK', 'PROJECTS', 'ABOUT', 'CONTACT', 'ASK', '唱片', '联系', '问']) expect(html).toContain(word)
  })
  it('removes only MAIN’s band, not the other places', () => {
    const rest = renderToStaticMarkup(createElement(TopLine, { current: 'DESK', mainRest: true }))
    expect(rest).toContain('data-chrome="corner"')
    for (const name of ['notes-sides', 'notes-way-back', 'notes-record-index']) expect(rest).not.toContain(`class="${name}"`)
    const deck = renderToStaticMarkup(createElement(TopLine, { current: 'DECK' }))
    for (const name of ['notes-sides', 'notes-way-back', 'notes-record-index']) expect(deck).toContain(`class="${name}"`)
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
