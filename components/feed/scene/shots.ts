// Redesign v4, direction 02 "Needle Drop" (direction-02.md §3, amendment 01 §A2): the shot list of the ink look.
// One composed still per state. Poses are in mm (X right, Y up, Z to the front) and do not depend on the
// viewport: the frame is 1080u tall about the lens's axis, so 21:9 and 32:9 add field only.
// No three.js here.
import { add, cross, dot, unit } from './camera'

export type V3 = [number, number, number]
export type ShotName = 'MAIN' | 'CRATE' | 'DECK' | 'T1' | 'T2' | 'T3' | 'T4' | 'T5' | 'ASK' | 'PLATE' | 'PLATE-P'
/** Block points: x0, y0, x1, y1. */
export type Zone = [number, number, number, number]

export type Shot = {
  /** camera */
  c: V3
  /** target: the point at the frame's centre */
  t: V3
  /** vertical field of view over the 1080u frame, degrees */
  fov: number
  /** which way is up on screen (default +Y); the overhead shots look straight down with -X up */
  up?: V3
  /** §A2: the shot's text zone in block points: real ground the lettering stands on (wall flank, floor, slab top) */
  zone: Zone
  /** the same zone under its old name (the stage's lettering reads it) */
  rect: Zone
}

/** The block: 1776u x 1080u centred in the viewport; block points are (x from its left, y from its top). */
export const BLOCK = { w: 1776, h: 1080 }
/** P: the platter's centre on the record's top; R: the record's radius. */
export const P: V3 = [-40, 649, 30]

const DOWN: V3 = [-1, 0, 0]
const shot = (c: V3, t: V3, fov: number, zone: Zone, up?: V3): Shot => ({ c, t, fov, up, zone, rect: zone })

/**
 * §A2 MAIN: Z1, the glass flank, and Z2, the floor. Z2 starts at y 940, not 900 (§A2 allows it: the deck share
 * wins). The two cannot both hold at a deck share of 30%: from the sleeve tops to the foot's contact shadow the
 * desk is 565u tall on screen, and Z1's foot (430) to Z2's top (940) is 510u. MAIN is posed for Z2, the zone that
 * has a stated floor; the sleeve tops then stand in Z1 from y 372 (block x 185..592). See MAIN below.
 */
export const ZONES: Record<'z1' | 'z2', Zone> = { z1: [48, 96, 600, 430], z2: [48, 940, 1320, 1080] }
/**
 * Round 5: header b's name block (the name, its characters over it, the role line under it) as the stage sets it at
 * 1920 x 1080, block points. The awning's pose keeps clear of it by 16u (`NAME_CLEAR`); the stage's own rects
 * (`setKeepOut`) take its place when it is mounted.
 */
export const NAME_BLOCK: Zone = [48, 84, 376, 311]
export const NAME_CLEAR = 16

/**
 * Direction 03 §3: each shot's text zone, u from the viewport's left edge (L+) and from its top: pinned to the edge at
 * every width (the block points above are the round 5 stage's and move with the frame's centre). The narrow layout's
 * zone is L+48 to L+468 and starts 50u lower (its top band is two rows). The plates carry no lettering.
 */
const TEXT: Partial<Record<ShotName, Zone>> = { MAIN: [48, 150, 680, 480], CRATE: [48, 110, 860, 970], DECK: [48, 110, 640, 970], ASK: [48, 110, 640, 970], T3: [48, 110, 780, 970], PLATE: [0, 0, 0, 0], 'PLATE-P': [0, 0, 0, 0] }
export const zoneOf = (name: ShotName, narrow = false): Zone => {
  const z = TEXT[name] ?? [48, 110, 700, 930]
  return narrow && z[2] ? [48, z[1] + 50, 468, z[3] + 50] : z
}
/**
 * Direction 03 §9, §11: the stills. In a frame 1080u tall the whole desk stands within `half` u of the frame's middle,
 * `top` u under its top and `bottom` u over the 1080u line. PLATE (3840 x 560 px: 1 px is 1.929u): the desk inside
 * plate x 1380..2460, y 40..520 (1041u, 77u, 77u; 4 px kept in hand). PLATE-P (1560 x 1170 px: 1 px is 0.962u): inside
 * x 125..1435, y 140..1030 (630u, 135u, 90u; 4 px in hand).
 */
export const PLATES = { PLATE: { half: 1033, top: 85, bottom: 85 }, 'PLATE-P': { half: 626, top: 139, bottom: 94 } } as const

