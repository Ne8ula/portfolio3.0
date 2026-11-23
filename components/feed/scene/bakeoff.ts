// Redesign v4, direction 03 amendment 11 §1: the ink bake-off. Candidate treatments, different in kind, as one switch on
// the scene harness (`/v4-scene?ink=a|c|d`: A line, C silhouette, D C-prime: C laid as dry strokes against the paper's
// fibre; B, wash on paper, is not built, and `ink=b` shows the control); `0`, round 8 as built, is the control and the
// default everywhere.
// A candidate is code spliced into the ink print pass (shaders.ts `inkPrintFrag`, `cand`): with no candidate the pass's
// source is the default picture's, byte for byte. Same buffers, geometry, shots, poses and tokens. What 10 §1(i) protects
// (the player's parts, covers, labels, the single, the lantern, steam, marks) is printed by the control's own `tap`.
import { glsl } from './inks'
import type { InkTheme, Palette } from './inks'
import { LANTERN } from './lantern'
import { CORE, WALL } from './screen'

export type InkSwitch = '0' | 'a' | 'c' | 'd'
/** Direction 04: no switch (or anything else) is the site's picture, `4` (light.ts); `0` is round 10's, `a`, `c`, `d` the candidates. */
export const inkSwitch = (v: unknown): InkSwitch | '4' => (v === 'a' || v === 'c' || v === 'd' || v === '0' ? v : '4')

/**
 * C's three upright slabs in the wall's plane (mm: x0, x1, top; each rises from the wall's foot), widths 5:3:2. One slab
 * is one step from `bed`, two overlapping two, three three. The widest stands behind the crate, the leaves and the deck's
 * left; its left edge clears MAIN's lettering column.
 */
export const SLABS = [
  [-570, 430, 1100],
  [100, 700, 820],
  [220, 620, 640],
] as const

const f1 = (n: number) => n.toFixed(1)

