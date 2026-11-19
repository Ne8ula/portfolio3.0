// Redesign v4 — the sheet's path (direction-amendment-01 §A0, §A6). Pure maths, no three.js.
//
// One sheet of constant width SHEET_W walked as cross-sections. It drops straight
// down out of the print bridge's lip (the bridge overhangs the desk's front edge),
// creases onto the floor at the landing perforation, fans round in plan toward
// the viewer about a pivot just outside its near (left) cut edge, and rolls up
// into the image plane; join J lies in that last flat stretch.
//
// The tape grid: a row is 24u at J, ROW_MM of paper. Bridge lip to landing
// perforation is exactly ROWS.H rows; along the near cut edge the landing
// perforation to J is exactly ROWS.F rows (the far edge sweeps the long way round).
import { SHEET_U, SHEET_W, add } from './camera'
import type { V3 } from './camera'

const RAD = Math.PI / 180

export const ROWS = { H: 14, F: 4 }
export const ROW_MM = (24 / SHEET_U) * SHEET_W
export const FLOOR_Y = 1
/**
 * The desk top. Not §4.1's 680: fourteen rows of paper are 575 mm at this sheet width, so a
 * straight fall from a 680 mm top cannot end on the floor. The top is as high as the fall is long.
 */
export const TOP_Y = 570
/** The fall's plane: 3 mm proud of the slab's front face (Z 310), under the bridge's overhang. */
export const FALL_Z = 313
/** Paper hidden inside the bridge above the lip, mm. */
const HIDDEN = 40
/** Flat run facing the lens above J (the join check reads its last 13u), and the tail the DOM sheet covers. */
const FLAT = 26
const TAIL = 80
/**
 * The near cut edge's radius about the fan's pivot. Next to nothing (stage 4): at 40 mm that edge ran 23 mm
 * toward +Z before it turned, a hook at the fall's bottom corner. Now the edge is a corner, then the roll's
 * one curve down to J. Not zero: the fan keeps a sliver of tape (0.04 row) so the shader can tell it apart.
 */
const NEAR_R = 3
/**
 * Straight run on the floor between the turn and the roll, mm. It is the paper the old 40 mm corner used
 * up: with it the roll is as long as before, so J, and the camera solved from J, stand where they stood.
 */
const RUN = 21.3

export type Section = {
  c: V3
  r: V3
  t: V3
  /** tape rows from the bridge lip (negative inside the bridge) */
  row: number
  /** mm upstream of J along the near (left) and far (right) hole columns */
  hole: [number, number]
}

export type PathOpts = { yawDeg: number; pitchDeg: number; rows?: { H: number; F: number }; topY?: number; nearR?: number }

type Seg = { len: number; yaw?: number; dip?: number; mark?: string }

const frame = (a: number, d: number) => ({
  t: [Math.cos(d * RAD) * Math.sin(a * RAD), -Math.sin(d * RAD), Math.cos(d * RAD) * Math.cos(a * RAD)] as V3,
  r: [Math.cos(a * RAD), 0, -Math.sin(a * RAD)] as V3,
})

