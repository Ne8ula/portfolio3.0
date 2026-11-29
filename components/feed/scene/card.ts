// Direction 04 amendment 04 §2, §3 and amendment 10 (owner direction 15): the contact cartridge as an object of the scene. It sits in the gourd's slot,
// answers a hover by standing out of it, pops, tips up about its grip edge, crosses the room and is set down (amendment 11: turned and leaned back on a
// strut of its own, casting the lantern's shadow): a moulded shell 96k thick with a sunk paper label, five keys standing 44k proud of a sunk bed, five
// pips, a slider whose thumb overhangs the left wall and a stone grip, each on a material the print pass already has and lit by it like the gourd
// beside it. No lettering at any time (every word is the stage's DOM).
import * as THREE from 'three'

import type { AnchorBox } from '../contract'

import { FAM_FLAT, FAM_JADE, FAM_LIT, INK_DARK, INK_LIGHT, rgb } from './inks'
import type { Ink } from './inks'
import type { Kit, V3 } from './kit'

/**
 * The cartridge's own space (amendment 10 §1), in k, a thousandth of the shell's width: x from its left, y down from its top edge, z out of its face
 * (0) toward the viewer. Boxes are x0, y0, x1, y1.
 */
export const CART = {
  w: 1000, h: 680, thick: 96, chamfer: 12, corner: 20,
  /** the upper right corner cut at 45 degrees: its one keying mark (amendment 11 section 5: the two notches, the three ribs and the triangle are gone) */
  cut: 72,
  label: [64, 44, 936, 292], labelSunk: 16,
  bed: [58, 310, 942, 482], bedSunk: 24,
  /** five keys of one make (x0, x1; 肆 is the wide one), their y, how far each stands over the face at rest and when down, its chamfer and corner */
  keys: [[64, 212], [215, 363], [366, 514], [517, 785], [788, 936]], keyY: [316, 476], keyUp: 44, keyDown: 4, keyChamfer: 6, keyCorner: 6,
  /** a pip: wide, high, domed, its top's y (one centred under each key) */
  pip: [28, 8, 2, 492],
  /** the eject: its track (clear of the shell's chamfer), the slider's flat top at the track's head, how far it stands, its run; `sliderOut`: its thumb overhangs the left wall this far (amendment 11 section 2: the seen sidewall carries the one red part; the track itself is not cut through the wall) */
  track: [14, 132, 60, 268], trackSunk: 10, slider: [10, 133, 58, 195], sliderUp: 14, sliderOut: 10, slide: 72,
  /** where `EJECT` stands: the strip of the face under the track (run 19: 60k wide, from 48: at 1366 by 768 it printed 38.6 px and could not carry its word. The face is level from 12 to the label window's wall at 64: its left 8k lies over the shell's chamfer) */
  eject: [4, 272, 64, 306],
  /** the grip a thumb would find: half-round, 10k proud; and the stripe on the lower edge (the one seen in the slot), z from the face */
  bar: [80, 586, 920, 614], barUp: 10, stripe: [-66, -30],
  /** amendment 11 section 1's ladder, rung 3: a strut of its own behind it (x0, x1; where it leaves the back, y; how far behind the heel its foot stands; its thickness) */
  strut: [440, 560, 300, 150, 8],
  /** run 19: a cheek at each end (its thickness, how far its foot stands behind the heel and before it, how far it holds the side wall up from the lower edge); and the shade laid on the surface (x0, x1; from behind the heel; to before it at x0 and at x1) */
  // (run 21: the shade is tight along the heel, under the lifted underside, from cheek to cheek: at 30 to 140k it covered every px of the plinth's top the lens sees before the object, and by night a dark band on a top with none of its own tone left beside it read as no shade at all)
  cheek: [22, 34, 36, 105], shade: [-22, 1022, -6, 20, 46],
} as const
/** its beats, ms from the call: the latch, the pop out of the slot (55% of its depth, 6% past and back), the flight, the handoff; and the way back */
export const CARD_MS = { latch: 200, pop: [850, 1100], flight: [1100, 1700], tip: 250, back: [120, 620], close: 900, hover: 160 }
/** amendment 10 §2, §4: the keys' rise as it lands (壹 to 伍, `gap` apart, `rise` each: the last is up at 2,000), a press down and up, the slider's run */
export const CART_MS = { gap: 45, rise: 120, down: 70, up: 110, slide: 120 }
/** amendment 11 section 1, the landing as shares of the flight's 600 ms: the crossing ends (full size, upright, `lift` over its place) at 1,400; the heel touches at 1,560; it has tipped back by 1,700 with one rock of 1.5 degrees */
export const CART_LAND = { cross: 0.5, touch: 0.766, rock: 1.5 }
/** where it stands at rest (world mm and degrees): the middle of its heel (its back lower edge) on a level surface at `y`, its turn about plumb (its right edge the far one), its lean back from plumb, its width, how high it hangs before it is set down */
export type CartRest = { x: number; y: number; z: number; yaw: number; lean: number; wide: number; lift: number }

/**
 * Run 19 (review 28c: "the new nameplate and key tops lack the gourd's tonal modeling, and day's large casing front is conspicuously uniform"): the
 * cartridge's own shading, in its materials' bodies (the print fragment is not touched). Each vertex carries its place on the card (uv, in k) and one
 * number, aK: on a paper face how far it lies from that face's upper right toward its lower left (0..1); on every other face how far its normal turns
 * toward the light, which stands to the object's upper right and before it (as the lantern does where it rests); -2 on the shade it lays on the surface.
 * uP on paper: x the grade across the whole object, y across the one face, z the shade a recess's upper and right walls lay on its floor; all three as
 * shares of the way from the paper's token to the shade token. uP on the shell: x by day the light on it (ink carried toward topShade where it is
 * turned to the light; by night the print pass lights its lacquer and x is 0), y the shade under the row of keys.
 */