/** What every candidate shares: a sample's reading, the control's own resolution of loose samples, rays, the protected contour. */
const common = (pal: Palette, theme: InkTheme) => /* glsl */ `
// ---- amendment 11: the bake-off (harness only) ----
// the ladder from bed: by day bed, row, top, topShade, ink; by night bed, topShade, top, row, glass
const vec3 K_LAD[5] = vec3[5](${(theme === 'dark' ? [pal.bed, pal.topShade, pal.top, pal.row, pal.glass] : [pal.bed, pal.row, pal.top, pal.topShade, pal.ink]).map(glsl).join(', ')});
vec2 kDv; float kSh; vec3 kFloorC; vec2 kGk; float kPk; vec2 kQ; float kLaid; // main's own, for a sample
float kTouched = 0.0; // 1: a sample of this pixel is laid by the candidate (else the control's pixel stands)
struct KS { vec4 nd; vec4 cc; vec4 fg; float fam; float soft; int kind; }; // kind: 0 the floor, 1 the wall and its panel, 2 a mass (an unprotected object), 3 as built
KS kRead(vec2 uv) {
  KS s;
  s.nd = textureLod(tND, uv, 0.0);
  s.cc = textureLod(tCol, uv, 0.0);
  s.fg = textureLod(tFlag, uv, 0.0);
  float wt; float rim;
  decode(s.cc.a, s.fam, wt, rim, s.soft);
  float fl = mod(floor(s.fg.r * 255.0 + 0.5), 32.0);
  s.kind = s.nd.w < MARK ? 3 : abs(s.nd.w) < 0.5 ? 0 : s.fam > 5.5 ? 1 : mod(fl, 2.0) > 0.5 ? 2 : 3;
  return s;
}
bool kProt(KS s) { return s.nd.w >= MARK && mod(floor(s.fg.r * 255.0 + 0.5), 32.0) > 15.5; }
vec3 kN(vec4 nd) { return vec3(nd.xy, sqrt(max(0.0, 1.0 - dot(nd.xy, nd.xy)))); }
vec2 kAt(vec2 uv, vec2 d, float u) { return uv + d * (u * uU / uRes); } // u along d from uv
vec2 kDirOf(int i, float n) { float ang = float(i) * 6.2831853 / n; return vec2(cos(ang), sin(ang)); }
vec3 kRay(vec2 uv) { vec2 fc = uv * uRes; return uRay0 + uRayX * fc.x + uRayY * fc.y; }
// where a ray meets the wall's plane: x, y (mm, world)
vec2 kWall(vec3 d) { float t = (${f1(WALL.z)} - uCam.z) / min(d.z, -1e-4); return vec2(uCam.x + t * d.x, uCam.y + FLOOR_Y + t * d.y); }
vec3 kWorldN(vec4 nd) { vec3 n = kN(nd); vec3 R = normalize(uRayX); vec3 U = normalize(uRayY); return n.x * R + n.y * U + n.z * cross(R, U); }
vec3 kPos(vec2 uv, vec4 nd) { return uCam + kRay(uv) * (nd.z * 1000.0 / uFocal) + vec3(0.0, FLOOR_Y, 0.0); }
// toward the theme's light from a place: by night the lantern, by day the wall (passes.ts KEY_WALL)
vec3 kToLight(vec3 P) { return uDark > 0.5 ? normalize(vec3(${f1(LANTERN.x)}, ${f1(LANTERN.y)}, ${f1(LANTERN.z)}) - P) : normalize(vec3(-0.4, 0.8, -0.6)); }
bool kHalo(vec2 uv) { return uDark * uLamp > 0.5 && uHalo.z > 0.0 && uHaloStep > 0.5 && length((uv * uRes - uHalo.xy) / max(uHalo.zw, vec2(0.001))) < 1.0; }
bool kLeaf(KS s) { return floor(s.fg.b * 255.0 + 0.5) > 127.5; }
bool kBand(vec2 w) { return w.x > ${f1(CORE.x[0])} && w.x < ${f1(CORE.x[1])} && w.y < ${f1(CORE.y1)}; }
// the one contour of a protected part where it lies on what a candidate lays, found in place (10 §2)
bool kContour(KS a, vec2 uv, out bool jade) {
  jade = false;
  for (int i = 0; i < 8; i++) {
    KS s = kRead(kAt(uv, kDirOf(i, 8.0), 0.875));
    if (kProt(s) && differ(a.nd, s.nd)) { jade = hot(s.nd.w) || mod(floor(s.cc.a * 255.0 + 0.5), 128.0) > 95.5; return true; }
  }
  return false;
}
vec3 kLay(KS a, vec2 uv);
vec3 kBuilt(KS a, vec2 uv, vec3 c);
// one sample: rgb, and 1 where the control's own tap printed it
vec4 kCand(vec2 uv) {
  KS a = kRead(uv);
  // the control reads a loose sample through the tooth: what it shows here as built (the steam) stays where it shows it
  if (a.nd.w >= MARK && (a.kind < 2 || a.soft > 0.5)) {
    KS b = kRead(uv + kDv);
    bool l2 = b.nd.w >= MARK && (b.kind < 2 || b.soft > 0.5);
    if (gProt > 0.5 && ((abs(a.nd.w) > 0.5 && a.fam < 5.5) || (abs(b.nd.w) > 0.5 && b.fam < 5.5))) l2 = false;
    if (l2 && b.kind == 3) return vec4(tap(uv, kQ, kDv, kSh, kFloorC, kGk, kPk).rgb, 1.0);
    if (l2 && a.kind == 3) { a = b; uv += kDv; }
  }
  if (a.kind == 3) return vec4(kBuilt(a, uv, tap(uv, kQ, kDv, kSh, kFloorC, kGk, kPk).rgb), 1.0);
  kTouched = 1.0;
  return vec4(kLay(a, uv), 0.0);
}
`

/** The splice in `main`: the candidate lays its samples over the control's pixel; the control's bone strokes go (A, C). */
const body = /* glsl */ `{
    kDv = dv; kSh = sh; kFloorC = floorC; kGk = gk; kPk = pk; kQ = q; kLaid = laid;
    vec3 ks = vec3(0.0);
    for (int i = 0; i < SS * SS; i++) ks += kCand((p + (vec2(float(i % SS), float(i / SS)) + 0.5) / float(SS)) / uRes).rgb;
    if (kTouched > 0.5) outc = ks / float(SS * SS);
    ln = vec4(0.0);
  }
  `

