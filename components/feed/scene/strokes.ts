// Redesign v4, direction 03 amendment 08 §1: a fill is a stroke. A mass (one face of a brushed box) is painted by one
// to three strokes fixed in its plane and by nothing else: each on the face's long axis, blunt and round at its start,
// its sides wandering, its last 20 to 35% a dry tail of slits (breaks.ts `passSlits`: 06 §1's law), tails away from the
// theme's light. What no stroke covers is bare `bed`: notches at the start's corners, a sliver along part of the seam
// between two strokes, the tail. Where two strokes lap, and over a long stroke's first tenth (its load), the print pass
// lays the tone one step deeper. Pure numbers and one GLSL body (no three.js); mm on the face, 1 mm about 1u in MAIN.
import { TAPER, passSlits } from './breaks'

/** Slits a stroke's tail can hold. */
export const TAIL_SLITS = 6

export type FaceStroke = {
  /** its middle across the face and its half width, mm */
  at: number
  half: number
  /** where it starts and ends along the face's long axis, mm from the end toward the light */
  from: number
  to: number
  seed: number
  /** its load: how far from its start the deeper tone reaches, mm (0: none) */
  load: number
  /** where its side toward the next stroke pulls in and leaves a sliver of paper: from, to (mm along), and how far (mm; 0: none) */
  pinch: [number, number, number]
  /** its tail's slits: middle across the face, middle along it, half length, half width (mm) */
  slits: [number, number, number, number][]
}

const rand = (seed: number) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * The strokes of a face `long` x `short` mm. Under 80 across: one; to 170: two; wider: three, side by side, each lapping
 * the next by about a sixth of its width outside the seam's sliver. `plain`: one stroke that is the whole face, no tail
 * (the slab's top, the plinth's under the player): paper at its start's corners only.
 */
export function faceStrokes(long: number, short: number, seed: number, plain = false): FaceStroke[] {
  const rnd = rand(seed)
  // (load -1: plain; its start's corners are rounded at 28 mm: notches of about 10u)
  if (plain) return [{ at: short / 2, half: short / 2 + 2, from: 0, to: long + 4, seed: rnd() * 40, load: -1, pinch: [0, 0, 0], slits: [] }]
  const n = short < 80 ? 1 : short < 170 ? 2 : 3
  const lap = 0.2
  const wide = short / (n - (n - 1) * lap)
  return Array.from({ length: n }, (_, k): FaceStroke => {
    const at = wide / 2 + k * wide * (1 - lap)
    const from = n > 1 ? k * (3 + 5 * rnd()) : 0
    const to = long - (n > 1 ? 10 * rnd() : 0)
    const len = to - from
    const tail = len * (0.22 + 0.11 * rnd())
    const p0 = from + len * (0.12 + 0.16 * rnd())
    const slits = len < 40 ? [] : passSlits(seed * 7 + k * 13 + 1, 0.9 * wide, tail).slice(0, TAIL_SLITS)
    return {
      at, half: wide / 2, from, to, seed: rnd() * 40,
      load: len >= 160 ? len * (0.09 + 0.05 * rnd()) : 0,
      pinch: k < n - 1 ? [p0, p0 + len * (0.36 + 0.2 * rnd()), lap * wide + 3 + 3 * rnd()] : [0, 0, 0],
      slits: slits.map((s) => [at + s.x, to - s.y, s.len / 2, s.wide / 2]),
    }
  })
}

export const STROKE_HEAD = /* glsl */ `
uniform vec4 uFace;   // the face: its size along its uv (mm), 1: its long axis is v, the sign of the tail along it
uniform vec4 uSk[3];  // a stroke: its middle across, its half width (0: none), its start and end along (mm)
uniform vec4 uSm[3];  // its seed, its load's reach (mm), its pinch from, to (mm along)
uniform vec4 uSp;     // each stroke's pinch depth (mm); w: the half width under which a slit is not printed (mm)
uniform vec4 uSs[${3 * TAIL_SLITS}]; // a slit of a tail: its middle across and along, its half length and half width (mm)`

/**
 * The aux body of a mass: `col` stays the face's tone where a stroke lies and is bare `bed` (flat, no shadow) elsewhere;
 * `stk`: the strokes that lie here (bits 1, 2, 4), 8 where two lap, 16 in a load.
 */
export const STROKE_BODY = /* glsl */ `
  vec2 fm = vUv * uFace.xy;
  float fL = uFace.z > 0.5 ? uFace.y : uFace.x;
  float fs = uFace.z > 0.5 ? fm.y : fm.x;
  float ft = uFace.z > 0.5 ? fm.x : fm.y;
  if (uFace.w < 0.0) fs = fL - fs;
  float cover = 0.0;
  float loadK = 0.0;
  stk = 0.0;
  for (int k = 0; k < 3; k++) {
    vec4 A = uSk[k];
    vec4 M = uSm[k];
    if (A.y <= 0.0) continue;
    // its sides wander together (2 to 6u, at 70 and 145u) and its width breathes within a tenth
    float wob = M.y < 0.0 ? 0.0 : 1.7 * sin(fs / 23.0 + M.x) + 1.1 * sin(fs / 11.0 + 2.3 * M.x);
    float hw = M.y < 0.0 ? A.y : A.y * (0.93 + 0.07 * sin(fs / 37.0 + 1.7 * M.x));
    // over a part of the seam its path swerves off the next stroke: a sliver of paper between the two (its width holds)
    float pin = uSp[k] * smoothstep(M.z - 14.0, M.z + 14.0, fs) * (1.0 - smoothstep(M.w - 14.0, M.w + 14.0, fs));
    float tt = ft - A.x + wob + pin;
    float half_ = 0.5 * (A.w - A.z);
    float sc = fs - 0.5 * (A.z + A.w);
    // blunt and round at its start (radius two fifths of its width), cut nearly square at its end
    float r = M.y < 0.0 ? (sc < 0.0 ? 28.0 : 2.0) : sc < 0.0 ? min(0.8 * A.y, half_) : 0.08 * A.y;
    vec2 o = vec2(abs(sc) - half_ + r, abs(tt) - hw + r);
    if (length(max(o, 0.0)) + min(max(o.x, o.y), 0.0) - r >= 0.0) continue;
    bool dry = false;
    for (int j = 0; j < ${TAIL_SLITS}; j++) {
      vec4 S = uSs[k * ${TAIL_SLITS} + j];
      if (S.w <= 0.0) continue;
      float tl = abs(fs - S.y) / S.z;
      float w = S.w * min(1.0, (1.0 - tl) / ${TAPER.toFixed(2)});
      if (tl < 1.0 && w >= uSp.w && abs(ft - S.x + wob + pin) < w) dry = true;
    }
    if (dry) continue;
    cover += 1.0;
    stk += exp2(float(k));
    // the load: the brush set down full; its far side one convex arc
    if (M.y > 0.0 && length(vec2((fs - A.z) / M.y, tt / (1.5 * A.y))) < 1.0) loadK = 1.0;
  }
  if (cover < 0.5) { col = C_BED; fam = 2.0; wt = 0.0; }
  else if (cover > 1.5) stk += 8.0;
  else if (loadK > 0.5) stk += 16.0;
`
