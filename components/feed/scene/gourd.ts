// Redesign v4, direction 04 §8: the 问 gourd, in the question single's place, and the figure that leaves it.
// The gourd: two bulbs (a lathe), an ink stand and stopper, a cord at the waist, 问 on the upper bulb. At rest it does
// not glow, pulse or move. The figure (amendment 09 §3) is ten brush marks of small oblong particles: laid from the mouth up,
// re-laid a stroke at a time while it is held, un-laid into the mouth. One instanced draw; its motion is its vertex stage's.
import * as THREE from 'three'

import { FIGURE_INK, figurePress, figureSeats } from './figure-ink'
import { FAM_JADE, rgb } from './inks'
import type { Ink } from './inks'
import type { FigureMark } from '../contract'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'
import { GLYPH_BODY } from './shaders'

/** Where it stands on the table (between player and tea), its height (1.25 of the kettle's), the yaw 问 faces (MAIN's lens). */
/** the body's profile, turned about its axis: radius and height, the model's own units (216 of them its height): the builder's, and R43's contour of it (feed-scene.ts) */
export const GOURD_PROFILE = [[0, 8], [30, 9], [48, 22], [56, 44], [57, 62], [52, 84], [38, 104], [24, 118], [20, 124], [27, 134], [35, 148], [36, 160], [30, 176], [17, 190], [11, 198], [11, 203]]
export const GOURD = { x: 465, z: 70, h: 230, mouth: 11.7, yawDeg: -14, glyph: 49 }
/**
 * Amendment 09 §3: the figure's height over the mouth (2.4 gourd heights = 3.38 head heights) and its beats, ms. `ready` is the
 * end of the last mark's laying (the ears, 2,150): the event is sent on the first frame after it (the stage's 2,300 is the test).
 */
export const FIGURE = { h: 2.4 * GOURD.h, ready: 2160, drain: 600, scatter: 500, cloud: 600, stopper: 250, dim: 600, halo: 300 }

const hash = (n: number) => {
  const v = Math.sin(n * 12.9898) * 43758.5453
  return v - Math.floor(v)
}
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/**
 * R42 (the owner's painting, refs/owner/d13-2-ink-stroke-panda.png, is the underlay): the figure is that painting's own ink, as particles. figure-ink.ts
 * holds a seat for every fleck, sampled offline from the painting (where it carries ink, the way the brush ran there, its size, how wet, how far it may
 * travel before it meets open ground; its generator is docs/redesign-v4/spikes/sample-r42-panda.cjs, run from the repository root); this file stands the seats over the gourd and moves them. No bitmap, no backing, no fill: only the particles.
 * The painting's foot, where its dry bristles run out at the lower left, is the gourd's mouth. Ten marks as before (contract.ts FigureMark): six dabs ride
 * one head, high at the left (two ears, two eye patches, the nose, the short mouth: unequal, solid; the face is the ground between them); `arm` is the
 * strong stroke that descends on the diagonal, `tail` the parallel dry bristles beside and below it that taper to the mouth, `back` the arch at the
 * right, `haunch` the separate stroke below; and the painting's isolated drops.
 * H: a head height as the scene has always counted it (mm): the unit of every amplitude below.
 */
const H = FIGURE.h / 3.38
const PAINT = FIGURE_INK
/**
 * R42 ambient (the brief: "compensate the rendered width around the seated figure while preserving clearance, high-left head and open body"): the lens stands aside of
 * the figure's plane, so the painting came out narrower than it is. Measured, the ten marks' middles on the frame against the painting's, least squares at matched
 * height: 0.914 as wide in dry ASK at 1366 by 768, 0.918 in rain, 0.919 at 1024 by 768 (the head 0.93, the body 0.90). So the painting stands `WIDE` as wide in
 * its own plane, from the gourd's mouth: its foot stays on the mouth and its head high at the left; its room (ROOM) is not widened, and every seat is still inside it.
 */
const WIDE = 1.09
/** a place of the painting (px, y down) as it stands over the gourd: mm from the mouth, y up */
const mmOf = (p: readonly number[]): [number, number] => [(p[0] - PAINT.mouth[0]) * PAINT.scale * WIDE, (PAINT.mouth[1] - p[1]) * PAINT.scale]
/** the head's middle (its six dabs' box in the painting: x 66 to 298, y 160 to 502); the body's (the turn's axis, the breath's centre); the face's (between the patches and the nose) */
const HC = mmOf([182, 331])
const BODY_AT = mmOf([430, 480])
const FACE_AT = mmOf([140, 400])
export const FIGURE_MARKS: readonly FigureMark[] = ['ear-far', 'ear-near', 'patch-far', 'patch-near', 'nose', 'mouth', 'back', 'arm', 'haunch', 'tail']
/** when in the rise each mark is laid, ms: the tail first, from the mouth up; then the arm, the back, the haunch; the head last (nose, mouth, patches, ears); the drops as the brush passes their height */
const LAYS: [number, number][] = [[1800, 2000], [1950, 2150], [1500, 1680], [1620, 1800], [1300, 1420], [1380, 1500], [650, 1150], [350, 800], [1000, 1300], [0, 500], [0, 2150]]
const DABS = PAINT.dabs.map((d) => mmOf(d))
const GESTURES = PAINT.gestures.map((g) => g.map((p) => mmOf(p)))
/**
 * How it moves (H; rad). At rest the silhouette holds: a fleck slides along its own stroke no farther than its room, a stroke sways `sway` at its free
 * end, the whole turns `turn` each way about its upright (the head `headTurn`). Attention is small: the head tilts `tilt` about its chin (`chin` under its
 * middle) and leans `lean` toward what it attends, its near dabs `near` as wide and its far ones `far`, turned `yaw` in depth; the shoulder (where the
 * arm lands) goes `shoulder` with it. A dry bristle's beads are `bead` of the way to the far tone, one every `beadGap` along it, and run `beadRun` a second the way the brush went.
 */
const MOVE = { sway: 0.02, turn: 0.08, headTurn: 0.04, tilt: 0.07, lean: 0.06, near: 0.9, far: 1.04, yaw: 0.16, shoulder: 0.035, chin: 0.8, bead: 0.8, beadGap: 0.45, beadRun: 0.065 }
/**
 * R42 traced flecks (briefs/r42-portrait-and-flecks.md: "make a small recognizable handful of actual existing flecks translate inside real stroke channels,
 * individually traceable at actual 1366 pixels"). The beads above are tone and many of them change together; these are flecks that go. Each is one of the
 * painting's own seats (no particle is added): the seat of `mark` nearest `at` (the painting's px). While the figure holds it leaves its seat, slides `run` mm
 * as its gesture runs from there (the way the brush went; under 0: against it), that road turned `turn` rad to lie along its own channel (measured on the frame:
 * a wet seat's own bearing is no guide), and comes back: `beat` s out and home,
 * eased at both ends, 9 to 14 px a second in between on a 1366 px frame. As it goes it takes one of two shapes (TRACE_SIZE), so it can be told by its own shape:
 * `thin` 0, a tapered chip of full ink (4 by 8 px) in a channel of open ground between dry bristles (the back's outer hairs; the paper channel in the forelimb's
 * flank; the tail's hairs): it keeps its place in the laying, for ink over ink shows nothing; `thin` 1, a fibre of thin ink (2.5 by 10 px) inside a loaded land,
 * as the painting's flying white lies there: that one is a seat no later-laid fleck lies over, and it is laid last, so it lies over what it passes and the still
 * figure is the same to the pixel. Nothing else moves for them. At uLife 0 (reduced motion) each is its seat's own fleck in its seat's place.
 * R42 fleck read (briefs/r42-fleck-read.md; the reading: the two clearing chips told apart in native closeups, "not readily within the full figure at 1366"): the two
 * go farther along their own strokes on the same beats, nothing else of them changed. The back's: 52 mm to 72 (34 px to 47 on a 1366 px frame, 18 px a second at
 * the most, was 13), down the arch's outer hairs, at its far end not 3 px from ink that stood there. The tail's: 50 mm to 60 (34 px to 40, 14 px a second at the most,
 * was 11), out to the frayed tip of its bundle and no farther: at 70 it stood alone on the ground between the bundle and the bristles that run on to the mouth.
 */
const TRACE: readonly { mark: number; at: readonly [number, number]; run: number; turn: number; beat: number; thin: 0 | 1 | 2 | 3 }[] = [
  { mark: 6, at: [629, 416], run: 72, turn: 0.13, beat: 6.6, thin: 2 },
  { mark: 7, at: [437, 385], run: -52, turn: 0.08, beat: 7.2, thin: 1 },
  { mark: 7, at: [439, 419], run: 46, turn: 0.14, beat: 6.4, thin: 0 },
  { mark: 9, at: [222, 680], run: 60, turn: 0.08, beat: 7.4, thin: 3 },
]
/**
 * a traced fleck's half width and half length as it goes, mm: the chip's, the fibre's, and the two clearing chips' (`thin` 2 and 3).
 * R42 matte ink (briefs/r42-matte-ink.md; the reading: the travelling chips "can read as round beads beside irregular bristles"): a clearing chip was the particle's own
 * lens, 5 by 8 px on a 1366 px frame: a bead. Each is a short fragment of a brush mark now, cut out of its lens in the fragment stage (CHIP_CUT, below): `thin` 2 a
 * sliver that tapers to a point at one end, aside of its middle, and is split at the other, into two unequal tines; `thin` 3 a sliver cut square at one end and torn on
 * the slant at the other, in teeth. These sizes are the lens each is cut from: the fragment itself is about CHIP of that (6 by 14 px, its split 2 px wide and 6 long;
 * and 5.5 px by 7 to 15, its teeth 3 px: on a 1366 px frame). Their roads, beats and speeds are TRACE's, unchanged; at uLife 0 (reduced motion) nothing is cut and each
 * is its seat's own fleck.
 */
const TRACE_SIZE = [[2.8, 5.5], [1.75, 7], [6.6, 14.3], [7, 16]]
/** the share of its lens a clearing chip's fragment takes, across and along: what its neighbours draw back from */
const CHIP = [0.7, 0.8]
/**
 * R42 fibre density (briefs/r42-fibre-density.md; the reading: "individual movement becomes persuasive mainly in the controlled enlargements"): a chip among hairs of its own
 * tone and width was one more hair. A chip of `thin` 2 or 3 clears its way (then a bead of 5 by 8 px on a 1366 px frame; a fragment of a mark now: TRACE_SIZE), and while it goes
 * every hair fleck beside it (half its width under `hair` mm; no land, no drop, no head) draws back along its own length from the chip, `clear` mm off it all round:
 * a thin channel of ground between the chip and its neighbours, there only while the chip is, closed again behind it. The chip itself goes by its road alone (no
 * slide of its own on top, no lift when its stroke is laid again), so the channel is about it; its road, its beat and its speed are what they were. At uLife 0
 * (reduced motion) no hair is drawn back and the chip is its seat's own fleck: the still figure is the same to the pixel.
 */
