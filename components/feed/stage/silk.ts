export type Point = { x: number; y: number }
export type Box = { left: number; top: number; right: number; bottom: number }
export type SpikeZones = { z1: Box; z2: Box; core: Box | null; text: Box }
export type SilkSplit = { patches: Point[][]; line: [Point, Point] | null; sharp: number; characterSoft: number[]; cellSoft?: number[]; source: 'edge' | 'patches' }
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

/** Sum overlapping polygons conservatively; clip the lettering, never the scene's fog. */
export function fogPatches(polygons: Point[][], characters: Box[], name: Box, elapsed: number | null): Point[][][] {
  const boxArea = (b: Box) => Math.max(0, b.right - b.left) * Math.max(0, b.bottom - b.top)
  const total = (parts: Point[][]) => parts.reduce((sum, p) => sum + area(p), 0)
  const limit = Math.min(.6, .35 * boxArea(name) / (characters.reduce((sum, b) => sum + boxArea(b), 0) || 1))
  return characters.map((b, index) => {
    // A full clear second every five seconds, even if a scene polygon never leaves.
    if (elapsed !== null && (elapsed + index * 137) % 5000 >= 4000) return []
    let parts = polygons.map(p => clip(clip(clip(clip(p, q => q.x - b.left), q => b.right - q.x), q => q.y - b.top), q => b.bottom - q.y))
    if (total(parts) > boxArea(b) * limit) {
      let low = b.top, high = b.bottom
      for (let i = 0; i < 24; i++) {
        const mid = (low + high) / 2
        if (total(parts.map(p => clip(p, q => mid - q.y))) > boxArea(b) * limit) high = mid
        else low = mid
      }
      parts = parts.map(p => clip(p, q => low - q.y))
    }
    return parts.filter(p => area(p) > .0001)
  })
}

/** Keep each cell majority sharp; 熊's dots never enter the soft copy. */
export function protectSilk(split: SilkSplit, width: number, height: number, text: string): SilkSplit {
  const glyphs = [...text], cw = width / glyphs.length / 3, ch = height / 3
  const patches: Point[][] = [], cellSoft: number[] = [], characterSoft = glyphs.map(() => 0)
  for (let g = 0; g < glyphs.length; g++) for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
    const left = (g * 3 + col) * cw, top = row * ch
    let parts = glyphs[g] === '熊' && row === 2 ? [] : split.patches.map(p => clip(clip(clip(clip(p, q => q.x - left), q => left + cw - q.x), q => q.y - top), q => top + ch - q.y))
    const total = (ps: Point[][]) => ps.reduce((sum, p) => sum + area(p), 0)
    if (total(parts) > cw * ch / 2) {
      let low = top, high = top + ch
      for (let i = 0; i < 24; i++) {
        const mid = (low + high) / 2
        if (total(parts.map(p => clip(p, q => mid - q.y))) > cw * ch / 2) high = mid
        else low = mid
      }
      parts = parts.map(p => clip(p, q => low - q.y))
    }
    const share = total(parts) / (cw * ch)
    cellSoft.push(share); characterSoft[g] += share / 9
    patches.push(...parts.filter(p => area(p) > .0001))
  }
  return { ...split, patches, cellSoft, characterSoft, sharp: 1 - characterSoft.reduce((sum, n) => sum + n, 0) / glyphs.length }
}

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
