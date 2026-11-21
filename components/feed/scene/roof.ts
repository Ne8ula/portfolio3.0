// Redesign v4, spike round 4c (owner direction 04, follow-up after round 4b): the awning. "An umbrella, not an entire
// pagoda": one shallow hip canopy over the tea table on four thin posts, an edge as thick as the table's slab. It
// replaces round 4a's two-tier roof (amendment 02 §B2): no upper roof, no slabs, no red band, no upturned corners,
// nothing lit. This file is its geometry and its arrival (blueprint, wireframe, object; §B2's timings kept): the
// blueprint's and the wireframe's lines are drawn through a pen (weather.ts's ribbons); the object itself is real
// parts of the scene (weather.ts builds them with the kit, so the print pass outlines them as it does the desk).
// Round 5 (owner, final direction: "more detail than round 4c's plain slab (ribs, a fabric edge)"): each plane is cut
// into panels along its ribs (a panel is a part, so the print pass draws the rib between two of them as it draws any
// line of the desk), and a scalloped valance of the same cloth hangs from the edge, a swag per bay.
// No three.js here.
import type { V3 } from './kit'

type Rect = { x: [number, number]; z: [number, number] }
/** Colour keys of the pen's lines: weather.ts holds the tokens. */
export type Tint = 'sheet' | 'jade' | 'jadeDeep'

/**
 * mm. `eave`: the edge's underside (at 1060 MAIN's lens loses the lantern's top behind the near edge; 1200 shows it whole:
 * round 5 stands it at 1250, so the valance's foot hangs where the edge was); `band`: the edge's thickness, the slab's 16;
 * `rise`: the ridge over the edge's top; `out`: the edge past the table's footprint, `wind` more to windward (the rain
 * leans from -x, -z); `post`: a post's side; `inset`: a post stands this far inside the edge's corner.
 * `bay`: the ribs' pitch along the edge, about (a rib stands at each end of the ridge, the rest evenly between);
 * `hem`, `swag`: the valance hangs `hem` under the edge at a rib and `swag` more at the middle of a bay, in `cuts` straight cuts.
 */
export const ROOF = { eave: 1250, band: 16, rise: 170, out: 120, wind: 140, post: 12, inset: 60, bay: 240, hem: 16, swag: 34, cuts: 6 } as const

/** §B2 arrival, ms: blueprint to 1600, wireframe to 3000, object to 4800; CLEARING runs it backward in 3200. */
export const ROOF_SEQ = { wire: 1600, object: 3000, end: 4800, back: 3200, step: 1000 / 12 } as const
const T = {
  // blueprint: [from, to]
  plan: [0, 400], cross: [400, 600], centre: [600, 800], riser: [800, 1100], outline: [1100, 1400], tick: [1400, 1600],
  // wireframe: the far pair of posts, the near pair, the edge's two rings from the corners, the hips from the corners up, the ridge from its middle
  postFar: [1600, 1800], postNear: [1800, 2000], edge: [2000, 2400], hips: [2400, 2700], ridge: [2700, 3000],
  // object: the posts (far pair, near pair), the underside, then the four sides far to near
  solid: [3000, 3250], under: 3400, fill: [3500, 4700],
} as const

const share = (tau: number, [a, b]: readonly [number, number]) => Math.min(1, Math.max(0, (tau - a) / (b - a)))
const stepped = (tau: number) => (tau >= ROOF_SEQ.end ? ROOF_SEQ.end : Math.max(0, Math.floor(tau / ROOF_SEQ.step + 1e-6) * ROOF_SEQ.step))
/**
 * Round 4b: how far the lens has come from the shot's pose to its fitted one (0..1), `tau` ms into the arrival, on the
 * awning's stepped clock: from the blueprint's first step to the object phase's (3.0 s), eased; `back` (CLEARING): over
 * the whole reverse, ending with the fold.
 */
export function roofFit(tau: number, back: boolean) {
  const k = Math.min(1, stepped(tau) / (back ? ROOF_SEQ.end : ROOF_SEQ.object))
  return k * k * (3 - 2 * k)
}

