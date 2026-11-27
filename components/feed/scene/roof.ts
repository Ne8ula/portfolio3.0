// Redesign v4, R41 item 2 (briefs/r41-desk.md; r41-design.md section 3): the rain awning, rebuilt round the owner's first
// reference: a shallow glazed roof, a slim dark perimeter, translucent panes and an open rectangular lattice, on two slender
// pillars that stand in the water. No suspension wire, no wall bracket, no cloth, no valance. One plane, low toward the lens:
// MAIN's rain lens sees its top, ASK's low lens sees it nearly edge on, over the figure's ears. The lattice is one bay
// lattice (`latticeLines`: the projection in ASK, cast.ts, draws the same frets as shadow). This file is its geometry and its
// arrival: the pillars and the perimeter establish the shape, then the lattice is drawn, then the panes resolve; every
// construction line is a member's own centre line, so a frame the finished awning leaves clear is clear all the way there.
// The lines are drawn through a pen (weather.ts's ribbons); the object itself is real parts of the scene (weather.ts builds
// them with the kit, so the print pass outlines them as it does the desk); the panes are tints (cast.ts, passes.ts).
// No three.js here.
import type { V3 } from './kit'

type Rect = { x: [number, number]; z: [number, number] }
/**
 * The awning's bay, and the projection's in ASK: one motif for both (r41-design.md section 3.1). A bay `w` by `h`: its frame,
 * an inner rectangle inset `inset`, and four stubs joining the two in a pinwheel (a third up the left side, two thirds up
 * the right, a third along the top, two thirds along the foot). Stepped and interlocking; nothing diagonal, nothing curved.
 * Each line: its two ends in the bay's own axes (x along the eave, y up the slope); `frame`: a side of the bay itself.
 */
/**
 * R41 revision (the reader: "the five separately framed panels resemble inset lids more than light, continuous glazing ... joints mostly read as uncomplicated
 * T-connections"): no bay has a frame of its own. One glazing plane under one grid: `bays` along the eave parted by slender mullions the bays share, one transom
 * along the roof's middle. Over the middle of it a chain of frets: a rectangle about each mullion from `from` to `to`, `wide` bays long and `deep` of the roof's
 * depth, each stepped `step` of the depth toward the eave or toward the wall in turn, so each locks into the next at one corner. Inside a fret the grid is open:
 * its mullion and the transom stop at the fret's sides. Where a member meets the perimeter or a fret, and where two frets cross, a collar: a short block wider
 * than the bars, so a joint is a thing seen and not a line's end. Sizes, mm: `mullion` and `fret` wide by deep, `collar` across, along and deep.
 */
export const LATTICE = { bays: 7, from: 2, to: 5, wide: 1.16, deep: 0.42, step: 0.12, mullion: [5, 9], fret: [7, 11], collar: [13, 22, 13] } as const
/** The first build's bay (a frame, an inner rectangle, four stubs): no part of the roof or of the projection now; it stands for the stored self-check that reads it (captures/r41/scene-work/roof-check.ts). */
export type BayLine = { a: [number, number]; b: [number, number]; kind: 'frame' | 'inner' | 'stub' }
export function bayLines(w: number, h: number, i = 70): BayLine[] {
  return [
    { a: [0, 0], b: [w, 0], kind: 'frame' }, { a: [w, 0], b: [w, h], kind: 'frame' }, { a: [w, h], b: [0, h], kind: 'frame' }, { a: [0, h], b: [0, 0], kind: 'frame' },
    { a: [i, i], b: [w - i, i], kind: 'inner' }, { a: [w - i, i], b: [w - i, h - i], kind: 'inner' }, { a: [w - i, h - i], b: [i, h - i], kind: 'inner' }, { a: [i, h - i], b: [i, i], kind: 'inner' },
    { a: [0, h / 3], b: [i, h / 3], kind: 'stub' }, { a: [w - i, (2 * h) / 3], b: [w, (2 * h) / 3], kind: 'stub' },
    { a: [w / 3, h - i], b: [w / 3, h], kind: 'stub' }, { a: [(2 * w) / 3, 0], b: [(2 * w) / 3, i], kind: 'stub' },
  ]
}
export type LatticeLine ={ a: [number, number]; b: [number, number]; kind: 'mullion' | 'transom' | 'fret'; of: number }
/** A collar: its middle and the way it lies (0 along the eave, 1 up the slope); `node`: two frets cross there (a square block) */
export type LatticeJoint = { at: [number, number]; up: 0 | 1; node?: boolean }
/**
 * The lattice in the roof's own plane (x along the eave from its left edge, v up the slope from the near eave), for a roof `span` by `depth`: its lines (a
 * mullion's or the transom's stretch, or a fret's side; `of`: the mullion or fret it belongs to), the frets' rectangles, and the joints. The projection in ASK
 * (cast.ts) draws its shadows from the same.
 */
