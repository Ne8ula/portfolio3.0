import { describe, expect, it } from 'vitest'
import { coverFaceMatrix } from '@/components/notes/cover-face'

describe('the seam fallback keeps the painter on the mesh face', () => {
  it('maps all four corners, flat or hinged, without moving a corner', () => {
    for (const points of [[{ x: 136, y: 260 }, { x: 912, y: 260 }, { x: 912, y: 1036 }, { x: 136, y: 1036 }], [{ x: 130, y: 250 }, { x: 860, y: 280 }, { x: 860, y: 1020 }, { x: 130, y: 1050 }]]) {
      const m = coverFaceMatrix(points, 776)!
      for (const [i, [x, y]] of [[0, 0], [776, 0], [776, 776], [0, 776]].entries()) {
        const w = m[3] * x + m[7] * y + 1
        expect((m[0] * x + m[4] * y + m[12]) / w).toBeCloseTo(points[i].x, 8)
        expect((m[1] * x + m[5] * y + m[13]) / w).toBeCloseTo(points[i].y, 8)
      }
    }
  })
  it('rejects a collapsed face', () => {
    expect(coverFaceMatrix(Array(4).fill({ x: 0, y: 0 }), 776)).toBeNull()
  })
})
