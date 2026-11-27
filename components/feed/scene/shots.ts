// Redesign v4, direction 02 "Needle Drop" (direction-02.md §3, amendment 01 §A2): the shot list of the ink look.
// One composed still per state. Poses are in mm (X right, Y up, Z to the front) and do not depend on the
// viewport: the frame is 1080u tall about the lens's axis, so 21:9 and 32:9 add field only.
// No three.js here.
import { add, cross, dot, unit } from './camera'

export type V3 = [number, number, number]
export type ShotName = 'MAIN' | 'CRATE' | 'DECK' | 'T1' | 'T2' | 'T3' | 'T4' | 'T5' | 'ASK' | 'PLATE' | 'PLATE-P' | 'SLEEVE' | 'TEA' | 'CONTACT'
/** Block points: x0, y0, x1, y1. */
export type Zone = [number, number, number, number]

export type Shot = {
  /** camera */
  c: V3
  /** target: the point at the frame's centre */
  t: V3
  /** vertical field of view over the 1080u frame, degrees */
  fov: number
  /** which way is up on screen (default +Y); the overhead track shot uses -X */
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
const TEXT: Partial<Record<ShotName, Zone>> = { MAIN: [48, 150, 680, 480], CRATE: [48, 110, 860, 970], DECK: [48, 110, 640, 970], ASK: [48, 110, 640, 970], T3: [48, 110, 780, 970], SLEEVE: [40, 164, 912, 1036], TEA: [44, 162, 932, 1050], CONTACT: [48, 110, 1100, 970], PLATE: [0, 0, 0, 0], 'PLATE-P': [0, 0, 0, 0] }
export const zoneOf = (name: ShotName, narrow = false): Zone => {
  const z = TEXT[name] ?? [48, 110, 700, 930]
  return narrow && z[2] ? [48, z[1] + 50, 468, z[3] + 50] : z
}
/** D03a F: whole-desk rectangles in native CSS pixels; the fit holds 3px inside them. */
export const PLATES = { PLATE: { x: [1809, 2569], y: [60, 520] }, 'PLATE-P': { x: [125, 1435], y: [140, 1030] } } as const

// D03d: groove-side seed; the track poses no longer alias this one.
const GROOVE = shot([-311.9, 781.3, 342.8], [-212.76, 675.28, 69.09], 34, [48, 110, 700, 930])
// Amendment 01 E: 61.5° down, yaw +7° (the lens stands right of square and looks left), so both supports and their shadow
// show and the wall's foot rises to the left: at V16 it stands under the band left of L+690 and over every lettering
// rect, so the lettering's ground is the floor alone. FOV 20: the pot's box binds the fit on the right, and a longer lens
// lets the slab reach 93% of E's zone (disc 458u). Yaw is held by E-1 (disc ÷ slab box 0.40, disc 440u), pitch by E's 62°.
// The V16 fit is reused in mm at V21 and V32.
// direction 04 §3: the player from above as before, the lens moved along the table so gourd and tea stand whole beside it
const OVER = shot([373, 1519, 612], [300, 420, 20], 20, [48, 110, 640, 970])
// direction 04 §3: MAIN keeps its angles and is re-placed to hold the whole table (the fit in feed-scene.ts sets its distance)
const MAIN = shot([-298.3, 1240.8, 1451.9], [80, 590, 40], 30, ZONES.z1)
export const SHOTS: Record<ShotName, Shot> = {
  // Direction 03 seeds are fitted against whole objects and lettering at a fixed 1920u width in feed-scene.ts.
  // d03-scene-r1: deck share 24.74% (30–33% target FAIL); the name zone is clear.
  MAIN,
  // D03b: low three-quarter, the sleeve foreground and the whole tea side behind it.
  CRATE: shot([-900, 930, 640], [-360, 760, 0], 30, [48, 110, 860, 970]),
  // D03a E: a high three-quarter of the whole table; conditional crate visibility is fitted without moving this pose.
  DECK: OVER,
  // D03d: whole headshell and label above the foot; the record surface dominates the right field.
  T1: GROOVE,
  T2: shot([-380, 730, 630], [-240, 730, -40], 34, [48, 110, 700, 930]),
  // Overhead keeps the label whole above the foot band while the record runs out of frame.
  T3: shot([-84, 1149, 183], [-84, 649, 183], 30, [48, 110, 780, 970], DOWN),
  T4: shot([-400, 710, 800], [-200, 800, 0], 34, [48, 110, 700, 930]),
  T5: shot([1375, 950, 720], [785, 680, 140], 34, [48, 110, 700, 930]),
  // direction 04 §8: its own low pose at the gourd; feed-scene.ts sets it from the gourd's mouth (this seed is never drawn)
  ASK: shot([243, 890, 1670], [243, 974, 70], 30, [48, 110, 640, 970]),
  // D03a F: square to the wall; PLATE's fit also holds the panel under the name's full 380px height.
  // run 2: direction 04's screen stands at MAIN's yaw (15 degrees to the table): the plates turn with it (same height
  // and distance), so the floor line is level in them as it is in MAIN.
  PLATE: shot([-166.2, 899, 958.6], [80, 590, 40], 30, [0, 0, 0, 0]),
  'PLATE-P': shot([-156.4, 997, 922.4], [80, 590, 40], 30, [0, 0, 0, 0]),
  // direction 04 amendments 03 and 04: each is solved from MAIN's own pose in feed-scene.ts (`viewPose`; these seeds are never drawn)
  SLEEVE: MAIN,
  TEA: MAIN,
  CONTACT: MAIN,
}

/**
 * Direction 04 §8: the ASK pose, solved from the gourd's mouth (mm). Lower and nearer than MAIN, `pitch` degrees upward,
 * at MAIN's own yaw (the screen stands square to it, so the floor line stays level and the lantern hangs beside its post,
 * not before it). The mouth stands at 60% of the frame's width (`w`, u; the offset stops growing at 2,400u) and 72% of
 * its height; the figure (`figureH` mm over the mouth) ends `top` u under the frame's top: 225, not 150, so the player
 * (nearer the lens at this yaw) stands whole over the frame's foot.
 */
/** R41 (r41-design.md section 3.2, ASK-R): `rainTop`: while the awning stands ASK draws back along the same yaw, pitch and x until the figure ends 316u under the frame's top (300 seeded: at 1366 by 768 the roof's left end then still touched the bar's second row): the roof lies whole between the bar and the figure's ears. */
export const ASK_VIEW = { yaw: 15, pitch: 3, x: 0.6, y: 0.72, top: 225, rainTop: 316 }
export function askPose(seed: Shot, mouth: V3, figureH: number, w: number, top: number = ASK_VIEW.top): Shot {
  const [yaw, pitch] = [(ASK_VIEW.yaw * Math.PI) / 180, (ASK_VIEW.pitch * Math.PI) / 180]
  const fwd: V3 = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)]
  const right = unit(cross(fwd, [0, 1, 0]))
  const up = cross(right, fwd)
  // u a mm at the mouth's depth, and that depth
  const scale = (ASK_VIEW.y * BLOCK.h - top) / figureH
  const dist = 540 / Math.tan((seed.fov * Math.PI) / 360) / scale
  const c = add(add(add(mouth, fwd, -dist), right, -((ASK_VIEW.x - 0.5) * Math.min(w, 2400)) / scale), up, ((ASK_VIEW.y - 0.5) * BLOCK.h) / scale)
  return { ...seed, c, t: add(c, fwd, dist) }
}

