import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AboutText } from '@/components/notes/about-sheet'
import { PROFILE } from '@/lib/portfolio/profile'
import AboutPage from '@/app/about/page'
import { packAbout, ABOUT_OVER_BUDGET } from '@/components/notes/about-fit'

/** Frozen before run 3: nested labels and duplicate labels count once. */
function facts(html: string) {
  return [...new Set([...html.matchAll(/<([a-z][\w-]*)\b[^>]*data-fact="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)].map(([, , key, text]) => `${key}=${text.replace(/<[^>]+>/g, '')}`))].sort()
}

describe('b5 tea: the pre-build about page fact set', () => {
  it('shares every complete profile string with the scene, with one name and no canvas', () => {
    const html = renderToStaticMarkup(createElement(AboutText))
    const values = [
      ...['name', 'chineseName', 'targetRole'].map(key => [key, PROFILE[key as 'name' | 'chineseName' | 'targetRole']]),
      ...(PROFILE.about ?? [PROFILE.summary]).map((text, i) => [PROFILE.about ? `about.${i}` : 'summary', text]),
      ...PROFILE.capabilities.map((text, i) => [`capabilities.${i}`, text]),
      ...PROFILE.links.map((link, i) => [`links.${i}.label`, link.label]),
      ...(PROFILE.email ? [['email', PROFILE.email]] : []),
    ]
    const expected = values.map(([key, text]) => renderToStaticMarkup(createElement('span', { 'data-fact': `profile.${key}` }, text))).join('')
    expect(facts(html)).toEqual(facts(expected))
    expect(html.match(/data-fact="profile.name"/g)).toHaveLength(1)
    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).not.toContain('<canvas')
    const opening = renderToStaticMarkup(createElement(AboutText, { home: false, instant: false }))
    expect(opening).toContain('inert=""')
    expect(opening).toContain('tabindex="-1"')
    expect(facts(opening)).toEqual(facts(html))
  })
  it('retains every fact key and its unmodified text', () => {
    const html = renderToStaticMarkup(createElement(AboutPage))
    expect(facts(html)).toMatchSnapshot()
    expect(facts(html).length).toBeGreaterThan(12)
    expect(html).not.toContain('<canvas')
  })
})

describe('no-scroll tea pages', () => {
  it('packs whole paragraphs in order without losing any', () => {
    expect(packAbout([80, 180, 160, 100], 294)).toEqual([[0, 1], [2, 3]])
    expect(packAbout([100, 194, 1], 294)).toEqual([[0, 1], [2]])
  })
  it('keeps the present over-budget text as a failing fit, not a new snapshot', () => {
    expect(ABOUT_OVER_BUDGET).toBe(true)
    const html = renderToStaticMarkup(createElement(AboutPage))
    expect(html).toContain('data-fit="fail"')
    expect(html).toContain('about-continuation')
  })
})
