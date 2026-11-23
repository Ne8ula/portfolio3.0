// Redesign v4 — part builder shared by desk.ts, lamp.ts, deck.ts, crate.ts and
// sheet-strip.ts. World units are mm (X right, Y up, +Z toward the viewer).
// Every mesh carries its aux (print) materials; the lit and ground passes swap
// in an override. Opaque geometry only.
import * as THREE from 'three'

import { inkSet } from './inks'
import type { Ink, InkTheme, Palette } from './inks'
import { AUX_VERT, auxFrag } from './shaders'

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
export type Kit = ReturnType<typeof createKit>

/** `look`: the ink look's theme and palette (direction 02 spike); without it, the print look. */
export function createKit(look?: { theme: InkTheme; pal: Palette; han?: string; sans?: string; lantern?: 'token' | 'lit' }) {
  const scene = new THREE.Scene()
  const ink = inkSet(look?.theme)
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
  const brush = { tag: null as BrushTag | null, round: 0, warp: 0 }
  const uD0 = { value: 0 }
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
    const flags = (brush.tag && brush.tag.line !== false ? 1 : 0) + 2 * brush.round + 4 * brush.warp + 16 * (brush.tag?.protect ? 1 : 0)
    const group = brush.tag?.group ?? 0
    const key = params || extra ? '' : `${ink.fam}|${ink.weight}|${ink.col.join(',')}|${id}|${side}|${body}|${rim.value}|${soft}|${flags}|${group}`
    const hit = key && cache.get(key)
    if (hit) return hit
    const m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: AUX_VERT,
      fragmentShader: auxFrag(body, head, look?.pal),
      side,
      uniforms: {
        uCol: { value: new THREE.Vector3(...ink.col) },
        uAux: { value: new THREE.Vector3(ink.fam, ink.weight + 4 * rim.value + 16 * soft, id) },
        uFlag: { value: new THREE.Vector2(flags, group) },
        uP: { value: params ?? new THREE.Vector4() },
        uD0,
        ...extra,
      },
    })
    if (key) cache.set(key, m)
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
    return m
  }

  /** Axis-aligned box centred at `at`. */
  const box = (w: number, h: number, d: number, at: V3, inks: BoxInks, opts: PartOpts = {}) => {
    const f = 'fam' in inks ? { rest: inks } : inks
    // BoxGeometry group order: +X, -X, +Y, -Y, +Z, -Z
    const faces = [f.px, f.nx, f.py, f.ny, f.pz, f.nz].map((k) => k ?? f.rest)
    return mesh(new THREE.BoxGeometry(w, h, d), faces, at, opts)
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

  return { scene, uD0, newId, peekId, mat, mesh, box, span, decal, quads, ink, rim, wash, brush, look }
}