/**
 * Direction 04 amendment 01 §6: the CRATE pose. The lens stands on the crate's own axis (yaw 0), `pitch` degrees down;
 * the sleeves stand at the same lean (vinyl.ts), so the covers are parallel to the lens plane and the front one is a true
 * square of `cover` u. `centre` is that cover's middle as it stands (mm), `side` its side: it stands at `x` of the
 * frame's width (`w`, u) and `y` of its 1080u.
 */
/**
 * `truck` (run 22, amendment 09's bleed law): the lens stands 72u left of the crate's axis (80 allowed), so the frame's right side cuts no sliver: at V16 the lantern stood 13%
 * in frame and is out; at V21 the gourd stood 18% in frame and is out. The lantern hangs farther off than the cover and goes 0.77 as far on the frame, which is why 56u was
 * not enough. No dolly: the cover keeps its 440u. It comes in between 1,500u and 1,920u of width.
 */
export const CRATE_VIEW = { pitch: 6, x: 0.5, y: 0.6, cover: 440, truck: 72 }
const ramp = (w: number, from: number, to: number) => Math.min(1, Math.max(0, (w - from) / (to - from)))
export function cratePose(seed: Shot, centre: V3, side: number, w: number): Shot {
  const pitch = (CRATE_VIEW.pitch * Math.PI) / 180
  const fwd: V3 = [0, -Math.sin(pitch), -Math.cos(pitch)]
  const up: V3 = [0, Math.cos(pitch), -Math.sin(pitch)]
  const scale = CRATE_VIEW.cover / side
  const dist = 540 / Math.tan((seed.fov * Math.PI) / 360) / scale
  const c = add(add(add(centre, fwd, -dist), [1, 0, 0], -((CRATE_VIEW.x - 0.5) * w + CRATE_VIEW.truck * ramp(w, 1500, 1920)) / scale), up, ((CRATE_VIEW.y - 0.5) * BLOCK.h) / scale)
  return { ...seed, c, t: add(c, fwd, dist) }
}