export function latticeLines(span: number, depth: number) {
  const L = LATTICE
  const w = span / L.bays
  const frets = Array.from({ length: L.to - L.from + 1 }, (_, i) => {
    const [j, c] = [L.from + i, depth * (0.5 + (i % 2 ? -1 : 1) * L.step)]
    return { j, x: [j * w - (L.wide * w) / 2, j * w + (L.wide * w) / 2], v: [c - (L.deep * depth) / 2, c + (L.deep * depth) / 2] }
  })
  const lines: LatticeLine[] = []
  const joints: LatticeJoint[] = []
  for (let j = 1; j < L.bays; j++) {
    const f = frets.find((r) => r.j === j)
    for (const [v0, v1] of f ? [[0, f.v[0]], [f.v[1], depth]] : [[0, depth]]) lines.push({ a: [j * w, v0], b: [j * w, v1], kind: 'mullion', of: j })
    joints.push({ at: [j * w, 0], up: 1 }, { at: [j * w, depth], up: 1 })
    if (f) joints.push({ at: [j * w, f.v[0]], up: 1 }, { at: [j * w, f.v[1]], up: 1 })
  }
  const [first, last] = [frets[0], frets[frets.length - 1]]
  lines.push({ a: [0, depth / 2], b: [first.x[0], depth / 2], kind: 'transom', of: 0 }, { a: [last.x[1], depth / 2], b: [span, depth / 2], kind: 'transom', of: L.bays })
  joints.push({ at: [0, depth / 2], up: 0 }, { at: [span, depth / 2], up: 0 }, { at: [first.x[0], depth / 2], up: 0 }, { at: [last.x[1], depth / 2], up: 0 })
  for (const f of frets) for (const [a, b] of [[[f.x[0], f.v[0]], [f.x[1], f.v[0]]], [[f.x[1], f.v[0]], [f.x[1], f.v[1]]], [[f.x[1], f.v[1]], [f.x[0], f.v[1]]], [[f.x[0], f.v[1]], [f.x[0], f.v[0]]]] as [number, number][][]) lines.push({ a, b, kind: 'fret', of: f.j })
  // two frets that follow each other cross twice: the right side of the one on a long side of the other, and the other's left side on a long side of the one
  frets.slice(1).forEach((g, i) => {
    const f = frets[i]
    const low = g.v[0] > f.v[0]
    joints.push({ at: [f.x[1], low ? g.v[0] : g.v[1]], up: 0, node: true }, { at: [g.x[0], low ? f.v[1] : f.v[0]], up: 0, node: true })
  })
  return { lines, frets, joints, bay: w }
}
/** Colour keys of the pen's lines: weather.ts holds the tokens. */
export type Tint = 'sheet' | 'jade' | 'jadeDeep'

/**
 * mm. `low`, `high`: the perimeter's underside at the lens side and at the wall side (12 degrees); `eave`: the same as `low`
 * (what an overhead lens and the rain ask). `beam`: the perimeter, wide by deep; `bar`: a lattice bar; `pane`: the glass lies
 * this far under the bars' tops. `out`: the edge past the table's footprint, `wind` more to windward (the rain leans from
 * -x, -z), `right` more at the right end: the right pillar then stands clear of the figure and the kettle from ASK's lens
 * (120u and 40u asked: r41-design.md section 3.2). `post`: a pillar's side; `inset`: it stands this far inside the end's
 * edge, at the middle of the roof's depth; `foot`: its plate at the water, side by height; `head`: the two plates under the
 * beam. `bays`: the lattice's bays along the eave.
 */
// (R41 revision: the perimeter is finer, 10 by 20 (14 by 24), and the bars are the lattice's own, 5 and 7 wide (8): at MAIN's laptop size a bar is two or three pixels)
export const ROOF = { low: 1380, high: 1500, eave: 1380, beam: [10, 20], bar: LATTICE.mullion, pane: 3, out: 45, wind: 30, right: 150, post: 14, inset: 20, foot: [40, 6], head: [[34, 6], [24, 6]], bays: LATTICE.bays } as const
/** light.ts reads the cloth's two weights in its resolve of a woven roof (R40); no part carries them now, and the print fragment keeps its text */
export const ROOF_INK_WEIGHT = 2
export const ROOF_TIP_WEIGHT = 3

