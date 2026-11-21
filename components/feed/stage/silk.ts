export type Point = { x: number; y: number }
export type Box = { left: number; top: number; right: number; bottom: number }
export type SpikeZones = { z1: Box; z2: Box; core: Box | null; text: Box }
export type SilkSplit = { patches: Point[][]; line: [Point, Point] | null; sharp: number; characterSoft: number[]; source: 'edge' | 'patches' }
const area = (points: Point[]) => Math.abs(points.reduce((sum, p, i) => {
  const q = points[(i + 1) % points.length]
  return sum + p.x * q.y - q.x * p.y
}, 0)) / 2
const clip = (points: Point[], side: (p: Point) => number) => points.flatMap((p, i) => {
  const q = points[(i + 1) % points.length], dp = side(p), dq = side(q)
  const result = dp >= 0 ? [p] : []
  if ((dp >= 0) !== (dq >= 0)) {
    const t = dp / (dp - dq)
    result.push({ x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) })
  }
  return result
})

/** Two disjoint stroke areas, with a real panel edge as one boundary when it crosses. */
export function splitSilk(width: number, height: number, edges: [Point, Point][] = [], characters = 1): SilkSplit {
  const scale = (points: number[][]) => points.map(([x, y]) => ({ x: x * width, y: y * height }))
  const corners = scale([[0, 0], [1, 0], [1, 1], [0, 1]])
  const lower = scale([[0, .58], [.16, .64], [.34, .55], [.56, .7], [.52, 1], [0, 1]])
  const upper = scale([[.62, 0], [1, 0], [1, .34], [.84, .26], [.7, .38]])
  const measure = (patches: Point[][], line: [Point, Point] | null): SilkSplit => ({
    patches, line, sharp: 1 - patches.reduce((s, p) => s + area(p), 0) / (width * height), source: line ? 'edge' : 'patches',
    characterSoft: Array.from({ length: characters }, (_, i) => patches.reduce((s, p) => s + area(clip(clip(p, q => q.x - i * width / characters), q => (i + 1) * width / characters - q.x)), 0) / (width * height / characters)),
  })
  const inside = (points: Point[]) => clip(clip(clip(clip(points, p => p.x), p => width - p.x), p => p.y), p => height - p.y)
  for (const [a, b] of edges) {
    const length = Math.hypot(b.x - a.x, b.y - a.y)
    if (!length) continue
    const side = (p: Point) => ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / length
    const crossings = corners.flatMap((p, i) => {
      const q = corners[(i + 1) % 4], dp = side(p), dq = side(q)
      if ((dp >= 0) === (dq >= 0)) return []
      const t = dp / (dp - dq)
      return [{ x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) }]
    })
    if (crossings.length !== 2) continue
    const [start, end] = crossings
    const otherPatches = [lower, upper, scale([[0, 0], [1, 0], [1, .26], [.7, .34], [.3, .23], [0, .36]]), scale([[0, .68], [.3, .76], [.7, .64], [1, .72], [1, 1], [0, 1]])]
    for (const sign of [1, -1]) for (const depth of [.08, .12, .18, .24, .32, .4]) {
      const d = Math.min(width, height) * depth
      const point = (t: number, inset: number) => ({ x: start.x + (end.x - start.x) * t - (b.y - a.y) / length * sign * d * inset, y: start.y + (end.y - start.y) * t + (b.x - a.x) / length * sign * d * inset })
      const patch = inside([start, end, point(1, 1), point(.7, .7), point(.4, 1.2), point(0, .9)])
      for (const other of otherPatches) {
        const second = clip(other, p => -sign * side(p))
        if (area(patch) < width * height * .01 || area(second) < width * height * .01) continue
        const split = measure([patch, second], [start, end])
        if (split.sharp >= .65 && split.sharp <= .8 && split.characterSoft.every(share => share <= .5)) return split
      }
    }
  }
  return measure([lower, upper], null)
}
