// Redesign v4, direction 02 amendment 02 §B2 (round 4a): the roof that replaces round 3d's canopy. A freestanding
// two-tier roof over the tea table: the lower, sheltering hip roof (two flat facets a plane, so the eave kicks up;
// four corner ribs turning up to a point), under it three lit slabs stepping inward, on it one lit slab and the
// upper hip roof, the whole on four thin posts. Colour in three hard bands: upper eave `warm`, slabs `sheet`, lower
// eave `jade`. It is drawn as flat quads and ribbons in the weather's buffer (weather.ts): no three.js here, no
// outline, no glaze. It arrives in three phases (blueprint, wireframe, object) at 12 steps a second.
import type { V3 } from './kit'

type Rect = { x: [number, number]; z: [number, number] }
/** Colour keys: weather.ts holds the tokens. `plane`/`shade`: the roof's planes (`top`, `topShade`); `rib`: a rib on a plane. */
export type Tint = 'plane' | 'shade' | 'rib' | 'sheet' | 'jade' | 'jadeDeep' | 'warm'

/**
 * mm. `eave`: the lower eave's top edge. Round 4b: the lens pulls back to fit the roof (`roofFit`, shots.ts `fitPose`), so the
 * eave no longer answers to MAIN's frame: at 1200 the lit stack's foot (1080) stands 56 mm over the lantern's rod (1024) and off MAIN's sight line to the
 * lantern's shade. `step` (x, z): 57 in z shows MAIN's lens 3, 7 and 10 mm of the three slabs' near faces (at 23 degrees down a
 * slab hides behind the eave above it from 64 mm), which keeps the stack's lit area under the platter's. `out`: the eave past
 * the table's footprint (§B2: 120 a side, more to windward; see `roofPlan` for what gave way). `kick`: the eave
 * facet's depth and rise; `rise`: the lower roof's height at its flat top, whose plan is `top` of the eave's. `upper`:
 * the upper roof's plan (§B2: 0.45), its kick and its height. `tip`: a corner rib's last 15% rises this much to a
 * point, this far out. `slab`: thickness; `step`: each lit slab under the roof stands this much further in (x, z).
 */
export const ROOF = { eave: 1200, band: 30, out: 120, wind: 140, kick: [160, 45], rise: 300, top: 0.4, upper: 0.45, upperKick: [60, 18], upperRise: 190, tip: [100, 34], slab: 30, mid: 40, step: [80, 57], post: 12, inset: 60, ribs: 3 } as const

/** §B2 arrival, ms: blueprint to 1600, wireframe to 3000, object to 4800; CLEARING runs it backward in 3200. */
export const ROOF_SEQ = { wire: 1600, object: 3000, end: 4800, back: 3200, step: 1000 / 12 } as const
const T = {
  // blueprint: [from, to]
  plan: [0, 400], cross: [400, 600], centre: [600, 800], riser: [800, 1100], outline: [1100, 1400], tick: [1400, 1600],
  // wireframe: the far pair of posts, the near pair, the lower roof's edges, its ribs (and the slabs' outlines), the upper roof
  postFar: [1600, 1800], postNear: [1800, 2000], lower: [2000, 2400], ribs: [2400, 2700], upper: [2700, 3000],
  // object: the lower planes, the upper planes, the bands, then a slab a step from 4400
  fillLower: [3000, 3900], fillUpper: [3900, 4200], bandLower: 4200, bandUpper: 4283, slabs: 4400,
} as const

const share = (tau: number, [a, b]: readonly [number, number]) => Math.min(1, Math.max(0, (tau - a) / (b - a)))
/** `tau` on the 12-a-second grid. */
/**
 * Round 4b: how far the lens has come from the shot's pose to its fitted one (0..1), `tau` ms into the arrival, on the
 * roof's stepped clock: from the blueprint's first step to the object phase's (3.0 s), eased; `back` (CLEARING): over
 * the whole reverse, ending with the fold.
 */
export function roofFit(tau: number, back: boolean) {
  const k = Math.min(1, stepped(tau) / (back ? ROOF_SEQ.end : ROOF_SEQ.object))
  return k * k * (3 - 2 * k)
}
const stepped = (tau: number) => (tau >= ROOF_SEQ.end ? ROOF_SEQ.end : Math.max(0, Math.floor(tau / ROOF_SEQ.step + 1e-6) * ROOF_SEQ.step))

