// Redesign v4 — the sheet strip (direction.md §3, §4.1; stage 1b). One sheet of
// constant width SHEET_W, walked as a path: a heading that turns in plan (yaw)
// and dips below horizontal, with the paper's cross direction always horizontal
// and square to the heading. Every stretch is a straight or a bend, so the
// surface reads as paper. Its last stretch runs straight down the image plane
// and faces the lens squarely; join J (where the DOM sheet takes over) lies in it.
//
//   v1  out from under the print bridge, over the desk's front edge, a straight
//       fall carrying the printed name, a bend onto the floor, an arc in plan
//       toward the viewer, and a roll over into the image plane.
//   v2  over the edge at a shallow dive and one turning sweep straight into the
//       image plane: a short tongue, no floor run, nothing printed on it. The
//       path is walked along the sheet's near (left) edge, so that edge drops
//       almost straight and the far edge swings out; the sheet never turns back
//       into the desk.
import * as THREE from 'three'

import { SHEET_U, SHEET_W, add, cross } from './camera'
import type { V3 } from './camera'
import { SHEET } from './inks'
import type { Kit } from './kit'
import { SHEET_BODY, SHEET_HEAD } from './shaders'

const RAD = Math.PI / 180
export type SheetVariant = 'v1' | 'v2'

const START: V3 = [0, 686, 286] // 4 mm inside the gantry's front face
const EDGE_Z = 310 // the desk top's front edge
const CREST_R = 30
const FLOOR_Y = 1
/** §3 edge construction, mm on the paper: hole column 14u in, content margin 44u in. */
const HOLE_IN = (14 / SHEET_U) * SHEET_W
const MARGIN = (44 / SHEET_U) * SHEET_W

/** `len` mm of paper over which the heading turns `yaw` degrees in plan and dips `dip` degrees further. */
type Seg = { len: number; yaw?: number; dip?: number; ease?: boolean; mark?: string }

function segments(variant: SheetVariant, yawDeg: number, pitchDeg: number): Seg[] {
  const down = 90 - pitchDeg // dip of "straight down the image plane"
  const arc = (r: number, deg: number) => r * Math.abs(deg) * RAD
  const lead: Seg = { len: EDGE_Z - START[2] }
  // flat run through J and a tail the DOM sheet covers
  const end: Seg[] = [{ len: 26 }, { len: 0, mark: 'join' }, { len: 80 }]
  if (variant === 'v2') {
    const dive = 40
    return [lead, { len: arc(CREST_R, dive), dip: dive }, { len: 250, yaw: yawDeg, dip: down - dive, ease: true }, ...end]
  }
  const lean = 81 // the fall leans forward 9 degrees
  const bendR = 90
  const fall = (START[1] - FLOOR_Y - (CREST_R + bendR) * (1 - Math.cos(lean * RAD))) / Math.sin(lean * RAD)
  return [
    lead,
    { len: arc(CREST_R, lean), dip: lean },
    { len: 0, mark: 'fall' },
    { len: fall },
    { len: 0, mark: 'floor' },
    { len: arc(bendR, lean), dip: -lean },
    { len: 10 },
    { len: arc(SHEET_W / 2 + 260, yawDeg), yaw: yawDeg }, // inner edge sweeps a 260 mm radius
    { len: 10 },
    { len: arc(95, down), dip: down },
    ...end,
  ]
}

export type Section = { c: V3; r: V3; t: V3; s: number }

/**
 * Walk the path: cross-sections with centre, cross direction, heading and arc length from the start.
 * `pivot` is where across the sheet the walked line runs, mm from its centre line (0, or the near edge).
 */
export function walk(variant: SheetVariant, yawDeg: number, pitchDeg: number) {
  const secs: Section[] = []
  const marks: Record<string, number> = {}
  const pivot = variant === 'v2' ? (yawDeg < 0 ? -1 : 1) * (SHEET_W / 2) : 0
  let c: V3 = [START[0] + pivot, START[1], START[2]]
  let yaw = 0
  let dip = 0
  let s = 0
  const frame = (a: number, d: number) => ({
    t: [Math.cos(d * RAD) * Math.sin(a * RAD), -Math.sin(d * RAD), Math.cos(d * RAD) * Math.cos(a * RAD)] as V3,
    r: [Math.cos(a * RAD), 0, -Math.sin(a * RAD)] as V3,
  })
  secs.push({ c, s, ...frame(yaw, dip) })
  for (const seg of segments(variant, yawDeg, pitchDeg)) {
    if (seg.mark) marks[seg.mark] = secs.length - 1
    if (!seg.len) continue
    const turn = Math.abs(seg.yaw ?? 0) + Math.abs(seg.dip ?? 0)
    const n = turn ? Math.max(4, Math.ceil(turn / 1.5), Math.ceil(seg.len / 25)) : 1
    const at = (i: number) => {
      const x = i / n
      return seg.ease ? x * x * (3 - 2 * x) : x
    }
    for (let i = 1; i <= n; i++) {
      // midpoint rule: step along the heading halfway through the step
      const mid = (at(i - 1) + at(i)) / 2
      const step = seg.len / n
      c = add(c, frame(yaw + (seg.yaw ?? 0) * mid, dip + (seg.dip ?? 0) * mid).t, step)
      s += step
      secs.push({ c, s, ...frame(yaw + (seg.yaw ?? 0) * at(i), dip + (seg.dip ?? 0) * at(i)) })
    }
    yaw += seg.yaw ?? 0
    dip += seg.dip ?? 0
  }
  // from the walked line back to the sheet's centre line
  for (const sec of secs) sec.c = add(sec.c, sec.r, -pivot)
  return { secs, marks }
}