/**
 * §A2, solved against the rendered frame at 1920 x 1080 (boxes in block u, measured; `capture-d02-motion.cjs r3a`
 * writes them to checks.json). 贰, 肆 and 伍 reuse 壹's pose in this spike; their §3 poses looked at the blade and are void.
 */
const GROOVE = shot([-25, 675, 375], [-88, 770, -112], 34, [48, 110, 700, 930])
const OVER = shot([-42.1, 1712.8, 242.2], [-42.1, 649, 242.2], 30, [48, 110, 600, 970], DOWN)
const MAIN = shot([-825, 1358, 1670], [-85, 586, 8], 30, ZONES.z1)
export const SHOTS: Record<ShotName, Shot> = {
  // Lens 23.0 down, yaw -24.0. Deck box 693..1275 (30.3% of the frame's width, centre at 55.0% x), platter ellipse
  // 0.366. Core 676..1312, its fall ends at 600..638 on the left; ribbed panel's edge 316..394. Z2 holds from 940
  // (the contact shadow ends at 938). Not held: Z1's foot (sleeve tops from y 356 at x 173..579; the slab's back
  // corner at 579, 396), and the base line at y 540..680 (it stands at 770 left of the shelf and 478 right of the
  // teapot: at yaw -24 it cannot lie level). With Z1 held instead, the desk stands 75u lower and Z2 starts at about y 1015.
  MAIN,
  // Level and frontal, 2.6 down: the ribbed panel is the whole zone (its foot at y 1010). Crate box 941..1594
  // (653u), raised cover 464u tall, shelf from x 871. The awning rail stands in the frame's top 70u right of the panel.
  CRATE: shot([-770, 760, 1340], [-770, 699, 0], 30, [48, 110, 860, 970]),
  // Overhead, -X up. Round 3b, fix 1: disc 572u (1004..1576), P at (1290, 544), not §A2's 630 +-10u at (1290, 570).
  // The arm swings its counterweight up the frame as it goes in: over band 5 the counterweight's box stands 56 mm
  // past the plinth's edge. Plinth (to y 1038) and counterweight (from y 102 over band 5; 173.6 parked) are inside
  // y 100..1040 for the parked arm and all five bands only at 1.894u per mm, which is this disc. Round 3a's 620u held
  // the parked arm alone (band 5 stood at y 23, in the top strip). The lantern is swung clear (STEEP in
  // feed-scene.ts); the tea tray's edge shows in the frame's last 25u.
  DECK: OVER,
  // Low over the record (26 mm), looking 11 up at the wall: flank left, core right. Zone 98.2% flank; the arm
  // and the counterweight (top at y 866) stand in its foot: with them under y 930 the label leaves the frame.
  // Label 730..1368 (638u) at y 1001..1052; record 979..1135, cropped by the frame's foot by 55u.
  T1: GROOVE,
  T2: GROOVE,
  // §3's pose, 1 mm to the back: the plinth's edge stands at x 783, clear of the zone (780). P at (1505, 899).
  T3: shot([-129, 1149, 183], [-129, 649, 183], 30, [48, 110, 780, 970], DOWN),
  T4: GROOVE,
  T5: GROOVE,
  // §A2: DECK's framing
  ASK: OVER,
  // direction 03 §9, §11: the stills are MAIN's view; the scene draws them back until the desk stands in the plate's box (`PLATES`)
  PLATE: MAIN,
  'PLATE-P': MAIN,
}

/** Direction 03 §5: the rain poses (MAIN-R, CRATE-R) where the shot's own, drawn back, cannot hold §5's tests; the scene holds either to the frame and the lettering. */
export const RAIN_POSES: Partial<Record<ShotName, Shot>> = {}

/** §A2: 贰, 肆 and 伍 are not built yet and show 壹's shot. */
const STUB: Partial<Record<ShotName, ShotName>> = { T2: 'T1', T4: 'T1', T5: 'T1' }

/** The pose a shot is drawn from. */
export const shotPose = (name: ShotName): Shot => SHOTS[STUB[name] ?? name]

/**
 * Round 4b (owner direction 04 follow-up): the shot's second, wider pose, used while the roof is up. The lens keeps its
 * viewing direction: it backs off along its own axis, and slides in the frame's plane only as far as it must, until
 * every point stands `m` u or more inside a frame `w` u wide and 1080u tall, and the lens no lower than `minY` (mm).
 * Round 5: a point may ask for more room on the left (`left` u from the frame's left edge: the awning stands clear of
 * the name block there). Solved from the points (the constraints are linear in the lens's place), not by hand; the
 * shot's own pose if it holds.
 */
