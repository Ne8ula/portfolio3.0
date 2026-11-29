// Redesign v4 — part builder shared by desk.ts, lamp.ts, deck.ts, crate.ts and
// sheet-strip.ts. World units are mm (X right, Y up, +Z toward the viewer).
// Every mesh carries its aux (print) materials; the lit and ground passes swap
// in an override. Opaque geometry only.
import * as THREE from 'three'

import { inkSet } from './inks'
import type { Ink, InkTheme, Palette } from './inks'
import { LANTERN } from './lantern'
import { AUX_VERT, auxFrag } from './shaders'
import { STROKE_BODY, STROKE_HEAD, faceStrokes } from './strokes'

export type V3 = [number, number, number]

/** Per-face inks for a box; `rest` covers every face not named. */
export type BoxInks = Ink | { px?: Ink; nx?: Ink; py?: Ink; ny?: Ink; pz?: Ink; nz?: Ink; rest: Ink }

export type PartOpts = {
  /** Share an id to suppress the outline between two meshes of one part. */
  id?: number
  parent?: THREE.Object3D
  /** Decals and marks do not cast. */
  cast?: boolean
  side?: THREE.Side
  /** Scene object this mesh belongs to ('crate', 'deck', 'lamp', 'sheet', 'sleeve-0'...). */
  object?: string
}

export type BrushTag = { name: string; group: number; line?: boolean; protect?: boolean; pale?: boolean; thick?: number }
/** Amendment 08 §1: one face of a brushed box, a mass: its mesh, which face, its corners (the mesh's own space) and its ink. */
export type FaceRec = { mesh: THREE.Mesh; name: string; face: string; corners: V3[]; normal: V3; ink: Ink; size: [number, number]; strokes: number; plain: boolean }
export type Kit = ReturnType<typeof createKit>

