// Redesign v4 — the feed table (direction.md §4.1; amendment 01 §A6), minus the sheet.
// A Pi-shaped table: slab top on two end supports with foot rails, a supply box
// under the front, a back panel and stretcher, and the print bridge along the
// front of the top, overhanging the edge so the sheet drops straight out of it.
// Every face is closed.
//
// Values (stage 4): three flat values say which way a face looks. Ends turned to
// the light (-X) are bare paper, tops the top's tint, and the supports' fronts (+Z)
// take the top's tint too (flat, no cast shadow): next to the floor shadow seen
// through the knee gaps a front in the crate's `--rule` would be the same value.
// What stands in the table's own shade is flat too (round 2): the supply box's front
// is the shade tint and the far support's inner face, the one face under the table
// that looks at the lens, is `--rule`, a value apart from the box's front above it and
// from its own front beside it. No face the frozen camera sees carries a line screen
// any more: the screens left are on undersides, backs and the ends turned from the lens.
import * as THREE from 'three'

import { RIM, glsl } from './inks'
import type { Ink } from './inks'
import type { Kit, V3 } from './kit'
import { FALL_Z, TOP_Y } from './path'

export { TOP_Y }
/** Slab underside. */
const UNDER = TOP_Y - 44
/** The print bridge; its front face stands 6 mm proud of the slab's, over the fall. */
export const GANTRY = { x: 760, y0: TOP_Y, y1: TOP_Y + 70, z0: FALL_Z - 117, z1: FALL_Z + 3 }
/**
 * Carriage travel along the bridge: the ends of a crossing. It parks at the right end (§A3). At either end the
 * 100 mm carriage stands on the 110 mm of bridge outside the 1300 mm sheet (amendment 02 §B9), 5 mm clear each side.
 */
export const CARRIAGE = { left: -705, right: 705, width: 100 }

/** Direction 02 §2, ink look only: the floor under the tea table. `TOP_Y` stays 570, so deck, crate and flight maths are untouched. */
export const FLOOR_Y = 270

/**
 * Direction 04 amendment 01 §1: the table is the player's own amplifier, built as a console. Kept exactly: its length
 * (1,780), the top's depth and height, every object's place on it. mm.
 */
export const TABLE = {
  /** the top: one slab 28 thick, plan corners r 40, both long edges chamfered 45 degrees x 14 on the underside */
  x: [-800, 980] as [number, number], z: [-180, 270] as [number, number], thick: 28, r: 40, chamfer: 14,
  /** the shadow gap under it: 12 high, inset 60 all round */
  gap: 12, gapIn: 60,
  /** the body: a closed capsule, inset 70 front and back and 110 at each end, its plan ends full half-rounds (Fallback: 150 high if its front shows under 60u in MAIN) */
  body: 132, bodyIn: [110, 70] as [number, number],
  /** the sleds: a loop of flat bar 40 x 14, 180 in from each end of the body, outer corners r 44 */
  sled: { in: 180, wide: 40, bar: 14, r: 44 },
  /** the band of detail on the body's front, 64 high at most, about the body's mid height */
  band: 64,
  /** the window: a glass strip 560 x 40 with half-round ends, centred on the plinth; five valves 18 x 30 at 96 pitch behind it */
  window: { x: 7.5, w: 560, h: 40, proud: 8, valve: [18, 30] as [number, number], pitch: 96, count: 5 },
  /** the grille: nine upright slots 4 x 64 at 12 pitch, under the crate on the front's flat run */
  grille: { x: -480, slots: 9, slot: [4, 64] as [number, number], pitch: 12 },
  /** two knobs under the tea: discs 30 across, 12 proud, 70 apart, a tick 8 x 2 each */
  knobs: { x: [640, 710] as [number, number], r: 15, proud: 12, tick: [8, 2] as [number, number], turn: [-0.6, 0.9] as [number, number] },
  /** the jade inlay that joins grille, window and knobs */
  inlay: 3,
}
const BODY_Y: [number, number] = [TOP_Y - TABLE.thick - TABLE.gap - TABLE.body, TOP_Y - TABLE.thick - TABLE.gap]
const BODY_Z: [number, number] = [TABLE.z[0] + TABLE.bodyIn[1], TABLE.z[1] - TABLE.bodyIn[1]]
/** §2: where the five valves stand (the middle of the first and of the last), world mm: their light on the gap and in the pool */
export const VALVES: [V3, V3] = [
  [TABLE.window.x - 2 * TABLE.window.pitch, (BODY_Y[0] + BODY_Y[1]) / 2, BODY_Z[1] + TABLE.window.proud],
  [TABLE.window.x + 2 * TABLE.window.pitch, (BODY_Y[0] + BODY_Y[1]) / 2, BODY_Z[1] + TABLE.window.proud],
]

