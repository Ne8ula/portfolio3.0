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
  MAIN: { c: [-929, 1344, 1528], t: [-48, 632, 2], fov: 30, rect: [48, 110, 520, 470] },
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
