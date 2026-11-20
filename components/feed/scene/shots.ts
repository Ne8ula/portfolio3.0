// Redesign v4, direction 02 "Needle Drop" (direction-02.md §3): the shot list of the ink look.
// One composed still per state. Poses are in mm (X right, Y up, Z to the front) and do not depend on the
// viewport: the frame is 1080u tall about the lens's axis, so 21:9 and 32:9 add field only.
// No three.js here.

export type V3 = [number, number, number]
export type ShotName = 'MAIN' | 'CRATE' | 'DECK' | 'T1' | 'T2' | 'T3' | 'T4' | 'T5' | 'ASK'

export type Shot = {
  /** camera */
  c: V3
  /** target: the point at the frame's centre */
  t: V3
  /** vertical field of view over the 1080u frame, degrees */
  fov: number
  /** which way is up on screen (default +Y); the overhead shots look straight down with -X up */
  up?: V3
  /** the text rect in block points (x0, y0, x1, y1): the stage's lettering stands here */
  rect: [number, number, number, number]
  /** §4 wash: how far the rect is let out on its right and bottom (the scene's sides), u; `WASH_OUT` on both unless given */
  out?: [number, number]
}

/** The block: 1776u x 1080u centred in the viewport; block points are (x from its left, y from its top). */
export const BLOCK = { w: 1776, h: 1080 }
/** P: the platter's centre on the record's top; R: the record's radius. */
export const P: V3 = [-40, 649, 30]

const DOWN: V3 = [-1, 0, 0]

/**
 * §3 as written (computed by hand there, never rendered). A pose that differs from §3 carries a note with the
 * measured reason; the allowance is 80 mm on C or T.
 */
export const SHOTS: Record<ShotName, Shot> = {
  // the wash is not let out below the rect: the crate's sleeve tops stand 26u under it, and the 32u let-out tore them
  MAIN: { c: [-929, 1344, 1528], t: [-48, 632, 2], fov: 30, rect: [48, 110, 520, 470], out: [32, 0] },
  CRATE: { c: [-796, 985, 1303], t: [-796, 660, 0], fov: 30, rect: [48, 110, 860, 970] },
  DECK: { c: [-40, 1450, 206], t: [-40, 649, 206], fov: 30, up: DOWN, rect: [48, 110, 600, 970] },
  // T moved 59 mm from §3's (-40, 655, 170): as written the label's box ran 1305..2145u, 297u past the frame's right
  // edge (1848u). Here it is whole, 1002..1711u (709u wide, from 56.4% x); C is §3's.
  T1: { c: [230, 700, 60], t: [-62, 655, 115], fov: 40, rect: [48, 110, 700, 930] },
  T2: { c: [40, 668, 300], t: [-150, 800, -248], fov: 40, rect: [980, 150, 1728, 800] },
  T3: { c: [-129, 1149, 182], t: [-129, 649, 182], fov: 30, up: DOWN, rect: [48, 110, 780, 970] },
  T4: { c: [-300, 690, 360], t: [110, 790, 30], fov: 40, rect: [48, 110, 700, 930] },
  T5: { c: [640, 700, 330], t: [150, 650, 120], fov: 40, rect: [48, 110, 700, 930] },
  ASK: { c: [-40, 1348, 173], t: [-40, 649, 173], fov: 30, up: DOWN, rect: [48, 110, 560, 970] },
}

/** §9, motion spike: 贰, 肆 and 伍 are not built yet and show 壹's shot. Their own poses stay in `SHOTS`. */
const STUB: Partial<Record<ShotName, ShotName>> = { T2: 'T1', T4: 'T1', T5: 'T1' }

/** The pose a shot is drawn from. */
export const shotPose = (name: ShotName): Shot => SHOTS[STUB[name] ?? name]

export const isShot = (name: unknown): name is ShotName => typeof name === 'string' && name in SHOTS

/** §4 wash: the field-token shape under the lettering is the text rect let out this far, u. */
export const WASH_OUT = 32

/**
 * §4: how one shot gives way to the next, and for how long (the Time cells). An iris opens the next shot from a
 * scene point, or closes the old one onto it (the way back); CRATE to DECK is the whip behind the flying disc.
 * `pre`: the stylus's dip before a needle drop. One table for the scene's clock and the stage's stand-in for it.
 */
export type Cut = {
  kind: 'iris' | 'whip'
  ms: number
  closing: boolean
  from: 'crate' | 'stylus' | 'platter'
  pre: number
  /**
   * Which frame the circle's centre is found in. As a rule an opening grows from where the point stands in the frame
   * that leaves and a closing ends where it stands in the frame that comes (the same place, so the way back reverses
   * the way in). `far` takes the other frame: the crate is seen in CRATE, not in MAIN, and the disc in DECK, not in CRATE.
   */
  far?: boolean
}
const rank = (s: ShotName) => (s === 'MAIN' ? 0 : s === 'CRATE' ? 1 : s === 'DECK' ? 2 : s === 'ASK' ? 4 : 3)
export function cutFor(from: ShotName, to: ShotName): Cut {
  const [a, b] = [rank(from), rank(to)]
  const iris = (ms: number, closing: boolean, point: Cut['from'], pre = 0, far = false): Cut => ({ kind: 'iris', ms, closing, from: point, pre, far })
  if (a === 1 && b === 2) return { kind: 'whip', ms: 700, closing: false, from: 'platter', pre: 0 }
  if (b === 4) return iris(600, false, 'platter') // until the jade disc of §7 flies, Ask is an iris
  if (a === 4) return iris(400, true, 'platter')
  if (b === 3) return a === 2 ? iris(400, false, 'stylus', 100) : iris(400, false, 'platter')
  if (b === 2) return a === 3 ? iris(300, true, 'stylus') : iris(400, false, 'platter')
  if (b === 1) return a === 0 ? iris(300, false, 'crate', 0, true) : iris(500, true, 'platter', 0, true)
  return iris(300, true, 'crate', 0, true)
}
