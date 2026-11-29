import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TeaReading, TeaTile } from '@/components/notes/tea-tile'
import { PROFILE } from '@/lib/portfolio/profile'

const render = (layer: 0 | 1 | 2 | 3 = 0, home = true) => renderToStaticMarkup(createElement(TeaReading, { layer, home, onLayer: () => {}, onReturn: () => {} }))
const decode = (text: string) => text.replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"')

describe('R44 object reading transcript and controls', () => {
  it('keeps each whole approved fact once in the assistive transcript', () => {
    const facts = [...render().matchAll(/data-fact="([^"]+)"[^>]*>([^<]*)</g)].map(([, key, value]) => [key, decode(value)])
    expect(facts).toEqual([
      ['profile.chineseName', PROFILE.chineseName], ['profile.name', PROFILE.name], ['profile.targetRole', PROFILE.targetRole],
      ['profile.about.0', PROFILE.about![0]], ...PROFILE.capabilities.map((value, i) => [`profile.capabilities.${i}`, value]),
      ['profile.about.1', PROFILE.about![1]], ['profile.about.2', PROFILE.about![2]],
    ])
    expect(render()).toContain('class="notes-visually-hidden" aria-live="polite" aria-atomic="true"')
  })
  it.each([0, 1, 2, 3] as const)('exposes only requested passage %i to assistive technology, including in flight', layer => {
    const html = render(layer, false)
    const sections = [...html.matchAll(/<section([^>]+)>/g)].map(([, attributes]) => attributes)
    expect(sections).toHaveLength(4)
    sections.forEach((attributes, i) => expect(attributes.includes('hidden')).toBe(i !== layer))
    expect(html.match(/aria-current="step"/g)).toHaveLength(1)
    expect(html).not.toMatch(/inert=|aria-hidden="true"[^>]*data-fact/)
  })
  it.each([false, true])('reserves the explicit return for the third sip (settled: %s)', home => {
    for (const layer of [0, 1, 2] as const) {
      const html = render(layer, home)
      expect(html).not.toContain('data-tea-return')
      expect(html).not.toContain('BACK TO THE DESK')
      expect(html).toContain('data-tea-sip=')
    }
    const html = render(3, home)
    expect(html).toContain(`data-home="${home}"`)
    const returns = html.match(/<button\b[^>]*\bdata-tea-return\b[^>]*>BACK TO THE DESK<\/button>/g)
    expect(returns).toHaveLength(1)
    expect(returns![0]).toContain('type="button"')
    expect(returns![0]).not.toMatch(/\sdisabled\b|aria-disabled="true"|tabindex="-1"/)
    expect(html).not.toContain('data-tea-sip=')
    expect(html).not.toMatch(/tabindex="-1"|visibility:hidden|matrix3d\(|<canvas|<img/)
    expect(html).toContain('href="/about"')
  })
  it('confirms emptiness only in the settled transcript, without visible hints', () => {
    for (const [layer, home] of [[0, false], [0, true], [3, false], [2, false], [3, false], [3, true], [1, false], [3, false], [3, true]] as const) {
      const html = render(layer, home)
      const transcript = html.match(/<section(?![^>]*\bhidden)[^>]*>([\s\S]*?)<\/section>/)![1]
      expect(html).not.toMatch(/tea-reading-hint|Scroll to sip|↑ to restore/)
      if (layer === 3) {
        expect(transcript).toContain(home ? 'Empty cup. Return' : 'Draining… Return')
        expect(html).toContain('data-tea-return')
        if (!home) expect(html).not.toContain('Empty cup')
      } else {
        expect(transcript).not.toMatch(/Empty cup|Draining/)
        expect(html).not.toContain('data-tea-return')
      }
    }
  })
  it('keeps the upper exit and Escape usable', () => {
    const stage = readFileSync('components/feed/stage/needle-stage.tsx', 'utf8')
    expect(stage).toContain("tileLayer === 3 ? 'Back to the desk' : 'Desk'")
    expect(stage).toContain("if (link?.closest('.notes-way-back')) { event.preventDefault(); send('back'); return }")
    expect(stage).toContain("if (k === 'escape') { event.preventDefault(); event.stopImmediatePropagation(); back(); return }")
    expect(stage).toContain('home={teaHome && !busy}')
  })
  it.each([false, true])('offers four named surfaces and reverse only after the first (settled: %s)', home => {
    for (const label of ['Introduction · cup', 'Skills · tray', 'Now · teapot', 'Drain the cup']) expect(render()).toContain(`aria-label="${label}"`)
    for (const layer of [0, 1, 2, 3] as const) {
      const html = render(layer, home)
      const previous = html.match(/<button\b[^>]*\bdata-tea-previous\b[^>]*>↑ PREVIOUS<\/button>/)?.[0]
      if (layer === 0) expect(html).not.toContain('data-tea-previous')
      else {
        expect(previous).toContain('type="button"')
        expect(previous).not.toMatch(/\sdisabled\b|aria-disabled="true"|tabindex="-1"/)
      }
      expect(html.match(/data-tea-sip=/g) ?? []).toHaveLength(layer < 3 ? 1 : 0)
    }
    expect(render().match(/data-tea-select=/g)).toHaveLength(4)
  })
  it('uses one label style without striking a missing previous control', () => {
    const css = readFileSync('components/notes/tea-tile.css', 'utf8')
    expect(css).toContain('font: 500 max(12px, calc(12 * var(--c))) / 1.3 var(--font-mono), monospace; letter-spacing: .08em; text-transform: uppercase;')
    expect(css).toContain('font: 400 max(22px, calc(28 * var(--c))) / 1 var(--font-nd-xiaowei), serif;')
    expect(css).not.toMatch(/tea-reading-hint|:disabled|line-through/)
  })
  it('lets the inert return cue override the light TEA ground color', () => {
    const css = readFileSync('components/notes/record-bar.css', 'utf8')
    expect(css).toContain(":where(html[data-theme='light']) .notes[data-shot='TEA'] .record-bar-return { width: fit-content; background: var(--nd-sheet); color: var(--nd-ink); }")
    expect(css).toContain('.record-bar[data-inert-cue] .record-bar-return { color: var(--nd-jade); }')
    expect(css.indexOf('.record-bar[data-inert-cue]')).toBeGreaterThan(css.indexOf(":where(html[data-theme='light'])"))
  })
  it('keeps the typed fixed-corner legacy export separate from the normal stage', () => {
    const html = renderToStaticMarkup(createElement(TeaTile, {
      corners: [{ x: 120, y: 140 }, { x: 690, y: 170 }, { x: 670, y: 550 }, { x: 100, y: 520 }],
      layer: 1, home: true, onLayer: () => {}, onLines: () => {}, onReturn: () => {},
    }))
    expect(html).toContain('transform:matrix3d(')
    expect(html.match(/data-tea-layer=/g)).toHaveLength(4)
    expect(html.match(/inert=""/g)).toHaveLength(3)
    expect(html).toContain(PROFILE.capabilities[0])
    expect(render()).not.toContain('data-tea-tile=')
  })
  it('does not gate input on landing, trap Tab, measure text or depend on tile corners', () => {
    const input = readFileSync('components/notes/tea-tile.tsx', 'utf8')
    const stage = readFileSync('components/feed/stage/needle-stage.tsx', 'utf8')
    expect(input).not.toMatch(/event.key === 'Tab'|!home|!ready|cartridgeFace|getClientRects|document.fonts/)
    expect(stage).not.toMatch(/setTeaLines|teaLinesReady|teaTileTL|tileFace/)
    expect(stage).toContain("const tileOn = tileQuery !== '0'")
    expect(stage).toContain('scene.setTeaTile?.(true)')
    expect(stage).toContain('teaLayer: layer')
  })
})