/**
 * Amendment 03 §5b (4), run 4: the sleds rest ON the water: each lower bar shows 60% of its height above the line (the rest
 * is under the surface and is not drawn: kit.ts uSea). Where each stands, for the waterline the print pass runs 40 mm past
 * each end of its lower bar: x of the two, the bar's flat run along z, its width, mm.
 */
export const SLEDS = {
  x: [TABLE.x[0] + TABLE.bodyIn[0] + TABLE.sled.in, TABLE.x[1] - TABLE.bodyIn[0] - TABLE.sled.in] as [number, number],
  z: [BODY_Z[0] + TABLE.sled.r - 12, BODY_Z[1] - TABLE.sled.r + 12] as [number, number],
  wide: TABLE.sled.wide,
  sink: 0.4 * TABLE.sled.bar,
}

type Pt = { a: number; b: number; na: number; nb: number }
/** A rounded rectangle's outline (two plan axes), with its outward normals. */
const outline = (a0: number, a1: number, b0: number, b1: number, r: number, seg = 12): Pt[] => {
  const out: Pt[] = []
  const centres = [[a1 - r, b1 - r], [a0 + r, b1 - r], [a0 + r, b0 + r], [a1 - r, b0 + r]]
  centres.forEach(([ca, cb], q) => {
    for (let i = 0; i <= seg; i++) {
      const t = ((q + i / seg) * Math.PI) / 2
      out.push({ a: ca + r * Math.cos(t), b: cb + r * Math.sin(t), na: Math.cos(t), nb: Math.sin(t) })
    }
  })
  return out
}
/** Triangles with their own normals; a face is wound to agree with the normal it is given. */
const shell = () => {
  const [pos, nor, uv]: number[][] = [[], [], []]
  const tri = (p: V3[], n: V3[], t: [number, number][]) => {
    const [a, b, c] = p
    const g: V3 = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])]
    const order = g[0] * n[0][0] + g[1] * n[0][1] + g[2] * n[0][2] >= 0 ? [0, 1, 2] : [0, 2, 1]
    for (const k of order) { pos.push(...p[k]); nor.push(...n[k]); uv.push(...t[k]) }
  }
  const quad = (p: V3[], n: V3[], t: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]]) => {
    tri([p[0], p[1], p[2]], [n[0], n[1], n[2]], [t[0], t[1], t[2]])
    tri([p[0], p[2], p[3]], [n[0], n[2], n[3]], [t[0], t[2], t[3]])
  }
  const geometry = () => {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    return geo
  }
  return { tri, quad, geometry }
}
const unit = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l] }
/**
 * A closed prism over a plan outline (x, z), from y0 to y1; `in0`, `in1`: how far the outline is drawn in at its foot and at
 * its head (a chamfer). Its caps carry the plan as uv (0..1 over the outline's box).
 */
const prism = (o: Pt[], y0: number, y1: number, in0 = 0, in1 = 0) => {
  const s = shell()
  const [ax, bx] = [o.map((p) => p.a), o.map((p) => p.b)]
  const [a0, a1, b0, b1] = [Math.min(...ax), Math.max(...ax), Math.min(...bx), Math.max(...bx)]
  const at = (p: Pt, y: number, inset: number): V3 => [p.a - inset * p.na, y, p.b - inset * p.nb]
  const st = (p: Pt): [number, number] => [(p.a - a0) / (a1 - a0), (p.b - b0) / (b1 - b0)]
  const n = (p: Pt): V3 => unit([p.na * (y1 - y0), in1 - in0, p.nb * (y1 - y0)])
  const mid: V3 = [(a0 + a1) / 2, 0, (b0 + b1) / 2]
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length]
    s.quad([at(p, y0, in0), at(q, y0, in0), at(q, y1, in1), at(p, y1, in1)], [n(p), n(q), n(q), n(p)], [[st(p)[0], 0], [st(q)[0], 0], [st(q)[0], 1], [st(p)[0], 1]])
    for (const [y, inset, up] of [[y0, in0, -1], [y1, in1, 1]] as const)
      s.tri([[mid[0], y, mid[2]], at(p, y, inset), at(q, y, inset)], [[0, up, 0], [0, up, 0], [0, up, 0]], [[0.5, 0.5], st(p), st(q)])
  })
  return s.geometry()
}
/** A closed loop of flat bar standing across the table's depth: its outline in (z, y), `bar` thick, from x0 to x1. */
const loop = (o: Pt[], bar: number, x0: number, x1: number) => {
  const s = shell()
  const at = (p: Pt, x: number, inset: number): V3 => [x, p.b - inset * p.nb, p.a - inset * p.na]
  o.forEach((p, i) => {
    const q = o[(i + 1) % o.length]
    const [np, nq]: V3[] = [[0, p.nb, p.na], [0, q.nb, q.na]]
    const [ip, iq]: V3[] = [[0, -p.nb, -p.na], [0, -q.nb, -q.na]]
    s.quad([at(p, x0, 0), at(q, x0, 0), at(q, x1, 0), at(p, x1, 0)], [np, nq, nq, np])
    s.quad([at(p, x0, bar), at(q, x0, bar), at(q, x1, bar), at(p, x1, bar)], [ip, iq, iq, ip])
    for (const [x, nx] of [[x0, -1], [x1, 1]] as const) s.quad([at(p, x, 0), at(q, x, 0), at(q, x, bar), at(p, x, bar)], [[nx, 0, 0], [nx, 0, 0], [nx, 0, 0], [nx, 0, 0]])
  })
  return s.geometry()
}

