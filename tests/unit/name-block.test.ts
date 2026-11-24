import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { NameBlock } from '@/components/notes/name-block'
import { LABELS } from '@/components/feed/stage/labels'
import { PROFILE } from '@/lib/portfolio/profile'

describe('direction 13 name block', () => {
  it('keeps the name in one h1 text node and every profile string whole', () => {
    const html = renderToStaticMarkup(createElement(NameBlock))
    expect(html).toContain(`<h1 data-fact="profile.name">${PROFILE.name}</h1>`)
    const facts = [...html.matchAll(/data-fact="([^"]+)"[^>]*>([^<]+)</g)].map(([, key, text]) => [key, text])
    expect(facts).toEqual([
      ['profile.chineseName', PROFILE.chineseName], ['profile.name', PROFILE.name],
      ['profile.targetRole', PROFILE.targetRole], ...PROFILE.capabilities.map((text, i) => [`profile.capabilities.${i}`, text]),
    ])
    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).not.toMatch(/<canvas|<img|data-form="arm"/)
    expect(html.match(/aria-hidden="true"/g)).toHaveLength(2)
  })
  it('uses line A as interface text, never as a profile fact', () => {
    expect(LABELS.welcome).toBe('Hi! Welcome to my project player.')
    const html = renderToStaticMarkup(createElement(NameBlock))
    expect(html).toContain(`<p class="name-block-greeting">${LABELS.welcome}</p>`)
  })
})