/** `look`: the ink look's theme and palette (direction 02 spike); without it, the print look. */
export function createKit(look?: { theme: InkTheme; pal: Palette; han?: string; sans?: string; lantern?: 'token' | 'lit'; ink?: string }) {
  /** direction 04 §1: nothing is laid on a face by hand: a mass is one token on every face and carries no stroke (the light tells its faces apart) */
  const d04 = look?.ink === '4'
  const scene = new THREE.Scene()
  const ink = inkSet(look?.theme)
  // R43: GROUND is INK's object by night and TOP_SHADE's by day: it is given its own, so a change of theme writes each role in place (retone)
  ink.GROUND = { ...ink.GROUND }
  /** R43: the roles take the theme's tokens as `look` has them now, each in its own object: a builder's destructured role is the same ink after it */
  const retone = () => { const next = inkSet(look?.theme) as Record<string, Ink>; for (const [k, v] of Object.entries(ink as Record<string, Ink>)) Object.assign(v, next[k]) }
  /** R43: every mesh made and every `mat` call's answer, in the order made, until `seal`: a second kit built for the other theme answers them one for one (tone.ts) */
  const meshes: THREE.Mesh[] = []
  const calls: THREE.ShaderMaterial[] = []
  let sealed = false
  /** the list is closed (or opened again: the cartridge, made after the first frame, is listed as it is made); what it was */
  const seal = (on = true) => { const was = sealed; sealed = on; return was }
  /** rim-line colour (inks.ts RIM) of the parts built from now on; the ink look's print pass reads it */
  const rim = { value: 0 }
  /** amendment 04 §4: 1 while the room's washed parts are built (table legs, crate, kettle, cup, steam); the player and its records are tight */
  const wash = { value: 0 }
  /**
   * Amendment 07 §1: what the parts built from now on are to the one ink: `tag` names the object (its brush line is laid
   * by lines.ts unless `line` is false; `protect`: it keeps round 5's drawing inside its contour; `pale`: by night its
   * line is ink, not row; `thick`: its least thickness, mm, where its box does not say), `round`: a one-tone round body
   * that takes one shade stroke, `warp`: how far its wash is set off its line (0 none .. 3 full).
   */
  /** `along` (amendment 08 §1(b)): the world axis ('x', 'y', 'z') a part's strokes follow on the faces that hold it: a leg is painted down its length on every side */
  /** `tide`: a plain top carries its tide line along its front edge; `lift`: a plain top's lift, share of a step (10 §1(g): 0.6 at most; 'Which wins' halves it, then drops it) */
  const brush = { tag: null as BrushTag | null, round: 0, warp: 0, stroke: 0, plain: '', along: '', tide: false, lift: 0.6 }
  /** amendment 08 §1: the masses (each face of a box built while `brush.stroke` is its part's seed; `brush.plain` names the faces that keep their fill: 'py') */
  const faces: FaceRec[] = []
  /**
   * Amendment 10 §1: the aux material of one face of a brushed box, its strokes laid in the face's own plane. `axes`: which
   * way its u and v run in the world. (b) where a stroke lands: an upright one at its foot, a level one at its end nearer
   * the lantern's plumb line, in both themes. (d) the tide line: round the landing, and along the side away from the
   * theme's light on a face that carries no bone stroke (the fronts do: 10 §2 keeps a bone stroke 24u clear of a tide line).
   * A plain top (the plinth's) has its tide along its front edge only; the slab's has none (its bone strokes lie there).
   */
  const strokeMat = (ink: Ink, id: number, size: [number, number], axes: [V3, V3], centre: V3, seed: number, plain: boolean, face: string) => {
    const want = 'xyz'.indexOf(brush.along || '-')
    const longV = want >= 0 && axes[1][want] !== 0 ? true : want >= 0 && axes[0][want] !== 0 ? false : size[1] > size[0]
    const [axis, cross] = [axes[longV ? 1 : 0], axes[longV ? 0 : 1]]
    const upright = Math.abs(axis[1]) > 0.5
    const half = size[longV ? 1 : 0] / 2
    const far = (k: number) => Math.hypot(centre[0] + k * half * axis[0] - LANTERN.x, centre[2] + k * half * axis[2] - LANTERN.z)
    const sign = (upright ? axis[1] > 0 : far(-1) <= far(1)) ? 1 : -1
    // away from the theme's light: by day the wall's (from over the wall, falling toward the lens), by night the lantern
    const away: V3 = plain ? [0, 0, 1] : look?.theme === 'dark' ? [centre[0] - LANTERN.x, centre[1] - LANTERN.y, centre[2] - LANTERN.z] : [0.4, -0.8, 0.6]
    const side = cross[0] * away[0] + cross[1] * away[1] + cross[2] * away[2] >= 0 ? 2 : 1
    const tide = plain ? (brush.tide ? [side, 0, 6] : [0, 0, 6]) : [face === 'pz' ? 0 : side, 1, 9]
    // (by day a leg's long hold stood its lower half in the floor wash's own load token: the leg dissolved into the mass under the table)
    const list = faceStrokes(size[longV ? 1 : 0], size[longV ? 0 : 1], seed, plain, upright && look?.theme === 'dark', brush.lift)
    const v4 = (n: number) => Array.from({ length: n }, () => new THREE.Vector4())
    const [uSk, uSm, uSe] = [v4(3), v4(3), v4(3)]
    list.forEach((st, k) => {
      uSk[k].set(st.at, st.half, st.from, st.to)
      uSm[k].set(st.seed, st.load, st.ramp, st.lift)
      uSe[k].set(st.liftBy, st.taper, 0, 0)
    })
    const head = `#define GROUND ${look?.theme === 'dark' ? 'C_TOP_SHADE' : 'C_BED'}\n${STROKE_HEAD}`
    return { material: mat(ink, id, THREE.FrontSide, STROKE_BODY, undefined, head, { uFace: { value: new THREE.Vector4(size[0], size[1], longV ? 1 : 0, sign) }, uSk: { value: uSk }, uSm: { value: uSm }, uSe: { value: uSe }, uTide: { value: new THREE.Vector4(tide[0], tide[1], tide[2], 0) } }), strokes: list.length }
  }
  const uD0 = { value: 0 }
  /** direction 04 amendment 01 §3: 1 while passes.ts draws the scene a second time, mirrored about the water */
  const uMir = { value: 0 }
  /** amendment 03 §5b (4): the water's surface (desk.ts FLOOR_Y, which reads this file): a thing's part under it is not drawn */
  const uSea = { value: d04 ? 270 : -1e9 }
  /**
   * Amendment 03 §4: what each tagged object is made of, for the site's print pass (light.ts `lit`): 1 frosted glass (the
   * table top, the plinth, the crate), 2 satin lacquer (the table's body), 3 blackened steel (the post), 4 satin
   * aluminium (the arm; run 4: the sleds are steel too), 5 cast iron (the kettle), 6 glazed celadon (the cup), 7 honed slate (the tray); 0 printed card,
   * paper and everything else. It rides the flag buffer's stroke byte (32 a step), which direction 04 leaves empty.
   */
  const MATTER: Record<string, number> = { slab: 1, plinth: 1, crate: 1, base: 2, mast: 3, legL: 3, legR: 3, arm: 4, kettle: 5, cup: 6, tray: 7 }
  /** amendment 06 §3 (run 4): the round the tea view's cup covers on the aux target (centre and radius, px; 0: none), and the two runs of part ids that go under it */
  const uWipe = { value: new THREE.Vector4() }
  const uWipeIds = { value: new THREE.Vector4(-1, -1, -1, -1) }
  const cache = new Map<string, THREE.ShaderMaterial>()
  let nextId = 1

  const newId = () => nextId++
  /** The id the next part will take: bracket a builder with it to get that object's id range. */
  const peekId = () => nextId

  /**
   * One aux material per (ink, id, side, body); `params` feeds a procedural body's uP.
   * `head` declares what the body needs (uniforms) and `extra` supplies them; such materials are not shared.
   */
  const mat = (
    ink: Ink,
    id: number,
    side: THREE.Side = THREE.FrontSide,
    body = '',
    params?: THREE.Vector4,
    head = '',
    extra?: Record<string, THREE.IUniform>,
  ) => {
    const soft = wash.value || brush.warp > 0 ? 1 : 0
    // amendment 08 §1(f): bit 1, a mass: it has no contour (its line is its bone stroke); a protected part keeps one closed contour
    const flags = (brush.tag && !brush.tag.protect ? 1 : 0) + 2 * brush.round + 4 * brush.warp + 16 * (brush.tag?.protect ? 1 : 0)
    const group = brush.tag?.group ?? 0
    const stroke = (brush.stroke ? 1 : 0) + (d04 ? 32 * (MATTER[brush.tag?.name ?? ''] ?? 0) : 0)
    const key = params || extra ? '' : `${look?.theme}|${ink.fam}|${ink.weight}|${ink.col.join(',')}|${id}|${side}|${body}|${rim.value}|${soft}|${flags}|${group}|${stroke}`
    const hit = key && cache.get(key)
    if (hit) { if (!sealed) calls.push(hit); return hit }
    const m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: AUX_VERT,
      fragmentShader: auxFrag(body, head, look?.pal),
      side,
      uniforms: {
        uCol: { value: new THREE.Vector3(...ink.col) },
        uAux: { value: new THREE.Vector3(ink.fam, ink.weight + 4 * rim.value + 16 * soft, id) },
        uFlag: { value: new THREE.Vector3(flags, group, stroke) },
        uP: { value: params ?? new THREE.Vector4() },
        uD0,
        uMir,
        uSea,
        uWipe,
        uWipeIds,
        ...extra,
      },
    })
    if (key) cache.set(key, m)
    if (!sealed) calls.push(m)
    return m
  }

  /** Add a mesh. `inks` is one ink, or one per geometry group. Returns the mesh; `mesh.userData.id` is its part id. */
  const mesh = (geo: THREE.BufferGeometry, inks: Ink | Ink[], at: V3 = [0, 0, 0], opts: PartOpts = {}) => {
    const id = opts.id ?? newId()
    const side = opts.side ?? THREE.FrontSide
    const material = Array.isArray(inks) ? inks.map((k) => mat(k, id, side)) : mat(inks, id, side)
    const m = new THREE.Mesh(geo, material)
    m.position.set(...at)
    m.castShadow = opts.cast ?? true
    m.receiveShadow = true
    m.userData.id = id
    if (opts.object) m.userData.object = opts.object
    if (brush.tag && opts.cast !== false) m.userData.brush = brush.tag
    ;(opts.parent ?? scene).add(m)
    if (!sealed) meshes.push(m)
    return m
  }

  /** Axis-aligned box centred at `at`. */
  const box = (w: number, h: number, d: number, at: V3, inks: BoxInks, opts: PartOpts = {}) => {
    const f = 'fam' in inks ? { rest: inks } : inks
    // BoxGeometry group order: +X, -X, +Y, -Y, +Z, -Z
    const one = d04 && brush.tag && !brush.tag.protect ? (f.py ?? f.rest) : null
    const six = [f.px, f.nx, f.py, f.ny, f.pz, f.nz].map((k) => one ?? k ?? f.rest)
    const m = mesh(new THREE.BoxGeometry(w, h, d), six, at, opts)
    if (brush.tag && brush.stroke && !d04) {
      const [x, y, z] = [w / 2, h / 2, d / 2]
      // each face's corners in the order of its uv: (0,0), (1,0), (1,1), (0,1)
      const quad: Record<string, [V3[], V3, [number, number]]> = {
        px: [[[x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]], [1, 0, 0], [d, h]],
        nx: [[[-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]], [-1, 0, 0], [d, h]],
        py: [[[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]], [0, 1, 0], [w, d]],
        ny: [[[-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]], [0, -1, 0], [w, d]],
        pz: [[[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]], [0, 0, 1], [w, h]],
        nz: [[[x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]], [0, 0, -1], [w, h]],
      }
      // which way each face's u and v run (BoxGeometry)
      const axes: Record<string, [V3, V3]> = { px: [[0, 0, -1], [0, 1, 0]], nx: [[0, 0, 1], [0, 1, 0]], py: [[1, 0, 0], [0, 0, -1]], ny: [[1, 0, 0], [0, 0, 1]], pz: [[1, 0, 0], [0, 1, 0]], nz: [[-1, 0, 0], [0, 1, 0]] }
      const mats = m.material as THREE.ShaderMaterial[]
      ;['px', 'nx', 'py', 'ny', 'pz', 'nz'].forEach((k, i) => {
        const plain = brush.plain.includes(k)
        const centre: V3 = [at[0] + quad[k][1][0] * x, at[1] + quad[k][1][1] * y, at[2] + quad[k][1][2] * z]
        const made = strokeMat(six[i], m.userData.id as number, quad[k][2], axes[k], centre, brush.stroke * 31 + i * 7, plain, k)
        mats[i] = made.material
        faces.push({ mesh: m, name: brush.tag!.name, face: k, corners: quad[k][0], normal: quad[k][1], ink: six[i], size: quad[k][2], strokes: made.strokes, plain })
      })
    }
    return m
  }

  /** Box given by its extents. */
  const span = (x: [number, number], y: [number, number], z: [number, number], inks: BoxInks, opts: PartOpts = {}) =>
    box(x[1] - x[0], y[1] - y[0], z[1] - z[0], [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2], inks, opts)

  /** Printed mark: a horizontal face `w` x `d` centred at `at`, facing up, sharing `id` with what it is printed on (no outline). */
  const decal = (w: number, d: number, at: V3, ink: Ink, id: number, parent?: THREE.Object3D) =>
    mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), ink, at, { id, parent, cast: false })

  /** Flat-shaded quads (corners counter-clockwise seen from outside), one ink each. */
  const quads = (faces: { p: [V3, V3, V3, V3]; ink: Ink }[], opts: PartOpts = {}) => {
    const pos: number[] = []
    const nor: number[] = []
    const geo = new THREE.BufferGeometry()
    const a = new THREE.Vector3()
    const b = new THREE.Vector3()
    faces.forEach((face, i) => {
      const [p0, p1, p2, p3] = face.p
      const n = a.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]).cross(b.set(p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2])).normalize()
      for (const p of [p0, p1, p2, p0, p2, p3]) {
        pos.push(...p)
        nor.push(n.x, n.y, n.z)
      }
      geo.addGroup(i * 6, 6, i)
    })
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
    return mesh(geo, faces.map((face) => face.ink), [0, 0, 0], opts)
  }

  return { scene, uD0, uMir, uWipe, uWipeIds, d04, newId, peekId, mat, mesh, box, span, decal, quads, ink, rim, wash, brush, faces, look, retone, meshes, calls, seal, uSea }
}
