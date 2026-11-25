import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TeaTile } from '@/components/notes/tea-tile'
import { cartridgeFace, type FaceQuad } from '@/components/notes/cartridge-face'
import { PROFILE } from '@/lib/portfolio/profile'

const corners: FaceQuad = [{ x: 80, y: 90 }, { x: 620, y: 110 }, { x: 600, y: 470 }, { x: 70, y: 450 }]
const render = (layer: 0 | 1 | 2 | 3 = 0, busy = false) => renderToStaticMarkup(createElement(TeaTile, { corners, layer, home: true, busy }))
const decode = (text: string) => text.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"')

describe('direction 18 scene-bound tea tile', () => {
  it('prints each complete profile fact once, with the same facts as the existing about page', () => {
    const facts = [...render().matchAll(/data-fact="([^"]+)"[^>]*>([^<]*)</g)].map(([, key, value]) => [key, decode(value)])
    expect(facts).toEqual([
      ['profile.chineseName', PROFILE.chineseName], ['profile.name', PROFILE.name], ['profile.targetRole', PROFILE.targetRole],
      ['profile.about.0', PROFILE.about![0]], ...PROFILE.capabilities.map((value, i) => [`profile.capabilities.${i}`, value]),
      ['profile.about.1', PROFILE.about![1]], ['profile.about.2', PROFILE.about![2]],
    ])
    expect(new Set(facts.map(([key]) => key)).size).toBe(facts.length)
  })
  it('uses the cartridge solver and exactly one matrix3d', () => {
    const html = render()
    expect(html.match(/matrix3d\(/g)).toHaveLength(1)
    expect(html).toContain(cartridgeFace(corners, 600, 400)!.transform)
    expect(html).toContain(`<h1 data-fact="profile.name">${PROFILE.name}</h1>`)
  })
  it('keeps all four layers mounted, only the requested one visible and not inert', () => {
    for (const layer of [0, 1, 2, 3] as const) {
      const sections = [...render(layer).matchAll(/<section([^>]+)>/g)].map(([, attributes]) => attributes)
      expect(sections).toHaveLength(4)
      sections.forEach((attributes, i) => {
        expect(attributes).toContain(`visibility:${i === layer ? 'visible' : 'hidden'}`)
        expect(attributes.includes('inert')).toBe(i !== layer)
      })
    }
  })
  it('hides all words while busy and leaves the empty layer fact-free', () => {
    expect(render(2, true).match(/<section[^>]*visibility:hidden/g)).toHaveLength(4)
    const empty = render(3).match(/<section[^>]*data-tea-layer="4"[^>]*>(.*?)<\/section>/)![1]
    expect(empty).toBe('')
    const foot = render(3).match(/<footer[^>]*>(.*?)<\/footer>/)![1]
    expect(foot).toContain('BACK TO THE DESK')
    expect(foot).toContain('data-tea-foot="return" style="visibility:visible"')
    expect(foot).toContain('tabindex="-1"')
  })
  it.each([[1920, 1080], [2560, 1080], [3840, 1080], [1366, 768]])('fits the fixed scene corners and printed floors at %i × %i', (width, height) => {
    const u = Math.min(height / 1080, width / 1500)
    const offset = width / 2 - 960 * u
    const fixed = [[420.2, 598.5], [985, 636], [965.6, 1014], [412.5, 966.2]].map(([x, y]) => ({ x: x * u + offset, y: y * u })) as FaceQuad
    const face = cartridgeFace(fixed, 600, 400)!
    const html = renderToStaticMarkup(createElement(TeaTile, { corners: fixed, layer: 0, home: true }))
    const m = face.matrix
    ;[[0, 0], [600, 0], [600, 400], [0, 400]].forEach(([x, y], i) => {
      const z = m[3] * x + m[7] * y + 1
      expect((m[0] * x + m[4] * y + m[12]) / z).toBeCloseTo(fixed[i].x, 6)
      expect((m[1] * x + m[5] * y + m[13]) / z).toBeCloseTo(fixed[i].y, 6)
    })
    for (const [name, floor] of [['body-floor', 13], ['label-floor', 11], ['hit', 44]] as const) {
      const local = Number(html.match(new RegExp(`--tea-${name}:([\\d.]+)px`))![1])
      expect(local * face.scale).toBeCloseTo(floor, 6)
    }
    expect(html.match(/matrix3d\(/g)).toHaveLength(1)
  })
  it('does not show or focus words before the scene supplies the corners', () => {
    const html = renderToStaticMarkup(createElement(TeaTile, { corners: null, layer: 0, home: true }))
    expect(html).toContain('data-home="false"')
    expect(html.match(/<section[^>]*inert=""[^>]*visibility:hidden/g)).toHaveLength(4)
    expect(html).not.toContain('matrix3d(')
  })
  it('keeps only four numeral controls in the tab order and the sip instruction on the tile', () => {
    const html = render()
    expect(html.match(/data-tea-select=/g)).toHaveLength(4)
    expect(html).toContain('ARROWS OR SCROLL · SIP')
    expect(html).not.toMatch(/<canvas|<img/)
  })
})
