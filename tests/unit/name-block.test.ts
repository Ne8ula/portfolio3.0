import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { NameBlock } from '@/components/notes/name-block'
import { LABELS } from '@/components/feed/stage/labels'
import { PROFILE } from '@/lib/portfolio/profile'

describe('direction 18 name block', () => {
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
    expect(html.match(/aria-hidden="true"/g)).toHaveLength(7)
    expect(html.indexOf('name-block-greeting')).toBeLessThan(html.indexOf('name-block-strip'))
    expect(html).toContain('name-block-seal')
    expect(html.match(/data-fact="profile.capabilities\./g)).toHaveLength(PROFILE.capabilities.length)
  })
  it('declares the amendment 14 box and opaque ground', () => {
    const css = readFileSync('components/notes/name-block.css', 'utf8')
    const box = css.slice(0, css.indexOf('}'))
    expect(box).toContain('width: calc(360 * var(--c))')
    expect(box).toContain('height: calc(256 * var(--c))')
    expect(box).toContain('background: var(--nd-topShade)')
    expect(css).toContain("html[data-theme='light'] .notes .notes-name-block { --name-rule: var(--nd-rule); background: var(--nd-row); }")
    expect(css).toContain('width: min-content; max-width: 100%')
    expect(css).toContain('top: max(calc(164 * var(--c))')
    expect(css).not.toContain('border-bottom')
    expect(renderToStaticMarkup(createElement(NameBlock))).toContain('<span class="name-block-stamp" aria-hidden="true"><span class="name-block-seal" lang="zh-Hans">渝</span></span>')
  })
  it('uses line A as interface text, never as a profile fact', () => {
    expect(LABELS.welcome).toBe('Hi! Welcome to my project player.')
    const html = renderToStaticMarkup(createElement(NameBlock))
    expect(html).toContain(`<p class="name-block-greeting">${LABELS.welcome}</p>`)
  })
})