export function walk(o: PathOpts) {
  const rows = o.rows ?? ROWS
  const topY = o.topY ?? TOP_Y
  const nearR = o.nearR ?? NEAR_R
  const down = 90 - o.pitchDeg // dip of "straight down the image plane"
  const turn = Math.abs(o.yawDeg) * RAD
  // landing bend: its radius takes up whatever the fall's H rows exceed the drop by
  const drop = topY - FLOOR_Y
  const bendR = (rows.H * ROW_MM - drop) / (Math.PI / 2 - 1)
  if (!(bendR > 2 && bendR < 80)) throw new Error(`sheet path: landing bend radius ${bendR.toFixed(1)} mm (desk top ${topY}, ${rows.H} rows)`)
  // the roll's length makes the near cut edge exactly F rows from the perforation to J
  const roll = rows.F * ROW_MM - FLAT - nearR * turn - RUN
  if (!(roll > 30)) throw new Error(`sheet path: roll ${roll.toFixed(1)} mm`)

  const segs: Seg[] = [
    { len: HIDDEN },
    { len: 0, mark: 'lip' },
    { len: drop - bendR },
    { len: (bendR * Math.PI) / 2, dip: -90 },
    { len: 0, mark: 'floor' },
    { len: (SHEET_W / 2 + nearR) * turn, yaw: o.yawDeg },
    { len: 0, mark: 'turn' },
    { len: RUN },
    { len: 0, mark: 'roll' },
    { len: roll, dip: down },
    { len: 0, mark: 'flat' },
    { len: FLAT },
    { len: 0, mark: 'join' },
    { len: TAIL },
  ]

  const secs: { c: V3; r: V3; t: V3; s: number }[] = []
  const marks: Record<string, number> = {}
  let c: V3 = [0, topY + HIDDEN, FALL_Z]
  let yaw = 0
  let dip = 90
  let s = 0
  secs.push({ c, s, ...frame(yaw, dip) })
  for (const seg of segs) {
    if (seg.mark) marks[seg.mark] = secs.length - 1
    if (!seg.len) continue
    const bent = Math.abs(seg.yaw ?? 0) + Math.abs(seg.dip ?? 0)
    const n = bent ? Math.max(6, Math.ceil(bent / 1.5)) : Math.max(1, Math.ceil(seg.len / 120))
    for (let i = 1; i <= n; i++) {
      // midpoint rule: step along the heading halfway through the step
      const mid = (i - 0.5) / n
      const step = seg.len / n
      c = add(c, frame(yaw + (seg.yaw ?? 0) * mid, dip + (seg.dip ?? 0) * mid).t, step)
      s += step
      secs.push({ c, s, ...frame(yaw + ((seg.yaw ?? 0) * i) / n, dip + ((seg.dip ?? 0) * i) / n) })
    }
    yaw += seg.yaw ?? 0
    dip += seg.dip ?? 0
  }

  // arc length of each cut edge from the start
  const edge = [-1, 1].map((side) => {
    const acc = [0]
    for (let i = 1; i < secs.length; i++) {
      const [a, b] = [add(secs[i - 1].c, secs[i - 1].r, (side * SHEET_W) / 2), add(secs[i].c, secs[i].r, (side * SHEET_W) / 2)]
      acc.push(acc[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]))
    }
    return acc
  })
  const { lip, floor, turn: fanEnd, join } = marks
  // The far edge's fan is stretched a hair so a whole number of holes fits it: both columns then
  // keep the row grid on the fall, and the true pitch from the end of the fan down to J.
  const farFan = edge[1][fanEnd] - edge[1][floor]
  const farRows = Math.max(1, Math.round((farFan + RUN + roll + FLAT) / ROW_MM))
  const farScale = (farRows * ROW_MM - RUN - roll - FLAT) / farFan
  const out: Section[] = secs.map((sec, i) => {
    const near = edge[0][join] - edge[0][i]
    let far = edge[1][join] - edge[1][i]
    if (i < fanEnd) far = edge[1][join] - edge[1][fanEnd] + (edge[1][fanEnd] - edge[1][Math.max(i, floor)]) * farScale + (edge[1][floor] - edge[1][Math.min(i, floor)])
    const row = i <= floor ? (sec.s - secs[lip].s) / ROW_MM : rows.H + (edge[0][i] - edge[0][floor]) / ROW_MM
    return { c: sec.c, r: sec.r, t: sec.t, row, hole: [near, far] }
  })
  return { secs: out, marks, rows, bendR, nearR, farRows, edgeLen: { near: (edge[0][join] - edge[0][floor]) / ROW_MM, far: (edge[1][join] - edge[1][floor]) / ROW_MM } }
}
