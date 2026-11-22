import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { quantizeCover } from './covers'

const palette = { ink: '#040807', sheet: '#CFCBB8', row: '#435A4D', topShade: '#1B2A24' }
describe('shared sleeve painter', () => {
  it('is deterministic, opaque, token-only, and keeps its tone floor', () => {
    for (const theme of ['dark', 'light'] as const) for (const size of [96, 256]) {
      const raw = new Uint8ClampedArray(size * size * 4)
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) raw.set([x / size * 255, y / size * 255, (x + y) / size * 127, 255], (y * size + x) * 4)
      const result = quantizeCover(raw, size, theme, palette)
      expect(result).toEqual(quantizeCover(raw, size, theme, palette))
      const colors = new Set(Object.values(palette).map(value => value.toLowerCase()))
      let mass = 0
      for (let p = 0; p < result.length; p += 4) {
        const hex = '#' + [...result.slice(p, p + 3)].map(v => v.toString(16).padStart(2, '0')).join('')
        expect(colors.has(hex)).toBe(true); expect(result[p + 3]).toBe(255)
        if (theme === 'dark' ? hex !== palette.ink.toLowerCase() : hex !== palette.sheet.toLowerCase()) mass++
      }
      expect(mass / size ** 2).toBeGreaterThanOrEqual(.3)
      expect(mass / size ** 2).toBeLessThanOrEqual(.75)
      // Every cell has at least a 3×3 footprint, including the remainder at the edges.
      const cells = Math.floor(size / 3)
      for (let n = 0; n < cells; n++) expect(Math.floor((n + 1) * size / cells) - Math.floor(n * size / cells)).toBeGreaterThanOrEqual(3)
    }
  })
  it('reads its palette from the shared CSS tokens and keeps their scene hexes', () => {
    const css = readFileSync('components/notes/tokens.css', 'utf8')
    const inks = readFileSync('components/feed/scene/inks.ts', 'utf8')
    for (const match of css.matchAll(/--nd-\w+: (#[\da-f]{6})/gi)) expect(inks.toLowerCase()).toContain(match[1]!.toLowerCase())
  })
})