/** The roof `tau` ms into its arrival: the phase, and how far each part has come (shares 0..1, counts of 8 planes and 4 slabs). */
export function roofPose(tau: number) {
  const t = stepped(tau)
  return {
    phase: t <= 0 ? 'none' : t < ROOF_SEQ.wire ? 'blueprint' : t < ROOF_SEQ.object ? 'wireframe' : t < ROOF_SEQ.end ? 'object' : 'done',
    // blueprint marks: drawn in, then erased in the wireframe (the plan last)
    plan: Math.min(share(t, T.plan), 1 - share(t, [T.lower[0], ROOF_SEQ.object])),
    cross: t >= T.postNear[1] ? 0 : share(t, T.cross),
    centre: t >= T.lower[1] ? 0 : share(t, T.centre),
    riser: share(t, T.riser),
    outline: share(t, T.outline),
    tick: t >= T.ribs[1] ? 0 : share(t, T.tick),
    // wireframe
    posts: [share(t, T.postFar), share(t, T.postNear)] as [number, number],
    lower: share(t, T.lower),
    ribs: share(t, T.ribs),
    upper: share(t, T.upper),
    // object: planes filled so far (eight units a roof), bands coloured, slabs lit (the lowest first, the one between the roofs last)
    fillLower: Math.round(share(t, T.fillLower) * 8),
    fillUpper: Math.round(share(t, T.fillUpper) * 8),
    bandLower: t >= T.bandLower,
    bandUpper: t >= T.bandUpper,
    slabs: t < T.slabs ? 0 : Math.min(4, Math.floor((t - T.slabs) / ROOF_SEQ.step + 1e-6) + 1),
  }
}

/**
 * The lower eave's plan over the table's footprint (rectangles x0, x1, z0, z1): §B2's footprint plus 120 mm a side and
 * 140 more to windward on the left (the rain leans from -x, -z). Round 4b: the frame fits the roof, so the left side no
 * longer gives way. Still giving way: the back stops 10 mm before the wall (`wallZ`).
 */
export function roofPlan(foot: [number, number, number, number][], wallZ: number): Rect {
  const b = foot.reduce((m, f) => [Math.min(m[0], f[0]), Math.max(m[1], f[1]), Math.min(m[2], f[2]), Math.max(m[3], f[3])], [Infinity, -Infinity, Infinity, -Infinity])
  if (!foot.length) return { x: [-800, 600], z: [wallZ + 10, 430] }
  return { x: [b[0] - ROOF.out - ROOF.wind, b[1] + ROOF.out], z: [Math.max(wallZ + 10, b[2] - ROOF.out - ROOF.wind / 2), b[3] + ROOF.out] }
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]
const down = (p: V3, mm: number): V3 => [p[0], p[1] - mm, p[2]]
/** A rectangle's corners at height y: far left, far right, near right, near left (side s runs from corner s to s + 1: far, right, near, left). */
const ring = (r: Rect, y: number): V3[] => [[r.x[0], y, r.z[0]], [r.x[1], y, r.z[0]], [r.x[1], y, r.z[1]], [r.x[0], y, r.z[1]]]
const inset = (r: Rect, dx: number, dz = dx): Rect => ({ x: [r.x[0] + dx, r.x[1] - dx], z: [r.z[0] + dz, r.z[1] - dz] })
const scaled = (r: Rect, k: number): Rect => inset(r, ((r.x[1] - r.x[0]) * (1 - k)) / 2, ((r.z[1] - r.z[0]) * (1 - k)) / 2)
/** Along a polyline, from share k0 to k1 of its length. */
function part(points: V3[], k0: number, k1: number): V3[] {
  if (k1 <= k0) return []
  const lens = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1], p[2] - points[i][2]))
  const total = lens.reduce((a, b) => a + b, 0)
  const at = (k: number): [V3, number] => {
    let d = k * total
    for (let i = 0; i < lens.length; i++) {
      if (d <= lens[i] || i === lens.length - 1) return [mix(points[i], points[i + 1], lens[i] ? Math.min(1, d / lens[i]) : 0), i]
      d -= lens[i]
    }
    return [points[0], 0]
  }
  const [a, i] = at(k0)
  const [b, j] = at(k1)
  return [a, ...points.slice(i + 1, j + 1), b]
}

type Face = { p: V3[]; tint: Tint }
type Tier = {
  /** eight units, two a side (the upper facet, then the eave facet with its corner pieces) */
  units: Face[][]
  /** the eave's edge band, a strip per side */
  band: [V3, V3, V3, V3][]
  /** a side's eave line from tip to tip, and the box of its band and tips (for `Anchors.solids`) */
  eaves: V3[][]
  /** wire edges: eave lines, the break ring, the top ring, the corner ribs (hips) */
  edges: V3[][]
  /** ribs on the long planes, the middle one first; and the corner ribs, as they stay on the finished roof */
  ribs: V3[][]
  hips: V3[][]
}