export const cartBodies = (day: boolean) => {
  const pal = day ? INK_LIGHT : INK_DARK
  const [a, b, k] = [rgb(pal.topShade), rgb(day ? pal.ink : pal.bed), day ? 0.45 : 0.75]
  const shade = a.map((v, i) => (v + (b[i] - v) * k).toFixed(4)).join(', ')
  const G = 'float g = 0.65 * vUv.x / 1000.0 + 0.35 * (1.0 - vUv.y / 680.0);'
  return {
    shell: `if (uMir > 0.5) discard;
  if (vK < -1.5) { col = vec3(${shade}); fam = 5.0; }
  else {
    ${G}
    if (uP.x > 0.0) { float k = max(vK, 0.35); col = mix(C_INK, C_TOP_SHADE, uP.x * k * k * (0.55 + 0.9 * g)); fam = 5.0; }
    float bed = step(57.9, vUv.x) * step(vUv.x, 942.1) * step(309.9, vUv.y) * step(vUv.y, 482.1);
    float under = step(482.1, vUv.y) * (1.0 - smoothstep(482.0, 522.0, vUv.y)) * step(40.0, vUv.x) * step(vUv.x, 936.0);
    col = mix(col, C_INK, max(0.7 * bed, uP.y * under));
  }`,
    paper: `if (uMir > 0.5) discard;
  {
    ${G}
    float rimDistance = min(vUv.y - ${CART.label[1].toFixed(1)}, ${CART.label[2].toFixed(1)} - vUv.x);
    float wall = 1.0 - smoothstep(0.0, ${CART.labelSunk.toFixed(1)}, rimDistance);
    col = mix(col, ${day ? 'C_TOP_SHADE' : 'C_ROW'}, uP.x * (1.0 - g) + uP.y * smoothstep(0.18, 0.86, vK) + uP.z * wall);
  }`,
  }
}
/** the share of the way from the paper to its shade token at which the paper is `ratio` darker (relative luminance) */
const shareAt = (day: boolean, ratio: number) => {
  const pal = day ? INK_LIGHT : INK_DARK
  const lum = (c: readonly number[]) => { const l = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] }
  const [p, q] = [rgb(pal.sheet), rgb(day ? pal.topShade : pal.row)]
  let t = 0
  while (t < 1 && lum(p) / lum(p.map((v, i) => v + (q[i] - v) * t)) < ratio) t += 0.005
  return t
}
/** the light in the object's own space (unit; x right, y up its face, z out of it) */
const LIGHT = [0.55, 0.6, 0.58]

type P2 = [number, number]
type P3 = [number, number, number]
const M = { ink: 0, paper: 1, alu: 2, warm: 3, stone: 4, legend: 5, rain: 6 } as const