/**
 * The paper (amendment 11 §1 B): one static fibre field for the frame, fixed to the screen in u. Fibres 2 to 5u wide and
 * 12 to 60u long, bearings over the half turn, each a little bowed, its own height falling from its ridge to its sides and ends (so a wet
 * stroke misses a hair of it and a dry one all of it: whole fibres at one height printed as scattered needles; five to a 30u cell, read from
 * the nine cells about a place); under them a slow ground (to 0.45) that only a stroke running dry reaches. It is never
 * drawn: ink holds where a stroke's load exceeds it. `mask('fibre')` prints it alone, for the no-period test.
 */
const PAPER = /* glsl */ `
vec4 kH4(vec3 p) { vec4 q = fract(p.xyzx * vec4(0.1031, 0.1030, 0.0973, 0.1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
float kFibre(vec2 x) {
  vec2 c = floor(x / 30.0);
  float f = 0.45 * (0.6 * vnoise(x / 14.0 + 5.3) + 0.4 * vnoise(x / 5.0 + 37.1));
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 id = c + vec2(float(i), float(j));
    for (int k = 0; k < 5; k++) {
      vec4 r = kH4(vec3(id, float(k)));
      vec4 s = kH4(vec3(id, float(k) + 19.0));
      vec2 d = x - (id + r.xy) * 30.0;
      float ang = r.z * 3.14159265;
      vec2 b = vec2(cos(ang), sin(ang));
      float hl = 6.0 + 24.0 * r.w * r.w;
      float al = dot(d, b) / hl;
      if (abs(al) >= 1.0) continue;
      float ac = dot(d, vec2(-b.y, b.x)) + (s.x - 0.5) * 0.3 * hl * (1.0 - al * al);
      float wd = ac / (1.0 + 1.5 * s.y);
      f = max(f, s.z * (1.0 - wd * wd) * (1.0 - al * al * al * al));
    }
  }
  return f;
}
`
const FIBRE_MASK = /* glsl */ `if (uOnly < -0.5) { gl_FragColor = vec4(vec3(kFibre(gl_FragCoord.xy / uU)), 1.0); return; }`

/**
 * D, C-prime (probe 1's words on C): C, with three changes. (1) A mass is laid by its strokes (10 §1(b): the landing and
 * the travel t the aux pass writes) against the paper: solid where the brush lands and along its tide edge, flecked through
 * its body, and over its last third the fibre is read stretched 8:1 along the bearing, so it breaks into unequal streaks;
 * where the ink did not take, what stands behind shows (a slab's tone, or bare `bed`). By day the desk's top stays whole
 * (L2 reads paper on ink as a hot patch). (2) A slab's edge toward the lantern carries a 2u line one step lighter (by day
 * one step lighter than what stands past it, or it would not show). (3) By night a face the lantern stands before is `top`
 * on `topShade`, laid by the same strokes; a round body keeps a `row` line on the lantern's side; a shade face stays
 * `ink` where `bed` stands behind (no `ink` edge lies on `bed`).
 */
