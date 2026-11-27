import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { HeaderB } from '@/components/notes/chrome'
import { NameBlock } from '@/components/notes/name-block'
import { SummarySheet } from '@/components/notes/summary-sheet'
import { PROFILE } from '@/lib/portfolio/profile'

const plate = () => renderToStaticMarkup(createElement(NameBlock))

describe('shared three-string identity plate', () => {
  it('shows only the surname, whole name heading and whole role', () => {
    const html = plate()
    expect([...html.matchAll(/>([^<>]+)</g)].map(([, text]) => text)).toEqual([
      '熊', 'Alex Xiong', 'Creative Technologist',
    ])
    expect(html).toContain(`<h1 data-fact="profile.name">${PROFILE.name}</h1>`)
    expect(html.match(/<h1\b/g)).toHaveLength(1)
    expect([...html.matchAll(/data-fact="([^"]+)"[^>]*>([^<]+)</g)].map(([, key, text]) => [key, text])).toEqual([
      ['profile.name', PROFILE.name], ['profile.targetRole', PROFILE.targetRole],
    ])
    expect(html).not.toMatch(/<svg|<canvas|<img|<dl|aria-hidden|data-name-intro/)
  })

  it('tags the Chinese surname as an excerpt, never as the full name fact', () => {
    expect(plate()).toContain(`lang="zh-Hans" data-fact-excerpt="profile.chineseName">${PROFILE.chineseName[0]}</span>`)
    expect(plate()).not.toContain('data-fact="profile.chineseName"')
    expect(PROFILE.chineseName).toBe('熊浩辰')
  })

  it('shares the plate between the desk header, summary and renderer fallback', () => {
    expect(renderToStaticMarkup(createElement(HeaderB, { main: true }))).toBe(plate())
    for (const rendererFailure of [false, true]) {
      const html = renderToStaticMarkup(createElement(SummarySheet, { rendererFailure }))
      expect(html.split(plate())).toHaveLength(2)
      expect(html.includes('THE DECK NEEDS WEBGL')).toBe(rendererFailure)
    }
    expect(renderToStaticMarkup(createElement(HeaderB))).toContain(`data-fact="profile.chineseName"`)
  })

  it('needs no arrival, idle animation or browser listeners to show its text', () => {
    const source = readFileSync('components/notes/name-block.tsx', 'utf8')
    const css = readFileSync('components/notes/name-block.css', 'utf8')
    expect(source).not.toMatch(/useLayoutEffect|useEffect|addEventListener|MutationObserver|writeWords|\.animate\(/)
    expect(css).not.toMatch(/@keyframes|animation\s*:|opacity\s*:/)
  })
})