const CLEAR = { clear: 3.6, hair: 2.6 } // (R42 matte ink: 2.8 and 2.2: about a fragment three times as long as the bead was, a channel of 2 px closed at 1x)
/**
 * R42 ink pressure, final brush, fibre density (their briefs; the readings in turn: the loaded strokes "more uniformly solid than the painting's pressure-varied ink";
 * then, with two greys a fleck, "scale-like patches"; with one field of 8 px, "smooth, cloudy tonal pools"; with that field split by hairs kept along the brush,
 * "repeated, relief-like ridges"). What stands of them: the arm's and the haunch's flecks take the painting's own value where they lie, one value a place of the
 * figure's plane, looked up by every fragment there, so flecks that overlap agree however each lies or slides; it is a tone the flecks carry, nothing drawn.
 * R42 matte ink (briefs/r42-matte-ink.md: the painting's load is "near-black and matte", its variation "irregular and low contrast"). The four rules before were
 * gains set by eye. This one is measured (captures/r42/matte-ink/audit.cjs: inside the forelimb's and the haunch's loaded land only, the painting stood on the frame
 * region by region, on one axis for the painting and both themes: 0 full ink, 1 bare ground, in L* between the two). The painting at a laptop's size: median 0.016
 * and 0.07, 95th percentile 0.144 and 0.173, three px apart 0.016 and 0.027 different, the same every way. The figure before: 95th percentile 0.18 to 0.22 and 0.29
 * to 0.32, three px apart 0.023 to 0.031 and 0.052 to 0.07, and 1.7 to 2.2 times as much across the brush as along it. So the rule is the painting's own value and
 * nothing else: figure-ink's `press` is that axis, ink only, on a grid of 2 px (a frame px or so), and a fragment goes as far toward the ground as the painting does
 * at its place. `ground`: the L* of the wall beside the figure, measured on the frame (the ink's own L* is its token's: the frame prints it as it is); from the two
 * the build solves how far toward the far tone a share of the axis is (`at`: the two shares the curve is drawn through: a power of the axis, for a mix of two
 * tokens is not even in L*). `most`: of the axis, where a fleck stands on ink the painting has thin: the mass stays one mass, by night as by day. No brush
 * direction, no split, no second lookup: the way field and the fibre cells are gone from figure-ink. After: 95th percentile 0.13 to 0.14 and 0.17 to 0.18.
 */
const PRESS = { ground: { day: 82.8, night: 6.7 }, at: [0.03, 0.24], most: 0.3 }
/** CIE L* of a tone (0 to 1 a channel, as rgb() gives a token) */
const lstar = (c: readonly number[]) => { const [r, g, b] = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); const y = 0.2126 * r + 0.7152 * g + 0.0722 * b; return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y }
/**
 * R42 ink pressure ("several isolated drops also read as clean digital circles"): the largest drops as they pooled in the painting (figure-ink's `pools`, by seat: the
 * ink's long axis and its reach evenly round from it: eight ways, sixteen for two, thirty-two for the large one at the foot). A drop of eight reaches is a lens of the
 * particle's for every two of them, turned evenly about its own middle, each reaching as far as the ink does along it and across it, both ways: its eccentricity and lean.
 * R42 final brush ("near-perfect circles, unlike the painting's irregular spatter contours"): such a lens is the same both ways from its middle, so a large drop's
 * lobes and flats were lost and it stood as an ellipse. A drop of sixteen reaches or more is a lens a reach now (POOL), from behind its middle out to where the ink
 * ends that way: its outline is the ink's own, bearing by bearing (against the painting, the mean over 64 bearings: the foot drop 1.3 px off as an ellipse, 0.7 px so).
 * Its place, its tone and its stillness are a drop's as before.
 */
