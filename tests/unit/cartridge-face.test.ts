import { describe, expect, it } from 'vitest'
import { cartridgeFace, cartridgeQuad, type FaceQuad } from '../../components/notes/cartridge-face'
import { CARTRIDGE_FACES, CARTRIDGE_FACE_K, CARTRIDGE_PLATE, CARTRIDGE_CLIPS } from '../../components/feed/scene/cartridge-box'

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
  it('projects every up/down plate face from bounded fractions with the scene solver', () => {
    expect(CARTRIDGE_PLATE.width / CARTRIDGE_PLATE.height).toBeCloseTo(CARTRIDGE_PLATE.aspect, 4)
    for (const state of Object.values(CARTRIDGE_FACES)) for (const [name, points] of Object.entries(state)) {
      const [w, h] = CARTRIDGE_FACE_K[name as keyof typeof CARTRIDGE_FACE_K]
      points.flat().forEach(n => { expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThanOrEqual(1) })
      const quad = points.map(([x, y]) => ({ x: x * 1230, y: y * 1230 / CARTRIDGE_PLATE.aspect })) as FaceQuad
      const face = cartridgeFace(quad, w, h)!
      ;[[0, 0], [w, 0], [w, h], [0, h]].forEach(([x, y], i) => {
        const p = project(face.matrix, x, y)
        expect(Math.hypot(p.x - quad[i].x, p.y - quad[i].y)).toBeLessThan(.25)
      })
    }
    expect(CARTRIDGE_CLIPS.press).toHaveLength(5)
    expect(CARTRIDGE_CLIPS.pips).toHaveLength(5)
  })
  it('rejects a collapsed face instead of printing invalid text', () => {
    expect(cartridgeFace(Array.from({ length: 4 }, () => ({ x: 0, y: 0 })) as FaceQuad, 140, 152)).toBeNull()
  })
})