/**
 * The build, 2,600 ms, drafted before it is built: `jade` lines 1u, each drawn on by a moving pen end, every move eased in
 * and out, none shorter than 160 ms. Ground (0 to 450): a cross tick at each foot, the dashed footprint. Pillars (300 to
 * 1,000). Perimeter (800 to 1,450): the four beams round from the near left. Lattice (1,200 to 1,900): the bays' frames,
 * the inner rectangles, the stubs, from the left bay on. Panes (`panes`, 1,900 to 2,400): each pane's tint comes on whole,
 * bay by bay, the pane by the eave before the pane by the wall. Hand-over (`own`, 2,300 to 2,600): the lines give way to the object's own line in
 * the order drawn. The removal is the same run backward in `back` ms. `step`: the tests' grid.
 */
export const ROOF_SEQ = { panes: 1900, own: 2300, end: 2600, back: 1500, step: 100 } as const
const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)
const share = (tau: number, [a, b]: readonly [number, number]) => ease((tau - a) / (b - a))
/** How far the lens has come from the shot's pose to its fitted one (0..1), `tau` ms into the build: with the lines, before the panes; `back`: over the whole removal. */
export function roofFit(tau: number, back: boolean) {
  return ease(Math.min(1, tau / (back ? ROOF_SEQ.end : ROOF_SEQ.panes)))
}
/** when bay `b`'s two panes come on, ms: the one by the eave, then (`inner`) the one by the wall */
const paneOn = (b: number, inner: boolean) => ROOF_SEQ.panes + 60 * b + (inner ? 120 : 0)

/** The awning `tau` ms into its build: the phase, whether its members stand as objects (`solid` 2) and how many quarters of its panes are on (`fill` 4: it shelters). */
export function roofPose(tau: number) {
  const t = Math.min(ROOF_SEQ.end, Math.max(0, tau))
  const last = paneOn(ROOF.bays - 1, true)
  const panes = t >= last ? 1 : Math.max(0, (t - ROOF_SEQ.panes) / (last - ROOF_SEQ.panes))
  return {
    phase: t <= 0 ? 'none' : t < ROOF_SEQ.panes ? 'blueprint' : t < ROOF_SEQ.end ? 'object' : 'done',
    solid: t < ROOF_SEQ.own ? 0 : 2,
    panes,
    fill: panes >= 1 ? 4 : Math.min(3, Math.floor(panes * 4 + 1e-6)),
  }
}

/** The edge's plan over the table footprint: `out` on each side, `wind` extra to windward, `right` extra at the right end. The back stops 10 mm before the wall (`wallZ`). */
export function roofPlan(foot: [number, number, number, number][], wallZ: number): Rect {
  const b = foot.reduce((m, f) => [Math.min(m[0], f[0]), Math.max(m[1], f[1]), Math.min(m[2], f[2]), Math.max(m[3], f[3])], [Infinity, -Infinity, Infinity, -Infinity])
  if (!foot.length) return { x: [-800, 600], z: [wallZ + 10, 430] }
  return { x: [b[0] - ROOF.out - ROOF.wind, b[1] + ROOF.out + ROOF.right], z: [Math.max(wallZ + 10, b[2] - ROOF.out - ROOF.wind / 2), b[3] + ROOF.out] }
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
/** A polyline from share k0 to k1 of its length: what a pen that has come to k1 has drawn, less what has been taken back to k0. */
export const sub = (pts: V3[], k0: number, k1: number): V3[] => {
  if (k1 <= k0 || pts.length < 2) return []
  const d = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]))
  const [s0, s1] = [k0, k1].map((k) => k * d.reduce((a, b) => a + b, 0))
  const out: V3[] = []
  let at = 0
  d.forEach((len, i) => {
    const [a, b] = [Math.max(s0, at), Math.min(s1, at + len)]
    if (b > a && len > 0) {
      if (!out.length) out.push(mix(pts[i], pts[i + 1], (a - at) / len))
      out.push(mix(pts[i], pts[i + 1], (b - at) / len))
    }
    at += len
  })
  return out
}
/** One line of the drawing: drawn on from `at[0]` to `at[1]` ms; `out`: a ground line, taken back from that ms on in 200 (a member's line gives way at the hand-over); `n`: the straight segments it counts as. */
type Draft = { pts: V3[]; at: [number, number]; dash?: boolean; out?: number; n: number }

