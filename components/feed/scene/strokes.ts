// Redesign v4, direction 03 amendment 10 §1: a stroke is a wash. A mass (one face of a brushed box) is painted by one to
// three strokes fixed in its plane, side by side on the face's long axis. Each carries its ink as a brush does: loaded
// where it lands (one ladder step deeper), even through its body, thin where it lifts (one step toward `bed`); its tone
// depends on its travel alone, its isolines cross the bearing and wander. Its sides and its landing end are hard. It
// ends by pressure: a taper (its width falls to a round tip, both sides convex), or on the slab's and the plinth's tops a
// lift with no change of width. Two strokes of one mass meet wet: their lap is a grade to one step deeper, no line and no
// paper between. What no stroke covers is the ground: bare `bed` by day, `topShade` by night (kit.ts defines `GROUND`).
// 08's dry tails, pinches and notches are gone. Pure numbers and one GLSL body (no three.js); mm on the face, 1 mm about
// 1u in MAIN. The body writes `gv` (the grade: -1 the load token, 0 the body, 1 the lift token) and `tv` (travel);
// the print pass mixes the two neighbouring tokens (shaders.ts `grade`), once the part's group takes its second layer.

export type FaceStroke = {
  /** its middle across the face and its half width, mm */
  at: number
  half: number
  /** where it lands and where it ends along the face's long axis, mm from the landing end */
  from: number
  to: number
  seed: number
  /** its load: how far from its landing the load token holds, mm (0: none; -1: a plain top, which has none) */
  load: number
  /** how far the load takes to reach the body, mm */
  ramp: number
  /** where its lift begins, mm from its landing, and how much of a step it runs */
  lift: number
  liftBy: number
  /** the length of its taper, mm (0: it ends in a lift, at its full width) */
  taper: number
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

/** Their outer sides stand this far outside the face, mm (their wander and breath take 6.8 at most): a face shows its ground only past a taper, never as a sliver along its edge (which printed as dots). */
const OUT = 10
/** A full ladder step takes this many mm at least (10 §1(c)). */
const STEP = 60

/**
 * The strokes of a face `long` x `short` mm. Under 110 across: one; to 200: two; wider: three, each lapping the next by
 * 24 mm. A stroke of 160 mm or more is loaded; its body holds 47% of its length or more, so on a short stroke the
 * lift shortens (10 "Which wins"). `upright`: a leg by night, on whose front (one or two strokes) the load holds 84 mm from its foot (60u and the isolines' wander) (10 §2, night supports; by day a leg is loaded as any stroke, (c)).
 * `plain`: one stroke that is the whole face (the slab's top, the plinth's): no load, no taper, over its last 40% a lift
 * of `plainLift` of a step.
 */
export function faceStrokes(long: number, short: number, seed: number, plain = false, upright = false, plainLift = 0.6): FaceStroke[] {
  const rnd = rand(seed)
  if (plain) return [{ at: short / 2, half: short / 2 + 2, from: 0, to: long + 4, seed: rnd() * 40, load: -1, ramp: 0, lift: 0.6 * long, liftBy: plainLift, taper: 0 }]
  // (a face under 110 across is one stroke: a 24 mm lap on a leg's 90 mm front took its lit tone away)
  const n = short < 110 ? 1 : short < 200 ? 2 : 3
  const span = short + 2 * OUT
  // (the lap is 24 mm whatever the width: two sides' wander and breath take 13.6 of it at most, so no sliver of ground opens between two strokes)
  const over = n > 1 ? 24 : 0
  const wide = (span + (n - 1) * over) / n
  return Array.from({ length: n }, (_, k): FaceStroke => {
    const to = long - (n > 1 ? 26 * rnd() : 0)
    const loaded = to >= 160
    const load = loaded ? (upright && n < 3 ? Math.max(0.1 * to, Math.min(84, 0.31 * to)) : to * (0.1 + 0.04 * rnd())) : 0
    const ramp = loaded ? Math.min(400, Math.max(STEP, 0.2 * to)) : 0
    const lift = Math.max(to * (0.72 + 0.05 * rnd()), load + ramp + 0.47 * to)
    return { at: -OUT + wide / 2 + k * (wide - over), half: wide / 2, from: 0, to, seed: rnd() * 40, load, ramp, lift, liftBy: Math.min(1, Math.max(0, to - lift) / STEP), taper: to * (0.12 + 0.08 * rnd()) }
  })
}

export const STROKE_HEAD = /* glsl */ `
uniform vec4 uFace;   // the face: its size along its uv (mm), 1: its long axis is v, -1: its strokes travel against that axis
uniform vec4 uSk[3];  // a stroke: its middle across, its half width (0: none), where it lands and ends along (mm)
uniform vec4 uSm[3];  // its seed, how far its load token holds (mm; 0: no load; under 0: a plain top), the load's ramp (mm), where its lift begins (mm)
uniform vec4 uSe[3];  // its lift's share of a step, its taper's length (mm; 0: none)
uniform vec4 uTide;   // the tide line: x 1 along the side at 0 across, 2 along the far side (0: neither); y 1 round the landing end; z its grade's reach inward (mm)`

/**
 * The aux body of a mass: `col` stays the face's token where a stroke lies and is the ground elsewhere; `gv` its grade,
 * `tv` its travel; `stk`: the strokes that lie here (bits 1, 2, 4), 8 in a lap, 16 in a tide line.
 */
export const STROKE_BODY = /* glsl */ `
  vec2 fm = vUv * uFace.xy;
  float fL = uFace.z > 0.5 ? uFace.y : uFace.x;
  float fW = uFace.z > 0.5 ? uFace.x : uFace.y;
  float fs = uFace.z > 0.5 ? fm.y : fm.x;
  float ft = uFace.z > 0.5 ? fm.x : fm.y;
  if (uFace.w < 0.0) fs = fL - fs;
  float cover = 0.0;
  float gsum = 0.0;
  float tsum = 0.0;
  float wsum = 0.0;
  float dmin = 1e6;
  stk = 0.0;
  for (int k = 0; k < 3; k++) {
    vec4 A = uSk[k];
    vec4 M = uSm[k];
    vec4 E = uSe[k];
    if (A.y <= 0.0) continue;
    bool plain = M.y < 0.0;
    float len = A.w - A.z;
    float s = fs - A.z;
    if (s < 0.0 || s > len) continue;
    // its sides wander together (2 to 6u, at 70 and 145u) and its width breathes by 4u at most
    float wob = plain ? 0.0 : 1.7 * sin(fs / 23.0 + M.x) + 1.1 * sin(fs / 11.0 + 2.3 * M.x);
    float hw = plain ? A.y : A.y - min(0.07 * A.y, 2.0) * (1.0 - sin(fs / 37.0 + 1.7 * M.x));
    // (e) the taper: the brush lifts; the width falls to a round tip, both sides convex
    if (E.y > 0.0 && s > len - E.y) {
      float x = (s - (len - E.y)) / E.y;
      hw *= pow(max(0.0, 1.0 - x * x), 0.75);
    }
    float tt = ft - A.x + wob;
    float din = hw - abs(tt);
    // blunt where it lands: a square end, its corners barely rounded (a plain top keeps its two round corners)
    float r = plain ? 28.0 : min(0.2 * A.y, 6.0);
    vec2 o = vec2(r - s, r - din);
    if (din <= 0.0 || length(max(o, 0.0)) > r) continue;
    // (c) load, body, lift: on its travel alone; the isolines cross the bearing and wander 4 to 10u at 70 and 120u
    float sg = s + 4.0 * sin(ft / 19.0 + M.x) + 2.5 * sin(ft / 11.0 + 2.0 * M.x);
    float g = M.y > 0.0 ? -clamp(1.0 - (sg - M.y) / M.z, 0.0, 1.0) : 0.0;
    g += E.x * clamp((sg - M.w) / max(len - M.w, 1.0), 0.0, 1.0);
    gsum += g * din;
    tsum += clamp(s / len, 0.0, 1.0) * din;
    wsum += din;
    dmin = min(dmin, din);
    cover += 1.0;
    stk += exp2(float(k));
  }
  if (cover < 0.5) { col = GROUND; fam = 2.0; wt = 0.0; }
  else {
    gv = gsum / wsum;
    tv = tsum / wsum;
    // (d) two strokes meet wet: across their lap a grade to one step deeper and back, no line
    // (a lap under 20u wide fades out: where two tapers part, a full step on a sliver was a scratch line)
    if (cover > 1.5) { gv -= 2.0 * dmin / wsum * clamp(wsum / 20.0, 0.0, 1.0); stk += 8.0; }
    // (d) the tide line: round the landing and along the side away from the light: one step deeper at the edge, grading inward
    float e = uTide.y > 0.5 ? fs : 1e6;
    if (uTide.x > 0.5) e = min(e, uTide.x < 1.5 ? ft : fW - ft);
    float td = 1.0 - clamp((e - 2.0) / uTide.z, 0.0, 1.0);
    if (td > 0.0) { gv -= td; stk += 16.0; }
  }
`
