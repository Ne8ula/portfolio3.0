import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LandscapeSignature } from '@/components/notes/landscape-signature'
import { ShoreLabel } from '@/components/notes/shore-label'
import { reflectedGlyph, shoreAt } from '@/components/feed/stage/shore-ink'
import { createIdentification, MAIN_LABELS } from '@/components/feed/stage/main-identification'
import { PROFILE } from '@/lib/portfolio/profile'

describe('R42 measured shore ink', () => {
  it('preserves the accessible canonical upright identity without a second DOM drawing', () => {
    const html = renderToStaticMarkup(createElement(LandscapeSignature))
    const probe = '<i data-baseline="true" aria-hidden="true"></i>'
    expect(html).toContain(`data-fact-excerpt="profile.chineseName">${PROFILE.chineseName[0]}${probe}</span>`)
    expect(html).toContain(`<h1 data-fact="profile.name">${PROFILE.name}${probe}</h1>`)
    expect(html).toContain(`<p data-fact="profile.targetRole">${PROFILE.targetRole}${probe}</p>`)
    expect(html).toContain('data-device="seal">渝</span>')
    expect(html).not.toMatch(/signature-reflection|<svg|<canvas|notes-name-block/)
    expect(renderToStaticMarkup(createElement(LandscapeSignature))).toBe(html)
  })
  it('keeps the loaded face metrics and exact upright sizes', () => {
    const source = readFileSync('components/notes/landscape-signature.tsx', 'utf8')
    expect(source).toContain('document.fonts.ready.then')
    expect(source).toContain('actualBoundingBoxDescent')
    expect(source).toContain('actualBoundingBoxAscent')
    for (const method of ['addEventListener', 'removeEventListener']) {
      expect(source).toContain(`document.fonts.${method}('loadingdone', measure)`)
      expect(source).toContain(`window.${method}('resize', measure)`)
    }
    const css = readFileSync('components/notes/landscape-signature.css', 'utf8')
    expect(css).toContain('400 calc(82 * var(--c))')
    expect(css).toContain('500 calc(40 * var(--c))')
    expect(css).not.toMatch(/animation:|filter:|blur\(/)
  })
  it('reflects the han at the shore, normal letters at baseline, and g at its own foot', () => {
    expect(reflectedGlyph({ baseline: -5, ascent: 70, descent: 5 })).toEqual({ foot: 0, baseline: 5, bottom: 75 })
    expect(reflectedGlyph({ baseline: 0, ascent: 29, descent: 0 })).toEqual({ foot: 0, baseline: 0, bottom: 29 })
    expect(reflectedGlyph({ baseline: 0, ascent: 22, descent: 8 })).toEqual({ foot: 8, baseline: 16, bottom: 38 })
    expect(reflectedGlyph({ baseline: 0, ascent: 12, descent: -8 }).baseline).toBe(0) // raised punctuation does not sink
  })
  it('samples the right shore independently, including a sloped camera projection', () => {
    const objects = { waterlineA: { x: 48, y: 400 }, waterlineB: { x: 420, y: 410 } }
    expect(shoreAt(objects, 48, 0)).toBe(400)
    expect(shoreAt(objects, 792, 0)).toBe(420)
    expect(shoreAt({}, 792, 384)).toBe(384)
    expect(shoreAt({ waterline: { x: 50, y: 540 } }, 1872, 0)).toBe(540)
  })
  it('draws only existing identification wording, with no extra accessibility announcement', () => {
    expect(Object.values(MAIN_LABELS)).toEqual(['CRATE · OPEN', 'CONTACT', 'ABOUT', 'ASK', 'ASK', 'ASK', 'PUSH', 'NIGHT · DAY'])
    for (const label of Object.values(MAIN_LABELS)) {
      const html = renderToStaticMarkup(createElement(ShoreLabel, { label }))
      expect(html).toContain('aria-hidden="true"')
      expect(html).not.toMatch(/<button|<a |tabindex|aria-live/)
      expect(html.replace(/<[^>]+>/g, '')).toBe(label)
    }
    expect(renderToStaticMarkup(createElement(ShoreLabel, { label: '' }))).toBe('')
  })
  it('holds keyboard focus through scene hover, but lets real pointer movement clear it', () => {
    const input = createIdentification()
    expect(input.set('pointer', 'tea')).toBe('tea')
    expect(input.set('focus', 'crate')).toBe('crate')
    expect(input.set('scene', null)).toBe('crate')
    expect(input.set('pointer', null)).toBeNull()
    expect(input.set('pointer', 'slot')).toBe('slot')
    expect(input.set('focus', null)).toBe('slot')
    expect(input.set('focus', 'tassel')).toBe('tassel')
    input.reset()
    expect(input.set('scene', null)).toBeNull()
  })
})
