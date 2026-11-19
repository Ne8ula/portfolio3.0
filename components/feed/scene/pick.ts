// Redesign v4 — which sleeve the pointer is on while the fan is up (amendment 01 §A2).
// Pure maths on the sleeves' planes; no three.js, no rendering.
//
// A sleeve that is hovered rises 150 mm and covers the top bands of every sleeve
// behind it, so picking the drawn meshes hands the pointer from sleeve to sleeve
// (hover said 03, the click said 04) and leaves the back sleeves unreachable.
// Hit regions are therefore the sleeves at their SEATS (the fan's steps): each one
// owns the band of its cover that the fan exposes, whatever is lifted in front of
// it. The lifted sleeve owns, besides its band, the part of it that stands above
// the fan. Heights are the ones the sleeves are going to, never a height half way
// through a lift, so the answer depends on the pointer, the fan and the highlight
// alone. Hover and pick both call this, on the same state, so they cannot differ.
import type { V3 } from './camera'
import { add, dot } from './camera'

export type SleevePlane = {
  /** where the sleeve stands in the tray, unlifted */
  base: V3
  /** mm it stands out of the tray at its seat */
  seat: number
  /** mm it stands out when it is the highlighted one (its lift cap) */
  lift: number
}

export type SleeveHit = { index: number; distance: number }

type Frame = { up: V3; normal: V3; size: number; thick: number }

/** Reach above the back sleeve's top edge, mm: a near miss over the top of the fan still lands on it. */
const PAD = 24
/** A sleeve's top face seen from above lies this far past its front top edge, mm on the front plane. */
const TOP = 6

/**
 * The sleeve under a ray (origin, unit direction): first the seats exactly, front to back; then the
 * highlighted sleeve at its lift; then the back sleeve's seat with `PAD` above its top. `distance` is
 * along the ray, for the caller to weigh against whatever else the ray meets (the tray's front wall).
 */
export function pickSleeve(origin: V3, dir: V3, sleeves: SleevePlane[], highlight: number | null, f: Frame): SleeveHit | null {
  const facing = dot(dir, f.normal)
  if (Math.abs(facing) < 1e-6) return null
  const half = f.size / 2
  const at = (s: SleevePlane, mm: number, pad: number): number | null => {
    // the cover's plane at that height, and the ray's point on it in the sleeve's own axes
    const p = add(add(s.base, f.up, mm), f.normal, f.thick / 2)
    const t = dot(add(p, origin, -1), f.normal) / facing
    if (t <= 0) return null
    const q = add(add(origin, dir, t), p, -1)
    const y = dot(q, f.up)
    return Math.abs(q[0]) <= half && y >= 0 && y <= f.size + TOP + pad ? t : null
  }
  for (let k = 0; k < sleeves.length; k++) {
    const t = at(sleeves[k], sleeves[k].seat, 0)
    if (t !== null) return { index: k, distance: t }
  }
  if (highlight !== null && sleeves[highlight]) {
    const t = at(sleeves[highlight], sleeves[highlight].lift, 0)
    if (t !== null) return { index: highlight, distance: t }
  }
  const back = sleeves.length - 1
  const t = back >= 0 ? at(sleeves[back], sleeves[back].seat, PAD) : null
  return t === null ? null : { index: back, distance: t }
}