const DRY = (pal: Palette, theme: InkTheme) => /* glsl */ `
uniform float uKD0; // the aux depth's zero (kit.ts uD0), mm
bool kTop(KS s);
const vec3 K_GROUND = ${glsl(theme === 'dark' ? pal.topShade : pal.bed)}; // what a stroked face holds past its strokes (kit.ts GROUND)
// a slab's cut edge toward the lantern: a 2u line on the frame, inside that edge
float kCut(vec2 uv, float n) {
  vec2 w = kWall(kRay(uv));
  vec2 wx = kWall(kRay(kAt(uv, vec2(1.0, 0.0), 2.0)));
  vec2 wy = kWall(kRay(kAt(uv, vec2(0.0, 1.0), 2.0)));
  bool cut = false;
  ${SLABS.map((s) => {
    const inside = `w.x > ${f1(s[0])} && w.x < ${f1(s[1])} && w.y > ${f1(WALL.y[0])} && w.y < ${f1(s[2])}`
    const over = LANTERN.x > s[0] && LANTERN.x < s[1]
    const [left, right, top] = [Math.hypot(LANTERN.x - s[0], Math.max(0, LANTERN.y - s[2])), Math.hypot(LANTERN.x - s[1], Math.max(0, LANTERN.y - s[2])), over ? Math.abs(LANTERN.y - s[2]) : Infinity]
    const past = top <= Math.min(left, right) ? `wy.y > ${f1(s[2])}` : right <= left ? `wx.x > ${f1(s[1])}` : `w.x - (wx.x - w.x) < ${f1(s[0])}`
    return `if (${inside} && ${past}) cut = true;`
  }).join('\n  ')}
  return cut ? (uDark > 0.5 ? n + 1.0 : max(n - 2.0, 0.0)) : n;
}
vec3 kPosD(vec2 uv, vec4 nd) { return uCam + kRay(uv) * ((nd.z * 1000.0 + uKD0) / uFocal) + vec3(0.0, FLOOR_Y, 0.0); }
// a stroke's bearing on the frame: of the two world axes in its face, the one its travel changes along (toward its vanishing point)
vec2 kBearing(KS a, vec2 uv) {
  vec3 N = abs(kWorldN(a.nd));
  vec2 best = vec2(0.0, 1.0);
  float most = -1.0;
  for (int i = 0; i < 3; i++) {
    vec3 A = vec3(float(i == 0), float(i == 1), float(i == 2));
    if (dot(N, A) > 0.6) continue;
    vec4 v = uVP * vec4(A, 0.0);
    vec2 b = abs(v.w) > 1e-5 ? (v.xy / v.w * 0.5 + 0.5) * uRes - uv * uRes : v.xy * uRes;
    if (dot(b, b) < 1e-8) continue;
    b = normalize(b);
    float dt = 0.0;
    for (int sg = -1; sg <= 1; sg += 2) {
      KS s = kRead(kAt(uv, b, 24.0 * float(sg)));
      if (s.kind == 2 && abs(abs(s.nd.w) - abs(a.nd.w)) < 0.5 && mod(floor(s.fg.b * 255.0 + 0.5), 8.0) > 0.5) dt = max(dt, abs(s.fg.a - a.fg.a));
    }
    if (dt > most) { most = dt; best = b; }
  }
  return best;
}
vec3 kDry(KS a, vec2 uv) {
  bool night = uDark > 0.5;
  bool rb = mod(floor(mod(floor(a.fg.r * 255.0 + 0.5), 32.0) / 2.0), 2.0) > 0.5;
  float sb = mod(floor(a.fg.b * 255.0 + 0.5), 32.0);
  bool none = mod(sb, 8.0) < 0.5; // no stroke lies here: an unstroked mass (a body's load throughout), or a stroked face past its strokes' lift
  bool past = none && a.fam > 1.5 && a.fam < 2.5 && distance(a.cc.rgb, K_GROUND) < 0.01;
  if (night && rb && kRead(kAt(uv, normalize(uKey - uv * uRes), 2.0)).kind != 2) return W1;
  if (!night && kTop(a)) return INK;
  // the lantern stands before this face (one sign a plane): lit
  bool lit = night && !rb && (kTop(a) || dot(kWorldN(a.nd), vec3(${f1(LANTERN.x)}, ${f1(LANTERN.y)}, ${f1(LANTERN.z)}) - kPosD(uv, a.nd)) > 5.0);
  vec3 on = lit ? W2 : INK;
  vec3 off = lit ? W3 : K_LAD[int(min(kSlabs(kWall(kRay(uv))), 4.0))];
  if (night && !lit && distance(off, FIELD) < 0.01) return INK;
  if (past) return off;
  float t = none ? 0.4 : a.fg.a;
  float load = sb > 15.5 || t < 0.12 ? 1.0 : t < 0.67 ? mix(0.9, 0.6, (t - 0.12) / 0.55) : 0.6 * (1.0 - t) / 0.33;
  if (load >= 1.0) return on;
  vec2 x = uv * uRes / uU;
  float w = none ? 0.0 : smoothstep(0.6, 0.72, t);
  float f = 0.0;
  if (w < 1.0) f += (1.0 - w) * kFibre(x);
  if (w > 0.0) { vec2 b = kBearing(a, uv); f += w * kFibre(x - 0.875 * b * dot(x, b)); }
  return load > f ? on : off;
}
`

