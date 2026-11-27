import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AboutText } from '@/components/notes/about-sheet'
import { PROFILE } from '@/lib/portfolio/profile'
import AboutPage from '@/app/about/page'

function facts(html: string) {
  return [...new Set([...html.matchAll(/<([a-z][\w-]*)\b[^>]*data-fact="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)].map(([, , key, text]) => `${key}=${text.replace(/<[^>]+>/g, '')}`))].sort()
}

describe('direction 13 tea layers', () => {
  it('shares all ten complete profile strings with the plain about panes', () => {
    const html = renderToStaticMarkup(createElement(AboutText))
    const values = [
      ...['name', 'chineseName', 'targetRole'].map(key => [key, PROFILE[key as 'name' | 'chineseName' | 'targetRole']]),
      ...PROFILE.about!.map((text, i) => [`about.${i}`, text]),
      ...PROFILE.capabilities.map((text, i) => [`capabilities.${i}`, text]),
    ]
    const expected = values.map(([key, text]) => renderToStaticMarkup(createElement('span', { 'data-fact': `profile.${key}` }, text))).join('')
    expect(facts(html)).toEqual(facts(expected))
    expect(facts(renderToStaticMarkup(createElement(AboutPage)).match(/<main[\s\S]*?<\/main>/)![0])).toEqual(facts(html))
    expect(html.match(/data-fact="profile.name"/g)).toHaveLength(1)
    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).not.toContain('<canvas')
  })
  it('keeps four layers in the DOM, with the three unopened layers hidden and inert', () => {
    const html = renderToStaticMarkup(createElement(AboutText))
    expect(html.match(/<section/g)).toHaveLength(4)
    expect(html.match(/inert="" style="visibility:hidden"/g)).toHaveLength(3)
    expect(html.match(/data-tea-select=/g)).toHaveLength(4)
    expect(html).toContain('BACK TO THE DESK')
    const opening = renderToStaticMarkup(createElement(AboutText, { home: false, instant: false }))
    expect(opening).toContain('data-home="false" inert=""')
    expect(html.match(/^<div[^>]*>/)?.[0]).not.toContain('tabindex')
    expect(html.match(/<button[^>]*data-tea-select=/g)).toHaveLength(4)
    expect(facts(opening)).toEqual(facts(html))
  })
  it('renders three plain panes, without the retired round, fit ladder or page controls', () => {
    const html = renderToStaticMarkup(createElement(AboutPage))
    expect(facts(html)).toMatchSnapshot()
    expect(html.match(/class="about-passage"/g)).toHaveLength(3)
    expect(html.match(/<figure class="about-vessel">/g)).toHaveLength(3)
    for (const caption of ['CUP · INTRODUCTION', 'BROAD TRAY · SKILLS', 'TEAPOT · NOW']) expect(html).toContain(`<figcaption>${caption}</figcaption>`)
    expect(html).not.toMatch(/matrix3d\(|about-tile|about-tea-cup/)
    expect(html).toContain('ABOUT · READING SHEET')
    const main = html.match(/<main[\s\S]*?<\/main>/)![0]
    expect(main.match(/data-fact="profile.name"/g)).toHaveLength(1)
    expect(main.match(/<h1/g)).toHaveLength(1)
    expect(html).not.toMatch(/about-pane|about-round|data-fit|data-tea-select|about-continuation|<canvas/)
  })
})