export type RoofPen = {
  /** a line `u` wide; `lift`: mm toward the lens */
  line(points: V3[], u: number, tint: Tint, lift?: number): void
  /** the same as 1u dashes, 6u on and 4u off */
  dash(points: V3[], tint: Tint): void
}
/** A flat face of the object: its corners counter-clockwise seen from outside. */
export type RoofFace = { p: [V3, V3, V3, V3] }
/** A pane: its corners (near left, near right, far right, far left), the bay's pane by the eave or (`inner`) by the wall, and the ms of the build at which it comes on. */
export type RoofPane = { p: [V3, V3, V3, V3]; inner: boolean; on: number }

export function buildRoof(plan: Rect, floorY: number) {
  const depth = plan.z[1] - plan.z[0]
  const span = plan.x[1] - plan.x[0]
  const [bw, bd] = ROOF.beam
  const [lw, ld] = ROOF.bar
  /** the perimeter's underside over a depth z, and the bars' tops (the beam's top) */
  const under = (z: number) => lerp(ROOF.low, ROOF.high, (plan.z[1] - z) / depth)
  const top = (z: number) => under(z) + bd
  // the plane's own axes: along the eave, up the slope, and its normal
  const slope = Math.hypot(depth, ROOF.high - ROOF.low)
  const normal: V3 = [0, depth / slope, (ROOF.high - ROOF.low) / slope]
  /** a point of the bars' top plane: `x` mm along the eave from the left edge, `v` mm of plan depth back from the near eave */
  const at = (x: number, v: number): V3 => [plan.x[0] + x, top(plan.z[1] - v), plan.z[1] - v]
  /** a member along a line of the top plane: `wide` across it in the plane, `deep` under it: its six faces */
  const member = (a: V3, b: V3, wide: number, deep: number): RoofFace[] => {
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const len = Math.hypot(...d)
    const t: V3 = [d[0] / len, d[1] / len, d[2] / len]
    // across it, in the plane: the normal crossed with its own way
    const s: V3 = [normal[1] * t[2] - normal[2] * t[1], normal[2] * t[0] - normal[0] * t[2], normal[0] * t[1] - normal[1] * t[0]]
    const c = (end: V3, side: number, down: number) => add(add(end, s, (side * wide) / 2), normal, -down)
    const [a0, a1, b0, b1] = [c(a, -1, 0), c(a, 1, 0), c(b, -1, 0), c(b, 1, 0)]
    const [a2, a3, b2, b3] = [c(a, -1, deep), c(a, 1, deep), c(b, -1, deep), c(b, 1, deep)]
    const mid = add(mix(a, b, 0.5), normal, -deep / 2)
    // each face turned so that its corners run counter-clockwise seen from outside the member
    return ([[a1, b1, b0, a0], [a2, b2, b3, a3], [a0, b0, b2, a2], [b1, a1, a3, b3], [a1, a0, a2, a3], [b0, b1, b3, b2]] as [V3, V3, V3, V3][]).map((p): RoofFace => {
      const [u, w] = [add(p[1], p[0], -1), add(p[3], p[0], -1)]
      const n: V3 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
      const out = add(mix(p[0], p[2], 0.5), mid, -1)
      return { p: n[0] * out[0] + n[1] * out[1] + n[2] * out[2] >= 0 ? p : [p[0], p[3], p[2], p[1]] }
    })
  }
  // the perimeter: four beams, their outer faces on the plan's edge
  const h = bw / 2
  const rim: [V3, V3][] = [[at(0, h), at(span, h)], [at(span - h, 0), at(span - h, depth)], [at(span, depth - h), at(0, depth - h)], [at(h, depth), at(h, 0)]]
  const perimeter = rim.flatMap(([a, b]) => member(a, b, bw, bd))
  // the lattice (latticeLines): the shared mullions and the transom, the frets over them, and a collar at every joint. A line that ends on the perimeter ends at
  // its inner face; a collar there lies against that face
  const grid = latticeLines(span, depth)
  const bayW = grid.bay
  const inside = (x: number, v: number): [number, number] => [Math.min(span - bw, Math.max(bw, x)), Math.min(depth - bw, Math.max(bw, v))]
  const bars = grid.lines.map((l) => ({ a: at(...inside(...l.a)), b: at(...inside(...l.b)), kind: l.kind, of: l.of }))
  const [cw, cl, cd] = LATTICE.collar
  const collars = grid.joints.map((j) => {
    const len = j.node ? cw : cl
    // (against the perimeter's inner face, where the joint is on the roof's edge)
    const [x, v] = [Math.min(span - bw - (j.up ? 0 : len / 2), Math.max(bw + (j.up ? 0 : len / 2), j.at[0])), Math.min(depth - bw - (j.up ? len / 2 : 0), Math.max(bw + (j.up ? len / 2 : 0), j.at[1]))]
    return j.up ? { a: at(x, v - len / 2), b: at(x, v + len / 2) } : { a: at(x - len / 2, v), b: at(x + len / 2, v) }
  })
  const lattice = [...bars.flatMap((m) => (m.kind === 'fret' ? member(m.a, m.b, LATTICE.fret[0], LATTICE.fret[1]) : member(m.a, m.b, lw, ld))), ...collars.flatMap((c) => member(c.a, c.b, cw, cd))]
  // the panes: one glazing plane, `pane` under the bars' tops, laid a bay at a time: the pane by the eave and (`inner`) the pane by the wall, meeting under the transom's line
  const glass = (x0: number, x1: number, v0: number, v1: number): [V3, V3, V3, V3] => [at(x0, v0), at(x1, v0), at(x1, v1), at(x0, v1)].map((p) => add(p, normal, -ROOF.pane)) as [V3, V3, V3, V3]
  const panes: RoofPane[] = Array.from({ length: ROOF.bays }, (_, b) => [
    { p: glass(b * bayW, (b + 1) * bayW, 0, depth / 2), inner: false, on: paneOn(b, false) },
    { p: glass(b * bayW, (b + 1) * bayW, depth / 2, depth), inner: true, on: paneOn(b, true) },
  ]).flat()
  // two pillars, one at each end, under the middle of the end beam; each with its foot plate at the water and two head plates under the beam
  const zMid = (plan.z[0] + plan.z[1]) / 2
  const headY = under(zMid)
  const plates = ROOF.head[0][1] + ROOF.head[1][1]
  const feet: V3[] = [[plan.x[0] + ROOF.inset, floorY, zMid], [plan.x[1] - ROOF.inset, floorY, zMid]]
  const posts = feet.map((f): [V3, V3] => [f, [f[0], headY - plates, f[2]]])
  const corner = (y: (z: number) => number): V3[] => [[plan.x[0], y(plan.z[0]), plan.z[0]], [plan.x[1], y(plan.z[0]), plan.z[0]], [plan.x[1], y(plan.z[1]), plan.z[1]], [plan.x[0], y(plan.z[1]), plan.z[1]]]
  const [lo, hi] = [corner(under), corner(top)]
  const floor: V3[] = [[plan.x[0], floorY + 1, plan.z[0]], [plan.x[1], floorY + 1, plan.z[0]], [plan.x[1], floorY + 1, plan.z[1]], [plan.x[0], floorY + 1, plan.z[1]]]
  const cross = (f: V3, r: number): V3[][] => [[[f[0] - r, f[1] + 1, f[2]], [f[0] + r, f[1] + 1, f[2]]], [[f[0], f[1] + 1, f[2] - r], [f[0], f[1] + 1, f[2] + r]]]
  // -- the drawing, in the order drawn: every line of a member is that member's own centre line --
  const drafts: Draft[] = []
  // 1. the ground: a cross tick 40 mm at each foot, then the dashed footprint
  feet.forEach((f, i) => cross(f, 20).forEach((l) => drafts.push({ pts: l, at: [i * 90, i * 90 + 160], out: 0, n: 1 })))
  drafts.push({ pts: [floor[3], floor[0], floor[1], floor[2], floor[3]], at: [200, 450], dash: true, out: 0, n: 4 })
  // 2. the pillars: their centre lines from foot to head, 70 ms apart
  posts.forEach(([a, b], i) => drafts.push({ pts: [a, [b[0], headY, b[2]]], at: [300 + 70 * i, 300 + 70 * i + 630], n: 1 }))
  // 3. the perimeter: the four beams in one pen path, round from the near left
  drafts.push({ pts: [rim[0][0], rim[0][1], rim[2][0], rim[2][1], rim[0][0]], at: [800, 1450], n: 4 })
  // 4. the lattice: the mullions and the transom from the left on, then the frets (one pen path each), then the collars (each its own short centre line)
  bars.filter((m) => m.kind !== 'fret').sort((p, q) => p.of - q.of).forEach((m, i) => drafts.push({ pts: [m.a, m.b], at: [1200 + 36 * i, 1200 + 36 * i + 200], n: 1 }))
  grid.frets.forEach((f, i) => {
    const side = bars.filter((m) => m.kind === 'fret' && m.of === f.j)
    drafts.push({ pts: [side[0].a, ...side.map((m) => m.b)], at: [1380 + 50 * i, 1380 + 50 * i + 260], n: 4 })
  })
  collars.forEach((c, i) => drafts.push({ pts: [c.a, c.b], at: [1620 + 3 * i, 1800 + 3 * i], n: 1 }))
  // the ground's lines are taken back as the panes come on; a member's line gives way at the hand-over, in the order drawn
  drafts.filter((d) => d.out !== undefined).forEach((d) => (d.out = ROOF_SEQ.panes))
  const own = drafts.filter((d) => d.out === undefined)
  const gone = new Map(own.map((d, i) => [d, ROOF_SEQ.own + ((ROOF_SEQ.end - ROOF_SEQ.own - 200) * i) / Math.max(1, own.length - 1)]))
  /** share of a line taken back, `tau` ms in */
  const back = (d: Draft, tau: number) => share(tau, [d.out ?? gone.get(d)!, (d.out ?? gone.get(d)!) + 200])
  return {
    plan,
    /** how high the roof's top stands over (x, z); null off its plan */
    height: (x: number, z: number): number | null => (x < plan.x[0] || x > plan.x[1] || z < plan.z[0] || z > plan.z[1] ? null : top(z)),
    /** the object's faces: the perimeter's four beams, the lattice's bars (each a part: no line is drawn inside one but at its creases) */
    perimeter,
    lattice,
    panes,
    /** the pillars: foot and the top of the shaft (under the head plates); `headY`: the beam's underside over them */
    posts,
    headY,
    feet,
    counts: { bays: ROOF.bays, bars: bars.length, frets: grid.frets.length, collars: collars.length, pillars: posts.length, panes: panes.length, wires: 0, brackets: 0 },
    /** every point the awning reaches (the edge's corners, the pillars' feet): what the fitted pose holds in the frame */
    bounds: [...lo, ...hi, ...feet],
    /** the canopy alone: its outline on a frame is the hull of these */
    canopy: [...lo, ...hi],
    /** its top's corners: rain is never drawn before them */
    top: hi,
    /** `Anchors.solids`: per side of the perimeter its four corners (far, right, near, left); per pillar its two ends */
    solids: { eave: [0, 1, 2, 3].map((s) => [lo[s], lo[(s + 1) % 4], hi[(s + 1) % 4], hi[s]]), post: posts.map(([a]) => [a, [a[0], headY, a[2]] as V3]) },
    /** An overhead lens: no object: the edge's plan on the floor with corner ticks and pillar marks, 1u jadeDeep; drawn on as a dashed footprint first. */
    drawPlan(pen: RoofPen, tau: number) {
      if (tau <= 0) return
      if (tau < ROOF_SEQ.panes) return pen.dash(sub([...floor, floor[0]], 0, share(tau, [0, 450])), 'sheet')
      for (const l of [[...floor, floor[0]], ...floor.flatMap((c) => cross(c, 50)), ...feet.flatMap((f) => cross(f, 24))]) pen.line(l, 1, 'jadeDeep')
    },
    /** how many straight segments the drawing holds `tau` ms in */
    segments: (tau: number) => drafts.reduce((sum, d) => sum + (share(tau, d.at) > back(d, tau) ? d.n : 0), 0),
    /** The drawing `tau` ms in: every line from where it has been taken back to, to where its pen has come. */
    draw(pen: RoofPen, tau: number) {
      if (tau <= 0 || tau >= ROOF_SEQ.end) return
      for (const d of drafts) {
        const [start, end] = [back(d, tau), share(tau, d.at)]
        if (start >= end) continue
        const pts = sub(d.pts, start, end)
        if (pts.length < 2) continue
        if (d.dash) pen.dash(pts, 'jade')
        else pen.line(pts, 1, 'jade', 6)
      }
    },
  }
}
export type Roof = ReturnType<typeof buildRoof>