export function buildCard(kit: Kit, camera: THREE.PerspectiveCamera, slot: { at: V3; n: V3; W: number; cardW: number; cardT: number }, restLean = 32) {
  const pal = kit.look?.pal
  /** mm a k: at rest in the slot it is 0.42 W wide */
  const mm = slot.cardW / CART.w
  const [wide, deep, thick] = [CART.w * mm, CART.h * mm, CART.thick * mm]
  const group = new THREE.Group()
  group.visible = false
  kit.scene.add(group)
  const id = kit.newId()
  /** how it stands (kept from before the mesh is made): each key's height over the face (k), the slider's run (k), which pips are lit, the grip pale, §3's rung */
  // (§3's rung, by the script's numbers (b9-scene/tools/cart.cjs): by night the lit paper stands in the lantern's shade, 2.52:1 under `ink` words (7 asked): rung 1,
  // its flat token, 12.36:1; by day the lit paper holds 12.76:1 and 1.000:1 evenness: rung 0)
  // (amendment 11 section 4: a rung a face: the label's floor and the legends are two draws; `noPips`: captures, the pips not drawn; `strut`: drawn while it stands on it; `cast`: it throws a shadow)
  const st = { keys: [0, 0, 0, 0, 0], slide: 0, pips: [false, false, false, false, false], pale: false, rung: 1, rungKeys: 1, noPips: false, strut: false, cast: false, noShade: false }
  /** where it stands on its heel (null: nowhere): the shade lies there from the touch-down */
  let shadeAt: CartRest | null = null
  /** how the mesh stands in its group: the shift lens's shear (see `place`) */
  const local = new THREE.Matrix4()

  /** Amendment 10 §6: the mesh is made after `ready` (the idle after it, or the first time it is shown), never before: one geometry, one draw a material. */
  const make = () => {
    const buf = [0, 1, 2, 3, 4, 5].map(() => ({ p: [] as number[], n: [] as number[], u: [] as number[], k: [] as number[] }))
    /** aK for the vertices being laid: a paper face's own (see cartBodies), a fixed number, or (null) the normal's turn toward the light */
    let kOf: ((x: number, y: number) => number) | null = null
    /** a triangle: three points and their normals in k; wound counter-clockwise as seen from where its normals point */
    const put = (m: number, v: P3[], nv: P3[]) => {
      const P = v.map(([x, y, z]) => [(x - CART.w / 2) * mm, (CART.h / 2 - y) * mm, z * mm + thick / 2])
      const N = nv.map(([x, y, z]) => { const s = Math.hypot(x, y, z); return [x / s, -y / s, z / s] })
      const [a, b] = [[0, 1, 2].map((i) => P[1][i] - P[0][i]), [0, 1, 2].map((i) => P[2][i] - P[0][i])]
      const g = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
      const out = [0, 1, 2].reduce((s, i) => s + g[i] * (N[0][i] + N[1][i] + N[2][i]), 0)
      for (const i of out < 0 ? [0, 2, 1] : [0, 1, 2]) { buf[m].p.push(...P[i]); buf[m].n.push(...N[i]); buf[m].u.push(v[i][0], v[i][1]); buf[m].k.push(kOf ? kOf(v[i][0], v[i][1]) : N[i][0] * LIGHT[0] + N[i][1] * LIGHT[1] + N[i][2] * LIGHT[2]) }
    }
    const quad = (m: number, v: [P3, P3, P3, P3], n: [P3, P3, P3, P3]) => { put(m, [v[0], v[1], v[2]], [n[0], n[1], n[2]]); put(m, [v[0], v[2], v[3]], [n[0], n[2], n[3]]) }
    // -- loops in the face's plane (clockwise as seen) --
    const arc = (cx: number, cy: number, r: number, from: number, n: number): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + (90 * i) / n) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)] })
    const tidy = (L: P2[]) => L.filter((p, i) => { const q = L[(i + L.length - 1) % L.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6 })
    const rrect = (b: readonly number[], r: number, n = 12) => tidy([...arc(b[0] + r, b[1] + r, r, 180, n), ...arc(b[2] - r, b[1] + r, r, 270, n), ...arc(b[2] - r, b[3] - r, r, 0, n), ...arc(b[0] + r, b[3] - r, r, 90, n)])
    /** each edge's outward normal */
    const edges = (L: P2[]) => {
      const turn = L.reduce((s, p, i) => { const q = L[(i + 1) % L.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0) > 0 ? 1 : -1
      return L.map((p, i): P2 => { const q = L[(i + 1) % L.length]; const d = Math.hypot(q[0] - p[0], q[1] - p[1]) * turn; return [(q[1] - p[1]) / d, (p[0] - q[0]) / d] })
    }
    /** each edge's normal at its two ends: shared with its neighbour where the loop turns under 25 degrees (a curve), its own at a corner */
    const norms = (L: P2[]) => {
      const e = edges(L)
      const at = (u: P2, v: P2, own: P2): P2 => { if (u[0] * v[0] + u[1] * v[1] < 0.906) return own; const s = Math.hypot(u[0] + v[0], u[1] + v[1]); return [(u[0] + v[0]) / s, (u[1] + v[1]) / s] }
      return e.map((b, i): [P2, P2] => [at(e[(i + e.length - 1) % e.length], b, b), at(b, e[(i + 1) % e.length], b)])
    }
    const inset = (L: P2[], d: number) => { const e = edges(L); return L.map((p, i): P2 => { const [a, b] = [e[(i + e.length - 1) % e.length], e[i]]; const k = d / (1 + a[0] * b[0] + a[1] * b[1]); return [p[0] - k * (a[0] + b[0]), p[1] - k * (a[1] + b[1])] }) }
    /** the strip between two loops of one count. `wa`, `wb`: how each end's normal leans out of the plane (0: a wall; 1: 45 degrees; Infinity: the face's own); `inward`: a recess's wall */
    const band = (m: number, A: P2[], za: number, B: P2[], zb: number, wa = 0, wb = 0, inward = false) => {
      const nn = norms(A)
      const s = inward ? -1 : 1
      const lean = (n: P2, w: number): P3 => (w === Infinity ? [0, 0, 1] : [s * n[0], s * n[1], w])
      // (run 19: a chamfer's normals turn across it, and a number carried between its two edges would be each edge's own, never the 45 degrees between: its aK is the bisector's turn toward the light, at each end of the edge)
      const bis = (n: P2) => (s * n[0] * LIGHT[0] - s * n[1] * LIGHT[1] + LIGHT[2]) / Math.SQRT2
      const near = (x: number, y: number, p: P2, q: P2) => Math.min(Math.hypot(x - p[0], y - p[1]), Math.hypot(x - q[0], y - q[1]))
      A.forEach((a, i) => {
        const j = (i + 1) % A.length
        if (wa !== wb) kOf = (x, y) => (near(x, y, a, B[i]) <= near(x, y, A[j], B[j]) ? bis(nn[i][0]) : bis(nn[i][1]))
        quad(m, [[...a, za], [...A[j], za], [...B[j], zb], [...B[i], zb]], [lean(nn[i][0], wa), lean(nn[i][1], wa), lean(nn[i][1], wb), lean(nn[i][0], wb)])
        if (wa !== wb) kOf = null
      })
    }
    const cap = (m: number, L: P2[], z: number, holes: P2[][] = [], nz = 1) => {
      const all = [L, ...holes].flat()
      const v2 = (l: P2[]) => l.map((p) => new THREE.Vector2(p[0], p[1]))
      if (m === M.paper || m === M.legend) {
        const [xs, ys] = [L.map((p) => p[0]), L.map((p) => p[1])]
        const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
        kOf = (x, y) => (0.5 * (x1 - x)) / (x1 - x0) + (0.5 * (y - y0)) / (y1 - y0)
      }
      for (const f of THREE.ShapeUtils.triangulateShape(v2(L), holes.map(v2))) put(m, [[...all[f[0]], z], [...all[f[1]], z], [...all[f[2]], z]], [[0, 0, nz], [0, 0, nz], [0, 0, nz]])
      kOf = null
    }
    /** a part standing on the face: upright skirts from `z0`, a chamfer `ch` whose normals turn from the skirt's to the top's (so it takes the light as one soft edge and no line), a flat top at `z1` */
    const boss = (side: number, top: number, b: readonly number[], r: number, z0: number, z1: number, ch: number, n = 12, wa = 0) => {
      const A = rrect(b, r, n)
      const B = ch > 0 ? inset(A, ch) : A
      if (z1 - ch > z0) band(side, A, z0, A, z1 - ch)
      if (ch > 0) band(side, A, z1 - ch, B, z1, wa, Infinity)
      cap(top, B, z1)
    }
    const recess = (floor: number, b: readonly number[], sunk: number) => { const A = rrect(b, 0); band(M.ink, A, 0, A, -sunk, 0, 0, true); cap(floor, A, -sunk) }
    /** the parts that move or change, as runs of vertices in a material's buffer */
    const parts: Record<string, [number, number, number][]> = {}
    const part = (name: string, fn: () => void) => { const at = buf.map((b) => b.p.length / 3); fn(); parts[name] = buf.map((b, m): [number, number, number] => [m, at[m], b.p.length / 3 - at[m]]).filter((r) => r[2] > 0) }

    // -- the shell: the outline (three round corners, the cut corner), its sides, a chamfer round its face, the face with its three windows, the back --
    const c = CART.corner
    const O = tidy([...arc(c, c, c, 180, 12), [CART.w - CART.cut, 0], [CART.w, CART.cut], ...arc(CART.w - c, CART.h - c, c, 0, 12), ...arc(c, CART.h - c, c, 90, 12)])
    const I = inset(O, CART.chamfer)
    band(M.ink, O, -CART.thick, O, -CART.chamfer)
    // (amendment 11 section 3: the chamfer's normals turn from the wall's to the face's: it takes the lantern as one soft edge, brightest along the top, and the pass lays no line on either side of it)
    band(M.ink, O, -CART.chamfer, I, 0, 0, Infinity)
    cap(M.ink, I, 0, [rrect(CART.label, 0), rrect(CART.bed, 0), rrect(CART.track, 0)])
    cap(M.ink, O, -CART.thick, [], -1)
    recess(M.paper, CART.label, CART.labelSunk)
    recess(M.ink, CART.bed, CART.bedSunk)
    recess(M.ink, CART.track, CART.trackSunk)
    // -- five keys: aluminium skirts and chamfer, a paper legend; each stands on the bed's floor and is built up --
    CART.keys.forEach(([x0, x1], i) => part(`key${i}`, () => boss(M.alu, M.legend, [x0, CART.keyY[0], x1, CART.keyY[1]], CART.keyCorner, -CART.bedSunk, CART.keyUp, CART.keyChamfer)))
    // -- the slider: `warm`, three grooves across its top (the shell's black in them) --
    part('slider', () => {
      const [x0, y0, x1, y1] = [-CART.sliderOut, CART.slider[1], CART.slider[2], CART.slider[3]]
      const A = rrect([x0, y0, x1, y1], 0)
      cap(M.warm, A, -CART.trackSunk, [], -1) // (the thumb's underside, seen where it overhangs the wall)
      band(M.warm, A, -CART.trackSunk, A, CART.sliderUp)
      const g = [19, 31, 43].map((d) => y0 + d)
      ;[y0, ...g.map((y) => y + 1)].forEach((a, i) => cap(M.warm, rrect([x0, a, x1, i < 3 ? g[i] - 1 : y1], 0), CART.sliderUp))
      for (const y of g) cap(M.ink, rrect([x0, y - 1, x1, y + 1], 0), CART.sliderUp - 2)
    })
    // -- the stone: the bar (half-round, running on round the lower edge as the stripe seen in the slot), then the five pips --
    part('bar', () => {
      boss(M.stone, M.stone, CART.bar, (CART.bar[3] - CART.bar[1]) / 2, 0, CART.barUp, CART.barUp, 6, 0.6)
      const [x0, x1, y] = [CART.bar[0], CART.bar[2], CART.h + 0.4]
      quad(M.stone, [[x0, y, CART.stripe[0]], [x1, y, CART.stripe[0]], [x1, y, CART.stripe[1]], [x0, y, CART.stripe[1]]], [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]])
    })
    CART.keys.forEach(([x0, x1], i) => part(`pip${i}`, () => { const x = (x0 + x1) / 2; boss(M.stone, M.stone, [x - CART.pip[0] / 2, CART.pip[3], x + CART.pip[0] / 2, CART.pip[3] + CART.pip[1]], CART.pip[1] / 2, 0, CART.pip[2], 2, 6, 0.6) }))

    // -- the strut (the last of the shell's run, so it is drawn or left out by the run's length): a plate from the back down to the surface the heel stands on, behind it --
    part('strut', () => {
      const [x0, x1, y0, behind, t] = CART.strut
      const L = (restLean * Math.PI) / 180
      const [fy, fz] = [CART.h - behind * Math.sin(L), -CART.thick - behind * Math.cos(L)]
      const P = (x: number, a: number, d: number): P3 => [x, y0 + (fy - y0) * a + d, -CART.thick + (fz + CART.thick) * a]
      const side = (d: number, flip: number): [P3, P3, P3, P3] => (flip > 0 ? [P(x0, 0, d), P(x1, 0, d), P(x1, 1, d), P(x0, 1, d)] : [P(x1, 0, d), P(x0, 0, d), P(x0, 1, d), P(x1, 1, d)])
      const nrm = (v: P3): [P3, P3, P3, P3] => [v, v, v, v]
      const up: P3 = [0, -(fz + CART.thick), fy - y0]
      quad(M.ink, side(0, 1), nrm([-up[0], -up[1], -up[2]]))
      quad(M.ink, side(t, -1), nrm(up))
      for (const x of [x0, x1]) quad(M.ink, [P(x, 0, 0), P(x, 1, 0), P(x, 1, t), P(x, 0, t)], nrm([x === x0 ? -1 : 1, 0, 0]))
      // run 19 (review 28c: "a supporting foot/backrest and convincing contact shadow are difficult to distinguish"; the strut above is behind it, unseen):
      // a cheek at each end, a plate of the keys' aluminium standing on the surface and holding the lower part of the side wall, leaned as the object leans
      const [sL, cL] = [Math.sin(L), Math.cos(L)]
      /** a point `d` k before the heel along the surface it stands on and `e` k over it; and a direction there */
      const S = (x: number, d: number, e: number): P3 => [x, CART.h + d * sL - e * cL, -CART.thick + d * cL + e * sL]
      const way = (d: number, e: number): P3 => [0, d * sL - e * cL, d * cL + e * sL]
      const [th, ct] = [CART.thick, CART.cheek]
      // (its outline, round as seen from its right: a foot behind the heel, the surface, the lower front edge, up the face's plane, back to the back's plane)
      const C: P2[] = [[-ct[1], 0], [ct[2], 0], [th * cL + 3, th * sL + 2], [th * cL - ct[3] * sL, th * sL + ct[3] * cL], [-ct[3] * 0.8 * sL - 4, ct[3] * 0.8 * cL]]
      for (const [xa, xb] of [[-ct[0], 0], [CART.w, CART.w + ct[0]]]) {
        for (const [x, nx] of [[xa, -1], [xb, 1]]) for (let i = 1; i + 1 < C.length; i++) put(M.alu, [S(x, ...C[0]), S(x, ...C[i]), S(x, ...C[i + 1])], [[nx, 0, 0], [nx, 0, 0], [nx, 0, 0]])
        C.forEach((p, i) => { const q = C[(i + 1) % C.length]; quad(M.alu, [S(xa, ...p), S(xb, ...p), S(xb, ...q), S(xa, ...q)], nrm(way(q[1] - p[1], p[0] - q[0]))) })
      }
    })
    const first = buf.map((_, m) => buf.slice(0, m).reduce((s, b) => s + b.p.length / 3, 0))
    const pos = new Float32Array(buf.flatMap((b) => b.p))
    const base = pos.slice()
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.flatMap((b) => b.n), 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.flatMap((b) => b.u), 2))
    geo.setAttribute('aK', new THREE.Float32BufferAttribute(buf.flatMap((b) => b.k), 1))
    geo.computeBoundingSphere()

    // -- materials the pass has (kit.ts MATTER rides the part's tag): the arm's (its black moulding, its satin aluminium), the printed card, the tassel's `warm`, the gourd's stone --
    const was = { tag: kit.brush.tag, round: kit.brush.round, warp: kit.brush.warp, stroke: kit.brush.stroke, rim: kit.rim.value, wash: kit.wash.value }
    Object.assign(kit.brush, { round: 0, warp: 0, stroke: 0 })
    kit.rim.value = kit.wash.value = 0
    const RIG = 'if (uMir > 0.5) discard;'
    const mat = (ink: Ink, body = RIG, p = new THREE.Vector4()) => kit.mat(ink, id, THREE.FrontSide, body, p)
    const day = kit.look?.theme === 'light'
    const bodies = cartBodies(day)
    /** Amendment 11 allows the light to travel across the sheet: 1.30 under a word and 1.80 across a face. */
    const tR = shareAt(day, 1.38)
    // (amendment 11 section 3: by night `ink` shows no light at all: the shell, the bed and the track take the table body's satin lacquer, `topShade` with its one sheen (kit.ts MATTER `base`); by day the headshell's moulding as built)
    kit.brush.tag = { name: day ? 'arm' : 'base', group: 0, line: false, protect: true }
    const shell = mat(day ? kit.ink.INK : kit.ink.TOP_SHADE, bodies.shell, new THREE.Vector4(day ? 0.6 : 0, 0.6, 0, 0))
    kit.brush.tag = { name: 'arm', group: 0, line: false, protect: true }
    // (the keys' skirts: `sheet` by night, where the shade takes them to a mid grey under the legends; by day `topShade`: day's `sheet` skirts stood 1.16:1 from their legends, 1.25 asked)
    // The skirt and chamfer carry a wider tonal range than the paper above them.
    // vK follows the turn of their normals toward the upper-right light.
    const keyReturn = RIG + `col = mix(col, C_INK, 0.36 * (1.0 - smoothstep(-0.50, 0.78, vK)));`
    const mats = [shell, null, mat(day ? kit.ink.TOP_SHADE : kit.ink.SHEET, keyReturn)] as (THREE.ShaderMaterial | null)[]
    kit.brush.tag = { name: 'cartridge', group: 0, line: false, protect: true }
    mats[M.paper] = mat(kit.ink.SHEET, bodies.paper, new THREE.Vector4(0.24 * tR, 0.50 * tR, 0.26 * tR, 0))
    mats.push(mat({ fam: FAM_LIT, weight: 0, col: rgb(pal?.warm ?? '#BE2A1F') }), mat({ fam: FAM_JADE, weight: 0, col: rgb(pal?.jade ?? '#0E9F6E') }), mat(kit.ink.SHEET, bodies.paper, new THREE.Vector4(0.30 * tR, 0.70 * tR, 0, 0)), mat({ fam: FAM_LIT, weight: 0, col: rgb(pal?.rain ?? '#C3F1DD') }))
    kit.brush.tag = was.tag
    Object.assign(kit.brush, { round: was.round, warp: was.warp, stroke: was.stroke })
    kit.rim.value = was.rim
    kit.wash.value = was.wash

    const mesh = new THREE.Mesh(geo, mats as THREE.ShaderMaterial[])
    mesh.castShadow = st.cast
    mesh.receiveShadow = true
    mesh.userData.id = id
    mesh.matrixAutoUpdate = false
    group.add(mesh)
    const stand = () => { mesh.matrix.copy(local); mesh.matrixWorldNeedsUpdate = true; mesh.castShadow = st.cast }
    // run 21: the shade it lays on the surface it stands on is a mesh of its own, level in the world (as a part of the object it lay on that surface only at the
    // rest lean: it came with the landing's last frame). One flat shape in the shell's material (aK -2: its shade tone), x along the heel, z before it, mm of the card.
    const sd = CART.shade
    const sp = [[sd[0], sd[2]], [sd[0], sd[3]], [sd[1], sd[4]], [sd[0], sd[2]], [sd[1], sd[4]], [sd[1], sd[2]]]
    const sgeo = new THREE.BufferGeometry()
    sgeo.setAttribute('position', new THREE.Float32BufferAttribute(sp.flatMap(([x, d]) => [(x - CART.w / 2) * mm, 1.2 * mm, d * mm]), 3))
    sgeo.setAttribute('normal', new THREE.Float32BufferAttribute(sp.flatMap(() => [0, 1, 0]), 3))
    sgeo.setAttribute('uv', new THREE.Float32BufferAttribute(sp.flatMap(([x]) => [x, CART.h]), 2))
    sgeo.setAttribute('aK', new THREE.Float32BufferAttribute(sp.map(() => -2), 1))
    const shadeMesh = new THREE.Mesh(sgeo, shell)
    shadeMesh.userData.id = id
    shadeMesh.visible = false
    kit.scene.add(shadeMesh)

    /** one draw a material; the stone's run is cut where a pip (or the grip) prints `rain` */
    const regroup = () => {
      geo.clearGroups()
      for (const m of [M.ink, M.paper, M.alu, M.warm, M.legend]) geo.addGroup(first[m], buf[m].p.length / 3 - (st.strut ? 0 : (parts.strut.find((r) => r[0] === m)?.[2] ?? 0)), m)
      const runs = [{ r: parts.bar[0], lit: st.pale }, ...(st.noPips ? [] : st.pips.map((lit, i) => ({ r: parts[`pip${i}`][0], lit })))]
      let from = 0
      runs.forEach((run, i) => { if (i + 1 < runs.length && runs[i + 1].lit === run.lit) return; const a = first[M.stone] + runs[from].r[1]; geo.addGroup(a, first[M.stone] + run.r[1] + run.r[2] - a, run.lit ? M.rain : M.stone); from = i + 1 })
    }
    /** a part moved from where it was built, k */
    const shift = (name: string, dx: number, dy: number, dz: number) => {
      for (const [m, at, n] of parts[name]) for (let i = (first[m] + at) * 3; i < (first[m] + at + n) * 3; i += 3) { pos[i] = base[i] + dx * mm; pos[i + 1] = base[i + 1] - dy * mm; pos[i + 2] = base[i + 2] + dz * mm }
      geo.attributes.position.needsUpdate = true
    }
    /** §3's ladder for the paper under the words: 0 the printed card lit by the pass; 1 its flat token (`sheet`, one hex); 2 the table body's satin lacquer (`topShade`) */
    const paper = () => {
      for (const [m, rung] of [[M.paper, st.rung], [M.legend, st.rungKeys]]) {
        const u = mats[m]!.uniforms
        ;(u.uAux.value as THREE.Vector3).x = rung === 1 ? FAM_LIT : FAM_FLAT
        ;(u.uCol.value as THREE.Vector3).set(...rgb(rung === 2 ? pal?.topShade ?? '#1B2A24' : pal?.sheet ?? '#CFCBB8'))
        ;(u.uFlag.value as THREE.Vector3).z = rung === 2 ? 64 : 0
      }
    }
    const lay = () => { st.keys.forEach((k, i) => shift(`key${i}`, 0, 0, k - CART.keyUp)); shift('slider', 0, st.slide, 0); regroup(); paper(); stand() }
    lay()
    return { shift, regroup, paper, stand, shadeMesh, triangles: pos.length / 9, draws: () => geo.groups.length }
  }
  let made: ReturnType<typeof make> | null = null
  /** the shade: shown while the object stands on its heel (it is under the body at the touch-down and the tip uncovers it), level on that surface */
  const layShade = () => {
    const m = made?.shadeMesh
    if (!m) return
    m.visible = group.visible && !!shadeAt && !st.noShade
    if (!shadeAt) return
    m.position.set(shadeAt.x, shadeAt.y, shadeAt.z)
    m.rotation.set(0, (shadeAt.yaw * Math.PI) / 180, 0)
    m.scale.setScalar(shadeAt.wide / wide)
    m.updateMatrixWorld(true)
  }
  // (R43: made after the first frame, and still listed by the kit as made: tone.ts answers its materials by the list)
  const need = () => { if (!made) { const sealed = kit.seal(false); made = make(); layShade(); kit.seal(sealed) } return made }

  // lying level in the slot: its long side along the slot, its upper face up, its top edge deepest in the gourd
  const [n, up] = [new THREE.Vector3(...slot.n), new THREE.Vector3(0, 1, 0)]
  const right = new THREE.Vector3(slot.n[2], 0, -slot.n[0])
  const lying = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, n.clone().negate(), up))
  /** its middle when its grip edge stands `out` mm proud of the collar */
  const seatAt = (out: number) => new THREE.Vector3(...slot.at).addScaledVector(n, out - deep / 2)
  const boxNow = { corners: [] as { x: number; y: number }[] }
  /** a box of its own space at height `z` (k), as four world points: top left, top right, bottom right, bottom left */
  const world = (b: readonly number[], z: number): V3[] => [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].map(([x, y]) => new THREE.Vector3((x - CART.w / 2) * mm, (CART.h / 2 - y) * mm, z * mm + thick / 2).applyMatrix4(local).applyMatrix4(group.matrixWorld).toArray() as V3)

  return {
    /**
     * Stand it. `out`: how far its grip edge stands out of the slot, mm (the hover's 0.10 W, the pop's 55% of its depth);
     * `fly`: 0 in the slot .. 1 with its face on `box` (CSS px of the canvas: `w`, `h` its size) before the lens, parallel to the frame.
     * `lean`, `square` (amendment 10 §2): a shift lens both ways. It rests about 120 mm from the lens, left of its axis. Turned 12 degrees toward the
     * lens its face printed as a trapezoid 36u wider at its top than at its foot (each corner 18u off the box; no level DOM box fills such a face),
     * and off the axis the lens saw every key's right skirt (17u of it on the first key, none on the fifth). So its face stays parallel to the frame
     * and prints as the box itself, and its depth is drawn askew: `lean` degrees upward (the lens sees every up-facing face as from that far above:
     * depth times tan(lean) on the frame) and, with `square`, along the ray from its middle to the lens (seen square on from left to right). Both
     * grow with the flight; its normals follow, so the light falls on what the lens sees.
     */
    place(out: number, fly: number, box: AnchorBox | null, w: number, h: number, lean = 0, square = false) {
      const from = seatAt(out)
      local.identity()
      group.scale.setScalar(1)
      if (st.cast || st.strut) { st.cast = st.strut = false; made?.regroup() }
      shadeAt = null; layShade()
      if (fly <= 0 || !box) {
        group.position.copy(from)
        group.quaternion.copy(lying)
      } else {
        camera.updateMatrixWorld()
        // on the box, at its true size: where a card this wide is as wide as the box
        const px = (h / 2) * camera.projectionMatrix.elements[5] // px at 1 mm before the lens, a mm
        const dist = (wide * px) / (box.right - box.left)
        const to = new THREE.Vector3(((box.left + box.right) / 2 - w / 2) / px * dist, (camera.projectionMatrix.elements[9] * h / 2 + h / 2 - (box.top + box.bottom) / 2) / px * dist, -dist).applyMatrix4(camera.matrixWorld)
        // it tips up about its grip edge in the flight's first part, and travels on one eased path
        const tip = Math.min(1, fly / 0.42)
        const e = fly * fly * (3 - 2 * fly)
        const up = tip * tip * (3 - 2 * tip)
        const [sx, sy] = [square ? (e * (w / 2 - (box.left + box.right) / 2)) / px : 0, -e * Math.tan((lean * Math.PI) / 180)]
        // (the shear is about its face, which stays where it is)
        local.set(1, 0, sx, (-sx * thick) / 2, 0, 1, sy, (-sy * thick) / 2, 0, 0, 1, 0, 0, 0, 0, 1)
        group.quaternion.copy(lying).slerp(camera.quaternion, up)
        // (it is its face that stands on the box: its middle is half its thickness behind)
        to.addScaledVector(new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion), -thick / 2)
        // (even on the frame: its size there goes as one over its distance, so the path is paced by that, not by mm: paced by mm it stayed small and then burst)
        const fwd = new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld)
        const d0 = Math.max(dist + 1, from.clone().sub(camera.position).dot(fwd))
        const along = (d0 - 1 / (1 / d0 + (1 / dist - 1 / d0) * e)) / (d0 - dist)
        group.position.copy(from).lerp(to, along)
      }
      made?.stand()
      group.updateMatrixWorld(true)
    },
    /**
     * Amendment 11 section 1: set down, a true turn and a true lean (no shift lens), at one spot in the world. `fly`: 0 in the slot .. `CART_LAND.cross` at its
     * full size, upright, `lift` over its place .. `CART_LAND.touch` its heel down .. 1 tipped back on its strut (one rock on the way). It grows as it crosses
     * (in the slot it is `size.wide` mm wide) and from the crossing's end it only falls and tips, about its heel.
     */
    stand(out: number, fly: number, at: CartRest) {
      const from = seatAt(out)
      local.identity()
      st.cast = fly > 0
      if (fly <= 0) {
        group.position.copy(from)
        group.quaternion.copy(lying)
        group.scale.setScalar(1)
        st.strut = false
      } else {
        const S = at.wide / wide
        const a = Math.min(1, fly / CART_LAND.cross)
        const fall = Math.min(1, Math.max(0, (fly - CART_LAND.cross) / (CART_LAND.touch - CART_LAND.cross)))
        const tip = Math.min(1, Math.max(0, (fly - CART_LAND.touch) / (1 - CART_LAND.touch)))
        // (it falls faster as it falls; it tips faster as it tips, meets its strut at 0.7 and rocks forward once)
        const lean = ((tip < 0.7 ? at.lean * (tip / 0.7) ** 2 : at.lean - CART_LAND.rock * Math.sin((Math.PI * (tip - 0.7)) / 0.3)) * Math.PI) / 180
        const turned = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (at.yaw * Math.PI) / 180)
        const q = turned.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -lean))
        const heel = new THREE.Vector3(at.x, at.y + at.lift * (1 - fall * fall), at.z)
        const to = heel.sub(new THREE.Vector3(0, -deep / 2, -thick / 2).multiplyScalar(S).applyQuaternion(q))
        const e = a * a * (3 - 2 * a)
        const up = Math.min(1, a / 0.6)
        group.quaternion.copy(lying).slerp(q, up * up * (3 - 2 * up))
        group.position.copy(from).lerp(to, e)
        group.scale.setScalar(S ** e)
        // (run 21: the cheeks, the strut and the shade from the touch-down: they came in the landing's last 40 ms)
        st.strut = fly >= CART_LAND.touch
      }
      shadeAt = st.strut ? at : null
      layShade()
      made?.regroup()
      made?.stand()
      group.updateMatrixWorld(true)
    },
    show(on: boolean) { if (on) need(); group.visible = on; layShade() },
    get shown() { return group.visible },
    /** amendment 10 §6: made in the idle after `ready`; true while there was something to make */
    warm() { if (made) return false; need(); return true },
    /** `rain` on its grip (the bar and the edge seen in the slot) while it answers a hover; the stone else */
    pale(on: boolean) { if (st.pale === on) return; st.pale = on; made?.regroup() },
    /** a key's height over the shell's face, k (0 flush .. 44 at rest; 4 down) */
    key(i: number, k: number) { st.keys[i] = k; made?.shift(`key${i}`, 0, 0, k - CART.keyUp) },
    /** the slider's run down its track, k (0 .. 72) */
    slide(k: number) { st.slide = k; made?.shift('slider', 0, k, 0) },
    /** a key's pip: `rain` (hovered, focused, down) or the stone */
    pip(i: number, on: boolean) { if (st.pips[i] === on) return; st.pips[i] = on; made?.regroup() },
    /** §3's Fallback rung for the paper faces (0 lit, 1 flat `sheet`, 2 `topShade`) */
    rung(r: number, keys = r) { st.rung = r; st.rungKeys = keys; made?.paper() },
    /** captures (amendment 11 section 2): the pips drawn or not, so a reader can be asked which key is down without them */
    pips(on: boolean) { st.noPips = !on; made?.regroup() },
    /** captures (the plates of the plain routes: the object alone, no surface under it): the shade drawn or not */
    shade(on: boolean) { st.noShade = !on; layShade() },
    /** its face's middle and its axes as it stands (world): the outward normal, its right, its up */
    facing: () => { const m = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyQuaternion(group.quaternion).toArray() as V3; return { at: world([CART.w / 2, CART.h / 2, CART.w / 2, CART.h / 2], 0)[0], n: m(0, 0, 1), right: m(1, 0, 0), up: m(0, 1, 0) } },
    get state() { return st },
    get counts() { return { triangles: made?.triangles ?? 0, draws: made?.draws() ?? 0 } },
    /** its four corners (top left, top right, bottom right, bottom left of its face), world */
    corners: (): V3[] => world([0, 0, CART.w, CART.h], 0),
    /**
     * Amendment 10 §3: each face words stand on, as four world points (top left, top right, bottom right, bottom left of its flat top): the label's
     * floor (its top 2k is behind the window's lip as the lens sees it), each key's legend at its present height, the slider's top, the strip under the track.
     */
    faces: (): Record<string, V3[]> => ({
      cartLabel: world([CART.label[0], CART.label[1] + 2, CART.label[2], CART.label[3]], -CART.labelSunk),
      ...Object.fromEntries(CART.keys.map(([x0, x1], i) => [`cartKey${i + 1}`, world([x0 + CART.keyChamfer, CART.keyY[0] + CART.keyChamfer, x1 - CART.keyChamfer, CART.keyY[1] - CART.keyChamfer], st.keys[i])])),
      cartSlider: world([CART.slider[0], CART.slider[1] + st.slide, CART.slider[2], CART.slider[3] + st.slide], CART.sliderUp),
      cartEject: world(CART.eject, 0),
    }),
    /** captures (amendment 10 §1's ratios): per key the bed's floor over it (the slit) and its top skirt, and a bare patch of the shell's face; world points as `faces` */
    probes: (): Record<string, V3[]> => ({
      ...Object.fromEntries(CART.keys.flatMap(([x0, x1], i) => [
        [`slit${i + 1}`, world([x0 + 10, CART.bed[1] + 1, x1 - 10, CART.keyY[0] - 1], -CART.bedSunk)],
        [`skirt${i + 1}`, [[x0 + 10, -CART.bedSunk + 4], [x1 - 10, -CART.bedSunk + 4], [x1 - 10, st.keys[i] - CART.keyChamfer - 2], [x0 + 10, st.keys[i] - CART.keyChamfer - 2]].map(([x, z]) => world([x, CART.keyY[0], x, CART.keyY[0]], z)[0])],
      ])),
      shell: world([300, 512, 700, 540], 0),
      // amendment 11 section 1 to section 3: the left wall and the underside (their middles' strips), the top chamfer, the face's upper right and lower left, the heel's line and the bed's floor at each key's lower left
      wall: [[-CART.thick + 6, 200], [-CART.chamfer - 4, 200], [-CART.chamfer - 4, 500], [-CART.thick + 6, 500]].map(([z, y]) => world([0, y, 0, y], z)[0]),
      wallSpan: [world([0, 340, 0, 340], -CART.thick)[0], world([0, 340, 0, 340], 0)[0]],
      underSpan: [world([500, CART.h, 500, CART.h], -CART.thick)[0], world([500, CART.h, 500, CART.h], 0)[0]],
      under: [[-CART.thick + 6, 100], [-CART.thick + 6, 900], [-CART.chamfer - 4, 900], [-CART.chamfer - 4, 100]].map(([z, x]) => world([x, CART.h, x, CART.h], z)[0]),
      topChamfer: [[200, 3, -9], [800, 3, -9], [800, 9, -3], [200, 9, -3]].map(([x, y, z]) => world([x, y, x, y], z)[0]),
      faceUR: world([700, 20, 900, 36], 0), faceLL: world([100, 640, 300, 664], 0),
      heel: world([0, CART.h, CART.w, CART.h], -CART.thick),
      // run 21: on the surface it stands on at rest, before the heel: a strip inside the shade and a strip of the bare top just past it
      ...(() => {
        const L = (restLean * Math.PI) / 180
        const on = (x: number, d: number) => world([x, CART.h + d * Math.sin(L), x, CART.h + d * Math.sin(L)], -CART.thick + d * Math.cos(L))[0]
        return { shade: [on(500, 6), on(900, 6), on(900, 28), on(500, 28)], top: [on(500, 54), on(900, 54), on(900, 76), on(500, 76)] }
      })(),
    }),
    /** the plates of the plain routes (run 21): per key what a press changes (the eight corners of its cell, from the bed's floor to its top at rest) and its pip's box grown 3k; world points */
    clips: (): Record<string, V3[]> => Object.fromEntries(CART.keys.flatMap(([x0, x1], i) => {
      const [cell, x] = [[x0 - 1.5, CART.bed[1], x1 + 1.5, CART.bed[3]], (x0 + x1) / 2]
      return [[`press${i + 1}`, [...world(cell, -CART.bedSunk), ...world(cell, CART.keyUp)]], [`pip${i + 1}`, world([x - CART.pip[0] / 2 - 3, CART.pip[3] - 3, x + CART.pip[0] / 2 + 3, CART.pip[3] + CART.pip[1] + 3], CART.pip[2])]]
    })),
    boxNow,
    size: { wide, deep, thick },
    id,
  }
}
