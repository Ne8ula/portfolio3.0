import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TeaTile } from '@/components/notes/tea-tile'
import { cartridgeFace, type FaceQuad } from '@/components/notes/cartridge-face'
import { PROFILE } from '@/lib/portfolio/profile'

const corners: FaceQuad = [{ x: 80, y: 90 }, { x: 620, y: 110 }, { x: 600, y: 470 }, { x: 70, y: 450 }]
const render = (layer: 0 | 1 | 2 | 3 = 0, busy = false) => renderToStaticMarkup(createElement(TeaTile, { corners, layer, home: true, busy }))
const decode = (text: string) => text.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"')

describe('direction 18 dormant tea tile', () => {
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
    expect(empty).not.toContain('data-fact')
    expect(empty).toContain('BACK TO THE DESK')
    expect(empty).toContain('tabindex="-1"')
  })
  it('keeps only four numeral controls in the tab order and the sip instruction on the tile', () => {
    const html = render()
    expect(html.match(/data-tea-select=/g)).toHaveLength(4)
    expect(html).toContain('ARROWS OR SCROLL · SIP')
    expect(html).not.toMatch(/<canvas|<img/)
  })
})
