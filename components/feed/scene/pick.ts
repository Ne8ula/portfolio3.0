// Redesign v4 — which sleeve the pointer is on while the fan is up (amendment 02 §B5).
// Pure maths on the covers' faces; no three.js, no rendering.
//
// Stable seats win over every lifted cover: lifting must not steal a different seat.
// The highlighted sleeve also answers outside the seated fan. Both hover and click
// use this same partition, independent of animation progress.
import type { V3 } from './camera'
import { add, dot } from './camera'

/** A cover's face: its bottom-centre point, the way up its plane, and the way it looks. Its width runs along world X. */
export type SleeveFace = { o: V3; up: V3; normal: V3 }

export type SleeveHit = { index: number; distance: number }

/** Reach above the back sleeve's top edge, mm: a near miss over the top of the fan still lands on it. */
const PAD = 24
/** A sleeve's top face seen from above lies this far past its front top edge, mm on the front plane. */
const TOP = 6

/**
 * The sleeve under a ray (origin, unit direction): seats front to back, then the
 * highlighted cover outside those seats, then padding above the back sleeve.
 * `distance` is along the ray, for the caller to weigh against whatever else the ray meets (the tray's front wall).
 */
export function pickSleeve(origin: V3, dir: V3, seats: SleeveFace[], out: { index: number; face: SleeveFace } | null, size: number): SleeveHit | null {
  const at = (f: SleeveFace, pad: number): number | null => {
    const facing = dot(dir, f.normal)
    if (Math.abs(facing) < 1e-6) return null
    const t = dot(add(f.o, origin, -1), f.normal) / facing
    if (t <= 0) return null
    // the ray's point on the cover's plane, in the sleeve's own axes
    const q = add(add(origin, dir, t), f.o, -1)
    const y = dot(q, f.up)
    return Math.abs(q[0]) <= size / 2 && y >= 0 && y <= size + TOP + pad ? t : null
  }
  for (let k = 0; k < seats.length; k++) {
    const t = at(seats[k], 0)
    if (t !== null) return { index: k, distance: t }
  }
  const lifted = out ? at(out.face, 0) : null
  if (out && lifted !== null) return { index: out.index, distance: lifted }
  const back = seats.length - 1
  const t = back >= 0 ? at(seats[back], PAD) : null
  return t === null ? null : { index: back, distance: t }
}