/**
 * C, silhouette: every unprotected object one flat `ink` shape, hard, no tooth; reserve lines at creases and where two
 * masses overlap (the ground's hex: paper by day, `row` by night), ending short of the edge's ends in a taper; a protected
 * part's contour on a mass is a reserve line; the wall's wash is three upright slabs; the floor is `bed` with one flat
 * contact shadow an object; by night no `ink` edge lies on `bed` (it carries a 1.5u `row` line where no slab or pool
 * stands behind it with 24u to spare).
 */
const C = (pal: Palette, theme: InkTheme, dry = false) => /* glsl */ `
const vec3 K_RES = ${glsl(theme === 'dark' ? pal.row : pal.bed)};
float kSlabs(vec2 w) {
  float n = 0.0;
  ${SLABS.map((s) => `if (w.x > ${f1(s[0])} && w.x < ${f1(s[1])} && w.y > ${f1(WALL.y[0])} && w.y < ${f1(s[2])}) n += 1.0;`).join('\n  ')}
  return n;
}
${dry ? DRY(pal, theme) : ''}// the cast shadow on the floor, in place; as the control: a hairline of the mask, or a gap in it, is not printed (round 5)
bool kShadow(vec2 uv) {
  float g = step(0.4, textureLod(tGround, uv, 0.0).a);
  float gn = 0.0;
  for (int i = 0; i < 8; i++) gn += step(0.4, textureLod(tGround, uv + kDirOf(i, 8.0) * 2.0 * uPx / uRes, 0.0).a);
  if (g > 0.5 ? gn < 2.5 : gn > 5.5) g = 1.0 - g;
  return uLamp > 0.5 && g > 0.5;
}
vec3 kGround(KS s, vec2 uv) {
  vec3 d = kRay(uv);
  if (s.kind == 1) {
    float n = kSlabs(kWall(d));
    ${dry ? 'n = kCut(uv, n); ' : ''}if (kLeaf(s) && n > 0.5) n += 1.0; // a leaf stands on a slab only, one step deeper
    if (kHalo(uv)) n += 1.0;           // the halo, as built: one step up from the night wall
    return K_LAD[int(min(n, 4.0))];
  }
  if (d.y > -1e-4) return FIELD;
  vec2 f = uCam.xz - d.xz * (uCam.y / d.y);
  bool shadow = kShadow(uv);
  // by night the pool, its cast shadows knocked out of it; by day the contact shadows: one step from the floor
  if (uDark > 0.5) return uLamp > 0.5 && uHaloStep > 1.5 && !shadow && length((f - uFloor.xy) / uFloor.zw) <= 1.0 ? K_LAD[1] : FIELD;
  return shadow ? K_LAD[1] : FIELD;
}
bool kInner(KS a, KS s) {
  return s.kind == 2 && (abs(abs(a.nd.w) - abs(s.nd.w)) > 0.5 || dot(kN(a.nd), kN(s.nd)) < 0.866 || abs(a.nd.z - s.nd.z) > 0.04);
}
vec3 kBuilt(KS a, vec2 uv, vec3 c) {
  if (kProt(a)) for (int i = 0; i < 8; i++) {
    KS s = kRead(kAt(uv, kDirOf(i, 8.0), 0.875));
    if (s.kind == 2 && differ(a.nd, s.nd)) { kTouched = 1.0; return K_RES; }
  }
  return c;
}
// how far an inner edge runs from a place beside it (o: toward it), to 60u each way: walked in 5u steps and found again
// across at each step (an eight-way bearing is 20 degrees out, and a round body's edge curves)
float kRun(KS a, vec2 uv, vec2 o) {
  float run = 60.0;
  for (int sg = -1; sg <= 1; sg += 2) {
    vec2 c = uv; vec2 oo = o; KS ref = a;
    vec2 t = vec2(-o.y, o.x) * float(sg);
    for (int k = 1; k <= 12; k++) {
      vec2 nx = kAt(c, t, 5.0);
      float hit = -9.0;
      for (int j = 0; j < 9; j++) {
        float x = float(j) - 3.0;
        KS s = kRead(kAt(nx, oo, x));
        if (s.kind != 2) break;
        if (kInner(ref, s)) { if (j > 0) hit = x; break; }
      }
      if (hit < -8.0) { run = min(run, float(k) * 5.0); break; }
      vec2 c2 = kAt(nx, oo, hit - 1.0);
      t = normalize((c2 - c) * uRes);
      oo = vec2(t.y, -t.x) * float(sg);
      c = c2;
      ref = kRead(c);
      if (ref.kind != 2) { run = min(run, float(k) * 5.0); break; }
    }
  }
  return run;
}
// a top that takes cast shadows (the slab's, the plinth's): the desk top carries no light mark (L2 reads paper lines on ink as a hot patch)
bool kTop(KS s) { return s.kind == 2 && s.fam > 2.5 && s.fam < 3.5; }
vec3 kLay(KS a, vec2 uv) {
  bool jade;
  if (a.kind < 2) {
    if (kContour(a, uv, jade)) return jade ? JADE : INK;
    vec3 g = kGround(a, uv);
    // night: no ink edge lies on bed: where no slab or pool stands behind it with 24u to spare, the ground carries a 1.5u row line along it
    if (uDark > 0.5) for (int i = 0; i < 8; i++) {
      vec2 d = kDirOf(i, 8.0);
      if (kRead(kAt(uv, d, 1.5)).kind != 2) continue;
      if (distance(g, FIELD) < 0.01) return W1;
      vec2 far = kAt(uv, d, -24.0);
      KS t = kRead(far);
      if (t.kind < 2 && distance(kGround(t, far), FIELD) < 0.01) return W1;
    }
    return g;
  }
  if (kTop(a)) return ${dry ? 'kDry(a, uv)' : 'INK'};
  if (kContour(a, uv, jade)) return K_RES;
  // a reserve line at a crease or where two masses overlap: 2u at most, ending 20 to 60u short of the edge's ends; beside a
  // top it lies whole on the other face
  vec2 osum = vec2(0.0);
  for (int i = 0; i < 8; i++) {
    vec2 d = kDirOf(i, 8.0);
    if (kInner(a, kRead(kAt(uv, d, 1.25)))) osum += d;
    KS s = kRead(kAt(uv, d, 2.5));
    if (kTop(s) && kInner(a, s)) osum += d;
  }
  if (length(osum) > 0.3) {
    float hw = clamp((kRun(a, uv, normalize(osum)) - 20.0) / 40.0, 0.0, 1.0);
    if (hw > 0.2) for (int i = 0; i < 8; i++) {
      vec2 d = kDirOf(i, 8.0);
      if (kInner(a, kRead(kAt(uv, d, hw)))) return K_RES;
      KS s = kRead(kAt(uv, d, 2.0 * hw));
      if (kTop(s) && kInner(a, s)) return K_RES;
    }
  }
  return ${dry ? 'kDry(a, uv)' : 'INK'};
}
`

