type Point = { x: number; y: number }
/** The painter's face follows the mesh only during the seam fallback's opening hinge. */
export function coverFaceMatrix([a, b, c, d]: Point[], side: number): number[] | null {
  if (!a || !b || !c || !d || side <= 0) return null
  const dx = a.x - b.x + c.x - d.x, dy = a.y - b.y + c.y - d.y
  const den = (b.x - c.x) * (d.y - c.y) - (d.x - c.x) * (b.y - c.y)
  if (Math.abs(den) < 1e-8) return null
  const g = (dx * (d.y - c.y) - (d.x - c.x) * dy) / den
  const h = ((b.x - c.x) * dy - dx * (b.y - c.y)) / den
  return [(b.x - a.x + g * b.x) / side, (b.y - a.y + g * b.y) / side, 0, g / side,
    (d.x - a.x + h * d.x) / side, (d.y - a.y + h * d.y) / side, 0, h / side,
    0, 0, 1, 0, a.x, a.y, 0, 1]
}