/** The awning `tau` ms into its arrival, on the 12-a-second grid: the phase, and how far each part has come (shares 0..1, counts). */
export function roofPose(tau: number) {
  const t = stepped(tau)
  return {
    phase: t <= 0 ? 'none' : t < ROOF_SEQ.wire ? 'blueprint' : t < ROOF_SEQ.object ? 'wireframe' : t < ROOF_SEQ.end ? 'object' : 'done',
    // blueprint marks: drawn in, then erased in the wireframe (the plan last)
    plan: Math.min(share(t, T.plan), 1 - share(t, [T.edge[0], ROOF_SEQ.object])),
    cross: t >= T.postNear[1] ? 0 : share(t, T.cross),
    centre: t >= T.edge[1] ? 0 : share(t, T.centre),
    riser: share(t, T.riser),
    outline: share(t, T.outline),
    tick: t >= T.hips[1] ? 0 : share(t, T.tick),
    // wireframe
    posts: [share(t, T.postFar), share(t, T.postNear)] as [number, number],
    edge: share(t, T.edge),
    hips: share(t, T.hips),
    ridge: share(t, T.ridge),
    // object: pairs of posts gone solid (0..2), the underside, sides filled (0..4)
    solid: t < T.solid[0] ? 0 : t < T.solid[1] ? 1 : 2,
    under: t >= T.under,
    fill: Math.round(share(t, T.fill) * 4),
  }
}

/**
 * The edge's plan over the table's footprint (rectangles x0, x1, z0, z1): the footprint plus 120 mm a side and 140
 * more to windward on the left, so 16 degree rain misses the table. The back stops 10 mm before the wall (`wallZ`).
 */
export function roofPlan(foot: [number, number, number, number][], wallZ: number): Rect {
  const b = foot.reduce((m, f) => [Math.min(m[0], f[0]), Math.max(m[1], f[1]), Math.min(m[2], f[2]), Math.max(m[3], f[3])], [Infinity, -Infinity, Infinity, -Infinity])
  if (!foot.length) return { x: [-800, 600], z: [wallZ + 10, 430] }
  return { x: [b[0] - ROOF.out - ROOF.wind, b[1] + ROOF.out], z: [Math.max(wallZ + 10, b[2] - ROOF.out - ROOF.wind / 2), b[3] + ROOF.out] }
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]
/** A rectangle's corners at height y: far left, far right, near right, near left (side s runs from corner s to s + 1: far, right, near, left). */
const ring = (r: Rect, y: number): V3[] => [[r.x[0], y, r.z[0]], [r.x[1], y, r.z[0]], [r.x[1], y, r.z[1]], [r.x[0], y, r.z[1]]]
const inset = (r: Rect, d: number): Rect => ({ x: [r.x[0] + d, r.x[1] - d], z: [r.z[0] + d, r.z[1] - d] })
/** Along a two-point line, from share k0 to k1. */
const part = ([a, b]: V3[], k0: number, k1: number): V3[] => (k1 <= k0 ? [] : [mix(a, b, k0), mix(a, b, k1)])

export type RoofPen = {
  /** a line `u` wide; `lift`: mm toward the lens */
  line(points: V3[], u: number, tint: Tint, lift?: number): void
  /** the same as 1u dashes, 6u on and 4u off */
  dash(points: V3[], tint: Tint): void
}
/** A flat face of the object: its corners counter-clockwise seen from outside, and its tone. */
export type RoofFace = { p: [V3, V3, V3, V3]; tone: 'top' | 'shade' | 'ink' }
/** Faces that print as one part (no line between them); `both`: seen from both sides (the valance). */
export type RoofPart = { faces: RoofFace[]; both?: boolean }