/**
 * A, line: an object is bare paper inside one brush line whose weight is its light: 5 to 9u on shade edges and
 * undersides, 0 to 2u on lit edges (gaps: the paper closes the form), 1 to 2u on creases; the weight is a slow field's
 * (no step but at a corner). One flat wash an object at most, on its faces turned from the light, stopping 4 to 10u
 * short of the line. Wall, band, cast shadows and night pool flat. By night the silhouette is `topShade`, the line `row`,
 * the wash `bed`.
 */
const A = () => /* glsl */ `
const float K_R[16] = float[16](0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 11.0, 13.0, 16.0, 19.5);
vec3 kBuilt(KS a, vec2 uv, vec3 c) { return c; }
vec3 kGround(KS a, vec2 uv) {
  // loose ground is read through the tooth, as the control reads it, where that is ground too
  KS b = kRead(uv + kDv);
  if (b.kind < 2 && gProt < 0.5) { a = b; uv += kDv; }
  vec3 d = kRay(uv);
  if (a.kind == 1) {
    if (uDark > 0.5) return kLeaf(a) ? FIELD : kHalo(uv) ? W2 : W3;
    return kLeaf(a) ? W3 : kBand(kWall(d)) ? FIELD : W2;
  }
  return kLaid > 0.5 && d.y < -1e-4 ? (uDark > 0.5 ? W3 : W2) : FIELD;
}
// what a place s is to a mass sample a: 0 the same face, 1 across a crease, 2 across its silhouette, -1 behind another thing (no edge of a's)
int kEdge(KS a, vec3 N0, KS s) {
  if (s.kind == 3) return -1;
  if (s.kind < 2) return 2;
  if (abs(abs(a.nd.w) - abs(s.nd.w)) > 0.5) return abs(a.nd.z - s.nd.z) <= 0.006 ? 1 : a.nd.z < s.nd.z ? 2 : -1;
  if (abs(a.nd.z - s.nd.z) > 0.04) return a.nd.z < s.nd.z ? 2 : -1;
  return dot(N0, kN(s.nd)) < 0.866 ? 1 : 0;
}
vec3 kLay(KS a, vec2 uv) {
  bool jade;
  if (kContour(a, uv, jade)) return jade ? JADE : INK;
  if (a.kind < 2) return kGround(a, uv);
  vec3 N0 = kN(a.nd);
  float dS = 99.0; vec2 oS = vec2(0.0, -1.0); float dC = 99.0;
  float ds[12];
  for (int i = 0; i < 12; i++) {
    vec2 d = kDirOf(i, 12.0);
    float prev = 0.0;
    ds[i] = 99.0;
    for (int k = 0; k < 16; k++) {
      float r = K_R[k];
      int e = kEdge(a, N0, kRead(kAt(uv, d, r)));
      if (e < 0) break;
      if (e > 0) {
        float lo = prev; float hi = r;
        for (int j = 0; j < 2; j++) { float mid = 0.5 * (lo + hi); if (kEdge(a, N0, kRead(kAt(uv, d, mid))) != 0) hi = mid; else lo = mid; }
        float dist = 0.5 * (lo + hi);
        if (e == 1) dC = min(dC, dist); else { ds[i] = dist; dS = min(dS, dist); }
        break;
      }
      prev = r;
    }
  }
  // the edge's own bearing: the rays that reach it, weighed by how near they do (the nearest of twelve alone is 15 degrees out,
  // and swapped along an edge: the line's weight then beat in dots)
  vec2 on = vec2(0.0);
  for (int i = 0; i < 12; i++) if (ds[i] < 90.0) on += kDirOf(i, 12.0) * max(0.0, 1.0 - (ds[i] - dS) / max(0.5 * dS, 1.5));
  if (dot(on, on) > 1e-6) oS = normalize(on);
  vec2 pc = uv * uRes / uU;
  float n1 = vnoise(pc / 70.0 + 3.1);
  float n2 = vnoise(pc / 45.0 + 19.7);
  // the line's weight is its light: away from the light heavy, toward it thin or none
  vec2 away = uDark > 0.5 ? normalize(uv * uRes - uKey) : normalize(vec2(0.4, -1.0));
  float w = mix((1.0 + n1) * smoothstep(0.33, 0.5, n2), 5.0 + 4.0 * n1, smoothstep(0.1, 0.45, dot(oS, away)));
  if (w < 0.8) w = 0.0; // under a pixel a line printed as a row of dots
  if (dS < w || dC < 0.5 + 0.5 * n1) return uDark > 0.5 ? W1 : INK;
  // the one wash: the faces turned from the light, flat, hard, 4 to 10u short of the line
  if (dot(kWorldN(a.nd), kToLight(kPos(uv, a.nd))) < -0.45 && min(dS - w, dC - 1.0) > 4.0 + 6.0 * n2) return uDark > 0.5 ? FIELD : W3;
  return uDark > 0.5 ? W3 : FIELD;
}
`

/** The candidate's splice for the ink print pass; none for the control. */
export function candidate(ink: InkSwitch, pal: Palette, theme: InkTheme): { head: string; body: string } | undefined {
  if (ink === '0') return undefined
  const head = common(pal, theme) + (ink === 'd' ? PAPER + C(pal, theme, true) : ink === 'c' ? C(pal, theme) : A())
  return { head, body: ink === 'd' ? FIBRE_MASK + body : body }
}
