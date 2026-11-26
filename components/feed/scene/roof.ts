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
 * mm. `eave`: the edge's underside; `band`: its thickness. D03b keeps the canopy shallow over the compact table.
 * `rise`: the ridge over the edge's top; `out`: the edge past the table's footprint, `wind` more to windward (the rain
 * leans from -x, -z); `post`: a post's side; `inset`: a post stands this far inside the edge's corner.
 * `bay`: the ribs' pitch along the edge, about (a rib stands at each end of the ridge, the rest evenly between);
 * `hem`, `swag`: the valance hangs `hem` under the edge at a rib and `swag` more at the middle of a bay, in `cuts` straight cuts.
 */
// (direction 04 amendment 01 §8: the eaves raised from 1120 to 1320: the lantern's shade and tassel show whole under the valance from MAIN, and its post's arm, 1252 at its top, stands 68 mm under the roof)
export const ROOF = { eave: 1320, band: 8, rise: 65, out: 45, wind: 30, post: 10, inset: 20, bay: 240, hem: 16, swag: 34, cuts: 6 } as const

/**
 * Direction 04 amendment 01 §8: the build, 2,600 ms, drafted before it is built: `jade` lines 1u, each drawn on by a moving
 * pen end, every move eased in and out (cubic 0.65, 0, 0.35, 1), none shorter than 160 ms. Six beats: the ground (0 to
 * 450), the poles (300 to 1,000), the eaves (800 to 1,450), the roof (1,200 to 1,800), two dimension lines (1,600 to
 * 2,000), the cloth (1,900 to 2,600; the construction lines retract from 2,000 in the order drawn, 200 ms each; the
 * outline is the object's own from 2,300). The removal is the same run backward in 1,500 ms. `step`: the tests' grid.
 */
export const ROOF_SEQ = { cloth: 1900, own: 2300, end: 2600, back: 1500, step: 100 } as const
const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)
const share = (tau: number, [a, b]: readonly [number, number]) => ease((tau - a) / (b - a))
/** How far the lens has come from the shot's pose to its fitted one (0..1), `tau` ms into the build: with the lines, before the cloth; `back`: over the whole removal. */
export function roofFit(tau: number, back: boolean) {
  return ease(Math.min(1, tau / (back ? ROOF_SEQ.end : ROOF_SEQ.cloth)))
}

/** The awning `tau` ms into its build: the phase, and the cloth's parts as they stand (occlusion and light follow the cloth, never the lines). */
export function roofPose(tau: number) {
  const t = Math.min(ROOF_SEQ.end, Math.max(0, tau))
  // (the wipe's line moves at one speed: eased, the cloth's middle half came on in 100 ms; even so a fifth of the cloth a 100 ms is over §8's 12%, which a 500 ms wipe cannot meet)
  const even = (a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)))
  // (to the power 0.73: a hip roof widens toward its eaves, and so the cloth comes on by even shares of its area)
  const wipe = Math.pow(even(ROOF_SEQ.cloth, ROOF_SEQ.cloth + 500), 0.73)
  return {
    phase: t <= 0 ? 'none' : t < ROOF_SEQ.cloth ? 'blueprint' : t < ROOF_SEQ.end ? 'object' : 'done',
    // the cloth: the posts and the underside as it begins; the roof's fill wipes from ridge to eaves behind a moving line
    // (500 ms), then the valance drops from the eave as its red edge is drawn on along its hem (the last 200 ms; the
    // amendment's 500 + 300 + 200 do not fit its 700 ms: the wipe keeps its 500)
    solid: t < ROOF_SEQ.cloth ? 0 : 2,
    under: t >= ROOF_SEQ.cloth,
    /** how far the roof's fill has come down from the ridge to the eaves, and the valance from the eave to its foot (0..1) */
    wipe,
    drop: even(ROOF_SEQ.cloth + 500, ROOF_SEQ.end),
    /** quarters of the roof's fill (4: the roof whole: it shelters) */
    fill: wipe >= 1 ? 4 : Math.min(3, Math.floor(wipe * 4 + 1e-6)),
    piping: share(t, [ROOF_SEQ.end - 200, ROOF_SEQ.end]),
  }
}

/**
 * The edge's plan over the table footprint: `out` on each side, `wind` extra to windward.
 * The back stops 10 mm before the wall (`wallZ`).
 */
export function roofPlan(foot: [number, number, number, number][], wallZ: number): Rect {
  const b = foot.reduce((m, f) => [Math.min(m[0], f[0]), Math.max(m[1], f[1]), Math.min(m[2], f[2]), Math.max(m[3], f[3])], [Infinity, -Infinity, Infinity, -Infinity])
  if (!foot.length) return { x: [-800, 600], z: [wallZ + 10, 430] }
  return { x: [b[0] - ROOF.out - ROOF.wind, b[1] + ROOF.out], z: [Math.max(wallZ + 10, b[2] - ROOF.out - ROOF.wind / 2), b[3] + ROOF.out] }
}

