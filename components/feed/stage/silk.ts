export type Point = { x: number; y: number }
export type Box = { left: number; top: number; right: number; bottom: number }
export type SpikeZones = { z1: Box; z2: Box; core: Box | null; text: Box }
export type SilkSplit = { front: Point[]; back: Point[]; line: [Point, Point]; sharp: number; source: 'edge' | '62%' }
const area = (points: Point[]) => Math.abs(points.reduce((sum, p, i) => {
  const q = points[(i + 1) % points.length]
  return sum + p.x * q.y - q.x * p.y
}, 0)) / 2

/** Split the glyph box on a crossing panel edge, retaining the larger, legible half. */
export function splitSilk(width: number, height: number, edges: [Point, Point][] = []): SilkSplit {
  const corners = [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: height }, { x: 0, y: height }]
  for (const [a, b] of edges) {
    const side = (p: Point) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
    const crossings: Point[] = []
    const clip = (sign: number) => corners.flatMap((p, i) => {
      const q = corners[(i + 1) % 4], dp = sign * side(p), dq = sign * side(q)
      const result = dp >= 0 ? [p] : []
      if ((dp >= 0) !== (dq >= 0)) {
        const t = dp / (dp - dq), crossing = { x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) }
        result.push(crossing)
        if (sign === 1) crossings.push(crossing)
      }
      return result
    })
    let front = clip(1), back = clip(-1)
    if (area(front) < area(back)) [front, back] = [back, front]
    const sharp = area(front) / (width * height)
    if (crossings.length === 2 && sharp >= .55 && sharp < .99) return { front, back, line: [crossings[0], crossings[1]], sharp, source: 'edge' }
  }
  const y = height * .62
  return { front: [corners[0], corners[1], { x: width, y }, { x: 0, y }], back: [{ x: 0, y }, { x: width, y }, corners[2], corners[3]], line: [{ x: 0, y }, { x: width, y }], sharp: .62, source: '62%' }
}
