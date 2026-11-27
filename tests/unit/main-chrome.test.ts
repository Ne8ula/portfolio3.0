import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ContactLinks, DeskPlate, TopLine } from '@/components/notes/chrome'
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
  it('names CONTACT and its return when the cartridge takes the pointer', () => {
    const html = render(createElement(RecordBar, { current: 'DESK', contact: true }))
    expect(html).toContain('data-place="CONTACT"')
    expect(html).toContain('BACK TO THE DESK')
    expect(html).toContain('data-contact-close=""')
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
          expect(html.replace(/<span data-answer-word="true" style="[^"]*">([^<]*)<\/span>/g, '$1')).toContain(render(createElement('span', null, field.text)).slice(6, -7))
        }
      }
      const unavailable = render(createElement(AskRows, { slug: project?.slug, active: questions.length }))
      expect(unavailable).toContain('ASK YOUR OWN')
      expect(unavailable).toContain('NOT AVAILABLE YET')
    }
  })
  it('uses straight plate boundaries without SVG brush masks', () => {
    const html = render(createElement(DeskPlate))
    expect(html).not.toMatch(/clipPath|mask|<path|--plate-/)
    expect(html).toContain('plate-phone-dark.png')
    expect(html).toContain('plate-summary-light.png')
  })
  it('schedules whole words over 900ms after the R41 field expands for 520ms', () => {
    for (const project of [undefined, ...PROJECTS]) {
      const html = render(createElement(AskRows, { slug: project?.slug, active: 0, projected: true }))
      const questions = pressedQuestions(project)
      const answers = [...html.matchAll(/<div class="notes-answer"[^>]*>([\s\S]*?)<\/div>/g)]
      expect(answers).toHaveLength(questions.length)
      answers.forEach(([, answer], index) => {
        const words = [...answer.matchAll(/<span data-answer-word="true" style="animation-delay:([-.\d]+)ms">([^<]*)<\/span>/g)]
        const expected = questions[index].fields.flatMap(field => field.text.match(/\S+/g) ?? [])
        expect(words.map(([, , word]) => word)).toEqual(expected.map(word => render(createElement('span', null, word)).slice(6, -7)))
        const times = words.map(([, delay]) => Number(delay) + 900)
        expect(times.length).toBeGreaterThan(0)
        expect(times[0]).toBeGreaterThan(520)
        expect(times.at(-1)).toBe(1420)
        times.forEach((time, i) => expect(time).toBeCloseTo(520 + 900 * (i + 1) / times.length))
      })
    }
  })
  it('lets explicit ASK controls and answer links bypass reveal skipping in both input paths', () => {
    const stage = readFileSync('components/feed/stage/needle-stage.tsx', 'utf8')
    const skip = stage.slice(stage.indexOf('const skip ='), stage.indexOf('const go ='))
    const bypass = "if (stateRef.current.shot === 'ASK' && target instanceof Element && target.closest('button, a[href]')) return false"
    expect(skip).toContain('const skip = (target: EventTarget | null = null) =>')
    expect(skip).toContain(bypass)
    expect(skip.indexOf(bypass)).toBeLessThan(skip.indexOf('dataset.answerWriting'))
    for (const [start, end] of [['const key = (event:', 'const wheel ='], ['const click = (event:', "window.addEventListener('keydown'"]]) {
      const handler = stage.slice(stage.indexOf(start), stage.indexOf(end))
      expect(handler).toContain('skip(event.target)) { event.preventDefault(); event.stopImmediatePropagation()')
    }
    const question = stage.slice(stage.indexOf("if (name === 'question')"), stage.indexOf("if (name === 'bar')"))
    expect(question).toContain('clearTimeout(answerTimer); scene?.setAnswering?.(false)')
    expect(question).toContain('const writing = !rm && next.question !== null && n !== count')
  })
  it('replaces projected questions with a labelled complete answer and a return, retaining the plain accordion', () => {
    for (const project of [undefined, ...PROJECTS]) {
      const questions = pressedQuestions(project)
      for (const projected of [false, true]) {
        const closed = render(createElement(AskRows, { slug: project?.slug, active: -1, projected }))
        expect(closed).not.toContain('data-ask-return')
        expect(closed.match(/<button[^>]*data-question=/g)).toHaveLength(questions.length + 1)
        for (let active = 0; active <= questions.length; active++) {
          const html = render(createElement(AskRows, { slug: project?.slug, active, projected }))
          const sections = [...html.matchAll(/<section ([^>]+)>([\s\S]*?)<\/section>/g)]
          expect(sections).toHaveLength(questions.length + 1)
          sections.forEach(([, attributes, body], index) => {
            expect(attributes.includes('hidden=""')).toBe(projected && index !== active)
            const button = body.match(/<button[^>]*>/)![0]
            expect(button.includes('hidden=""')).toBe(projected && index === active)
          })
          expect(html.includes('data-ask-return="true"')).toBe(projected)
          expect(html.includes('data-answer-heading="true" tabindex="-1"')).toBe(projected)
          const answer = sections[active][2]
          if (active === questions.length) {
            expect(answer).toContain('NOT AVAILABLE YET')
            continue
          }
          const region = answer.match(/<div class="notes-answer"[^>]+>/)![0]
          expect(region).not.toContain('hidden=""')
          expect(region).toContain('role="region"')
          const label = region.match(/aria-labelledby="([^"]+)"/)![1]
          expect(answer).toContain(`<${projected ? 'h2' : 'button type="button"'} id="${label}"`)
          const plain = answer.replace(/<span data-answer-word="true" style="[^"]*">([^<]*)<\/span>/g, '$1')
          for (const field of questions[active].fields) {
            const text = render(createElement('span', null, field.text)).slice(6, -7)
            expect(plain).toContain(render(createElement(field.href ? 'a' : 'span', { ...(field.href ? { href: field.href } : {}), 'data-fact': field.fact }, field.text)))
            expect(plain).toContain(text)
          }
        }
      }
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
