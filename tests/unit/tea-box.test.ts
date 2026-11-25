import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { TEA_PLATE, TEA_TILE, TEA_TILE_K, TEA_CUP_MOUTH, teaPlateSrc } from '@/components/feed/scene/tea-box'
import { cartridgeFace, type FaceQuad } from '@/components/notes/cartridge-face'

describe('generated tea plates', () => {
  it('keeps the tile corners and cup mouth inside their plates', () => {
    for (const n of [...TEA_TILE.flat(), ...TEA_CUP_MOUTH]) {
      expect(n).toBeGreaterThanOrEqual(0)
      expect(n).toBeLessThanOrEqual(1)
    }
  })
  it('maps the 600 by 400 face to its plate within 0.25px', () => {
    expect(TEA_TILE_K).toEqual([600, 400])
    const quad = TEA_TILE.map(([x, y]) => ({ x: x * TEA_PLATE.tile.width, y: y * TEA_PLATE.tile.height })) as FaceQuad
    const m = cartridgeFace(quad, ...TEA_TILE_K)!.matrix
    ;[[0, 0], [600, 0], [600, 400], [0, 400]].forEach(([x, y], i) => {
      const w = m[3] * x + m[7] * y + m[15]
      expect(Math.hypot((m[0] * x + m[4] * y + m[12]) / w - quad[i].x, (m[1] * x + m[5] * y + m[13]) / w - quad[i].y)).toBeLessThan(.25)
    })
  })
  it('retains the generated aspect precision and a common pixels-per-k', () => {
    for (const plate of Object.values(TEA_PLATE)) expect(plate.aspect).toBe(Math.round(plate.width / plate.height * 100000) / 100000)
    expect(TEA_PLATE.tile.pxPerK).toBe(TEA_PLATE.cup.pxPerK)
    expect(TEA_PLATE.tile.pxPerK).toBeGreaterThan(0)
  })
  it('names four existing public files', () => {
    for (const theme of ['dark', 'light'] as const) for (const which of ['tile', 'cup'] as const) {
      const src = teaPlateSrc(theme, which)
      expect(src).toBe(`/v4/plate-tea-${which}-${theme === 'dark' ? 'night' : 'day'}.png`)
      expect(existsSync(resolve('public', src.slice(1)))).toBe(true)
    }
  })
})
