import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AskRows } from '@/components/notes/ask-sheet'
import { pressedQuestions } from '@/components/notes/ask-data'
import { PROJECTS } from '@/lib/projects/catalog'

describe('projected ASK reading', () => {
  it('makes only the selected answer a named keyboard scroller, with the return outside it', () => {
    for (const project of [undefined, ...PROJECTS]) {
      const questions = pressedQuestions(project)
      for (let active = 0; active < questions.length; active++) {
        const html = renderToStaticMarkup(createElement(AskRows, { slug: project?.slug, active, projected: true }))
        const scrollers = [...html.matchAll(/<div class="notes-answer"[^>]*data-answer-scroll="true"[^>]*>/g)]
        expect(scrollers).toHaveLength(1)
        expect(scrollers[0][0]).toContain('tabindex="0"')
        expect(scrollers[0][0]).toContain('role="region"')
        const label = scrollers[0][0].match(/aria-labelledby="([^"]+)"/)![1]
        expect(html).toContain(`<h2 id="${label}" data-answer-heading="true" tabindex="-1">`)
        expect(html.indexOf('class="notes-answer-controls"')).toBeGreaterThan(html.lastIndexOf('</section>'))
        expect(html).toContain('data-ask-return="true"')
        // Overflow is measured in the browser, not assumed for every answer.
        expect(html).not.toContain('data-answer-more')
      }
    }
  })

  it('leaves lists, unavailable answers and the plain accordion without a reading scroller', () => {
    for (const projected of [true, false]) for (const active of [-1, pressedQuestions().length]) {
      const html = renderToStaticMarkup(createElement(AskRows, { active, projected }))
      expect(html).not.toContain('data-answer-scroll')
      expect(html).not.toContain('data-answer-more')
    }
    const plain = renderToStaticMarkup(createElement(AskRows, { active: 0 }))
    expect(plain).not.toContain('data-answer-scroll')
    expect(plain).not.toContain('notes-answer-controls')
  })
})
