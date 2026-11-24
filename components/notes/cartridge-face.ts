import type { Anchors } from '@/components/feed/contract'

type Point = { x: number; y: number }
export type FaceQuad = [Point, Point, Point, Point]

export function cartridgeQuad(objects: Anchors['objects'], name: string): FaceQuad | null {
  const points = ['TL', 'TR', 'BR', 'BL'].map(corner => objects[name + corner])
  if (points.every(Boolean)) return points as FaceQuad
  const min = objects[name + 'Min'], max = objects[name + 'Max']
  return min && max ? [min, { x: max.x, y: min.y }, max, { x: min.x, y: max.y }] : null
}

/** CSS column-major homography; scale is the least local scale over the face. */
export function cartridgeFace([a, b, c, d]: FaceQuad, width: number, height: number) {
  const dx = a.x - b.x + c.x - d.x, dy = a.y - b.y + c.y - d.y
  const bx = b.x - c.x, by = b.y - c.y, dx2 = d.x - c.x, dy2 = d.y - c.y
  const det = bx * dy2 - dx2 * by
  if (width <= 0 || height <= 0 || Math.abs(det) < 1e-8) return null
  const g = (dx * dy2 - dx2 * dy) / det, h = (bx * dy - dx * by) / det
  const m = [(b.x - a.x + g * b.x) / width, (b.y - a.y + g * b.y) / width, 0, g / width,
    (d.x - a.x + h * d.x) / height, (d.y - a.y + h * d.y) / height, 0, h / height,
    0, 0, 1, 0, a.x, a.y, 0, 1]
  let scale = Infinity
  for (const [x, y] of [[0, 0], [width, 0], [width, height], [0, height], [width / 2, height / 2]]) {
    const z = m[3] * x + m[7] * y + 1
    if (z <= 0) return null
    const px = (m[0] * x + m[4] * y + m[12]) / z, py = (m[1] * x + m[5] * y + m[13]) / z
    const ux = (m[0] - px * m[3]) / z, uy = (m[1] - py * m[3]) / z
    const vx = (m[4] - px * m[7]) / z, vy = (m[5] - py * m[7]) / z
    const trace = ux * ux + uy * uy + vx * vx + vy * vy, determinant = ux * vy - uy * vx
    scale = Math.min(scale, Math.sqrt(Math.max(0, (trace - Math.sqrt(Math.max(0, trace * trace - 4 * determinant * determinant))) / 2)))
  }
  return m.every(Number.isFinite) && scale > 0 ? { matrix: m, transform: `matrix3d(${m.join(',')})`, scale } : null
}