/** Direction 03 §5: the rain poses (MAIN-R, CRATE-R) where the shot's own, drawn back, cannot hold §5's tests; the scene holds either to the frame and the lettering. */
export const RAIN_POSES: Partial<Record<ShotName, Shot>> = {}

/** The pose a shot is drawn from; every track has its own pose. */
export const shotPose = (name: ShotName): Shot => SHOTS[name]

/**
 * Round 4b (owner direction 04 follow-up): the shot's second, wider pose, used while the roof is up. The lens keeps its
 * viewing direction: it backs off along its own axis, and slides in the frame's plane only as far as it must, until
 * every point stands `m` u or more inside a frame `w` u wide and 1080u tall, and the lens no lower than `minY` (mm).
 * Round 5: a point may ask for more room on the left (`left` u from the frame's left edge: the awning stands clear of
 * the name block there). Solved from the points (the constraints are linear in the lens's place), not by hand; the
 * shot's own pose if it holds.
 */
/**
 * Direction 04 amendment 04 §2: the contact pose, solved from the slot (its middle and outward normal, mm): the lens stands
 * on the slot's normal, `pitch` degrees down, at the distance where the gourd (`tall` mm) stands `gourd` u tall; the slot's
 * middle at `x` of the frame's width (`w`, u; the offset stops growing at 2,400u) and `y` of its 1080u. No lens change.
 */