export function buildRoof(plan: Rect, floorY: number) {
  const [E, top] = [ROOF.eave, ROOF.eave + ROOF.band]
  const [lo, hi] = [ring(plan, E), ring(plan, top)]
  // a true hip: every plane at one slope, so the ridge is as much shorter than the edge as the canopy is deep
  const half = (plan.z[1] - plan.z[0]) / 2
  const cz = plan.z[0] + half
  const cx = (plan.x[0] + plan.x[1]) / 2
  const ridge: V3[] = [[plan.x[0] + half, top + ROOF.rise, cz], [plan.x[1] - half, top + ROOF.rise, cz]]
  // side s (far, right, near, left): its plane, cut into panels along its ribs, its strip of the edge and its valance;
  // the planes facing front and back are `top`, the ends `shade`
  const sides = [0, 1, 2, 3].map((s) => {
    const n = (s + 1) % 4
    const len = Math.hypot(hi[n][0] - hi[s][0], hi[n][2] - hi[s][2])
    // the ribs, mm along the edge: one at each end of the ridge (where a hip meets it), the rest evenly between
    const cuts = len > 2 * half + 1 ? [0, half, len - half, len] : [0, half, len]
    const ribs = [0]
    cuts.slice(1).forEach((a, i) => {
      const bays = Math.max(1, Math.round((a - cuts[i]) / ROOF.bay))
      for (let j = 1; j <= bays; j++) ribs.push(cuts[i] + ((a - cuts[i]) * j) / bays)
    })
    /** on the edge's top `a` mm along it, and up the plane from there to the hip or the ridge */
    const eave = (a: number) => mix(hi[s], hi[n], a / len)
    const up = (a: number): V3 => {
      const k = Math.min(1, a / half, (len - a) / half)
      const e = eave(a)
      return [e[0] + (cx - e[0] > 0 ? 1 : -1) * (s % 2 ? half * k : 0), top + ROOF.rise * k, e[2] + (cz - e[2] > 0 ? 1 : -1) * (s % 2 ? 0 : half * k)]
    }
    const tone = s % 2 ? 'shade' : 'top'
    // two parts, a panel in each by turns: the line between two panels is the rib
    const panels: RoofFace[][] = [[{ p: [lo[n], lo[s], hi[s], hi[n]], tone: 'ink' }], []]
    // (the last panel ends in the corner, where the plane has no height: its corners start one further on, so the first three are apart)
    ribs.slice(1).forEach((b, i) => panels[i % 2].push({ p: b < len ? [eave(b), eave(ribs[i]), up(ribs[i]), up(b)] : [eave(ribs[i]), up(ribs[i]), up(b), eave(b)], tone }))
    // the valance: the same cloth, hung from the edge's foot, a swag per bay
    const hang = (a: number, drop: number): V3 => {
      const e = mix(lo[s], lo[n], a / len)
      return [e[0], e[1] - drop, e[2]]
    }
    const valance: RoofFace[] = ribs.slice(1).flatMap((b, i) =>
      Array.from({ length: ROOF.cuts }, (_, j): RoofFace => {
        const [t0, t1] = [j / ROOF.cuts, (j + 1) / ROOF.cuts]
        const at = (t: number) => ribs[i] + (b - ribs[i]) * t
        const drop = (t: number) => ROOF.hem + ROOF.swag * Math.sin(Math.PI * t)
        return { p: [hang(at(t1), drop(t1)), hang(at(t0), drop(t0)), hang(at(t0), 0), hang(at(t1), 0)], tone }
      }),
    )
    const parts: RoofPart[] = [{ faces: panels[0] }, { faces: panels[1] }, { faces: valance, both: true }]
    return { parts, mid: mix(mix(hi[s], hi[n], 0.5), mix(ridge[0], ridge[1], 0.5), 0.5), ribs: ribs.length - 1 }
  })
  const under: RoofFace = { p: [lo[0], lo[1], lo[2], lo[3]], tone: 'ink' }
  // posts: on the floor 60 mm inside the edge's corners (outside the table's: the edge stands 120 or more past it), the far pair first
  const feet = ring(inset(plan, ROOF.inset), floorY)
  const posts = feet.map((f): [V3, V3] => [f, [f[0], E, f[2]]])
  const floor = ring(plan, floorY + 1)
  const centre: V3[][] = [[[plan.x[0] - 80, floorY + 1, cz], [plan.x[1] + 80, floorY + 1, cz]], [[cx, floorY + 1, plan.z[0] - 80], [cx, floorY + 1, plan.z[1] + 80]]]
  const cross = (f: V3, r: number): V3[][] => [[[f[0] - r, f[1] + 1, f[2]], [f[0] + r, f[1] + 1, f[2]]], [[f[0], f[1] + 1, f[2] - r], [f[0], f[1] + 1, f[2] + r]]]
  const hips: V3[][] = [[hi[0], ridge[0]], [hi[1], ridge[1]], [hi[2], ridge[1]], [hi[3], ridge[0]]]
  const mid = mix(ridge[0], ridge[1], 0.5)
  // the edge with its valance: from the swags' foot to the edge's top
  const foot = ring(plan, E - ROOF.hem - ROOF.swag)
  const solids = { eave: [0, 1, 2, 3].map((s) => [foot[s], foot[(s + 1) % 4], hi[(s + 1) % 4], hi[s]]), post: posts.map((p) => [...p]) }
  /** how high the canopy's top stands over (x, z); null off its plan */
  const height = (x: number, z: number): number | null => {
    const d = Math.min(x - plan.x[0], plan.x[1] - x, z - plan.z[0], plan.z[1] - z)
    return d < 0 ? null : top + ROOF.rise * Math.min(1, d / half)
  }
  return {
    plan,
    height,
    /** the object's faces: four sides (far, right, near, left: each its panels in two parts, its strip of the edge, its valance; `mid`: its middle), the underside; and the posts' two ends */
    sides,
    under,
    posts,
    /** every point the awning reaches (the edge's corners, the ridge, the posts' feet): what the fitted pose holds in the frame */
    bounds: [...lo, ...hi, ...ridge, ...feet],
    /** the canopy alone (valance foot, edge top, ridge): its outline on a frame is the hull of these */
    canopy: [...foot, ...hi, ...ridge],
    /** its planes alone (edge top, ridge): rain is never drawn before them */
    top: [...hi, ...ridge],
    /** where drips leave it: the valance's four corners */
    drip: ring(plan, E - ROOF.hem),
    /** `Anchors.solids`: per side of the edge its four corners; per post its two ends */
    solids,
    /** An overhead lens: no object: the edge's plan on the floor with corner ticks and post marks, 1u jadeDeep. */
    drawPlan(pen: RoofPen, tau: number) {
      const a = roofPose(tau)
      if (a.phase === 'none') return
      if (a.phase === 'blueprint') {
        for (let s = 0; s < 4; s++) pen.dash(part([floor[s], floor[(s + 1) % 4]], 0, share(stepped(tau), T.plan)), 'sheet')
        return
      }
      for (const l of [[...floor, floor[0]], ...floor.flatMap((c) => cross(c, 50)), ...feet.flatMap((f) => cross(f, 24))]) pen.line(l, 1, 'jadeDeep')
    },
    /**
     * The arrival's lines `tau` ms in: the blueprint's dashes and the wireframe's edges. `filled`: the sides the object
     * shows by now (an edge goes when the faces it bounds have filled).
     */
    draw(pen: RoofPen, tau: number, filled: boolean[]) {
      const a = roofPose(tau)
      if (a.phase === 'none' || a.phase === 'done') return
      // -- blueprint: 1u sheet dashes; marks only
      if (a.phase !== 'object') {
        if (a.plan > 0) for (let s = 0; s < 4; s++) pen.dash(part([floor[s], floor[(s + 1) % 4]], 0, a.plan), 'sheet')
        if (a.cross > 0) feet.slice(0, Math.ceil(a.cross * 4)).forEach((f) => cross(f, 40).forEach((l) => pen.dash(l, 'sheet')))
        if (a.centre > 0) centre.slice(0, Math.ceil(a.centre * 2)).forEach((l) => pen.dash(l, 'sheet'))
        // a riser stands where its post will: the dashes under the rising post have turned solid
        posts.forEach((p, i) => pen.dash(part(p, a.posts[i < 2 ? 0 : 1], a.riser), 'sheet'))
        // the edge's outline at height: an edge draws in from the corners, the dashes under it turn solid
        if (a.outline > 0) for (let s = 0; s < 4; s++) pen.dash(part([lo[s], lo[(s + 1) % 4]], a.edge / 2, Math.min(a.outline, 1 - a.edge / 2)), 'sheet')
        // the ridge's place, from its middle
        if (a.tick > 0) [ridge[0], ridge[1]].forEach((r) => pen.dash(part([mid, r], a.ridge, a.tick), 'sheet'))
      }
      if (a.phase === 'blueprint') return
      // -- wireframe: 1.5u jade, hidden edges and all
      const wire = (points: V3[]) => points.length > 1 && pen.line(points, 1.5, 'jade', 6)
      posts.forEach((p, i) => (i < 2 ? a.solid < 1 : a.solid < 2) && wire(part(p, 0, a.posts[i < 2 ? 0 : 1])))
      for (let s = 0; s < 4; s++) {
        const n = (s + 1) % 4
        // side s's edges: its two rings' stretches (from both corners) and the hip at its end, shared with side n
        if (!filled[s]) for (const r of [lo, hi]) [part([r[s], r[n]], 0, a.edge / 2), part([r[s], r[n]], 1 - a.edge / 2, 1)].forEach(wire)
        if (!filled[s]) wire(part([lo[s], hi[s]], 0, a.edge))
        if (!filled[s] || !filled[(s + 3) % 4]) wire(part(hips[s], 0, a.hips))
      }
      if (!filled[0] || !filled[2]) [ridge[0], ridge[1]].forEach((r) => wire(part([mid, r], 0, a.ridge)))
    },
  }
}
export type Roof = ReturnType<typeof buildRoof>
