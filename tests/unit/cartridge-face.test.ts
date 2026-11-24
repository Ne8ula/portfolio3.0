import { describe, expect, it } from 'vitest'
import { cartridgeFace, cartridgeQuad, type FaceQuad } from '../../components/notes/cartridge-face'

describe('cartridge face homography', () => {
  const project = (m: number[], x: number, y: number) => {
    const w = m[3] * x + m[7] * y + m[15]
    return { x: (m[0] * x + m[4] * y + m[12]) / w, y: (m[1] * x + m[5] * y + m[13]) / w }
  }
  it('maps a square to itself', () => {
    const quad: FaceQuad = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }]
    const face = cartridgeFace(quad, 100, 100)!
    quad.forEach(p => expect(project(face.matrix, p.x, p.y)).toEqual(p))
    expect(face.scale).toBe(1)
  })
  it('maps all corners of a known turned quad within 0.25 px', () => {
    const quad: FaceQuad = [{ x: 82, y: 130 }, { x: 287, y: 91 }, { x: 264, y: 281 }, { x: 63, y: 309 }]
    const face = cartridgeFace(quad, 140, 152)!
    ;[[0, 0], [140, 0], [140, 152], [0, 152]].forEach(([x, y], i) => {
      const p = project(face.matrix, x, y)
      expect(Math.hypot(p.x - quad[i].x, p.y - quad[i].y)).toBeLessThan(.25)
    })
    expect(face.scale).toBeGreaterThan(0)
  })
  it('uses the same path for the Min/Max fallback', () => {
    const quad = cartridgeQuad({ cartLabelMin: { x: 4, y: 8 }, cartLabelMax: { x: 104, y: 108 } }, 'cartLabel')!
    expect(project(cartridgeFace(quad, 100, 100)!.matrix, 100, 100)).toEqual({ x: 104, y: 108 })
    expect(cartridgeQuad({}, 'missing')).toBeNull()
  })
  it('rejects a collapsed face instead of printing invalid text', () => {
    expect(cartridgeFace(Array.from({ length: 4 }, () => ({ x: 0, y: 0 })) as FaceQuad, 140, 152)).toBeNull()
  })
})