/** a large drop's lens: how far behind the drop's middle it starts (of the drop's least reach), and its half width over its reach (times the tangent of half the step between reaches; never over `most`) */
const POOL = { back: 0.5, wide: 3.4, most: 0.95 }
const POOLS = new Map<number, readonly number[]>(PAINT.pools.map((p) => [p[0], p]))
/** the figure's room over the mouth, mm: from `ROOM[0]` to `ROOM[1]` along x, FIGURE.h tall */
const ROOM = [-0.36 * H, 3.15 * H]
/** the figure's own vertex stage: every particle placed from its seat by three clocks (the rise, the hold, a shake); no buffer is written after the build */
// (R42 traced flecks: `traced`: per traced fleck, how far it goes along its gesture (of the gesture's own count, 0..1), its beat (s), its road's turn (rad), its kind (TRACE's `thin`);
// `clears`: per chip that clears its way: its seat (mm from the mouth), where along its gesture that is, which of `traced` it is, its gesture)
const figureVert = (traced: readonly number[][], clears: readonly number[][]) => {
  const v2 = (p: readonly number[]) => `vec2(${p[0].toFixed(2)}, ${p[1].toFixed(2)})`
  const f = (n: number) => n.toFixed(4)
  // R42 continuous ink: a place of the figure's plane (mm from the mouth) in the pressure field's texture: its scale each way, and the mouth's own place in it
  const { at: [x0, y0], cell, size: [gw, gh] } = PAINT.press
  const pressAt = [1 / (PAINT.scale * WIDE * cell * gw), -1 / (PAINT.scale * cell * gh), ((PAINT.mouth[0] - x0) / cell + 0.5) / gw, ((PAINT.mouth[1] - y0) / cell + 0.5) / gh]
  return /* glsl */ `
in vec4 aA; // its seat from the mouth (mm), when in its mark it is laid (0 first, 1 last), its mark (10: a drop)
in vec4 aB; // half its width and half its length (mm), the way it lies (rad), how wet (1 where the brush lands, 0 a hair line; under 0: a drop)
in vec4 aC; // three numbers by chance, and how far along its stroke it lies
in vec4 aD; // the share of a particle's free travel it takes (its room before open ground), the way its stroke runs where it lies (rad): a stroke sways across that; how far along its gesture it lies (mm), and how far aside of it, in bristles of 3 mm (1e5: no bead runs on it; 2e5: a traced fleck, and z is which of TR)
uniform float uAt;    // ms into the rise
uniform float uClock; // the hold's clock, s
uniform float uTurn;  // the head's turn toward what it attends, 0..1 (a spring: it may pass 1 a little)
uniform vec2 uShake;  // 1 an answer, 2 the unavailable row; how far through it
uniform float uLife;  // run 22: the particles' own clock, s (it runs through a hover; 0 under reduced motion)
uniform float uRowNow; // the attended row's place in the list: -1 the first, 1 the last
uniform vec2 uSlow;   // R41: the same two (the turn, the row) a moment behind: each particle follows the head between the two by its own chance
out vec3 vN;
out float vD;
out vec2 vUv;
out float vK;
out float vWy;
flat out int vMark;
out float vZ; // run 22: its depth, -1 the farthest to 1 the nearest
flat out vec4 vBead; // R42 held ink: its middle's place in its stroke (mm along the gesture; bristles aside of it), and what its own length and width span of each (signed: the way the brush ran)
flat out float vBeadOn; // how far toward the far tone a bead is on it (0: none runs on it)
out vec3 vPress; // R42 continuous ink: this place in the pressure field (figure-ink's press, as the texture is read), and how much of it this fleck takes: all for the arm and the haunch, none for the rest (a traced fleck on its way carries its own tone)
flat out vec2 vChip; // R42 matte ink: the fragment a clearing chip is cut to (0: none; 1: split at one end; 2: torn on the slant), and how far it has taken that shape
const vec2 CHIP = ${v2(CHIP)};
const vec4 PRESS_AT = vec4(${pressAt.map((n) => n.toFixed(7)).join(', ')});
const float H = ${H.toFixed(2)};
const vec2 HC = ${v2(HC)};
const vec2 BODY = ${v2(BODY_AT)};
const vec2 LAY[11] = vec2[11](${LAYS.map(v2).join(', ')});
const vec2 MC[6] = vec2[6](${DABS.map(v2).join(', ')});
const vec2 BZ[16] = vec2[16](${GESTURES.flat().map(v2).join(', ')});
const vec4 TR[${traced.length}] = vec4[${traced.length}](${traced.map((t) => `vec4(${t.map(f).join(', ')})`).join(', ')});
const vec2 TS[${TRACE_SIZE.length}] = vec2[${TRACE_SIZE.length}](${TRACE_SIZE.map(v2).join(', ')});
const vec4 TC[${clears.length}] = vec4[${clears.length}](${clears.map((c) => `vec4(${c.slice(0, 4).map(f).join(', ')})`).join(', ')});
const int TG[${clears.length}] = int[${clears.length}](${clears.map((c) => c[4] * 4).join(', ')});
float chance(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
vec2 bez(int k, float u) { float v = 1.0 - u; return v * v * v * BZ[k] + 3.0 * v * v * u * BZ[k + 1] + 3.0 * v * u * u * BZ[k + 2] + u * u * u * BZ[k + 3]; }
void main() {
  int m = int(aA.w + 0.5);
  vec2 p = aA.xy;
  vec2 wl = aB.xy;
  float lay = aA.z;
  float ang = aB.z;
  float s = aC.w;
  // the rise: a mark is laid from its start to its end, fast then slow; what the brush has not reached is a loose knot at its tip
  vec2 W = LAY[m];
  float tau = clamp((uAt - W.x) / (W.y - W.x), 0.0, 1.0);
  float front = m == 10 ? tau : 1.0 - (1.0 - tau) * (1.0 - tau);
  float ahead = lay - 1.15 * front;
  float loose = smoothstep(0.0, 0.1, ahead);
  float size = (1.0 - smoothstep(0.08, 0.15, ahead)) * step(W.x + 1.0, uAt);
  // run 22 (owner direction 18: "make it have depth, act like 3D"): where it lies in depth, mm toward the lens. The head is a dome (the nose foremost, the ears behind it);
  // the back lies behind the arm; the tail swings back and comes to the mouth at 0. A stroke is as thick as it is dry: a hair line stands farther off its stroke than a wet mark
  float calm = 1.0 - loose;
  // R42 fibre density (CLEAR): a hair beside a chip that clears its way draws back from it along its own length. tc: the chip's middle along this fleck (mm from its
  // own middle), far: aside of it; within reach, the fleck is what is left of it on the side its own middle is on, past the chip's end and the channel (and nothing as
  // the chip passes its middle: it grows again on the other side); held: this fleck is such a chip, and goes by its road alone
  float held = aD.w > 1.5e5 && TR[int(aD.z + 0.5)].w > 1.5 ? smoothstep(0.0, 1.5, uLife) * calm : 0.0;
  if (m > 5 && m < 10 && aD.w < 1.5e5 && wl.x < ${f(CLEAR.hair)}) for (int n = 0; n < ${clears.length}; n++) {
    vec4 tr = TR[int(TC[n].w + 0.5)];
    float gn = smoothstep(0.0, 1.5, uLife) * calm;
    float tri = 1.0 - abs(2.0 * fract(uLife / tr.y + 0.37 * TC[n].w) - 1.0);
    vec2 by = bez(TG[n], TC[n].z + tr.x * mix(tri, smoothstep(0.0, 1.0, tri), 0.5) * gn) - bez(TG[n], TC[n].z);
    vec2 rel = TC[n].xy + vec2(by.x * cos(tr.z) - by.y * sin(tr.z), by.x * sin(tr.z) + by.y * cos(tr.z)) - p;
    vec2 lie = vec2(cos(ang), sin(ang));
    float tc = dot(rel, lie);
    float far = abs(rel.x * lie.y - rel.y * lie.x);
    float side = tc > 0.0 ? -1.0 : 1.0;
    vec2 ts = TS[int(tr.w + 0.5)] * CHIP + ${f(CLEAR.clear)}; // (R42 matte ink: each chip's own fragment, and the channel about it)
    float from = max(-wl.y, side * tc + ts.y);
    float left = max(0.0, wl.y - from) * smoothstep(0.0, 2.0, abs(tc));
    float k = gn * (1.0 - smoothstep(-1.0, 0.5, far - wl.x - ts.x));
    p += lie * side * mix(0.0, wl.y - 0.5 * left, k);
    wl.y = mix(wl.y, 0.5 * left, k);
  }
  float dry = m == 10 ? 1.0 : 1.0 - max(aB.w, 0.0);
  float z = 0.0;
  if (m < 6) { vec2 hq = (p - HC) / (0.95 * H); z = 36.0 * sqrt(max(0.0, 1.0 - dot(hq, hq))) - 14.0 + (m < 2 ? -8.0 : m == 4 ? 8.0 : 0.0); }
  else if (m == 6) z = -30.0 + 10.0 * sin(3.1416 * s);
  else if (m == 7) z = 36.0 + 16.0 * s;
  else if (m == 8) z = 6.0 + 12.0 * sin(3.1416 * s);
  else if (m == 9) z = 18.0 * (1.0 - s) - 16.0 * sin(3.1416 * s);
  z = (z + (aC.z - 0.5) * (m == 10 ? 30.0 : mix(14.0, 26.0, dry)) + 4.0 * (1.0 - dry)) * calm;
  // R41 (r41-design.md 4.3): on a turn each particle follows its mark with its own lag: somewhere between the head as it is and the head a moment ago
  float uHover = mix(uTurn, uSlow.x, aC.y);
  float uRow = mix(uRowNow, uSlow.y, aC.y);
  if (m < 6) {
    // the head: six dabs on one head, drifting 1 degree over 6 s. R42 (a small acknowledgement): attending, it tilts 4 degrees about its chin and leans 0.06 H toward
    // the questions, the near dabs a little narrower, the far ones a little wider
    float k = m == 1 || m == 3 ? ${f(MOVE.near)} : m == 0 || m == 2 ? ${f(MOVE.far)} : 1.0;
    p.x = MC[m].x + (p.x - MC[m].x) * mix(1.0, k, uHover);
    float a = 0.0175 * sin(1.0472 * uClock) + ${f(MOVE.tilt)} * uHover;
    vec2 q = p - HC + vec2(0.0, ${f(MOVE.chin)} * H); // (it turns about its chin: every dab of the six goes toward the questions)
    p = HC + vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a)) - vec2(${f(MOVE.lean)} * H * uHover, ${f(MOVE.chin)} * H);
    ang += a;
    // (run 22) and it turns to the attended row in depth, and down or up to it (uRow: -1 the first, 1 the last): the nose goes farther than the ears
    float yw = ${f(MOVE.yaw)} * uHover;
    float hx = p.x - HC.x + ${f(MOVE.lean)} * H * uHover;
    p.x -= z * sin(yw);
    p.y -= 0.12 * z * uRow * uHover;
    z = z * cos(yw) + hx * sin(yw);
  } else if (m < 10) {
    float i = float(m - 6);
    // a stroke's path sways on its own period (7 to 13 s), held where it is tied (the tail at both ends): little, so the painting's silhouette holds
    float sw = ${f(MOVE.sway)} * H * sin(6.2832 * uClock / (7.0 + 2.0 * i) + 2.4 * i) * (m == 9 ? sin(3.1416 * s) : s);
    vec2 sd = vec2(-sin(aD.y), cos(aD.y));
    p += sd * sw;
    // R42: the shoulder, where the arm lands, goes a little with the head
    if (m == 7) p.x -= ${f(MOVE.shoulder)} * H * uHover * (1.0 - s) * (1.0 - s);
    // every 7.5 s one stroke (back, arm, haunch, tail) is laid again in 1,200 ms: a wave runs its length, a particle lifts 0.05 H ahead of it and settles behind, a hair's breadth from where it lay
    float ci = (uClock / 7.5 - 0.53 - i) / 4.0; // (the back first, 4 s into the hold)
    float pr = min(fract(ci) * 25.0, 1.0);
    float wv = -0.15 + 1.3 * (1.0 - (1.0 - pr) * (1.0 - pr));
    float lift = sin(3.1416 * clamp((lay - wv) / 0.15, 0.0, 1.0)) * (1.0 - held);
    // an answer: the body's strokes laid again together from the gourd up
    if (uShake.x > 0.5 && uShake.x < 1.5) lift = max(lift, sin(3.1416 * clamp((p.y / (3.0 * H) - (-0.15 + 1.3 * uShake.y)) / 0.15, 0.0, 1.0)));
    p += sd * (chance(aC.y + 0.37 * (floor(ci) + step(lay, wv + 0.075))) - 0.5) * 0.004 * H; // (R42 revision: 0.012 H, a hair's own width, closed the channels between hairs)
    p.y += 0.05 * H * lift * (0.4 + 0.6 * aC.x);
    wl.x *= 1.0 - 0.4 * lift;
  }
  // run 22 ("currently the particles are stiff, make it feel like each particle is moving"): no particle is locked to its mark. Each slides the way the brush went and back
  // on its own period (2.6 to 5.4 s). R42: along its own gesture and inside the silhouette: a wet one 0.03 H each way, a dry one up to 0.075 H, and never farther than its
  // room before open ground (aD.x, from the painting); hardly at all across its stroke, so parallel bristles stay apart. It bobs in depth on a third period. One slow
  // breath runs up the figure from the gourd (5.2 s). uLife is 0 under reduced motion: formed and still
  float ph = 6.2832 * aC.x;
  // R42 held ink ("prevent any motion of the isolated drops outside their ink footprint"): a drop is not carried by the slide, the breath or the turn (they took a
  // 4 mm drop up to 4 mm off its place): it stands for good where the still figure has it
  float lt = m == 10 ? 0.0 : uLife;
  // R42 traced flecks (TRACE): this one leaves its seat along its own gesture and comes back, turning as the gesture turns, in its chip's or its fibre's shape;
  // go: how far it is a traced fleck (0 at uLife 0: its seat's own fleck); tone: 1 full ink, -1 thin
  float go = 0.0;
  float tone = 0.0;
  vChip = vec2(0.0);
  if (aD.w > 1.5e5) {
    vec4 tr = TR[int(aD.z + 0.5)];
    go = smoothstep(0.0, 1.5, lt) * calm;
    vChip = vec2(max(0.0, tr.w - 1.0), go);
    tone = abs(tr.w - 1.0) < 0.5 ? -1.0 : 1.0;
    float tri = 1.0 - abs(2.0 * fract(lt / tr.y + 0.37 * aD.z) - 1.0); // (each starts at its own place in its beat)
    float u = s + tr.x * mix(tri, smoothstep(0.0, 1.0, tri), 0.5) * go;
    int g = (m - 6) * 4;
    vec2 tg = bez(g, u + 0.01) - bez(g, u - 0.01);
    // (its road is the gesture's from its seat on, turned to its own channel)
    vec2 by = bez(g, u) - bez(g, s);
    p += vec2(by.x * cos(tr.z) - by.y * sin(tr.z), by.x * sin(tr.z) + by.y * cos(tr.z));
    ang += (mod(atan(tg.y, tg.x) - aD.y + 3.1416, 6.2832) - 3.1416) * go;
    wl = mix(wl, TS[int(tr.w + 0.5)], go);
  }
  vec2 way = vec2(cos(ang), sin(ang));
  // (R42 revision: a wet one 0.02 H each way, a dry one up to 0.05 H; across its stroke 0.002 H and in depth 2 mm: more than that carried a hair over the channel beside it)
  p += way * sin(6.2832 * lt / (2.6 + 2.8 * aC.y) + ph) * (0.02 + 0.03 * dry) * H * calm * aD.x * (1.0 - held);
  p += vec2(-way.y, way.x) * sin(6.2832 * lt / (1.7 + 1.9 * aC.x) + 2.3 * ph) * 0.002 * H * calm * min(1.0, 2.0 * aD.x);
  z += 2.0 * sin(6.2832 * lt / (3.1 + 2.3 * aC.x) + 4.1 * ph) * calm;
  float br = sin(6.2832 * lt / 5.2 - 1.6 * p.y / H) * calm;
  p += (p - BODY) * 0.012 * br * smoothstep(0.0, 0.8 * H, p.y);
  wl.x *= 1.0 + 0.05 * max(br, 0.0); // (never thinner than it was laid: the wet land keeps its cover; R42 revision: nor 7% wider at rest, which filled the channels)
  // and at rest the whole figure turns a little about its upright (11 s), held at the gourd's mouth: near and far marks slide past each other
  float turn = (m < 6 ? ${f(MOVE.headTurn)} : ${f(MOVE.turn)}) * sin(6.2832 * lt / 11.0) * smoothstep(0.0, 1.2 * H, p.y) * calm;
  float tx = p.x - BODY.x;
  p.x += tx * (cos(turn) - 1.0) - z * sin(turn);
  z = clamp(z * cos(turn) + tx * sin(turn), -58.0, 58.0); // (the room is 60 mm deep each way: gourd.ts figure)
  if (m == 6) z = min(z, -26.0 * calm); // the back stays behind the arm throughout the turn
  // R42 held ink (the reading: "make restrained, along-stroke particle circulation more perceptible at native size"): a bristle's flecks fill their own run of ink, so
  // they have no room to slide and nothing was seen to travel. Beads of thinner ink (most of the way to the far tone, as a far mark is washed) now run down the
  // bristles, the way the brush went: one every 0.45 H of a bristle, 0.065 H a second (5 to 8 px a second on a 1366 px frame, measured), each bristle on its own
  // count and a little faster or slower than the next. A bead is tone only, drawn inside the flecks' own lenses at a place counted in the stroke (along the gesture
  // and aside of it: aD.zw; the fragment stage), so flecks that overlap agree on it and it passes from one fleck of a hair to the next. No seat moves for it: the
  // silhouette and the channels stand. The loaded lands, the head and the drops carry none, and at uLife 0 (reduced motion) there is none
  float sgn = cos(aB.z - aD.y) < 0.0 ? -2.0 : 2.0;
  vBead = vec4(aD.zw, sgn * aB.y, sgn * aB.x / 3.0);
  vBeadOn = aD.w > 9e4 ? 0.0 : ${f(MOVE.bead)} * smoothstep(0.0, 1.5, uLife) * calm;
  if (uShake.x > 1.5) {
    // the unavailable row: the strokes break into spatter and are laid again, the head last
    float o = sin(3.1416 * clamp(uShake.y * 1.3 - (m < 6 ? 0.3 : 0.0), 0.0, 1.0));
    p += vec2(cos(6.2832 * aC.x), sin(6.2832 * aC.x)) * 0.45 * H * o * (0.3 + 0.7 * aC.z);
    wl.y = mix(wl.y, wl.x, o);
  }
  if (loose > 0.0) {
    vec2 tip = m < 6 ? MC[m] : m < 10 ? bez((m - 6) * 4, m == 9 ? 1.0 - front : front) : p;
    p = mix(p, tip + (aC.xy - 0.5) * 0.1 * H, loose);
  }
  // a mark nearer the lens is larger (over what the lens itself gives) and brighter (the fragment stage: vZ)
  vZ = z / 58.0;
  wl *= 1.0 + (vZ > 0.0 ? 0.08 : 0.06) * vZ; // (R42 revision: 0.3 and 0.12: the arm, the nearest mark, stood a quarter wider than the painting's and its channels were filled)
  vZ = mix(vZ, tone, go); // (a traced fleck's tone is the fragment stage's own tone by depth: the nearest for a chip, the farthest for a fibre; its place in depth stands)
  vec2 ax = vec2(cos(ang), sin(ang));
  vec4 at = vec4(p + (ax * position.x * wl.y + vec2(-ax.y, ax.x) * position.y * wl.x) * 2.0 * size, z + 0.4 * aC.y, 1.0);
  vPress = vec3(at.xy * PRESS_AT.xy + PRESS_AT.zw, m == 7 || m == 8 ? 1.0 - go : 0.0);
  // (R41 item 3: the unseen solids are gone: nothing hides a particle but another thing of the room)
  vMark = m;
  vWy = (modelMatrix * at).y;
  vN = normalMatrix * vec3(0.0, 0.0, 1.0);
  vUv = position.xy + 0.5;
  vK = mix(aB.w, 1.0, go * step(0.0, tone)); // (a chip is wet ink)
  vec4 mv = modelViewMatrix * at;
  vD = -mv.z;
  gl_Position = projectionMatrix * mv;
}`
}