export function fitPose(shot: Shot, points: { p: V3; m: number; left?: number; top?: number; bottom?: number }[], w: number, minY: number): Shot {
  const fwd = unit(add(shot.t, shot.c, -1))
  const right = unit(cross(fwd, shot.up ?? [0, 1, 0]))
  const up = cross(right, fwd)
  const f = 540 / Math.tan((shot.fov * Math.PI) / 360)
  // direction 03: a point may also ask for its own room at the top and over the 1080u line (`top`, `bottom`, u; `bottom` may be negative in a taller frame)
  const q = points.map(({ p, m, left, top, bottom }) => ({ r: add(p, shot.c, -1), a: (w / 2 - m) / f, l: (w / 2 - (left ?? m)) / f, bt: (540 - (top ?? m)) / f, bb: (540 - (bottom ?? m)) / f }))
  /** the lens `back` mm behind the shot's: where it may stand in the frame's plane (the nearest place to the shot's own), or null */
  const at = (back: number): [number, number] | null => {
    let [x0, x1, y0, y1] = [-Infinity, Infinity, up[1] > 0.1 ? (minY - shot.c[1] + fwd[1] * back) / up[1] : -Infinity, Infinity]
    for (const { r, a, l, bt, bb } of q) {
      const [x, y, d] = [dot(r, right), dot(r, up), dot(r, fwd) + back]
      ;[x0, x1, y0, y1] = [Math.max(x0, x - a * d), Math.min(x1, x + l * d), Math.max(y0, y - bt * d), Math.min(y1, y + bb * d)]
    }
    return x0 <= x1 && y0 <= y1 ? [Math.min(x1, Math.max(x0, 0)), Math.min(y1, Math.max(y0, 0))] : null
  }
  if (at(0)?.every((v) => v === 0)) return shot
  // the room grows as the lens backs off: bisect for the least distance
  let [near, far] = [0, 40000]
  for (let i = 0; i < 40; i++) {
    const mid = (near + far) / 2
    if (at(mid)) far = mid
    else near = mid
  }
  const [x, y] = at(far) ?? [0, 0]
  const by = add(add(add([0, 0, 0], fwd, -far), right, x), up, y)
  return { ...shot, c: add(shot.c, by), t: add(shot.t, by) }
}

export const isShot =(name: unknown): name is ShotName => typeof name === 'string' && name in SHOTS

/**
 * How one shot gives way to the next, and for how long (amendment 01 §A3). The lens always travels in mm (C, T and up
 * on `easeOut`); `kind` names the device the change plays on top of that, one per row of §A3's table:
 * `riffle` Crate open, `flight` Choose, `drop` Needle drop, `slip` Track to track, `leaf` Ask. `back`: the same
 * device run backward with its marks halved (§A3 Back). `travel`: a change that is no row of the table (the harness
 * may ask for any), the lens alone. `pre`: the stylus's dip, inside a needle drop's time. `ms` is the row's Time:
 * the scene is `busy` that long, and the display line has landed when it ends; marks may outlive it by 700 ms.
 * One table for the scene's clock and the stage's stand-in for it.
 */
export type Device = 'riffle' | 'flight' | 'drop' | 'slip' | 'leaf' | 'travel'
export type Cut = { kind: Device; back: boolean; ms: number; pre: number }
/** §A3's two rows that are not a change of shot, by the same names: Arrive (`arrive()`) and Arm cursor (`setBand`). */
export const DEVICES = { arrive: 'light', arm: 'sweep' } as const
const rank = (s: ShotName) => (s === 'MAIN' || s === 'PLATE' || s === 'PLATE-P' ? 0 : s === 'CRATE' ? 1 : s === 'DECK' ? 2 : s === 'ASK' ? 4 : 3)
export function cutFor(from: ShotName, to: ShotName): Cut {
  const [a, b] = [rank(from), rank(to)]
  const cut = (kind: Device, ms: number, back = false, pre = 0): Cut => ({ kind, back, ms, pre })
  if (a === 1 && b === 2) return cut('flight', 700) // Choose
  if (b === 4) return cut('leaf', 600) // Ask
  if (a === 4) return cut('leaf', 400, true) // Back: ASK to the shot it left
  if (b === 3) return a === 3 ? cut('slip', 400) : cut('drop', 400, false, a === 2 ? 100 : 0) // track to track; Needle drop
  if (b === 2) return a === 3 ? cut('drop', 300, true) : cut('travel', 400) // Back: track to DECK
  if (b === 1) return a === 0 ? cut('riffle', 400) : a === 2 ? cut('flight', 500, true) : cut('travel', 500) // Crate open; Back: DECK to CRATE
  return a === 1 ? cut('riffle', 300, true) : cut('travel', 300) // Back: CRATE to MAIN
}