// (run 22, `truck`: at V32 the crate stood 1% in frame, 87u of it at the left side: from 2,560u to 3,840u of width the lens trucks until the scene stands 90u to the left and
// the crate is out. 90 is over the bleed law's 80u by its own Fallback ("the subject's own truck gives way by 40u more"). Nothing changes at V16 or V21)
export const CONTACT_VIEW = { pitch: 8, x: 0.77, y: 0.66, gourd: 600, truck: -90 }
export function contactPose(seed: Shot, at: V3, n: V3, tall: number, w: number): Shot {
  const pitch = (CONTACT_VIEW.pitch * Math.PI) / 180
  const fwd: V3 = [-n[0] * Math.cos(pitch), -Math.sin(pitch), -n[2] * Math.cos(pitch)]
  const right = unit(cross(fwd, [0, 1, 0]))
  const up = cross(right, fwd)
  const scale = CONTACT_VIEW.gourd / tall
  const dist = 540 / Math.tan((seed.fov * Math.PI) / 360) / scale
  const c = add(add(add(at, fwd, -dist), right, -((CONTACT_VIEW.x - 0.5) * Math.min(w, 2400) + CONTACT_VIEW.truck * ramp(w, 2560, 3840)) / scale), up, ((CONTACT_VIEW.y - 0.5) * BLOCK.h) / scale)
  return { ...seed, c, t: add(c, fwd, dist), zone: zoneOf('CONTACT'), rect: zoneOf('CONTACT') }
}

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
const rank = (s: ShotName) => (s === 'MAIN' || s === 'PLATE' || s === 'PLATE-P' || s === 'TEA' || s === 'CONTACT' ? 0 : s === 'CRATE' ? 1 : s === 'DECK' || s === 'SLEEVE' ? 2 : s === 'ASK' ? 4 : 3)
/** Direction 04 amendment 03 §1, §2: the new views' own times, ms: the sleeve's one camera move, its whole opening (the insert home), its return; the tea's rise over the cup, its whole opening, its return. */
// (amendment 06 §1: the tea view's crane, 0 to 900; the cup's lift, 700 to 1,400, where `busy` falls; the way back, 800: the cup home in 500, the lens from 150)
export const VIEW_MS = { sleeve: 900, sleeveOpen: 2020, sleeveBack: 700, sleeveChange: 2600, teaCrane: 1500, teaLift: 700, teaLiftAt: 1300, teaOpen: 2300, teaBack: 800, teaHome: 500, teaLens: 150 }
/**
 * Direction 04 amendment 06 §1: the tea view's resting lens, on top of the tea set looking down: `pitch` degrees below
 * level (71: the Fallback, one step of 4 from 75, where the gourd was a round over its own foot and the kettle a disc
 * with a spout; never under 62), square to the table (its long edge level on the frame, the
 * wall's side up), MAIN's field of view; so high that the kettle's body is `kettle` u across (the most that holds, no less than the least); the table's right end
 * `end` u or more inside the frame's right edge; what it holds stands between `top` (the bar and 20u) and `foot` u.
 */
// (amendment 07 §2: pitch 64 (71 before: the lantern was a ring and the gourd two blobs), the kettle's body 200u or more, the table's end 80 to 160u inside the right edge)
export const TEA_POSE = { pitch: 64, kettle: [200, 240] as [number, number], end: 120, top: 176, foot: 1040 }
export function cutFor(from: ShotName, to: ShotName): Cut {
  const [a, b] = [rank(from), rank(to)]
  const cut = (kind: Device, ms: number, back = false, pre = 0): Cut => ({ kind, back, ms, pre })
  // amendment 03 §1: one camera move to the sleeve view (the disc's flight under it from CRATE), and one back
  if (to === 'SLEEVE') return cut(a === 1 ? 'flight' : 'travel', VIEW_MS.sleeve)
  if (from === 'SLEEVE') return cut(b === 1 ? 'flight' : 'travel', VIEW_MS.sleeveBack, true)
  // amendment 03 §2: over the cup and down to the tea view; one move back
  // amendment 04 §2: one eased dolly to the gourd's slot (the lens lands at 1,000 ms; the card's own beats run to 1,700), and back in 900
  if (to === 'CONTACT') return cut('travel', 1000)
  if (from === 'CONTACT') return cut('travel', 900, true)
  if (to === 'TEA') return cut('travel', VIEW_MS.teaOpen)
  if (from === 'TEA') return cut('travel', VIEW_MS.teaBack, true)
  if (a === 1 && b === 2) return cut('flight', 700) // Choose
  if (b === 4) return cut('leaf', 1350) // Ask (direction 04 §8: the one camera move ends at 1,350 ms)
  if (a === 4) return cut('leaf', 600, true) // Back: ASK to the shot it left
  if (b === 3) return a === 3 ? cut('slip', 400) : cut('drop', 400, false, a === 2 ? 100 : 0) // track to track; Needle drop
  if (b === 2) return a === 3 ? cut('drop', 300, true) : cut('travel', 400) // Back: track to DECK
  if (b === 1) return a === 0 ? cut('riffle', 400) : a === 2 ? cut('flight', 500, true) : cut('travel', 500) // Crate open; Back: DECK to CRATE
  return a === 1 ? cut('riffle', 300, true) : cut('travel', 300) // Back: CRATE to MAIN
}