/** §1: the window's face: dark glass, five valves behind it, each a steady warm lamp (§2: 0.45 of the lantern's core; by day half) */
// (`core`: the valve's lighter middle; by day 0: a lighter middle in a warm rim read as a row of red zeros: the valve is one warm lozenge)
const windowBody = (level: number, core = 1) => /* glsl */ `
  vec2 q = vec2((vUv.x - 0.5) * ${TABLE.window.w.toFixed(1)}, (vUv.y - 0.5) * ${TABLE.window.h.toFixed(1)});
  if (length(vec2(max(abs(q.x) - ${((TABLE.window.w - TABLE.window.h) / 2).toFixed(1)}, 0.0), q.y)) > ${(TABLE.window.h / 2 - 1).toFixed(1)}) discard;
  col = mix(C_BED, C_GLASS_W, 0.26);
  for (int i = 0; i < ${TABLE.window.count}; i++) {
    vec2 o = q - vec2((float(i) - ${((TABLE.window.count - 1) / 2).toFixed(1)}) * ${TABLE.window.pitch.toFixed(1)}, 0.0);
    // an upright capsule 18 x 30
    float d = length(vec2(o.x, max(abs(o.y) - ${((TABLE.window.valve[1] - TABLE.window.valve[0]) / 2).toFixed(1)}, 0.0))) - ${(TABLE.window.valve[0] / 2).toFixed(1)};
    // its halo: no wider than 0.6 of itself
    col = mix(col, C_WARM_W, ${(0.5 * level).toFixed(3)} * (1.0 - smoothstep(0.0, ${(0.6 * TABLE.window.valve[0]).toFixed(1)}, d)));
    col = mix(col, mix(C_WARM_W, C_VALVE_W, ${core.toFixed(1)} * (1.0 - smoothstep(-8.0, -1.0, d))), ${level.toFixed(3)} * (1.0 - smoothstep(-1.0, 0.5, d)));
  }
  fam = 5.0;
`

