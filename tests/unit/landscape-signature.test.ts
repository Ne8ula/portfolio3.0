import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LandscapeSignature } from '@/components/notes/landscape-signature'
import { PROFILE } from '@/lib/portfolio/profile'

describe('R41 landscape-only signature', () => {
  it('preserves the upright canonical identity and keeps all reflected ink decorative', () => {
    const html = renderToStaticMarkup(createElement(LandscapeSignature))
    const probe = '<i data-baseline="true" aria-hidden="true"></i>'
    expect(html).toContain(`data-fact-excerpt="profile.chineseName">${PROFILE.chineseName[0]}${probe}</span>`)
    expect(html).toContain(`<h1 data-fact="profile.name">${PROFILE.name}${probe}</h1>`)
    expect(html).toContain(`<p data-fact="profile.targetRole">${PROFILE.targetRole}${probe}</p>`)
    expect(html).toContain('data-device="seal">渝</span>')
    expect(html).not.toContain('notes-name-block')
    const reflection = html.split('class="signature-reflection" aria-hidden="true">')[1]
    expect(reflection).not.toMatch(/data-fact|<title|<a |tabindex/)
    const svgs = [...reflection.matchAll(/<svg class="signature-mirror-[^"]+"[^>]+>/g)]
    expect(svgs).toHaveLength(2)
    for (const [svg] of svgs) {
      expect(svg).toContain('aria-hidden="true"')
      expect(svg).toContain('focusable="false"')
    }
    const glyphs = [...reflection.matchAll(/<text\b[^>]*>([^<]+)<\/text>/g)].map(([, text]) => text)
    expect(glyphs).toEqual([PROFILE.chineseName[0], PROFILE.name.slice(0, -1), PROFILE.name.slice(-1)])
  })
  it('clips still, face-matched contacts to 12c, with a separate contact below the g tail', () => {
    const html = renderToStaticMarkup(createElement(LandscapeSignature))
    const contacts = [...html.matchAll(/<svg ([^>]+)><text ([^>]+)>([^<]+)<\/text><\/svg>/g)]
    expect(contacts).toHaveLength(3)
    for (const [, box, text] of contacts) {
      expect(box).toContain('height="12"')
      expect(box).toContain('overflow="hidden"')
      expect(text).toContain('scale(1 -1)')
      expect(text).not.toContain('signature-ink-drift')
    }
    expect(contacts[0][2]).toContain('signature-contact-han')
    expect(contacts[1][2]).toContain('transform="scale(1 -1)"')
    const tail = Number(contacts[2][1].match(/\by="([^"]+)"/)![1])
    expect(tail).toBeGreaterThan(0)
    expect(contacts[2][2]).toContain(`translate(0 ${2 * tail}) scale(1 -1)`)
    expect(html).toContain('viewBox="-22 12 128 148" overflow="hidden"')
    expect(html).toContain('viewBox="0 12 234 39" overflow="hidden"')
  })
  it('uses three dense, angular middle swaths, fine splinters and open lower gaps', () => {
    const html = renderToStaticMarkup(createElement(LandscapeSignature))
    const han = html.split('class="signature-mirror-han"')[1].split('<svg class="signature-mirror-name"')[0]
    expect(han).toContain('viewBox="-22 0 128 160"')
    expect(han).toContain('fill="currentColor" fill-rule="evenodd"')
    const swaths = [...han.matchAll(/class="signature-ink-swath" opacity="([^"]+)" d="([^"]+)"/g)]
    expect(swaths).toHaveLength(4)
    expect(swaths.map(([, opacity]) => Number(opacity))).toEqual([.96, .92, .90, .48])
    for (const [, , path] of swaths) {
      expect(path).toContain('C')
      expect(path.match(/L/g)!.length).toBeGreaterThan(5)
      expect(path.match(/M/g)).toHaveLength(2)
      expect(path.match(/Z/g)).toHaveLength(2)
    }
    expect(swaths[0][2]).toContain('L87 75 L70 75 L72 74 L56 75 L45 75')
    expect(swaths[1][2]).toContain('L85 82 L97 82 L89 84 L103 85 L83 87')
    expect(swaths[3][2]).toContain('Z M49 121')
    expect(han).toContain('opacity=".18"')
    expect(html).not.toMatch(/<clipPath|clip-path=|<filter|<mask|feTurbulence|feDisplacementMap|<use|<rect|<animate/)
  })
  it('retains independent broken letter clusters below the measured contacts, not word-wide stripes', () => {
    const html = renderToStaticMarkup(createElement(LandscapeSignature))
    const english = html.split('class="signature-mirror-name"')[1]
    const contact = english.split('<g class="signature-name-contact" fill-rule="evenodd">')[1].split('</g>')[0]
    const paths = [...contact.matchAll(/<path d="([^"]+)"/g)].map(([, path]) => path)
    expect(paths).toHaveLength(9)
    // Absolute M/L/C pairs bound each cluster, including its brush-crest control points.
    const bounds = paths.map(path => {
      expect(path).toMatch(/^[MLCZ\d.\s-]+$/)
      const coordinates = path.match(/-?\d+(?:\.\d+)?/g)!.map(Number)
      expect(coordinates.length % 2).toBe(0)
      const x = coordinates.filter((_, i) => i % 2 === 0)
      const y = coordinates.filter((_, i) => i % 2 === 1)
      expect(path.match(/M/g)!.length).toBeGreaterThanOrEqual(2)
      expect(path.match(/Z/g)).toHaveLength(path.match(/M/g)!.length)
      const left = Math.min(...x), right = Math.max(...x)
      expect(right - left).toBeLessThan(36)
      return { left, right, start: Math.min(...y), end: Math.max(...y) }
    })
    const letterStarts = [0, 22, 31, 50, 77, 98, 107, 130, 150]
    bounds.forEach((box, i) => expect(Math.abs(box.left - letterStarts[i])).toBeLessThanOrEqual(6))
    expect(bounds[4].left).toBeGreaterThan(bounds[3].right) // The word space stays open.
    expect(bounds[8].right).toBeGreaterThan(170)
    expect(bounds[8].right).toBeLessThan(180)
    expect(new Set(bounds.map(box => box.start)).size).toBeGreaterThanOrEqual(4)
    expect(new Set(bounds.map(box => box.end)).size).toBeGreaterThanOrEqual(6)
    const depths = bounds.map(box => box.end)
    expect(Math.max(...depths) - Math.min(...depths)).toBeGreaterThanOrEqual(8)
    expect(contact).not.toMatch(/signature-ink-drift|transform=|opacity=/)
    expect(english).toContain(`${contact}</g><g transform="translate(0 8)"><g class="signature-ink-drift signature-ink-english"`)
  })
  it('renders identical finite first-paint contacts without shared stencil IDs', () => {
    const html = renderToStaticMarkup(createElement(LandscapeSignature))
    expect(renderToStaticMarkup(createElement(LandscapeSignature))).toBe(html)
    expect(renderToStaticMarkup(createElement('div', null, createElement(LandscapeSignature), createElement(LandscapeSignature)))).toBe(`<div>${html}${html}</div>`)
    expect(html).not.toMatch(/\bid=|NaN|Infinity/)
    const source = readFileSync('components/notes/landscape-signature.tsx', 'utf8')
    expect(source).not.toMatch(/useId|Math\.random|Date\.now/)
    expect(source).toContain('document.fonts.ready.then')
    expect(source).toContain('actualBoundingBoxDescent')
    expect(source).toContain('actualBoundingBoxAscent')
    for (const method of ['addEventListener', 'removeEventListener']) {
      expect(source).toContain(`document.fonts.${method}('loadingdone', measure)`)
      expect(source).toContain(`window.${method}('resize', measure)`)
    }
  })
  it('keeps English shorter and lighter than the Han, with a fading painted trail', () => {
    const html = renderToStaticMarkup(createElement(LandscapeSignature))
    const english = html.split('class="signature-mirror-name"')[1]
    expect(english).toContain('viewBox="0 0 234 51"')
    expect(english).toContain('signature-ink-english" opacity=".50"')
    expect(english).toContain('<g opacity=".26" transform="translate(0 8)">')
    const css = readFileSync('components/notes/landscape-signature.css', 'utf8')
    expect(css).toContain('height: calc(160 * var(--c)); }')
    expect(css).toContain('width: calc(234 * var(--c)); height: calc(51 * var(--c)); opacity: .62;')
    expect(css).toContain(":where(html[data-theme='light']) .signature-mirror-name { opacity: .52; }")
    expect(css).not.toMatch(/clip-path:|mask-image:|background:|filter:|blur\(/)
  })
  it('drifts only three reflection groups on separate phases and freezes them for reduced motion', () => {
    const html = renderToStaticMarkup(createElement(LandscapeSignature))
    const [upright, reflection] = html.split('class="signature-reflection"')
    expect(upright).not.toContain('signature-ink-drift')
    expect(reflection.match(/class="signature-ink-drift /g)).toHaveLength(3)
    const css = readFileSync('components/notes/landscape-signature.css', 'utf8')
    expect(css.match(/animation: signature-/g)).toHaveLength(1)
    expect(new Set([...css.matchAll(/animation-delay: ([^;]+);/g)].map(([, delay]) => delay)).size).toBe(3)
    expect(css).toContain('@media (prefers-reduced-motion: reduce) { .signature-ink-drift { animation: none !important; } }')
    expect(css).toContain('animation-play-state: paused')
    expect(css).toContain("@media (forced-colors: active) { .signature-reflection { display: none; }")
  })
})