/**
 * Direction 04 amendment 12 section 3 (owner direction 18: "take a look at this cloth physics and try to add it (it doesnt have be
 * text/typography, it can just be lines"; his answer 4B: the line pattern bending across the cloth). `lines`: the weave, 22 along the
 * roof's length from the back edge to the eave and 3 on the valance along its hem; `sag`, mm: the eave's dip at the middle of a span
 * between poles, and the sheet's middle under its edges; `grid`: the sheet's quads along and across; `seg`: a line's segments.
 */
export const CLOTH = { lines: { roof: 22, valance: 3 }, sag: { eave: 35, middle: 50 }, grid: [48, 12] as [number, number], valance: 4, seg: 48, rafters: true as boolean } as const
/**
 * How far the sheet hangs under the roof as built over (x, z), mm: held along its back edge and at the four pole heads (nothing there),
 * `sag.eave` at the middle of the front and the side eaves, `sag.middle` more at the sheet's middle. Still: the cloth's shape at rest.
 */
export function clothSag(plan: Rect, x: number, z: number): number {
  const u = Math.min(1, Math.max(0, (x - plan.x[0]) / (plan.x[1] - plan.x[0])))
  const w = Math.min(1, Math.max(0, (z - plan.z[0]) / (plan.z[1] - plan.z[0])))
  const [su, sw] = [Math.sin(Math.PI * u), Math.sin(Math.PI * w)]
  // the front eave between its two poles; a side eave between the back edge and its front pole
  const eave = su * w ** 4 + sw * ((1 - u) ** 4 + u ** 4)
  return CLOTH.sag.middle * su * sw + CLOTH.sag.eave * Math.min(1, eave)
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]
/** A rectangle's corners at height y: far left, far right, near right, near left (side s runs from corner s to s + 1: far, right, near, left). */
const ring = (r: Rect, y: number): V3[] => [[r.x[0], y, r.z[0]], [r.x[1], y, r.z[0]], [r.x[1], y, r.z[1]], [r.x[0], y, r.z[1]]]
const inset = (r: Rect, d: number): Rect => ({ x: [r.x[0] + d, r.x[1] - d], z: [r.z[0] + d, r.z[1] - d] })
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
/** One line of the drawing: drawn on from `at[0]` to `at[1]` ms; `out`: a construction line, taken back from that ms on in 200; `n`: the straight segments it counts as. */
type Draft = { pts: V3[]; at: [number, number]; dash?: boolean; out?: number; rafter?: boolean; roofSeam?: boolean; n: number }

export type RoofPen = {
  /** a line `u` wide; `lift`: mm toward the lens */
  line(points: V3[], u: number, tint: Tint, lift?: number): void
  /** the same as 1u dashes, 6u on and 4u off */
  dash(points: V3[], tint: Tint): void
}
/** A flat face of the object: its corners counter-clockwise seen from outside, and its tone. Corners 0 and 1 are its foot, 3 and 2 stand over them (`turned`: 0 and 3 its foot, 1 and 2 over them). */
export type RoofFace = { p: [V3, V3, V3, V3]; tone: 'top' | 'shade' | 'ink'; turned?: boolean }
/**
 * §8 beat 6, the wipe: a face with nothing of it under height `y`: each corner of its foot is drawn up its own side to `y`;
 * where the corner over it is itself under `y` (a panel at a hip), both are drawn up to the face's other high corner: the
 * face's cut is the level line at `y` in its plane.
 */