/** One hip roof: eave ring `r` at height y, a break `kick` in and up, then up to `top` (four points over the corners: a rectangle, or a ridge with its ends doubled). */
function tier(r: Rect, y: number, kick: readonly [number, number], top: V3[], tip: readonly [number, number], ribs: number): Tier {
  const e = ring(r, y)
  const b = ring(inset(r, kick[0]), y + kick[1])
  const [cx, cz] = [(r.x[0] + r.x[1]) / 2, (r.z[0] + r.z[1]) / 2]
  // a corner's point: out along the diagonal and up
  const tips = e.map((c): V3 => [c[0] + Math.sign(c[0] - cx) * tip[1] * 0.7, c[1] + tip[0], c[2] + Math.sign(c[2] - cz) * tip[1] * 0.7])
  const out: Tier = { units: [], band: [], eaves: [], edges: [], ribs: [], hips: [] }
  for (let s = 0; s < 4; s++) {
    const n = (s + 1) % 4
    const tint: Tint = s % 2 ? 'shade' : 'plane'
    // the eave runs level between two points 14% in from the corners and rises to the tips
    const [p, q] = [mix(e[s], e[n], 0.14), mix(e[s], e[n], 0.86)]
    const eave = [tips[s], p, q, tips[n]]
    out.units.push([{ p: [b[s], b[n], top[n], top[s]], tint }], [{ p: [b[s], p, q, b[n]], tint }, { p: [b[s], tips[s], p, p], tint }, { p: [b[n], q, tips[n], tips[n]], tint }])
    for (let i = 0; i < 3; i++) out.band.push([eave[i], eave[i + 1], down(eave[i + 1], ROOF.band), down(eave[i], ROOF.band)])
    out.eaves.push(eave)
    out.edges.push(eave, [b[s], b[n]], [top[s], top[n]])
    // the corner rib: down the hip, and over its last 15% up to the point
    const hip = [top[s], b[s], mix(b[s], e[s], 0.5), tips[s]]
    out.edges.push(hip)
    out.hips.push(hip)
    if (s % 2 === 0)
      for (let i = 0; i < ribs; i++) {
        // the middle rib first, then outward
        const k = 0.5 + (Math.ceil(i / 2) * (i % 2 ? 1 : -1)) / (ribs + 1)
        out.ribs.push([mix(top[s], top[n], k), mix(b[s], b[n], k), mix(e[s], e[n], k)])
      }
  }
  return out
}

/** A slab's five faces that can show (four sides and the underside) and its outline (the foot ring and four uprights). */
function slab(r: Rect, y0: number, y1: number) {
  const [lo, hi] = [ring(r, y0), ring(r, y1)]
  const sides = lo.map((p, s): [V3, V3, V3, V3] => [hi[s], hi[(s + 1) % 4], lo[(s + 1) % 4], p])
  return { sides, under: lo as [V3, V3, V3, V3], edges: [[...lo, lo[0]], [...hi, hi[0]]], box: [...lo, ...hi] }
}

export type RoofPen = {
  /** a flat face */
  face(p: V3[], tint: Tint): void
  /** a line `u` wide (`mm`: that many mm wide instead); `lift`: mm toward the lens */
  line(points: V3[], u: number, tint: Tint, o?: { mm?: boolean; lift?: number }): void
  /** the same as 6u dashes 4u apart */
  dash(points: V3[], tint: Tint): void
  /** how far a point is from the lens */
  depth(p: V3): number
}