/** Amendment 01 §1: a top that oversails a capsule body on two sleds; on the body's front one band of detail. */
function buildTeaTable(kit: Kit) {
  const { scene, mesh } = kit
  const { INK, TOP_FLAT, TOP_SHADE, JADE } = kit.ink
  const pal = kit.look!.pal
  kit.rim.value = RIM.wash
  const T = TABLE
  const [x0, x1] = T.x
  const [z0, z1] = T.z
  // the top: the edge shows 14, the underside is drawn in 14 under it
  kit.brush.tag = { name: 'slab', group: 1 }
  const plan = outline(x0, x1, z0, z1, T.r)
  const yEdge = TOP_Y - (T.thick - T.chamfer)
  const slab = mesh(prism(plan, yEdge, TOP_Y), TOP_FLAT)
  const slabId = slab.userData.id as number
  mesh(prism(plan, TOP_Y - T.thick, yEdge, T.chamfer, 0), TOP_FLAT, [0, 0, 0], { id: slabId })
  // the sleds, each a closed loop from the body's underside to the ground
  const sledX = SLEDS.x
  const ring = outline(BODY_Z[0], BODY_Z[1], FLOOR_Y - SLEDS.sink, BODY_Y[0], T.sled.r)
  const sleds = sledX.map((x, i) => {
    kit.brush.tag = { name: i ? 'legR' : 'legL', group: 1 }
    // (amendment 02 §4, run 4: blackened steel in two tones: the print pass prints the face toward the lens in this token, `topShade`, and every other face `ink`)
    mesh(loop(ring, T.sled.bar, x - T.sled.wide / 2, x + T.sled.wide / 2), kit.d04 ? TOP_SHADE : INK)
    return { min: [x - T.sled.wide / 2, FLOOR_Y, BODY_Z[0]] as V3, max: [x + T.sled.wide / 2, BODY_Y[0], BODY_Z[1]] as V3 }
  })
  // the body: a capsule, its plan ends full half-rounds
  kit.brush.tag = { name: 'base', group: 1 }
  const bodyX: [number, number] = [x0 + T.bodyIn[0], x1 - T.bodyIn[0]]
  const body = mesh(prism(outline(bodyX[0], bodyX[1], BODY_Z[0], BODY_Z[1], (BODY_Z[1] - BODY_Z[0]) / 2, 24), BODY_Y[0], BODY_Y[1]), TOP_SHADE)
  // the shadow gap: unlit
  mesh(prism(outline(x0 + T.gapIn, x1 - T.gapIn, z0 + T.gapIn, z1 - T.gapIn, T.r, 6), BODY_Y[1], TOP_Y - T.thick), INK)
  // the band of detail on the body's front, at mid height
  const [front, midY] = [BODY_Z[1], (BODY_Y[0] + BODY_Y[1]) / 2]
  const day = kit.look?.theme !== 'dark'
  // the window: a glass strip, 8 proud, the valves printed behind its face
  const w = T.window
  const glass = mesh(prism(outline(-w.w / 2, w.w / 2, -w.h / 2, w.h / 2, w.h / 2, 10), 0, w.proud).rotateX(Math.PI / 2), TOP_SHADE, [w.x, midY, front])
  // 0.45 of the lantern's core (`glow`) is `glow` drawn 0.32 toward `bed`
  const head = `const vec3 C_GLASS_W = ${glsl(pal.glass)};\nconst vec3 C_WARM_W = ${glsl(pal.warm)};\nconst vec3 C_VALVE_W = mix(${glsl(pal.bed)}, ${glsl(pal.glow)}, 0.68);`
  const face = mesh(new THREE.PlaneGeometry(w.w, w.h), TOP_SHADE, [w.x, midY, front + w.proud + 0.4], { id: glass.userData.id as number, cast: false })
  face.material = kit.mat(TOP_SHADE, glass.userData.id as number, THREE.FrontSide, windowBody(day ? 0.5 : 1, day ? 0 : 1), new THREE.Vector4(1, 0, 0, 0), head)
  // the grille: nine upright slots (printed: no line of their own)
  const slotMat = (id: number) => ({ id: -id, cast: false })
  const g = T.grille
  for (let i = 0; i < g.slots; i++)
    mesh(new THREE.PlaneGeometry(g.slot[0], g.slot[1]), INK, [g.x + (i - (g.slots - 1) / 2) * g.pitch, midY, front + 0.6], slotMat(kit.newId()))
  // two knobs, a tick on each at its own angle
  const k = T.knobs
  k.x.forEach((x, i) => {
    const knob = mesh(new THREE.CylinderGeometry(k.r, k.r, k.proud, 32).rotateX(Math.PI / 2), TOP_FLAT, [x, midY, front + k.proud / 2])
    const tick = mesh(new THREE.PlaneGeometry(k.tick[1], k.tick[0]).translate(0, k.r - k.tick[0] / 2 - 2, 0), INK, [x, midY, front + k.proud + 0.6], slotMat(kit.newId()))
    tick.rotation.z = k.turn[i]
    void knob
  })
  // the jade inlay joining them: three runs of one line, lit as any face (never a strip of light)
  const grilleEnd = g.x + ((g.slots - 1) / 2) * g.pitch + g.slot[0] / 2 + 8
  for (const [a, b] of [[grilleEnd, w.x - w.w / 2 - 6], [w.x + w.w / 2 + 6, k.x[0] - k.r - 6], [k.x[0] + k.r + 6, k.x[1] - k.r - 6]])
    mesh(new THREE.BoxGeometry(b - a, T.inlay, 1.5), JADE, [(a + b) / 2, midY, front + 0.75], { cast: false })
  kit.brush.tag = null
  // no print bridge in this look; the scene's API still names the carriage
  const carriage = new THREE.Group()
  carriage.visible = false
  scene.add(carriage)
  type Bounds = { min: V3; max: V3 }
  // what may not stand in a text zone, and what a frame may not cut (mm boxes)
  const boxes: Record<'slab' | 'supportL' | 'supportR' | 'base', Bounds> = {
    slab: { min: [x0, TOP_Y - T.thick, z0], max: [x1, TOP_Y, z1] },
    supportL: sleds[0], supportR: sleds[1],
    base: { min: [bodyX[0], BODY_Y[0], BODY_Z[0]], max: [bodyX[1], BODY_Y[1], BODY_Z[1]] },
  }
  return { slabId, bodyId: body.userData.id as number, carriage, boxes }
}