export const wiped = (f: RoofFace, y: number): [V3, V3, V3, V3] => {
  const p: [V3, V3, V3, V3] = [...f.p]
  const pairs = f.turned ? [[0, 1], [3, 2]] : [[0, 3], [1, 2]]
  const up = (a: V3, b: V3): V3 => (a[1] >= y ? a : b[1] <= y ? b : mix(a, b, (y - a[1]) / (b[1] - a[1])))
  pairs.forEach(([lo, hi], i) => {
    const top = f.p[hi][1] > y ? f.p[hi] : f.p[pairs[1 - i][1]]
    p[lo] = up(f.p[lo], top)
    p[hi] = up(f.p[hi], top)
  })
  return p
}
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
    ribs.slice(1).forEach((b, i) => panels[i % 2].push(b < len ? { p: [eave(b), eave(ribs[i]), up(ribs[i]), up(b)], tone } : { p: [eave(ribs[i]), up(ribs[i]), up(b), eave(b)], tone, turned: true }))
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
    // §8 beat 4: seven rafters across the slope, from the edge up to the hip or the ridge
    const rafters = Array.from({ length: 7 }, (_, j): V3[] => [eave(((j + 1) * len) / 8), up(((j + 1) * len) / 8)])
    return { parts, rafters, piping: [valance[0].p[1], ...valance.map(f => f.p[0])], mid: mix(mix(hi[s], hi[n], 0.5), mix(ridge[0], ridge[1], 0.5), 0.5), ribs: ribs.length - 1 }
  })
  const under: RoofFace = { p: [lo[0], lo[1], lo[2], lo[3]], tone: 'ink' }
  // Posts stand outside the table, inset from the canopy's corners; the far pair first.
  const feet = ring(inset(plan, ROOF.inset), floorY)
  const posts = feet.map((f): [V3, V3] => [f, [f[0], E, f[2]]])
  const floor = ring(plan, floorY + 1)
  const cross = (f: V3, r: number): V3[][] => [[[f[0] - r, f[1] + 1, f[2]], [f[0] + r, f[1] + 1, f[2]]], [[f[0], f[1] + 1, f[2] - r], [f[0], f[1] + 1, f[2] + r]]]
  const hips: V3[][] = [[hi[0], ridge[0]], [hi[1], ridge[1]], [hi[2], ridge[1]], [hi[3], ridge[0]]]
  // the edge with its valance: from the swags' foot to the edge's top
  const foot = ring(plan, E - ROOF.hem - ROOF.swag)
  const solids = { eave: [0, 1, 2, 3].map((s) => [foot[s], foot[(s + 1) % 4], hi[(s + 1) % 4], hi[s]]), post: posts.map((p) => [...p]) }
  // -- amendment 01 §8: the drawing, in the order drawn. Feet: far left, far right, near right, near left; it starts from the near left.
  const drafts: Draft[] = []
  const round = [3, 0, 1, 2]
  // 1. the ground: a cross tick 40 mm at each pole's foot, then the dashed footprint joining them
  round.forEach((f, i) => cross(feet[f], 20).forEach((l) => drafts.push({ pts: l, at: [i * 45, i * 45 + 160], out: 0, n: 1 })))
  drafts.push({ pts: [...round.map((f) => floor[f]), floor[3]], at: [200, 450], dash: true, out: 0, n: 4 })
  // 2. the poles: four centre lines from foot to eave, 70 ms apart, each leaving two level ticks at its thirds
  round.forEach((f, i) => {
    const [a, b] = posts[f]
    const t0 = 300 + 70 * i
    drafts.push({ pts: [a, b], at: [t0, t0 + 490], n: 1 })
    for (const k of [1 / 3, 2 / 3]) { const m = mix(a, b, k); drafts.push({ pts: [[m[0] - 22, m[1], m[2]], [m[0] + 22, m[1], m[2]]], at: [t0 + 490 * k, t0 + 490 * k + 160], out: 0, n: 1 }) }
  })
  // 3. the eaves: the rectangle in one pen path, then the ridge and the four hips
  drafts.push({ pts: [...round.map((f) => lo[f]), lo[3]], at: [800, 1200], n: 4 }, { pts: ridge, at: [1150, 1310], roofSeam: true, n: 1 })
  hips.forEach((h) => drafts.push({ pts: h, at: [1290, 1450], roofSeam: true, n: 1 }))
  // 4. the roof: seven rafters across the far slope and the near one, 50 ms apart; then the valance's scallops, front then sides, over a dashed chord
  for (let j = 0; j < 7; j++) for (const sd of [0, 2]) drafts.push({ pts: sides[sd].rafters[sd ? j : 6 - j], at: [1200 + 50 * j, 1360 + 50 * j], out: 0, rafter: true, n: 1 })
  ;[2, 1, 3].forEach((sd, i) => {
    drafts.push({ pts: [lo[sd], lo[(sd + 1) % 4]].map((q): V3 => [q[0], q[1] - ROOF.hem, q[2]]), at: [1560 + 30 * i, 1720 + 30 * i], dash: true, out: 0, n: 1 })
    drafts.push({ pts: sides[sd].piping, at: [1600 + 30 * i, 1760 + 30 * i], n: 1 })
  })
  // 5. two dimension lines with end ticks and extension lines, no figures: under the front eave, and beside the near right pole
  const dim = (a: V3, b: V3, off: V3, t0: number) => {
    const [p, q] = [a, b].map((e): V3 => [e[0] + off[0], e[1] + off[1], e[2] + off[2]])
    const tick = (e: V3): V3[] => [[e[0] - off[0] * 0.25, e[1] - off[1] * 0.25, e[2] - off[2] * 0.25], [e[0] + off[0] * 0.25, e[1] + off[1] * 0.25, e[2] + off[2] * 0.25]]
    drafts.push({ pts: [a, p], at: [t0, t0 + 160], out: 0, n: 1 }, { pts: [b, q], at: [t0, t0 + 160], out: 0, n: 1 }, { pts: [p, q], at: [t0 + 80, t0 + 300], out: 0, n: 1 }, { pts: tick(p), at: [t0 + 240, t0 + 400], out: 0, n: 1 }, { pts: tick(q), at: [t0 + 240, t0 + 400], out: 0, n: 1 })
  }
  dim(foot[3], foot[2], [0, -90, 0], 1600)
  dim(posts[2][0], posts[2][1], [110, 0, 0], 1600)
  // 6. the construction lines retract from 2,000 ms in the order drawn, 200 ms each, the last by 2,600
  drafts.filter((d) => d.out !== undefined).forEach((d, i, all) => (d.out = 2000 + (400 * i) / Math.max(1, all.length - 1)))
  /** how high the canopy's top stands over (x, z); null off its plan */
  const height = (x: number, z: number): number | null => {
    const d = Math.min(x - plan.x[0], plan.x[1] - x, z - plan.z[0], plan.z[1] - z)
    return d < 0 ? null : top + ROOF.rise * Math.min(1, d / half)
  }
  /** §8 beat 6: the cloth's edge as the wipe has it: the roof's fill stands down to `roofY` (ridge to the edge's foot), the valance to `valY` */
  const clothAt = (wipe: number, drop: number) => ({ roofY: lerp(top + ROOF.rise, E, wipe), valY: E - (ROOF.hem + ROOF.swag) * drop })
  /** the canopy's level outline at height `y`: the moving line the fill wipes behind (over the edge: the hip's rectangle; under it: the plan) */
  const contour = (y: number): V3[] => { const r = ring(inset(plan, half * Math.min(1, Math.max(0, (y - top) / ROOF.rise))), y); return [...r, r[0]] }
  return {
    plan,
    height,
    clothAt,
    contour,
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
    /** An overhead lens: no object: the edge's plan on the floor with corner ticks and post marks, 1u jadeDeep; drawn on as a dashed footprint first. */
    drawPlan(pen: RoofPen, tau: number) {
      if (tau <= 0) return
      if (tau < ROOF_SEQ.cloth) return pen.dash(sub([...floor, floor[0]], 0, share(tau, [0, 450])), 'sheet')
      for (const l of [[...floor, floor[0]], ...floor.flatMap((c) => cross(c, 50)), ...feet.flatMap((f) => cross(f, 24))]) pen.line(l, 1, 'jadeDeep')
    },
    /** how many straight segments the drawing holds `tau` ms in (the amendment asks 44 or more at its fullest, and none lost before 2,000 ms) */
    segments: (tau: number) => drafts.reduce((sum, d) => sum + (share(tau, d.at) > (d.out === undefined ? (tau >= ROOF_SEQ.own ? 1 : 0) : share(tau, [d.out, d.out + 200])) ? d.n : 0), 0),
    /** The drawing `tau` ms in: every line from where it has been taken back to, to where its pen has come. */
    draw(pen: RoofPen, tau: number, covered?: (p: V3) => boolean) {
      if (tau <= 0 || tau >= ROOF_SEQ.end) return
      // The visible part of a hip or half-ridge runs inward to the first
      // covered point. Both ends of the ridge can emerge before its middle.
      const seam = (outer: V3, inner: V3) => {
        if (!covered || covered(outer)) return
        let visible = 1
        if (covered(inner)) {
          visible = 0
          let filled = 1
          for (let n = 0; n < 12; n++) {
            const mid = (visible + filled) / 2
            if (covered(mix(outer, inner, mid))) filled = mid
            else visible = mid
          }
        }
        if (visible > 0) pen.line([outer, mix(outer, inner, visible)], 1, 'jade', 6)
      }
      for (const d of drafts) {
        if (d.rafter && covered) continue
        const end = share(tau, d.at)
        const start = d.out === undefined ? (tau >= ROOF_SEQ.own ? 1 : 0) : share(tau, [d.out, d.out + 200])
        if (start >= end) continue
        if (d.roofSeam && covered) {
          const [a, b] = d.pts
          if (a[1] === b[1]) {
            const middle = mix(a, b, 0.5)
            seam(a, middle)
            seam(b, middle)
          } else seam(a, b)
          continue
        }
        const pts = sub(d.pts, start, end)
        if (pts.length < 2) continue
        if (d.dash) pen.dash(pts, 'jade')
        else pen.line(pts, 1, 'jade', 6)
      }
    },
  }
}
export type Roof = ReturnType<typeof buildRoof>