/**
 * The particle program's fragment (a bristle's mark, tapered at both ends; its tone by depth). Named in run 25 with not one character changed, so that the
 * tile's dabs (dabs.ts, amendment 12 section 1) are drawn by the figure's own fragment text: one particle fragment in the scene, two vertex stages.
 */
export const MARK_HEAD = 'in float vZ; uniform vec3 uHair; uniform vec3 uCore; uniform vec3 uSpat; uniform vec3 uNear; uniform vec3 uFar;'
export const MARK_BODY = `
    vec2 fq = abs(vUv - 0.5) * 2.0;
    if (fq.y > 1.0 - fq.x * fq.x * fq.x) discard;
    col = vK < 0.0 ? uSpat : mix(uHair, uCore, vK);
    // run 22, tone by depth: a mark nearer the lens is brighter, a farther one sinks toward the ground
    col = mix(col, vZ < 0.0 ? uFar : uNear, (vZ < 0.0 ? 0.4 : 0.45) * abs(vZ));
    mirKeep = true;`

/** R43: the figure's seats as laid (`lay`, below): the painting's own numbers, no token of a theme in them. Laid once; the other theme's kit (tone.ts) and a scene built anew read these. */
let figureLaid: unknown = null

export function buildGourd(kit: Kit) {
  const pal = kit.look!.pal
  const { INK } = kit.ink
  const object = 'gourd'
  const { x, z, h } = GOURD
  /** the profile below is drawn 216 high */
  const K = h / 216
  const group = new THREE.Group()
  group.position.set(x, TOP_Y, z)
  group.scale.setScalar(K)
  kit.scene.add(group)
  const parent = group
  const ids: [number, number] = [kit.peekId(), 0]
  kit.brush.tag = { name: 'gourd', group: 2, line: false, protect: true }
  // the stand
  // (run 22, owner direction 18, answer 1C: stand, body and stopper are in no shadow map: from a lantern 455 mm up and 146 mm aside the map threw the upper bulb's shadow 140 mm
  // down the table. Its shade is light.ts lit's: short, round its foot. Set on the mesh, not by the cast option, which would drop the brush tag)
  // (the stand and the cord stood in the bulbs' shadow, which was the map's. Ink in shadow, as light.ts lit prints it: by night 0.37 of the way from bed to ink (its wrap 0.3,
  // the 0.1 of the lantern's level), by day 0.2475 of the way from ink to topShade. They print that flat now, so nothing of the gourd itself changes: without it they took the
  // light: warm brown by night, 1.69:1 over what they were; 1.2:1 darker by day)
  const shaded = (a: string, b: string, k: number) => rgb(a).map((v, i) => v + (rgb(b)[i] - v) * k) as unknown as Ink['col']
  const SHADED: Ink = { fam: 5, weight: 0, col: kit.look?.theme === 'dark' ? shaded(pal.bed, pal.ink, 0.37) : shaded(pal.ink, pal.topShade, 0.2475) }
  kit.mesh(new THREE.CylinderGeometry(36, 40, 8, 48), SHADED, [0, 4, 0], { parent, object }).castShadow = false
  // the body: `top` by night, `sheet` by day
  // (direction 04 amendment 03 §4: the gourd is carved of the disc's jade: family 7, lit as stone by light.ts `stone`)
  const BODY: Ink = { fam: FAM_JADE, weight: 0, col: rgb(pal.jade) }
  const profile = GOURD_PROFILE
  // amendment 04 §2 (a): no chord off the curve at the contact pose: the profile is a spline through its sixteen points, 96 of it, turned in 128
  const curve = new THREE.SplineCurve(profile.slice(1).map(([r, y]) => new THREE.Vector2(r, y)))
  const outline = [new THREE.Vector2(0, 8), ...curve.getPoints(95)]
  /** the body's radius at a height of the profile */
  const radiusAt = (y: number) => { let best = outline[1]; for (const q of outline) if (Math.abs(q.y - y) < Math.abs(best.y - y)) best = q; return best.x }
  const body = kit.mesh(new THREE.LatheGeometry(outline, 128), BODY, [0, 0, 0], { parent, object, side: THREE.DoubleSide })
  body.castShadow = false
  // the cord at the waist: a line
  const cord = kit.mesh(new THREE.TorusGeometry(21.5, 1.6, 8, 48).rotateX(Math.PI / 2), SHADED, [0, 122, 0], { parent, object, cast: false })
  // the stopper (it lifts and hangs by its cord when the gourd opens)
  const stopper = kit.mesh(new THREE.CylinderGeometry(8, 10, 13, 24), INK, [0, 209.5, 0], { parent, object })
  stopper.castShadow = false
  // 问 on the upper bulb: `letter` by night, `ink` by day; a lit face (it is lettering: its token flat)
  let tex: THREE.CanvasTexture | null = null
  if (kit.look?.han) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1024 // (amendment 04 §2 (b): half a device px a texel at the contact pose)
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = `832px ${kit.look.han}`
      ctx.fillText('问', 512, 544)
      tex = new THREE.CanvasTexture(canvas)
      tex.anisotropy = 16
      // (amendment 03 §4: 问 in `ink` on the stone, in both themes)
      const ink: Ink = { fam: 5, weight: 0, col: rgb(pal.ink) }
      const yaw = (GOURD.yawDeg * Math.PI) / 180
      const glyph = kit.mesh(new THREE.PlaneGeometry(GOURD.glyph, GOURD.glyph), ink, [37 * Math.sin(yaw), 154, 37 * Math.cos(yaw)], { parent, object, id: body.userData.id as number, cast: false })
      glyph.rotation.y = yaw
      // (run 19, reviews 28b and 28c: "a rectangular tonal boundary around the character": the print pass drew a line where each stroke met the stone, in the
      // line's token; the glyph is a mark now (its id negative, as a leaf's): its ink flat, no line round it, the stone under it lit as the stone beside it)
      glyph.material = kit.mat(ink, body.userData.id as number, THREE.FrontSide, `id = -id; mirKeep = true;${GLYPH_BODY}`, new THREE.Vector4(), 'uniform sampler2D tMap;', { tMap: { value: tex } })
    }
  }
  // -- amendment 04 §1: the card slot: a moulded collar on the lower bulb's front, the gourd's third fitting ---------
  // W: the lower bulb at its widest; the slot's middle 12 degrees round from the meridian that faces MAIN's lens, toward the lantern, 0.46 of the lower bulb's height up
  const W = 114
  // (run 2, the amendment's Fallback, taken: under 问 the 0.50 W collar with half-round ends at 0.46 read as a mouth. It is
  // 0.40 W wide and 0.38 of the bulb's height up; and past the Fallback: its corners are a card slot's (2 mm), not lips', and
  // the card stands 0.03 W proud with a 0.05 W grip, so a pale tab is seen standing out of a rectangular frame)
  const FIT = { collar: [0.4, 0.12], slot: [0.35, 0.062], card: [0.33, 0.05], corner: 2, proud: 0.03 }
  const SLOT = { yaw: ((GOURD.yawDeg - 12) * Math.PI) / 180, y: 8 + 0.38 * 114 }
  /** a strip bent to the bulb's curve, its corners rounded by `rad` mm: `wide` and `tall` mm, standing `proud` of the stone */
  const strip = (wide: number, tall: number, proud: number, ink: Ink, id: number, rad = FIT.corner) => {
    const [n, pos, idx] = [56, [] as number[], [] as number[]]
    const r0 = radiusAt(SLOT.y)
    for (let i = 0; i <= n; i++) {
      const u = (i / n - 0.5) * wide
      // the half-rounds at the two ends
      const e = Math.max(0, Math.abs(u) - (wide / 2 - rad))
      const hh = tall / 2 - rad + Math.sqrt(Math.max(0, rad * rad - e * e))
      const a = SLOT.yaw + u / r0
      for (const y of [SLOT.y - hh, SLOT.y + hh]) { const r = radiusAt(y) + proud; pos.push(r * Math.sin(a), y, r * Math.cos(a)) }
      if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    return kit.mesh(geo, ink, [0, 0, 0], { parent, object, id, cast: false, side: THREE.DoubleSide })
  }
  const collarId = kit.newId()
  strip(FIT.collar[0] * W, FIT.collar[1] * W, 0.012 * W, INK, collarId)
  strip(FIT.slot[0] * W, FIT.slot[1] * W, 0.016 * W, { fam: 5, weight: 0, col: rgb(pal.bed) }, collarId, 1)
  // at rest the card is seated: its grip edge, one jade stripe carrying the gourd's own light (the stone's family)
  const stripe = strip(FIT.card[0] * W, FIT.card[1] * W, FIT.proud * W, BODY, collarId, 1)
  ids[1] = kit.peekId() - 1
  kit.brush.tag = null

  // -- the figure (R42): the owner's painting as particles: one instanced draw, placed in its own vertex stage ---------
  const mouth: V3 = [x, TOP_Y + 203 * K, z]
  // (R43: half of a build's time went here: nothing in it is the kit's or the theme's, so it runs once: `figureLaid`)
  const lay = () => {
  const [aA, aB, aC, aD] = [[] as number[], [] as number[], [] as number[], [] as number[]]
  /** R42 traced flecks: each particle's seat, by figure-ink's own count (`seatNow`: the seat being laid) */
  const sid: number[] = []
  let seatNow = -1
  /** per mark: its particles' seats (their box and middle, mm from the mouth) */
  const span = FIGURE_MARKS.map(() => ({ n: 0, more: 0, sx: 0, sy: 0, min: [1e9, 1e9], max: [-1e9, -1e9] }))
  let seed = 1
  const rnd = () => hash(seed++ * 1.618 + 0.37)
  /** a seat: its mark, its place, when in its mark it is laid, its width and length, the way it lies, how wet, how far along its stroke; `ease`: the share of a particle's free travel it takes; `way`: the way its stroke runs there */
  // R42 revision (the first reading: the diagonal and the haunch "too chunky and uniformly chipped"): a fleck's share of its mark's depth is no longer its own chance but its
  // place's (`deep`: one slow field over the painting, 0..1). The lens stands aside of the figure, so depth is a shift across the frame: by chance, neighbouring hairs
  // were carried up to 4 mm apart and closed the channels of ground between them, and each took its own tone; by place, a hair and its neighbours go together
  const deep = (px: number, py: number) => 0.5 + 0.25 * (Math.sin(px / 23 + 1.3 * Math.sin(py / 31)) + Math.sin(py / 27 - 0.7 * Math.sin(px / 37) + 2))
  const put = (m: number, px: number, py: number, lay: number, wide: number, long: number, ang: number, wet: number, s: number, ease: number, way: number, twin = false, bead: readonly number[] = [0, 1e5]) => {
    aA.push(px, py, Math.min(1, Math.max(0, lay)), m)
    aB.push(wide / 2, long / 2, ang, wet)
    // (a drop's second lens moves as its first: the same chances)
    if (twin) aC.push(...aC.slice(-4))
    else aC.push(rnd(), rnd(), deep(px, py), s)
    aD.push(ease, way, ...bead)
    sid.push(seatNow)
    const b = span[m]
    if (!b) return
    b.n++; b.sx += px; b.sy += py
    b.min = [Math.min(b.min[0], px), Math.min(b.min[1], py)]
    b.max = [Math.max(b.max[0], px), Math.max(b.max[1], py)]
  }
  /** a body gesture (a cubic, mm from the mouth): a point of it, the place along it nearest a seat, and the way it runs there */
  const bezAt = (k: number, u: number): [number, number] => { const [P, v] = [GESTURES[k], 1 - u]; return [0, 1].map((j) => v * v * v * P[0][j] + 3 * v * v * u * P[1][j] + 3 * v * u * u * P[2][j] + u * u * u * P[3][j]) as [number, number] }
  const alongOf = (k: number, px: number, py: number) => { let [best, at] = [1e9, 0]; for (let i = 0; i <= 96; i++) { const q = bezAt(k, i / 96); const d = (q[0] - px) ** 2 + (q[1] - py) ** 2; if (d < best) { best = d; at = i / 96 } } return at }
  const wayOf = (k: number, u: number) => { const [a, b] = [bezAt(k, Math.max(0, u - 0.02)), bezAt(k, Math.min(1, u + 0.02))]; return Math.atan2(b[1] - a[1], b[0] - a[0]) }
  /**
   * R42 held ink: a gesture's length (mm) at each of its 96 steps, and a seat's place on it finer than alongOf's steps (a bead passes from one fleck of a hair to the
   * next without a jump): how far along it lies (mm) and how far aside (to the left of its way), in bristles of 3 mm.
   */
  const ARC = GESTURES.map((_, k) => { const out = [0]; for (let i = 1; i <= 96; i++) { const [a, b] = [bezAt(k, (i - 1) / 96), bezAt(k, i / 96)]; out.push(out[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])) } return out })
  const beadOf = (k: number, px: number, py: number, s: number): [number, number] => {
    let [best, u] = [1e9, s]
    for (let i = -24; i <= 24; i++) { const v = Math.min(1, Math.max(0, s + i / 2304)); const q = bezAt(k, v); const d = (q[0] - px) ** 2 + (q[1] - py) ** 2; if (d < best) { best = d; u = v } }
    const [q, a, i] = [bezAt(k, u), wayOf(k, u), Math.min(95, Math.floor(u * 96))]
    // (past either end of the gesture the count goes on along its last way)
    const along = ARC[k][i] + (ARC[k][i + 1] - ARC[k][i]) * (u * 96 - i) + (px - q[0]) * Math.cos(a) + (py - q[1]) * Math.sin(a)
    return [along, ((py - q[1]) * Math.cos(a) - (px - q[0]) * Math.sin(a)) / 3]
  }
  const seats = figureSeats()
  // a head dab is laid along its ink's own long axis, from its upper end: each seat's place along that axis
  const axis = PAINT.dabs.map((d) => (Math.sin(-d[2]) > 0 ? -d[2] + Math.PI : -d[2]))
  const onAxis = (m: number, px: number, py: number) => (px - DABS[m][0]) * Math.cos(axis[m]) + (py - DABS[m][1]) * Math.sin(axis[m])
  const reach = PAINT.dabs.map(() => [1e9, -1e9])
  for (const q of seats) if (q.mark < 6) { const t = onAxis(q.mark, ...mmOf([q.x, q.y])); reach[q.mark] = [Math.min(reach[q.mark][0], t), Math.max(reach[q.mark][1], t)] }
  for (const q of seats) {
    seatNow++
    const [px, py] = mmOf([q.x, q.y])
    // (WIDE: a fleck is widened with its place, along x only: it turns a little toward that axis, is longer by its way's own share of it, and covers WIDE as much)
    const lie = Math.hypot(WIDE * Math.cos(q.ang), Math.sin(q.ang))
    const [wide, long, ang] = [(q.wide * PAINT.scale * WIDE) / lie, q.long * PAINT.scale * lie, -Math.atan2(Math.sin(q.ang), WIDE * Math.cos(q.ang))]
    // R42 ink pressure (POOLS): a large drop as it pooled: a lens for every two of its reaches, turned evenly from its ink's long axis; each reaches as the ink does along
    // it (r 0 on, r 2 back) and across it (r 1, r 3), its middle aside of the drop's by half the difference; stood WIDE as a fleck is. One drop: its second lens and the rest move as its first
    const pool = POOLS.get(seatNow)
    if (pool) {
      const ways = pool.length - 2
      // (R42 final brush, POOL: a large drop: a lens a reach, from `back` behind the drop's middle out to the ink's end that way; stood WIDE as a fleck is)
      const back = POOL.back * Math.min(...pool.slice(2))
      for (let k = 0; k < ways && ways >= 16; k++) {
        const [th, r] = [pool[1] + (k * 2 * Math.PI) / ways, pool[2 + k]]
        const [on, half, lies] = [(r - back) / 2, Math.min(POOL.most, POOL.wide * Math.tan(Math.PI / ways)) * r, Math.hypot(WIDE * Math.cos(th), Math.sin(th))]
        const mid = mmOf([q.x + on * Math.cos(th), q.y + on * Math.sin(th)])
        put(10, mid[0], mid[1], py / FIGURE.h, (2 * half * PAINT.scale * WIDE) / lies, (r + back) * PAINT.scale * lies, -Math.atan2(Math.sin(th), WIDE * Math.cos(th)), -1, 1, 0.1, 0, k > 0)
      }
      for (let k = 0; k < ways / 2 && ways < 16; k++) {
        const [th, r] = [pool[1] + (k * 2 * Math.PI) / ways, (quarter: number) => pool[2 + ((k + (quarter * ways) / 4) % ways)]]
        const [on, off, lies] = [(r(0) - r(2)) / 2, (r(1) - r(3)) / 2, Math.hypot(WIDE * Math.cos(th), Math.sin(th))]
        const mid = mmOf([q.x + on * Math.cos(th) - off * Math.sin(th), q.y + on * Math.sin(th) + off * Math.cos(th)])
        put(10, mid[0], mid[1], py / FIGURE.h, ((r(1) + r(3)) * PAINT.scale * WIDE) / lies, (r(0) + r(2)) * PAINT.scale * lies, -Math.atan2(Math.sin(th), WIDE * Math.cos(th)), -1, 1, 0.1, 0, k > 0)
      }
      continue
    }
    // a drop: one round particle, laid as the brush passes its height; it hardly travels
    // (R42 revision: round, and its own size: two of the particle's lenses crossed at one place, as wide as the drop (figure-ink: a drop's length is its diameter). It was one lens
    // 7 px across at the most: the large drop by the mouth, 32 px, was laid as a cluster of the tail's flecks, and that cluster drifted apart)
    // (WIDE: a drop lies along x, so `long` is its width: each lens is that wide and as tall as the drop was)
    if (q.mark >= 10) { for (const turn of [0, Math.PI / 2]) put(10, px, py, py / FIGURE.h, turn ? long : long / WIDE, turn ? long / WIDE : long, turn, -1, 1, 0.1, 0, turn > 0); continue }
    // its travel along its own way stops short of open ground (figure-ink's `room`): the share of the vertex stage's amplitude it may take
    const ease = Math.min(1, Math.max(0.08, (q.room * PAINT.scale * lie) / ((0.02 + 0.03 * (1 - q.wet)) * H)))
    if (q.mark < 6) {
      const t = (onAxis(q.mark, px, py) - reach[q.mark][0]) / Math.max(1, reach[q.mark][1] - reach[q.mark][0])
      put(q.mark, px, py, t, wide, long, ang, q.wet, t, ease, ang)
    } else {
      // a body stroke is laid along its gesture; the tail from its dry end, the gourd's mouth, up
      const k = q.mark - 6
      const s = alongOf(k, px, py)
      // (R42 held ink: a bead runs on a bristle's fleck only (under 4.4 px wide in the painting: the loaded lands' flecks are 7 or more); and in the two marks that
      // have a loaded land, the arm and the haunch, only where the ink is dry: the land and its rim stay one unbroken cover)
      put(q.mark, px, py, k === 3 ? 1 - s : s, wide, long, ang, q.wet, s, ease, wayOf(k, s), false, q.wide < 4.4 && (q.wet < 0.5 || k === 0 || k === 3) ? beadOf(k, px, py, s) : undefined)
    }
  }
  /** captures: 25 cuts across each body stroke, from 2% to 98% of its gesture: the two ends of each, mm from the mouth (`HALF`: the stroke's half width where the brush lands) */
  const HALF = [24, 52, 26, 30]
  const cuts = GESTURES.map((_, k) => Array.from({ length: 25 }, (_, i) => { const s = 0.02 + 0.04 * i; const [q, a, half] = [bezAt(k, s), wayOf(k, s), HALF[k] * (1 - 0.5 * s)]; return [q[0] + Math.sin(a) * half, q[1] - Math.cos(a) * half, q[0] - Math.sin(a) * half, q[1] + Math.cos(a) * half] }))
  const N = aA.length / 4
  /** the particles laid in another order: `order[to]` is where each comes from */
  const relay = (order: number[]) => { for (const [list, n] of [[aA, 4], [aB, 4], [aC, 4], [aD, 4], [sid, 1]] as const) { const was = [...list]; order.forEach((from, to) => { for (let k = 0; k < n; k++) list[to * n + k] = was[from * n + k] }) } }
  // R41 item 3: the seats far to near (the vertex stage's own depth at rest), so that with no depth written a nearer fleck is laid over a farther one
  const depthOf = (i: number) => {
    const [px, py, m, s, dry] = [aA[i * 4], aA[i * 4 + 1], aA[i * 4 + 3], aC[i * 4 + 3], aA[i * 4 + 3] === 10 ? 1 : 1 - Math.max(aB[i * 4 + 3], 0)]
    const hq = ((px - HC[0]) / (0.95 * H)) ** 2 + ((py - HC[1]) / (0.95 * H)) ** 2
    const z = m < 6 ? 36 * Math.sqrt(Math.max(0, 1 - hq)) - 14 + (m < 2 ? -8 : m === 4 ? 8 : 0) : m === 6 ? -30 + 10 * Math.sin(Math.PI * s) : m === 7 ? 36 + 16 * s : m === 8 ? 6 + 12 * Math.sin(Math.PI * s) : m === 9 ? 18 * (1 - s) - 16 * Math.sin(Math.PI * s) : 0
    return z + (aC[i * 4 + 2] - 0.5) * (m === 10 ? 30 : 14 + 12 * dry) + 4 * (1 - dry)
  }
  relay(Array.from({ length: N }, (_, i) => i).sort((a, b) => depthOf(a) - depthOf(b)))
  // R42 traced flecks (TRACE): which seats go. Of its mark's particles, the nearest; a fibre: the nearest that no later-laid particle lies over (their reaches
  // apart, each let out a tenth and 1 mm: the breath and the lens's own scale): laying it last then changes no pixel of the still figure, and it lies over all it
  // passes. Each is marked (aD.zw) and told how far along its gesture `run` mm is from its seat; then the fibres are laid last.
  const traced = TRACE.map((t, n) => {
    const to = mmOf(t.at)
    const far = (i: number) => Math.hypot(aA[i * 4] - to[0], aA[i * 4 + 1] - to[1])
    const reach = (i: number) => 1.1 * Math.max(aB[i * 4], aB[i * 4 + 1]) + 1
    const near = Array.from({ length: N }, (_, i) => i).filter((i) => aA[i * 4 + 3] === t.mark).sort((a, b) => far(a) - far(b))
    const top = t.thin === 1 ? near.find((i) => { for (let j = i + 1; j < N; j++) if (Math.hypot(aA[j * 4] - aA[i * 4], aA[j * 4 + 1] - aA[i * 4 + 1]) < reach(i) + reach(j)) return false; return true }) : near[0]
    const i = top ?? near[0]
    const [k, s] = [t.mark - 6, aC[i * 4 + 3]]
    const arcAt = (u: number) => { const j = Math.min(95, Math.floor(u * 96)); return ARC[k][j] + (ARC[k][j + 1] - ARC[k][j]) * (u * 96 - j) }
    let u = s
    while (u > 0 && u < 1 && Math.abs(arcAt(u) - arcAt(s)) < Math.abs(t.run)) u += Math.sign(t.run) / 960
    aD[i * 4 + 2] = n
    aD[i * 4 + 3] = 2e5
    return { i, seat: sid[i], mark: t.mark, top: top !== undefined, k, s, du: u - s, turn: t.turn, beat: t.beat, phase: (0.37 * n) % 1, thin: t.thin, at: [aA[i * 4], aA[i * 4 + 1], t.mark === 6 ? Math.min(depthOf(i), -26) : depthOf(i)] }
  })
  const last = traced.filter((t) => t.thin === 1).map((t) => t.i)
  relay([...Array.from({ length: N }, (_, i) => i).filter((i) => !last.includes(i)), ...last])
  /** what the seats cover at rest, on a 2 mm grid of the figure's room (x from ROOM[0], y from the mouth up): 1 a mark's fleck, 2 a drop */
  const cell = 2
  const [gw, gh] = [Math.ceil((ROOM[1] - ROOM[0]) / cell), Math.ceil(FIGURE.h / cell)]
  const grid = new Uint8Array(gw * gh)
  for (let i = 0; i < N; i++) {
    const [px, py, hw, hl, a, bit] = [aA[i * 4], aA[i * 4 + 1], aB[i * 4], aB[i * 4 + 1], aB[i * 4 + 2], aA[i * 4 + 3] === 10 ? 2 : 1]
    for (let t = -1; t <= 1; t += 0.125) for (let c = -1; c <= 1; c += 0.25) {
      const across = c * hw * (1 - Math.abs(t) ** 3)
      const [gx, gy] = [Math.floor((px + Math.cos(a) * hl * t - Math.sin(a) * across - ROOM[0]) / cell), Math.floor((py + Math.sin(a) * hl * t + Math.cos(a) * across) / cell)]
      if (gx >= 0 && gy >= 0 && gx < gw && gy < gh) grid[gy * gw + gx] |= bit
    }
  }
  /** the face: an ellipse 1.12 by 1 H about the ground between the patches and the nose */
  const inFace = (px: number, py: number) => Math.hypot((px - FACE_AT[0]) / (0.56 * H), (py - FACE_AT[1]) / (0.5 * H)) < 1
  /** R41 (r41-design.md 4.1): how much of the face's ellipse and of the figure's hull carries no particle */
  const open = (() => {
    const pts = Array.from({ length: N }, (_, i): [number, number] => [aA[i * 4], aA[i * 4 + 1]]).filter((_, i) => aA[i * 4 + 3] !== 10).sort((p, q) => p[0] - q[0] || p[1] - q[1])
    const turn = (o: number[], p: number[], q: number[]) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0])
    const chain = (list: [number, number][]) => { const out: [number, number][] = []; for (const q of list) { while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop(); out.push(q) } return out.slice(0, -1) }
    const hull = [...chain(pts), ...chain([...pts].reverse())]
    const inHull = (q: number[]) => hull.every((p, i) => turn(p, hull[(i + 1) % hull.length], q) >= 0)
    let [face, faceOn, all, allOn] = [0, 0, 0, 0]
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      const [px, py, on] = [ROOM[0] + (gx + 0.5) * cell, (gy + 0.5) * cell, grid[gy * gw + gx] & 1]
      if (inHull([px, py])) { all++; allOn += on }
      if (inFace(px, py)) { face++; faceOn += on }
    }
    return { face: Math.round((1 - faceOn / Math.max(1, face)) * 1000) / 1000, hull: Math.round((1 - allOn / Math.max(1, all)) * 1000) / 1000 }
  })()
  // R42 (cast.ts fieldPassFrag: "seated figure blocks corresponding rays on wall"): the same seats as the figure's shade, a small mask of its room (4 mm a cell, the
  // share of each cell the flecks cover, once softened): the field's pass looks it up where a ray to the wall crossed the figure. No picture: the particles' own cover
  const [sw, sh] = [Math.ceil(gw / 2), Math.ceil(gh / 2)]
  const cover = new Float32Array(sw * sh)
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) if (grid[gy * gw + gx]) cover[(gy >> 1) * sw + (gx >> 1)] += 0.25
  const shadeData = new Uint8Array(sw * sh)
  for (let sy = 0; sy < sh; sy++) for (let sx = 0; sx < sw; sx++) {
    let sum = 0
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) sum += cover[Math.min(sh - 1, Math.max(0, sy + dy)) * sw + Math.min(sw - 1, Math.max(0, sx + dx))] * (dx && dy ? 1 : dx || dy ? 2 : 4)
    shadeData[sy * sw + sx] = Math.round(255 * Math.min(1, (1.25 * sum) / 16))
  }
  return { aA, aB, aC, aD, N, span, traced, cuts, open, shadeData, sw, sh, cell, bezAt, inFace }
  }
  const { aA, aB, aC, aD, N, span, traced, cuts, open, shadeData, sw, sh, cell, bezAt, inFace } = (figureLaid ??= lay()) as ReturnType<typeof lay>
  // R42 continuous ink (PRESS): the pressure field, read between its nodes
  const pressTex = new THREE.DataTexture(figurePress(), PAINT.press.size[0], PAINT.press.size[1], THREE.RedFormat)
  pressTex.minFilter = pressTex.magFilter = THREE.LinearFilter
  pressTex.unpackAlignment = 1
  pressTex.needsUpdate = true
  const shadeTex =new THREE.DataTexture(shadeData, sw, sh, THREE.RedFormat)
  shadeTex.minFilter = shadeTex.magFilter = THREE.LinearFilter
  shadeTex.unpackAlignment = 1
  shadeTex.needsUpdate = true
  const geo = new THREE.InstancedBufferGeometry()
  {
    const plane = new THREE.PlaneGeometry(1, 1)
    geo.setIndex(plane.index)
    geo.setAttribute('position', plane.attributes.position)
    for (const [name, list] of [['aA', aA], ['aB', aB], ['aC', aC], ['aD', aD]] as const) geo.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(list), 4))
    geo.instanceCount = N
  }
  // night: the wet cores `rain` carried 30% toward `jade`, the hair lines `jade`, spatter `jade` at 0.7 over the ground; day: every particle `ink`
  const night = kit.look?.theme === 'dark'
  const mixHex = (a: string, b: string, k: number) => new THREE.Vector3(...rgb(a).map((v, i) => v + (rgb(b)[i] - v) * k))
  const LIT: Ink = { fam: 5, weight: 0, col: rgb(night ? pal.jade : pal.ink) }
  const clocks = { uAt: { value: 0 }, uClock: { value: 0 }, uTurn: { value: 0 }, uShake: { value: new THREE.Vector2() }, uLife: { value: 0 }, uRowNow: { value: 0 }, uSlow: { value: new THREE.Vector2() } }
  const shards = kit.mesh(geo, LIT, mouth, { id: -kit.newId(), cast: false })
  // (a bristle's mark, not a brick: its two ends taper; `mirKeep`: the figure has a mirror image in the pool, unlike the other marks)
  // (R41 item 3, the owner: "Remove solid fills, backing silhouettes, opaque sprite rectangles, and any depth-writing surfaces that conceal overlapping flecks": three
  // discards stood here, each against an unseen solid: the far ear's core, the arm's core and the head's ellipsoid. They are deleted: a particle is hidden only by what
  // stands nearer the lens in the room. The far marks still sink toward the ground they stand before; the back, the farthest, most. Both eye patches keep their tone)
  // (a loaded fleck's own tone and the far tone, the figure's uCore and uFar: named, for the pressure's curve is solved between them)
  const [CORE, FAR] = [night ? mixHex(pal.rain, pal.jade, 0.3) : new THREE.Vector3(...LIT.col), night ? mixHex(pal.bed, pal.jade, 0.4) : mixHex(pal.ink, pal.top, 0.6)]
  // R42 matte ink (PRESS): how far toward the far tone a loaded fleck goes for a share `t` of the way from its own ink to the ground, in L*: found at PRESS.at's two
  // shares (by halving), and the power of the axis through both: `press[0] * pow(t, press[1])`
  const press = (() => {
    const [own, far] = [CORE.toArray(), FAR.toArray()]
    const want = (t: number) => lstar(own) + t * (PRESS.ground[night ? 'night' : 'day'] - lstar(own))
    const [k0, k1] = PRESS.at.map((t) => { let [lo, hi] = [0, 1]; for (let n = 0; n < 30; n++) { const k = (lo + hi) / 2; if (Math.abs(lstar(own.map((v, i) => v + (far[i] - v) * k)) - lstar(own)) < Math.abs(want(t) - lstar(own))) lo = k; else hi = k } return lo })
    const power = Math.log(k1 / k0) / Math.log(PRESS.at[1] / PRESS.at[0])
    return [k1 / PRESS.at[1] ** power, power]
  })()
  const figureHead = MARK_HEAD + /* glsl */ `
    flat in int vMark;
    flat in vec4 vBead;
    flat in float vBeadOn;
    flat in vec2 vChip;
    in vec3 vPress;
    uniform sampler2D tPress;
    uniform float uLife;`
  const figureBody = MARK_BODY + /* glsl */ `
    // R42 matte ink (TRACE_SIZE): a clearing chip is cut out of its lens to a fragment of a brush mark. cq: along it and across it, -1 to 1; cg: how far it has taken
    // the shape (0: its seat's own lens, whole: every cut below is nothing there). 1: flat sides, a point at one end that leaves aside of its middle, the other end cut
    // off and split by a narrow notch aside of its middle, the tine below it the shorter. 2: flat sides, one end cut square, the other torn on the slant in two teeth
    if (vChip.x > 0.5) {
      vec2 cq = (vUv - 0.5) * 2.0;
      float cg = vChip.y;
      float tip = max(-cq.x, 0.0) / 0.8; // (its point stands in from the lens's end, so the channel about it is as wide at the point as at the split)
      float teeth = abs(fract(1.6 * cq.y + 0.1) - 0.5) * 4.0 - 1.0;
      bool cut = vChip.x < 1.5
        ? abs(cq.y) > mix(1.0, 0.72, cg) || cq.x > mix(1.0, 0.6, cg) || abs(cq.y - 0.2 * tip * cg) > mix(1.0, 0.72 * (1.0 - tip * tip * sqrt(tip)), cg) || abs(cq.y - 0.05) < 0.4 * (cq.x - 1.0 + 1.05 * cg) || (cq.y < 0.05 && cq.x > mix(1.0, 0.42 - 0.2 * cq.y, cg))
        : abs(cq.y) > mix(1.0, 0.6, cg) || cq.x < -mix(1.0, 0.7, cg) || cq.x > mix(1.0, 0.3 + 0.5 * cq.y + 0.28 * teeth, cg);
      if (cut) discard;
    }
    // (R41 revision: an ear keeps most of its tone as the head turns it back: the two ears are the animal's first cue, and one of a pair went pale)
    // (R42: the back is the painting's dry arch: a little paler than the arm, not a ghost of it)
    float wash = vMark == 6 ? 0.12 : smoothstep(0.12, 0.85, -vZ) * (vMark < 2 ? 0.26 : 0.64);
    col = mix(col, uFar, wash);
    // R42 matte ink (PRESS): the painting's own ink value at this place of the figure (0 full ink, 1 bare ground), the same for every fleck over it, printed as it is
    col = mix(col, uFar, vPress.z * ${press[0].toFixed(4)} * pow(min(${PRESS.most.toFixed(3)}, ${PAINT.press.top.toFixed(3)} * texture(tPress, vPress.xy).r), ${press[1].toFixed(4)}));
    // R42 held ink: a bristle's beads. This fragment's place in its stroke (sc: mm along, bristles aside); its bristle's own chance; and the bead: thinner ink over a
    // sixth of the way to the next bead (8 px on a 1366 px frame: a bead of 2 px was not seen there, nor a wetter one, 1.5:1 against a jade hair), one flat tone
    // that ends within a pixel (a soft end read as a smudge)
    vec2 sc = vBead.xy + vBead.zw * (vUv - 0.5);
    float lane = fract(sin((floor(sc.y) + 31.0 * float(vMark)) * 12.9898) * 43758.5453);
    col = mix(col, uFar, vBeadOn * (1.0 - smoothstep(0.07, 0.085, abs(fract((sc.x - ${(MOVE.beadRun * H).toFixed(2)} * uLife * (0.8 + 0.4 * lane)) / ${(MOVE.beadGap * H).toFixed(2)} + 7.0 * lane) - 0.5))));`
  const figureMat = kit.mat(LIT, shards.userData.id as number, THREE.DoubleSide, figureBody, new THREE.Vector4(), figureHead, {
    tPress: { value: pressTex }, uHair: { value:new THREE.Vector3(...LIT.col) }, uCore: { value: CORE }, uSpat: { value: night ? mixHex(pal.bed, pal.jade, 0.7) : new THREE.Vector3(...LIT.col) }, ...clocks,
    // (run 22, tone by depth: the nearest marks go toward `rain` by night and stay `ink` by day; the farthest sink toward the ground they stand before)
    uNear: { value: night ? mixHex(pal.jade, pal.rain, 1) : new THREE.Vector3(...LIT.col) }, uFar: { value: FAR },
  })
  figureMat.vertexShader = figureVert(traced.map((t) => [t.du, t.beat, t.turn, t.thin]), traced.flatMap((t, n) => (t.thin >= 2 ? [[t.at[0], t.at[1], t.s, n, t.k]] : [])))
  // R41 item 3: the figure writes no depth: one fleck never hides another by a depth it wrote. The seats are laid far to near (sorted so at the build), and the figure is
  // drawn after everything else of the room, whose own depth still hides it where that stands nearer
  figureMat.depthWrite = false
  shards.renderOrder = 10
  shards.material = figureMat
  shards.layers.set(2) // drawn, but in no shadow pass (as the steam)
  shards.frustumCulled = false
  shards.visible = false
  /** the clocks: `at` ms into the rise (`ready` or more: laid); the hold's own, s (it stands while a row is hovered); a shake in hand */
  let at = 0
  let clock = 0
  let held: number | null = null
  let shake: { t0: number; kind: 'scatter' | 'cloud' } | null = null
  let hovered = false
  let hover = 0
  /** run 22: the particles' own clock, s: it runs through a hover (`clock` stands there); the hovered row's place in the list (-1 the first, 1 the last) and where the head is on its way to it */
  let life = 0
  let row = 0
  /** R41: what the stage's `setAskLook` asks (null: nothing: a hovered row or rest), and the head's attention as it stands: its turn and its row with their speeds, and the slower pair behind them */
  let looked: { turn: number; row: number } | null = null
  const att = { turn: 0, turnV: 0, row: 0, rowV: 0, turnS: 0, rowS: 0 }
  let writing = false
  let lastNow: number | null = null
  /** reduced motion: laid, still */
  let still = false
  /**
   * The figure `ms` into the rise (FIGURE.ready or more: laid) at wall-clock `now` (the hold's motion; null: still). Three numbers
   * for the vertex stage and the stopper: nothing else is touched. Closing is the rise run backward over FIGURE.drain (the ears first).
   */
  const place = (ms: number, now: number | null) => {
    at = ms
    shards.visible = ms > 0
    stopper.position.set(26 * smooth(0, FIGURE.stopper, ms), 209.5 + 26 * Math.sin(Math.PI * Math.min(1, ms / FIGURE.stopper)) - 30 * smooth(0, FIGURE.stopper, ms), 0)
    stopper.rotation.z = -1.1 * smooth(0, FIGURE.stopper, ms)
    const dt = now !== null && lastNow !== null ? Math.min(100, now - lastNow) : 0
    lastNow = now
    const laid = ms >= FIGURE.ready
    if (!laid) clock = 0
    else if (now !== null && held === null && !hovered) clock += dt / 1000
    // R41 (r41-design.md 4.4), attention: the head's turn and its tilt to the row are springs that keep their velocity: a new target changes the target only, so crossing
    // several rows is one sweep and leaving half way through a turn eases home. Toward a question 9 rad/s at damping 0.8 (one overshoot under 2%, settled near 500 ms);
    // back to rest 6.5 rad/s, critically damped (a turn in flight peaks within 80 ms and is home near 750 ms). Steps of 4 ms: the same path at any frame rate.
    // Behind them a slower pair (150 ms): each particle follows the head between the two by its own chance. Still (reduced motion): one cut to the target.
    const want = looked ?? (hovered ? { turn: 1, row } : null)
    const to = { turn: want ? want.turn : 0, row: want ? want.row : att.row }
    if (now === null) Object.assign(att, { turn: to.turn, row: to.row, turnV: 0, rowV: 0, turnS: to.turn, rowS: to.row })
    else for (let left = dt; left > 0; left -= 4) {
      const h = Math.min(4, left) / 1000
      const [w, z] = want ? [9, 0.8] : [6.5, 1]
      att.turnV += (w * w * (to.turn - att.turn) - 2 * z * w * att.turnV) * h
      att.turn += att.turnV * h
      att.rowV += (81 * (to.row - att.row) - 18 * att.rowV) * h
      att.row += att.rowV * h
      const k = 1 - Math.exp(-h / 0.15)
      att.turnS += (att.turn - att.turnS) * k
      att.rowS += (att.row - att.rowS) * k
    }
    hover = att.turn
    // (it starts at 0 with each rise and stands through the close, so no particle jumps at either end; reduced motion: 0, formed and still)
    if (ms <= 0) life = 0
    else if (now !== null && laid) life += dt / 1000
    clocks.uLife.value = still ? 0 : (held ?? life)
    clocks.uRowNow.value = att.row
    clocks.uSlow.value.set(laid ? att.turnS : 0, att.rowS)
    const sk = shake && now !== null ? (now - shake.t0) / (shake.kind === 'cloud' ? FIGURE.cloud : FIGURE.scatter) : 2
    if (sk >= 1) shake = null
    clocks.uAt.value = ms
    clocks.uClock.value = now === null ? 0 : (held ?? clock)
    clocks.uTurn.value = laid ? hover : 0
    clocks.uShake.value.set(shake ? (shake.kind === 'cloud' ? 2 : 1) : 0, shake ? sk : 0)
  }
  /** a point of the head (mm from the mouth) as the head lies now: the vertex stage's own turn toward a hovered row (the 2 degree drift apart) */
  const headXf = (px: number, py: number, m: number): [number, number] => {
    const k = m === 1 || m === 3 ? MOVE.near : m === 0 || m === 2 ? MOVE.far : 1
    const c = DABS[m][0]
    const [qx, qy, a] = [c + (px - c) * (1 + (k - 1) * hover) - HC[0], py - HC[1] + MOVE.chin * H, MOVE.tilt * hover]
    return [HC[0] + qx * Math.cos(a) - qy * Math.sin(a) - MOVE.lean * H * hover, HC[1] - MOVE.chin * H + qx * Math.sin(a) + qy * Math.cos(a)]
  }
  /** the six dabs' box at rest, mm from the mouth */
  const headBox = { min: [0, 1].map((j) => Math.min(...span.slice(0, 6).map((b) => b.min[j]))), max: [0, 1].map((j) => Math.max(...span.slice(0, 6).map((b) => b.max[j]))) }
  place(0, null)
  const box = { min: [x - 58 * K, TOP_Y, z - 58 * K] as V3, max: [x + 58 * K, TOP_Y + h, z + 58 * K] as V3 }
  const world = (p: number[]): V3 => [mouth[0] + p[0], mouth[1] + p[1], mouth[2]]
  return {
    group,
    ids,
    /** R43 (wire.ts): the figure's part id in the print's buffers (negative: a mark): the change of theme outlines it */
    figureId: shards.userData.id as number,
    box,
    mouth,
    cordId: cord.userData.id as number,
    /** amendment 04 §6 "the room": fixed for the whole of ASK, every mark inside it, hovered or not (world mm) */
    figure: { min: [mouth[0] + ROOM[0], mouth[1], mouth[2] - 60] as V3, max: [mouth[0] + ROOM[1], mouth[1] + FIGURE.h, mouth[2] + 60] as V3 },
    /** the head's box as it lies now (world mm): its six dabs' own, let out 8 mm, leaning with its attention */
    get head() { const dx = -MOVE.lean * H * hover; return { min: [mouth[0] + headBox.min[0] + dx - 8, mouth[1] + headBox.min[1] - 8, mouth[2] - 40] as V3, max: [mouth[0] + headBox.max[0] + dx + 8, mouth[1] + headBox.max[1] + 8, mouth[2] + 40] as V3 } },
    /** the body's middle (world mm): feed-scene.ts lays the day's clearing 0.35 H left of it and 0.25 H under it, which is the figure's own middle */
    get waist(): V3 { return world([mmOf([370, 500])[0] + 0.35 * H, mmOf([370, 500])[1] + 0.25 * H]) },
    /** R42: the figure's shade for the field's pass: the mask (the share of each 4 mm cell its flecks cover), the room it covers (world mm: left, foot, right, top) and the plane it stands in (world z) */
    shade: { texture: shadeTex, box: [mouth[0] + ROOM[0], mouth[1], mouth[0] + ROOM[0] + sw * 2 * cell, mouth[1] + sh * 2 * cell] as [number, number, number, number], z: mouth[2] },
    /** amendment 09 §3: the ten marks as they lie now: each one's middle and box (world mm; a head mark follows a hovered row; the sway is not in it) */
    marks: () => FIGURE_MARKS.map((name, m) => {
      const b = span[m]
      const xf = (p: number[]) => (m < 6 ? headXf(p[0], p[1], m) : p)
      const [c, lo, hi] = [xf([b.sx / b.n, b.sy / b.n]), xf(b.min), xf(b.max)]
      return { name, cuts: (cuts[m - 6] ?? []).map((c) => [world(c), world(c.slice(2))]), at: world(c), min: world([Math.min(lo[0], hi[0]), Math.min(lo[1], hi[1])]), max: world([Math.max(lo[0], hi[0]), Math.max(lo[1], hi[1])]), particles: b.n + b.more }
    }),
    /** R42 traced flecks, captures: each one's seat (figure-ink's own count), its mark, whether no later fleck lay over it at rest, thin or not, and where its middle is now by the vertex stage's own path (world mm; the sway, the breath and the turn apart: under 3 mm) */
    traced: () => traced.map((t) => {
      const life = clocks.uLife.value
      const tri = 1 - Math.abs(2 * ((((life / t.beat + t.phase) % 1) + 1) % 1) - 1)
      const u = t.s + t.du * (0.5 * tri + 0.5 * smooth(0, 1, tri)) * smooth(0, 1.5, life) * (at >= FIGURE.ready ? 1 : 0)
      const [a, b] = [bezAt(t.k, u), bezAt(t.k, t.s)]
      const by = [(a[0] - b[0]) * Math.cos(t.turn) - (a[1] - b[1]) * Math.sin(t.turn), (a[0] - b[0]) * Math.sin(t.turn) + (a[1] - b[1]) * Math.cos(t.turn)]
      const deep = (p: V3): V3 => [p[0], p[1], p[2] + t.at[2]]
      return { seat: t.seat, mark: FIGURE_MARKS[t.mark], top: t.top, thin: t.thin === 1, turn: t.turn, rest: deep(world(t.at)), at: deep(world([t.at[0] + by[0], t.at[1] + by[1]])) }
    }),
    /** the hold's clock, s (the four poses are gone: `pose` stands for the scripts that read it) */
    pose: 'form' as const,
    get clock() { return held ?? clock },
    /** captures: hold the clock at `sec` into the hold (null: it runs again) */
    hold(sec: number | null) { held = sec },
    still(on: boolean) { still = on },
    /** amendment 04 §1: the slot: its middle on the stone and its outward normal (world), the lower bulb's width W (mm), the collar's corners (world), and the seated card's stripe (hidden while the card itself is out) */
    slot: (() => {
      const n: V3 = [Math.sin(SLOT.yaw), 0, Math.cos(SLOT.yaw)]
      const r = (radiusAt(SLOT.y) + 0.012 * W) * K
      const at: V3 = [x + n[0] * r, TOP_Y + SLOT.y * K, z + n[2] * r]
      const t: V3 = [n[2], 0, -n[0]]
      const [hw, hh] = [(FIT.collar[0] / 2) * W * K, (FIT.collar[1] / 2) * W * K]
      return { at, n, W: W * K, cardW: FIT.card[0] * W * K, cardT: FIT.card[1] * W * K, corners: [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([a, b]): V3 => [at[0] + t[0] * a, at[1] + b, at[2] + t[2] * a]), collarId, seated(on: boolean) { stripe.visible = on } }
    })(),
    /** amendment 04 §2 (a), (b): what was built: the lathe's segments and the glyph's cell */
    built: { radial: 128, profile: 96, glyphCell: 1024 },
    /** head heights, mm */
    H,
    /** where the figure's own light stands (the body's strokes), and how much of it is laid (0..1); by day it is ink and gives none */
    light: (): [number, number, number, number] => [mouth[0] + BODY_AT[0], mouth[1] + BODY_AT[1], mouth[2] + 60, kit.look?.theme === 'dark' ? smooth(350, FIGURE.ready, at) : 0], // (R43: the theme as it stands now)
    /** the halo's level: it opens as the head is laid; 1.15:1 while an answer writes */
    halo: () => smooth(FIGURE.ready - FIGURE.halo, FIGURE.ready, at) * (writing ? 1.15 : 1),
    /** a question row is hovered: the head goes to it in 400 ms; `at`: the row's place in the list, -1 the first to 1 the last (the head turns down or up to it) */
    hover(on: boolean, at = 0) { hovered = on; if (on) row = Math.min(1, Math.max(-1, at)) },
    /** R41 (contract.ts `setAskLook`): what the head attends: how far it turns toward it (0..1) and the row's place (-1 the list's top, 1 its foot); null: a hovered row, or rest */
    look(at: { turn: number; row: number } | null) { looked = at },
    /** the head's attention as it stands: its turn and row, their speeds (a second), and whether it has a target */
    get attention() { return { turn: att.turn, row: att.row, turnV: att.turnV, rowV: att.rowV, target: looked !== null || hovered } },
    /** R41: the share of the face's ellipse and of the figure's hull that carries no particle */
    open,
    /** the answer is being written in: the halo lifts */
    writing(on: boolean) { writing = on },
    counts: { fragments: N, motes: 0, spatter: PAINT.byMark[10], rung: 0, byMark: span.map((b) => b.n + b.more), /** the particles seated inside the face (an ellipse 1.12 by 1 H) that are not a patch's, the nose's or the mouth's */ inFace: Array.from({ length: N }, (_, i) => i).filter((i) => (aA[i * 4 + 3] < 2 || aA[i * 4 + 3] > 5) && inFace(aA[i * 4], aA[i * 4 + 1])).length },
    place,
    /** a question chosen: the body's strokes are laid again from the gourd up (500 ms); the unavailable row: every stroke breaks into spatter and is laid again (600 ms). Reduced motion: neither */
    shake(kind: 'scatter' | 'cloud', now: number) { if (!still) shake = { t0: now, kind } },
    get shaking() { return shake !== null },
    get at() { return at },
    count: N,
    dispose: () => { tex?.dispose(); shadeTex.dispose(); pressTex.dispose(); geo.dispose() },
  }
}