export function buildDesk(kit: Kit) {
  if (kit.look) return buildTeaTable(kit)
  const { span, box, decal, mesh, scene } = kit
  // END: a lit end (bare paper in the print look, wash1 in the ink look); GROUND: a contact shadow on the floor
  const { INK, RULE, SHEET, TOP, TOP_FLAT, TOP_SHADE, END, GROUND } = kit.ink
  const line = (weight: number): Ink => ({ fam: 1, weight, col: SHEET.col })

  // top slab 1800 x 44 x 620: flat top (never screened), its lit end bare paper, flat shade on its other edges
  const slab = span([-900, 900], [UNDER, TOP_Y], [-310, 310], { py: TOP, ny: line(3), nx: END, rest: TOP_SHADE })

  for (const s of [-1, 1]) {
    // end support 80 deep in X, 560 in Z, sunk 6 mm into its foot rail (no coplanar faces).
    // Near one: its outer end is the lit face. Far one: its inner face looks at the lens from the table's shade.
    // Both fronts are a flat tint down from the lit end, so the near support shows two faces, not one white shape.
    span(s < 0 ? [-900, -820] : [820, 900], [30, UNDER], [-280, 280], {
      nx: s < 0 ? END : RULE, // round 2: flat (it was the 2 px screen, the one busy hatch block in view)
      px: line(2),
      pz: TOP_FLAT,
      nz: line(2),
      rest: line(3),
    })
    // foot rail 130 x 36 x 700, proud 70 front and back
    box(130, 36, 700, [s * 860, 18, 0], INK)
    // contact: the rail's footprint let out 22 mm on the sides away from the light, printed on the floor
    // under it. No outline, no cast, and not part of the light plate: it stays when the chain is pulled.
    mesh(new THREE.PlaneGeometry(152, 722).rotateX(-Math.PI / 2), GROUND, [s * 860 + 11, 0.3, -11], { id: -kit.newId(), cast: false })
  }

  // supply box (deep front apron) 1640 x 170 x 240: its front lies in the plane of the supports' fronts, under the
  // slab's overhang: the flat shade tint, a value below them
  span([-820, 820], [UNDER - 170, UNDER], [40, 280], { pz: TOP_SHADE, nz: line(2), ny: line(3), rest: line(2) })
  // back panel 1640 x 18, from Y 216 up to the slab; seen from the front it stands in the table's shade
  span([-820, 820], [216, UNDER], [-280, -262], { pz: line(2), nz: line(2), rest: INK })
  // back stretcher 1640 x 60 x 40
  span([-820, 820], [90, 150], [-280, -240], INK)

  // print bridge 1520 x 70 x 120 with a 1440 x 10 rail groove printed on its top
  const gantry = span([-GANTRY.x, GANTRY.x], [GANTRY.y0, GANTRY.y1], [GANTRY.z0, GANTRY.z1], { py: TOP_SHADE, rest: INK })
  decal(1440, 10, [0, GANTRY.y1 + 1, (GANTRY.z0 + GANTRY.z1) / 2], INK, gantry.userData.id)

  // carriage 100 x 46 x 96 riding the bridge's top only (round 2: it overhung the front by 15 mm and joined the
  // bridge's ink front into one mass over the print), one 60 x 12 sheet stripe on top
  const carriage = new THREE.Group()
  carriage.position.set(CARRIAGE.right, GANTRY.y1, (GANTRY.z0 + GANTRY.z1) / 2)
  scene.add(carriage)
  const head = box(CARRIAGE.width, 46, GANTRY.z1 - GANTRY.z0 - 24, [0, 23, 0], INK, { parent: carriage })
  decal(60, 12, [0, 47, 0], SHEET, head.userData.id, carriage)

  return { slabId: slab.userData.id as number, bodyId: 0, carriage, boxes: null }
}