export function buildRoof(plan: Rect, floorY: number) {
  const E = ROOF.eave
  const topRect = scaled(plan, ROOF.top)
  const lower = tier(plan, E, ROOF.kick, ring(topRect, E + ROOF.rise), ROOF.tip, ROOF.ribs)
  const midY = E + ROOF.rise
  const mid = slab(topRect, midY, midY + ROOF.mid)
  const up = scaled(plan, ROOF.upper)
  const upY = midY + ROOF.mid + ROOF.band
  // a true hip: the ridge is as much shorter than the eave as the roof is deep
  const half = (up.x[1] - up.x[0] - (up.z[1] - up.z[0])) / 2
  const [cx, cz] = [(plan.x[0] + plan.x[1]) / 2, (plan.z[0] + plan.z[1]) / 2]
  const ridge: V3[] = [[cx - half, upY + ROOF.upperRise, cz], [cx + half, upY + ROOF.upperRise, cz]]
  const upper = tier(up, upY, ROOF.upperKick, [ridge[0], ridge[1], ridge[1], ridge[0]], [ROOF.tip[0] / 2, ROOF.tip[1] / 2], 1)
  // under the roof: three lit slabs stepping inward, the lowest innermost
  const under = [1, 2, 3].map((k) => slab(inset(plan, ROOF.step[0] * k, ROOF.step[1] * k), E - ROOF.band - ROOF.slab * k, E - ROOF.band - ROOF.slab * (k - 1)))
  // lit bottom to top: the lowest slab under the roof first, the one between the roofs last
  const slabs = [under[2], under[1], under[0], mid]
  // posts: on the floor 60 mm inside the eave's corners (outside the table's: the eave stands 120 or more past it), the far pair first
  const feet = ring(inset(plan, ROOF.inset), floorY + 1)
  const posts = feet.map((f): [V3, V3] => [f, [f[0], E, f[2]]])
  const floor = ring(plan, floorY + 1)
  const eaveRing = ring(plan, E)
  const centre: V3[][] = [[[plan.x[0] - 80, floorY + 1, cz], [plan.x[1] + 80, floorY + 1, cz]], [[cx, floorY + 1, plan.z[0] - 80], [cx, floorY + 1, plan.z[1] + 80]]]
  const cross = (f: V3, r: number): V3[][] => [[[f[0] - r, f[1], f[2]], [f[0] + r, f[1], f[2]]], [[f[0], f[1], f[2] - r], [f[0], f[1], f[2] + r]]]
  const ticks = lower.ribs.map((r): V3[] => [r[2], mix(r[2], r[1], 0.5)])
  const centroid = (faces: Face[]): V3 => {
    const all = faces.flatMap((f) => f.p)
    return [0, 1, 2].map((i) => all.reduce((a, p) => a + p[i], 0) / all.length) as unknown as V3
  }
  const closed = (r: V3[]) => [...r, r[0]]
  /** how high the lower roof stands over (x, z): null off its plan, 'top' on its flat top (under the upper roof) */
  const height = (x: number, z: number): number | 'top' | null => {
    const [dx, dz] = [Math.min(x - plan.x[0], plan.x[1] - x), Math.min(z - plan.z[0], plan.z[1] - z)]
    if (dx < 0 || dz < 0) return null
    const up1 = (d: number, full: number) => (d <= ROOF.kick[0] ? (ROOF.kick[1] * d) / ROOF.kick[0] : ROOF.kick[1] + ((ROOF.rise - ROOF.kick[1]) * (d - ROOF.kick[0])) / (full - ROOF.kick[0]))
    const h = Math.min(up1(dx, topRect.x[0] - plan.x[0]), up1(dz, topRect.z[0] - plan.z[0]))
    return h >= ROOF.rise ? 'top' : E + h
  }

  const solids = {
    eave: [...lower.eaves, ...upper.eaves].map((e) => [...e, ...e.map((p) => down(p, ROOF.band))]),
    stack: slabs.map((s) => s.box),
    post: posts.map((p) => [...p]),
  }
  return {
    plan,
    height,
    /** round 4b: every point the roof reaches (eaves, tips, slabs, posts, ridge): what the fitted pose holds in the frame */
    bounds: [...solids.eave.flat(), ...solids.stack.flat(), ...solids.post.flat(), ...ridge],
    /** the near eave's foot: where drips leave it */
    drip: { x: [lerp(plan.x[0], plan.x[1], 0.14), lerp(plan.x[0], plan.x[1], 0.86)] as [number, number], y: E - ROOF.band, z: plan.z[1] },
    /** `Anchors.solids`: per eave side the band's and the tips' points; per slab its eight corners; per post its two ends */
    solids,
    /** An overhead lens (§B2): no faces: the eave's plan on the floor with corner ticks and post marks, 1u jadeDeep. */
    drawPlan(pen: RoofPen, tau: number) {
      const a = roofPose(tau)
      if (a.phase === 'none') return
      if (a.phase === 'blueprint') {
        for (let s = 0; s < 4; s++) pen.dash(part([floor[s], floor[(s + 1) % 4]], 0, share(stepped(tau), T.plan)), 'sheet')
        return
      }
      for (const l of [closed(floor), ...floor.flatMap((c) => cross(c, 50)), ...feet.flatMap((f) => cross(f, 24))]) pen.line(l, 1, 'jadeDeep')
    },
    /** The roof as it stands `tau` ms into its arrival. */
    draw(pen: RoofPen, tau: number) {
      const a = roofPose(tau)
      if (a.phase === 'none') return
      // -- blueprint: 1u sheet dashes; marks only
      if (a.phase === 'blueprint' || a.phase === 'wireframe') {
        if (a.plan > 0) for (let s = 0; s < 4; s++) pen.dash(part([floor[s], floor[(s + 1) % 4]], 0, a.plan), 'sheet')
        if (a.cross > 0) feet.slice(0, Math.ceil(a.cross * 4)).forEach((f) => cross(f, 40).forEach((l) => pen.dash(l, 'sheet')))
        if (a.centre > 0) centre.slice(0, Math.ceil(a.centre * 2)).forEach((l) => pen.dash(l, 'sheet'))
        // a riser stands where its post will: the dashes under the rising post have turned solid
        posts.forEach((p, i) => pen.dash(part(p, a.posts[i < 2 ? 0 : 1], a.riser), 'sheet'))
        // the eave's outline at height: an edge draws in from the corners, the dashes under it turn solid
        if (a.outline > 0) for (let s = 0; s < 4; s++) pen.dash(part([eaveRing[s], eaveRing[(s + 1) % 4]], a.lower / 2, Math.min(a.outline, 1 - a.lower / 2)), 'sheet')
        if (a.tick > 0) ticks.slice(0, Math.ceil(a.tick * ticks.length)).forEach((l) => pen.dash(l, 'sheet'))
      }
      if (a.phase === 'blueprint') return
      // -- wireframe: 1.5u jade, hidden edges and all; an edge goes when the faces it bounds have filled
      const wire = (points: V3[]) => points.length > 1 && pen.line(points, 1.5, 'jade', { lift: 6 })
      const colour = a.bandLower
      posts.forEach((p, i) => (colour ? pen.line(p, ROOF.post, 'jadeDeep', { mm: true }) : wire(part(p, 0, a.posts[i < 2 ? 0 : 1]))))
      if (a.fillLower < 8)
        for (const e of lower.edges) {
          // from the corners (an eave line and a ring's side from both ends, a hip from the eave up)
          if (e.length === 2 || lower.eaves.includes(e)) [part(e, 0, a.lower / 2), part(e, 1 - a.lower / 2, 1)].forEach(wire)
          else wire(part(e, 1 - a.lower, 1))
        }
      else if (!colour) lower.eaves.forEach(wire)
      if (a.fillLower < 8) lower.ribs.forEach((r, i) => wire(part(r, 0, share(a.ribs * 3, [Math.ceil((i % ROOF.ribs) / 2) * 0.5, Math.ceil((i % ROOF.ribs) / 2) * 0.5 + 2]))))
      slabs.forEach((s, i) => i >= a.slabs && s.edges.forEach((e) => wire(part(e, 0, i === 3 ? a.upper : a.ribs))))
      if (a.fillUpper < 8) [...upper.edges, ...upper.ribs].forEach((e) => wire(part(e, 0, a.upper)))
      else if (!a.bandUpper) upper.eaves.forEach(wire)
      if (a.phase === 'wireframe') return
      // -- object: planes far to near, the lower roof first; then the bands' colour; then the slabs' light, bottom to top
      const fill = (t: Tier, n: number, ribU: number) => {
        const order = t.units.map((u, i) => ({ u, i, d: pen.depth(centroid(u)) })).sort((p, q) => q.d - p.d).slice(0, n)
        for (const { u, i } of order) {
          for (const f of u) pen.face(f.p, f.tint)
          const s = i >> 1
          // with a side's two facets its ribs and the corner ribs at its two ends, on the plane
          if (order.some((o) => o.i === (i ^ 1))) {
            if (i % 2 === 0) continue
            if (s % 2 === 0) t.ribs.slice((s / 2) * (t.ribs.length / 2), (s / 2 + 1) * (t.ribs.length / 2)).forEach((r) => pen.line(r, ribU, 'rib', { lift: 4 }))
            ;[t.hips[s], t.hips[(s + 1) % 4]].forEach((h) => pen.line(h, ribU, 'rib', { lift: 4 }))
          }
        }
      }
      fill(lower, a.fillLower, 4)
      fill(upper, a.fillUpper, 3)
      if (a.bandLower) lower.band.forEach((b) => pen.face(b, 'jade'))
      if (a.bandUpper) upper.band.forEach((b) => pen.face(b, 'warm'))
      slabs.slice(0, a.slabs).forEach((s) => {
        s.sides.forEach((f) => pen.face(f, 'sheet'))
        pen.face(s.under, 'sheet')
      })
    },
  }
}
export type Roof = ReturnType<typeof buildRoof>