export function buildSheetStrip(kit: Kit, variant: SheetVariant, yawDeg: number, pitchDeg: number) {
  const { secs, marks } = walk(variant, yawDeg, pitchDeg)
  const join = marks.join
  // columns: cut edge, content margin, content margin, cut edge
  const cols = [-SHEET_W / 2, -SHEET_W / 2 + MARGIN, SHEET_W / 2 - MARGIN, SHEET_W / 2]
  // arc length of each hole column, so the holes keep their pitch round the arc in plan
  const holeLen = [-1, 1].map((side) => {
    const at = (i: number) => add(secs[i].c, secs[i].r, side * (SHEET_W / 2 - HOLE_IN))
    const acc = [0]
    for (let i = 1; i < secs.length; i++) {
      const [a, b] = [at(i - 1), at(i)]
      acc.push(acc[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]))
    }
    return acc.map((v) => acc[join] - v) // mm upstream of J
  })

  const pos: number[] = []
  const nor: number[] = []
  const uv: number[] = []
  const k: number[] = []
  const index: number[] = []
  secs.forEach((sec, i) => {
    const n = cross(sec.t, sec.r)
    cols.forEach((x, j) => {
      pos.push(...add(sec.c, sec.r, x))
      nor.push(...n)
      uv.push(x, holeLen[j < 2 ? 0 : 1][i])
      k.push(sec.s)
    })
    if (!i) return
    for (let j = 0; j < 3; j++) {
      const a = 4 * (i - 1) + j
      index.push(a, a + 4, a + 1, a + 1, a + 4, a + 5)
    }
  })
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setAttribute('aK', new THREE.Float32BufferAttribute(k, 1))
  geo.setIndex(index)

  const uniforms = {
    uP: new THREE.Vector4(1, SHEET_W / 2, 1, 1), // CSS px per mm at J, half width mm, CSS px per u, device px per CSS px
    uE: new THREE.Vector4(0, 1.5, 0, 1.5), // cut edges as the DOM paints them: left [x, y), right [z, w) CSS px in
    uPr: new THREE.Vector4(), // printed block: left mm, top (mm from the start), width mm, height mm
    uH: new THREE.Vector4(14, 24, 5, 28), // hole centre in, hole pitch, hole radius, tear line centre in: CSS px
    // form perforation across the sheet where it lands (mm from the start); far off the paper when there is none
    uX: new THREE.Vector4(marks.floor === undefined ? -1e6 : secs[marks.floor].s, 0, 0, 0),
  }
  const id = kit.newId()
  const material = kit.mat(SHEET, id, THREE.DoubleSide, SHEET_BODY, uniforms.uP, SHEET_HEAD, {
    uE: { value: uniforms.uE },
    uPr: { value: uniforms.uPr },
    uX: { value: uniforms.uX },
    uH: { value: uniforms.uH },
    tPrint: { value: null },
  })
  const mesh = new THREE.Mesh(geo, material)
  // v2's sheet becomes the page before it reaches the floor: a floor shadow would peek out beside the DOM sheet
  mesh.castShadow = variant === 'v1'
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  mesh.userData.id = id
  mesh.userData.object = 'sheet'
  kit.scene.add(mesh)

  /** Print `texture` on the straight fall: `aspect` = width / height of the block. */
  const print = (texture: THREE.Texture | null, aspect = 1) => {
    material.uniforms.tPrint.value = texture
    if (!texture || marks.fall === undefined) return uniforms.uPr.set(0, 0, 0, 0)
    const width = SHEET_W - 2 * MARGIN - 40
    const top = secs[marks.fall].s + 96
    uniforms.uPr.set(-width / 2, top, width, width / aspect)
  }

  const mid = secs[Math.round(((marks.fall ?? 0) + (marks.floor ?? join)) / 2)]
  return {
    mesh,
    uniforms,
    print,
    /** centre of join J */
    join: secs[join].c,
    /** a point on the visible sheet, for the 'sheet' anchor */
    anchor: mid.c,
    /** where the printed line ends (the carriage stands over it), world X */
    lineEndX: SHEET_W / 2 - MARGIN - 20,
  }
}
