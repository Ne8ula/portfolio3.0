// Redesign v4 — print pass shaders, moved from app/v4-spike/spike-scene.ts and
// adapted to direction.md §5 (flat masses first, authored line weights, two
// outline weights with the crease-near-silhouette rule). Stage 1b: the ground
// shadow is one flat tint with a clean edge, and the sheet draws its own marks.
//
// Buffers (SS = supersampled x2, nearest; no MSAA):
//   tLit    1x  RGBA8   a = cast-shadow mask from the key light's shadow map
//   tND     SS  RGBA16F view normal xy, view depth (m), part id (negative: the sheet, never outlined)
//   tCol    SS  RGBA8   flat colour, a = family + 8 * line weight
//   tGround SS  RGBA8   a = floor shadow mask (baked with the shadow map, not per frame)
import { HEX, glsl } from './inks'
import type { Palette } from './inks'

export const SS = 2

export const AUX_VERT = /* glsl */ `
in float aK;
out vec3 vN;
out float vD;
out vec2 vUv;
out float vK;
void main() {
  vN = normalMatrix * normal; // no non-uniform scale anywhere in the scene
  vUv = uv;
  vK = aK;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vD = -mv.z;
  gl_Position = projectionMatrix * mv;
}`

/** `body` may rewrite `col`, `fam`, `wt`, `id` per fragment (sheet marks, sleeve fronts); `head` declares its uniforms. */
export const auxFrag = (body = '', head = '', pal: Omit<Palette, 'warm' | 'rain'> & { warm?: string } = HEX): string => /* glsl */ `
precision highp float;
layout(location = 0) out highp vec4 oND;
layout(location = 1) out highp vec4 oCol;
uniform vec3 uCol;
uniform vec3 uAux; // family, line weight, part id
uniform vec4 uP;   // per-material parameters for procedural bodies
uniform float uD0;
in vec3 vN;
in float vD;
in vec2 vUv;
in float vK;
const vec3 C_INK = ${glsl(pal.ink)};
const vec3 C_JADE = ${glsl(pal.jade)};
const vec3 C_JADE_DEEP = ${glsl(pal.jadeDeep)};
const vec3 C_BED = ${glsl(pal.bed)};
const vec3 C_SHEET = ${glsl(pal.sheet)};
const vec3 C_RULE = ${glsl(pal.rule)};
const vec3 C_ROW = ${glsl(pal.row)};
const vec3 C_TOP = ${glsl(pal.top)};
${head}
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 col = uCol;
  float fam = uAux.x;
  float wt = uAux.y;
  float id = uAux.z;
  ${body}
  oND = vec4(n.xy, (vD - uD0) * 0.001, id);
  oCol = vec4(col, (fam + 8.0 * wt) / 255.0);
}`

export const SHEET_HEAD = /* glsl */ `
uniform vec4 uE;   // cut edges as the DOM paints them, CSS px in: left [x, y), right [z, w)
uniform vec4 uT;   // tape rows from the bridge lip: landing perforation (H), end of the printed canvas (H + F), start of the roll; w = 1 when a canvas is loaded
uniform vec4 uX;   // landing perforation, mm upstream of J along the near and the far hole column; z, w = tape rows where the fan and the roll end
uniform vec4 uH;   // the DOM's marks as Chrome snaps them, CSS px: hole centre in, hole pitch, hole radius, tear line centre in
uniform sampler2D tPrint;`

/**
 * Sheet strip marks (§3 edge construction), written to continue the DOM sheet's
 * across join J pixel for pixel. vUv.x is mm across the paper from its centre
 * line, vUv.y mm upstream of J along this side's hole column, vK tape rows from
 * the bridge lip. uP = (CSS px per mm at J, half width mm, CSS px per u, device
 * px per CSS px).
 */
export const SHEET_BODY = /* glsl */ `
  float ssf = float(${SS});
  float kpx = uP.x;
  float U = uP.z;
  // Near J the marks are rasterised at device-pixel centres, the way CSS paints the DOM sheet's;
  // further up they are supersampled like the rest of the plate. The change is spread over four holes.
  float near = 1.0 - smoothstep(72.0, 168.0, vUv.y * kpx / U);
  vec2 dq = ((floor(gl_FragCoord.xy / ssf) + 0.5) * ssf - gl_FragCoord.xy) * near;
  vec2 q = vUv + dFdx(vUv) * dq.x + dFdy(vUv) * dq.y;
  float inMm = uP.y - abs(q.x);
  float inPx = inMm * kpx;  // CSS px in from the cut edge, on the paper
  float along = q.y * kpx;  // CSS px upstream of J, on the paper
  // the tape: row k of the stage's canvas is row k of paper (sampled before any branch: mip selection needs derivatives)
  vec3 printed = texture(tPrint, vec2(vUv.x / (2.0 * uP.y) + 0.5, vK / uT.y)).rgb;
  // the fan on the floor is a sliver of tape swept round a corner: nothing prints across it (it would smear)
  bool fan = vK > uT.x && vK < uX.z;
  if (uT.w > 0.5 && vK > 0.0 && vK < uT.y && !fan) col = printed;
  // The floor run lies in another plane: one flat tint from the landing perforation to the fold where the paper
  // rolls up, and bare paper from the fold to J. The fold is drawn (round 2): a 1 px rule across the sheet
  // between the tear perforations. Tint end and rule are decided per device pixel, at its centre, so no row of
  // the paper is ever partly covered (the old thinning tint read as fine ruling above the join).
  vec2 dc = (floor(gl_FragCoord.xy / ssf) + 0.5) * ssf - gl_FragCoord.xy;
  float kc = vK + dFdx(vK) * dc.x + dFdy(vK) * dc.y;
  if (vK > uT.x && kc < uT.z) col = min(col, C_ROW);
  float fold = (kc - uT.z) / max(length(vec2(dFdx(vK), dFdy(vK))) * ssf * uP.w, 1e-6); // CSS px from the fold, on screen
  if (abs(fold) < 0.5 && inPx > uH.w) col = C_RULE;
  // tear perforation: 1 px centred 28u in, 6 on / 4 off counted down from J
  float dash = mod(-along, 10.0) < 6.0 ? 1.0 : 0.0;
  col = mix(col, C_RULE, clamp(1.0 - abs(inPx - uH.w), 0.0, 1.0) * dash);
  // landing perforation (§3 form perforation): 1 px dashed rule across the sheet. No half-round notch at the cut
  // edges here (stage 4): this perforation is the crease at the foot of the fall, and a bite out of the outline
  // at that corner read as a kink in the edge.
  float across = (vK - uT.x) / max(length(vec2(dFdx(vK), dFdy(vK))) * ssf * uP.w, 1e-6); // CSS px from the line, on screen
  if (abs(across) < 0.5 && inPx > 28.0 * U && mod(inPx, 10.0) < 6.0) col = C_RULE;
  // sprocket holes: dia 10u, 14u in, 24u pitch, first centre half a pitch from J
  if (length(vec2(inPx - uH.x, mod(along, uH.y) - 0.5 * uH.y)) < uH.z) col = C_BED;
  // cut edge: as wide on screen as the DOM's, on every bend (screen-space distance from the edge)
  float grad = length(vec2(dFdx(vUv.x), dFdy(vUv.x))) * ssf * uP.w;
  float edgePx = inMm / max(grad, 1e-6);
  vec2 er = q.x < 0.0 ? uE.xy : uE.zw;
  if (edgePx >= er.x && edgePx < er.y) col = C_INK;
  id = -id; // the sheet draws its own edge: never outlined against anything
`

export const COVER_HEAD = /* glsl */ `
uniform sampler2D tMap;`
/**
 * Sleeve front: the cover painter's poster texture, bytes as painted. uP.x = 1 when the record is out:
 * the cover stays and a die-cut window opens on the empty sleeve (uP.y its radius, uP.z the ring's width, in uv).
 * uP.w = 1 on the highlighted sleeve (amendment 02 §B5): its spine band, the cover's top 0.14, prints jade
 * where it is paper and ink where it is printed (the type, the rule, and the disc, which would be lost on jade).
 * uP.w = -1 on a sleeve shut in the row: the top tenth of its cover, all of it that could show, stays bare paper.
 */
export const COVER_BODY = /* glsl */ `
  col = texture(tMap, vUv).rgb;
  if (uP.w > 0.5 && vUv.y > 0.86) col = mix(C_INK, C_JADE, clamp((col.r - C_INK.r) / (C_SHEET.r - C_INK.r), 0.0, 1.0));
  if (uP.w < -0.5 && vUv.y > 0.9) col = C_SHEET;
  float hole = length(vUv - 0.5);
  if (uP.x > 0.5 && hole < uP.y + uP.z) col = hole < uP.y ? C_RULE : C_INK;
`

export const PRINT_VERT = /* glsl */ `
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`

export const PRINT_FRAG = /* glsl */ `
precision highp float;
#define SS ${SS}
uniform sampler2D tLit;
uniform sampler2D tND;
uniform sampler2D tCol;
uniform sampler2D tGround;
uniform vec2 uRes;     // drawing buffer, device px
uniform float uPeriod; // line-screen period, device px
uniform float uPx;     // device px per CSS px
uniform float uLamp;   // 1: the light plate prints (cast shadows, the light patch); 0: the chain is pulled (§A7)
uniform vec4 uHot;     // part-id ranges whose outline prints jade: [x, y] hovered object, [z, w] highlighted sleeve

const vec3 SHEET = ${glsl(HEX.sheet)};
const vec3 INK = ${glsl(HEX.ink)};
const vec3 TOP = ${glsl(HEX.top)};
const vec3 TOP_SHADE = ${glsl(HEX.topShade)};
const vec3 GROUND = ${glsl(HEX.rule)};
const vec3 JADE = ${glsl(HEX.jade)};

vec3 nrm(vec4 nd) { return vec3(nd.xy, sqrt(max(0.0, 1.0 - dot(nd.xy, nd.xy)))); }

// silhouette or part boundary between two taps
bool differ(vec4 a, vec4 b) {
  float ia = abs(a.w);
  float ib = abs(b.w);
  if (abs(ia - ib) > 0.5) return a.w > -0.5 && b.w > -0.5; // the sheet (negative id) carries its own cut edge
  return ia > 0.5 && abs(a.z - b.z) > 0.04; // self-occlusion inside one part
}

bool hot(float id) {
  float a = abs(id);
  return (a >= uHot.x && a <= uHot.y) || (a >= uHot.z && a <= uHot.w);
}

// 1.5 px at silhouettes and part boundaries, 1 px at creases over 30 degrees;
// a crease with a silhouette within 4 px across it is dropped (no double line).
// jade: the line belongs to a hot part.
float edge(vec2 uv, vec4 n0, out bool jade) {
  jade = hot(n0.w);
  vec2 tx = uPx / uRes;
  vec3 N0 = nrm(n0);
  vec3 N1 = N0;
  bool sil = false;
  bool crease = false;
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.7853982;
    vec2 d = vec2(cos(ang), sin(ang)) * tx;
    vec4 s = textureLod(tND, uv + d * 0.75, 0.0);
    if (differ(n0, s)) { sil = true; if (hot(s.w)) jade = true; }
    vec4 c = textureLod(tND, uv + d * 0.5, 0.0);
    if (abs(n0.w) > 0.5 && !differ(n0, c)) {
      vec3 Nc = nrm(c);
      if (dot(N0, Nc) < 0.866) { crease = true; N1 = Nc; }
    }
  }
  if (sil) return 1.0;
  if (!crease) return 0.0;
  vec3 e = cross(N0, N1);          // the crease's direction, view space
  vec2 p = vec2(-e.y, e.x);        // across it, on screen
  float l = length(p);
  if (l < 1e-3) return 1.0;
  p *= tx / l;
  for (int k = 1; k <= 4; k++) {
    float r = float(k) + 0.25;     // 1.25 .. 4.25 px
    if (differ(n0, textureLod(tND, uv + p * r, 0.0))) return 0.0;
    if (differ(n0, textureLod(tND, uv - p * r, 0.0))) return 0.0;
  }
  return 1.0;
}

// one tap; returns premultiplied colour
vec4 tap(vec2 uv, float row, float g) {
  vec4 nd = textureLod(tND, uv, 0.0);
  vec4 cc = textureLod(tCol, uv, 0.0);
  float code = floor(cc.a * 255.0 + 0.5);
  float wt = floor(code / 8.0);
  float fam = code - wt * 8.0;
  bool shadow = uLamp > 0.5 && textureLod(tLit, uv, 0.0).a > 0.5;
  vec4 c;
  if (fam < 0.5) {
    c = vec4(GROUND * g, g); // floor shadow: one flat tint, nothing else on the bed
  } else if (fam < 1.5) {
    // authored weight only (stage 1b): a cast shadow no longer adds one. On these small upright faces the
    // shadow's edge cut the lines to ragged lengths and read as a smudge, not as form.
    float cov = clamp(wt * uPeriod * 0.25 - row, 0.0, 1.0);
    c = vec4(mix(SHEET, INK, cov), 1.0);
  } else if (fam < 2.5) {
    c = vec4(cc.rgb, 1.0);
  } else if (fam < 3.5) {
    c = vec4(shadow ? TOP_SHADE : TOP, 1.0);
  } else {
    c = vec4(shadow || uLamp < 0.5 ? TOP : SHEET, 1.0);
  }
  bool jade;
  float e = edge(uv, nd, jade);
  return mix(c, vec4(jade ? JADE : INK, 1.0), e);
}

void main() {
  vec2 p = floor(gl_FragCoord.xy);
  float fromTop = floor(uRes.y - gl_FragCoord.y);
  float row = mod(fromTop, uPeriod);
  // floor shadow mask at SS resolution, box-filtered by this one bilinear tap
  float g = textureLod(tGround, (p + 0.5) / uRes, 0.0).a * uLamp;
  vec4 acc = vec4(0.0);
  for (int jy = 0; jy < SS; jy++) {
    for (int ix = 0; ix < SS; ix++) {
      vec2 o = (vec2(float(ix), float(jy)) + 0.5) / float(SS);
      acc += tap((p + o) / uRes, row, g);
    }
  }
  gl_FragColor = acc / float(SS * SS);
}`

// -- direction 02 spike: the ink look (direction-02-spike.md §4, §5) --------------------------------

/** Value noise for procedural bodies and the ink print pass: static, keyed on position only. */
export const NOISE = /* glsl */ `
float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}`

/**
 * Steam ribbon (direction-02.md §1: one stroke per ribbon): its edges are dry-brushed by a noise threshold, hard,
 * and the stroke never breaks. vUv.x = 3 x ribbon + 0..1 across. uP.x = baked phase, uP.y = source seed.
 */
export const STEAM_BODY = /* glsl */ `
  float across = abs(fract(vUv.x / 3.0) * 3.0 - 0.5) * 2.0;
  if (across > 0.3 + 0.7 * vnoise(vec2(floor(vUv.x / 3.0) * 7.1 + uP.y * 5.3, vUv.y * 4.0 - uP.x * 0.6))) discard;
`

/** Direction 02 amendment 01 §A1, §A6: the glass wall's one hue at a luminance (a fraction of the jade token's). */
export const WALL_TONE = /* glsl */ `
uniform vec3 uDeep;  // jadeDeep, linear
uniform vec3 uJade;  // jade, linear
uniform vec2 uTok;   // their luminances
vec3 wallTone(float k) {
  float want = min(k, 1.0) * uTok.y;
  vec3 c = want >= uTok.x ? mix(uDeep, uJade, (want - uTok.x) / (uTok.y - uTok.x)) : uDeep * (want / uTok.x);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}`
/** §A3 Arrive: the bar of light, behind the glass: x at the wall's foot, half its width (mm; 0: none), its lean (mm per mm of height), its luminance. */
const BAR = /* glsl */ `
uniform vec4 uBar;
bool inBar(float x, float up) { return abs(x - uBar.x - up * uBar.z) < uBar.y; }`
export const WALL_HEAD = /* glsl */ `
uniform sampler2D tMap; // the leaf shadows: r near, g mid, b far, a far at the sharper bake (screen.ts)
uniform vec3 uBlur;     // the edges as baked, mm: far soft, far sharp, mid
uniform float uAuxU;    // this buffer's px per u
${BAR}
uniform vec4 uCore;     // the core: x0, x1, y0 (mm)
uniform vec3 uFall;     // the width of the fall around it, mm: to the left, to the right, below
uniform vec3 uLum;      // luminance of the flank and of the core (fractions of jade); z = 1: the leaves are drawn
uniform vec4 uTile;     // the leaf tile on the wall: x0, y0, width, height (mm)
uniform vec3 uSize;     // the wall: width, height, y0 (mm)
uniform sampler2D tName; // §A4b, variant c: the name's shadow, baked at the mid layer's blur (screen.ts, name)
uniform vec4 uName;      // where it stands on the wall: x0, y0, width, height (mm); width 0: none
uniform float uNameK;    // how much of the local wall the shadow takes away (0.40: the name)
${WALL_TONE}`
/**
 * The glass wall (amendment 01 §A1): a luminance-only fall from the core (behind the deck) through the mid ring to the
 * flank, and three layers of bamboo shadow that multiply it (near 0.55, mid 0.70, far 0.85 x the local wall; never
 * lighter). uP.xyz: each layer's sway, mm. The zone is written for the measure pass: core family 5 weight 2 (a lit
 * part, it feeds the glow mask), mid family 6 weight 1, flank family 6 weight 0.
 */
export const WALL_BODY = /* glsl */ `
  vec2 w = vec2((vUv.x - 0.5) * uSize.x, uSize.z + vUv.y * uSize.y);
  float d = length(max(vec2(max((uCore.x - w.x) / uFall.x, (w.x - uCore.y) / uFall.y), (uCore.z - w.y) / uFall.z), 0.0));
  float k = uLum.x + (uLum.y - uLum.x) * (1.0 - smoothstep(0.0, 1.0, d));
  // the bar of light crosses the flank only, so the core and the mid ring keep their shares (§A3)
  if (d >= 1.0 && inBar(w.x, w.y - uSize.z)) k = max(k, uBar.w);
  vec2 tuv = (w - uTile.xy) / uTile.zw;
  float leaf = 1.0;
  if (uLum.z > 0.5) {
    leaf = min(leaf, 1.0 - 0.45 * texture(tMap, tuv + vec2(uP.x / uTile.z, 0.0)).r);
    // §A6: no shadow's edge is wider than 22u in any shot: room is 22u here, in mm. An edge baked wider than
    // that is steepened about its middle by as much (its 10-90% width then falls a little faster than the gain).
    float room = 22.0 * min(length(dFdx(w)), length(dFdy(w))) * uAuxU;
    float mid = texture(tMap, tuv + vec2(uP.y / uTile.z, 0.0)).g;
    leaf = min(leaf, 1.0 - 0.30 * clamp(0.5 + (mid - 0.5) * max(1.0, uBlur.z / room), 0.0, 1.0));
    // The far layer is baked for MAIN; where the wall stands nearer than that (mm per u falls) its sharper bake
    // takes over, 1.6 times as fast as the widths ask (a mix of two edges is wider than the mean of them), and past
    // that the sharper bake is steepened as mid is.
    vec4 far = texture(tMap, tuv + vec2(uP.z / uTile.z, 0.0));
    float deep = mix(far.b, far.a, clamp(1.6 * (uBlur.x - room) / (uBlur.x - uBlur.y), 0.0, 1.0));
    leaf = min(leaf, 1.0 - 0.15 * clamp(0.5 + (deep - 0.5) * max(1.0, uBlur.y / room), 0.0, 1.0));
    // §A4b, variant c, round 3d: the name, a shadow at 0.60 x the local wall, baked at mid's blur (8u in MAIN); its edge is held to 22u as mid's is
    vec2 nuv = (w - uName.xy) / max(uName.zw, vec2(1.0));
    if (uName.z > 0.0 && nuv.x > 0.0 && nuv.x < 1.0 && nuv.y > 0.0 && nuv.y < 1.0)
      leaf = min(leaf, 1.0 - uNameK * clamp(0.5 + (textureLod(tName, nuv, 0.0).r - 0.5) * max(1.0, uBlur.z / room), 0.0, 1.0));
  }
  col = wallTone(k * leaf);
  // a core that is not lit (before the wall comes on, or dropped to mid in ASK) is no lit part
  if (d <= 0.0 && uLum.y > 0.5) { fam = 5.0; wt = 2.0; } else { fam = 6.0; wt = d < 1.0 ? 1.0 : 0.0; }
`
export const PANEL_HEAD = /* glsl */ `
uniform vec3 uRib;
${WALL_TONE}
${BAR}`
/**
 * The ribbed panel (§A1): flank glass, one brush line per rib at 40 mm pitch, 1.0 to 3.2 px wide, its weight
 * swelling along the rib. uP: x0, width, height (mm).
 */
export const PANEL_BODY = /* glsl */ `
  vec2 w = vec2(uP.x + vUv.x * uP.y, vUv.y * uP.z);
  float rib = floor(w.x / 40.0 + 0.5);
  float px = 1.0 + 2.2 * smoothstep(0.2, 0.8, vnoise(vec2(rib * 3.7, w.y / 300.0)));
  bool lit = inBar(w.x, w.y);
  if (lit) col = wallTone(uBar.w);
  if (abs(w.x - rib * 40.0) < 0.5 * px * fwidth(w.x) * float(${SS})) col = lit ? wallTone(uBar.w * 0.6) : uRib;
`
/** The wall's reflection on the floor (§A1): one flat band broken by four dry horizontal gaps, their edges torn by the noise. */
export const REFLECT_BODY = /* glsl */ `
  for (int i = 0; i < 4; i++) {
    float at = (float(i) + 0.9) / 4.6;
    if (abs(vUv.y - at) < 0.02 + 0.035 * (vnoise(vec2(vUv.x * 14.0, float(i) * 9.1)) - 0.35)) discard;
  }
`
/**
 * A record's top in the ink look (direction-02.md §5): lead-in 151-146 mm and run-out 66-59 ink; five 16 mm bands
 * between, wash2, parted by 1 mm ink grooves; band uP.x (0 outermost, -1 none) flat jade. vUv is the cap's (rim at 0.5).
 */
export const RECORD_BODY = /* glsl */ `
  float r = length(vUv - 0.5) * 302.0;
  float k = (146.0 - r) / 16.0;
  if (k > 0.0 && k < 5.0) col = abs(floor(k) - uP.x) < 0.5 ? C_JADE : C_TOP;
  if (k > -0.04 && k < 5.04 && abs(fract(k + 0.5) - 0.5) * 16.0 < 0.5) col = C_INK;
`
/** The lantern's shade in the light theme: one 12 mm paper stripe down a meridian (uP.x on, uP.y where around). */
export const SHADE_BODY = /* glsl */ `
  if (uP.x > 0.5 && abs(vUv.x - uP.y) < 0.01) col = C_SHEET;
`
/** A glyph cut from a canvas's alpha, in the material's own colour. */
export const GLYPH_BODY = /* glsl */ `
  if (texture(tMap, vUv).a < 0.5) discard;
`

/**
 * The ink look's print pass. Same buffers as PRINT_FRAG; no line screen. Tones are flat tokens, the line's
 * weight and its dry breaks come from static noise, wash faces pool beside a line, shadows bleed, and the
 * three lit parts glaze the field and the washes around them (no bloom pass, no extra target).
 * tCol.a = family + 8 * weight + 32 * rim colour.
 */
export const inkPrintFrag = (pal: Palette): string => /* glsl */ `
precision highp float;
#define SS ${SS}
uniform sampler2D tLit;
uniform sampler2D tND;
uniform sampler2D tCol;
uniform sampler2D tGround;
uniform vec2 uRes;      // drawing buffer, device px
uniform float uPx;      // device px per CSS px
uniform float uU;       // device px per u
uniform float uLamp;    // 1: the lantern is on (its glaze, the cast shadows)
uniform float uDark;    // 1 dark theme, 0 light
uniform float uGrain;
uniform float uOnly;    // measurement only: 1 prints the desk-top mask instead, 2 the glass wall's (wall and ribbed panel), 3 the bare field's
uniform vec4 uHot;
uniform sampler2D tGlow;  // 480 x 270 glow mask (GLOW_FRAG): r warm lit parts, g jade lit parts, blurred
uniform float uGlowK;     // glaze strength (1 dark, 0.4 light)
uniform vec3 uCam;        // the floor point under a pixel: uCam + t * (uRay0 + x * uRayX + y * uRayY)
uniform vec3 uRay0;
uniform vec3 uRayX;
uniform vec3 uRayY;
uniform vec4 uFloor[2];    // the warm floor wash: [0] centre xz and radii, mm; [1] its two axes on the floor (xz each)
uniform vec4 uFloorCol[2]; // [0] rgb, kmax
uniform vec2 uFlat;        // part ids (a range) that never outline themselves: the glass wall, seen edge-on from overhead
uniform float uWall;       // 1: the glass wall is on (0 only before it comes on, §A3 Arrive)
uniform vec4 uFog;         // amendment 02 §B4 fog: its share of the ceilings (0: none), its treatment (1 BANDS, 2 CONTOURS), how many shapes
uniform vec4 uFogBox;      // the deck box, u: x from the frame's centre, y from its top (x0, y0, x1, y1)
uniform vec4 uFogIsle[3];  // CONTOURS: an island's centre and half-axes, u (x from the frame's centre, y from its top)
uniform vec4 uFogPhase[3]; // its coast's three phases (weather.ts, coast)
uniform vec4 uFogBar[16];  // BANDS: a bar's box, u (x0, y0, x1, y1)

const vec3 FIELD = ${glsl(pal.bed)};
const vec3 PAPER = ${glsl(pal.sheet)};
// amendment 02 §B4 fog ceilings: the jade fill's opacity on the wall and on everything else (half over the deck box
// and in rain), then the sheet outline's and its two echo contours'
const vec2 FOG_FILL = vec2(0.12, 0.08);
const vec3 FOG_LINE = vec3(0.45, 0.26, 0.15);
const vec3 W1 = ${glsl(pal.row)};
const vec3 W2 = ${glsl(pal.top)};
const vec3 W3 = ${glsl(pal.topShade)};
const vec3 INK = ${glsl(pal.ink)};
const vec3 JADE = ${glsl(pal.jade)};
const vec3 WARM = ${glsl(pal.warm)};
const float MARK = -4000.0; // a part id under this is a mark (marks.ts MARK_ID)
${NOISE}

vec3 nrm(vec4 nd) { return vec3(nd.xy, sqrt(max(0.0, 1.0 - dot(nd.xy, nd.xy)))); }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

// silhouette or part boundary between two taps (a negative id is never outlined)
bool differ(vec4 a, vec4 b) {
  float ia = abs(a.w);
  float ib = abs(b.w);
  if (abs(ia - ib) > 0.5) return a.w > -0.5 && b.w > -0.5;
  return ia > 0.5 && (ia < uFlat.x || ia > uFlat.y) && abs(a.z - b.z) > 0.04;
}
bool hot(float id) {
  float a = abs(id);
  return (a >= uHot.x && a <= uHot.y) || (a >= uHot.z && a <= uHot.w);
}
void decode(float a, out float fam, out float wt, out float rim) {
  float code = floor(a * 255.0 + 0.5);
  rim = floor(code / 32.0);
  code -= rim * 32.0;
  wt = floor(code / 8.0);
  fam = code - wt * 8.0;
}
vec3 darker(vec3 c) { return distance(c, W1) < 0.01 ? W2 : distance(c, W2) < 0.01 ? W3 : INK; }
// the flat tone of a surface: sh = cast shadow on a top, g = floor shadow on the field
vec3 tone(vec4 cc, float fam, float wt, float sh, float g) {
  if (fam < 0.5) return mix(FIELD, mix(W3, INK, uDark), g);
  if (fam < 1.5) return wt < 0.5 ? W1 : wt < 1.5 ? W2 : wt < 2.5 ? W3 : INK;
  if (fam > 2.5 && fam < 3.5) return mix(cc.rgb, darker(cc.rgb), sh); // a top is its own wash (wash2, or the slab's wash3)
  return cc.rgb;
}
bool isWash(vec3 c) { return min(distance(c, W1), min(distance(c, W2), distance(c, W3))) < 0.01; }

// amendment 02 §B4, 2 CONTOURS: how far inside the nearest island this point stands, u (negative outside), measured
// along the ray from the island's centre. Its coast is one octave: weather.ts, coast, the same three harmonics.
float isleField(vec2 m) {
  float d = -1e5;
  for (int i = 0; i < 3; i++) {
    if (float(i) >= uFog.z) break;
    vec2 r = m - uFogIsle[i].xy;
    vec2 e = r / uFogIsle[i].zw;
    float rho = max(length(e), 1e-4);
    float a = atan(e.y, e.x);
    float coast = 1.0 + 0.16 * sin(2.0 * a + uFogPhase[i].x) + 0.10 * sin(3.0 * a + uFogPhase[i].y) + 0.06 * sin(5.0 * a + uFogPhase[i].z);
    d = max(d, (coast - rho) * length(r) / rho);
  }
  return d;
}

// one tap; q = this pixel in u from the frame's top centre
vec3 tap(vec2 uv, vec2 q, float sh, float g, vec2 gk, vec2 fk) {
  vec4 nd = textureLod(tND, uv, 0.0);
  vec4 cc = textureLod(tCol, uv, 0.0);
  float fam; float wt; float rim;
  decode(cc.a, fam, wt, rim);
  // amendment 01 §A3: a mark (marks.ts) prints its token flat: no line, no pool, no glaze
  if (nd.w < MARK) return cc.rgb;
  vec3 c = tone(cc, fam, wt, sh, g);
  bool top = fam > 2.5 && fam < 3.5;
  bool wash = top || (fam > 0.5 && fam < 1.5 && wt < 2.5) || (fam > 1.5 && fam < 2.5 && isWash(cc.rgb));

  // the line: 1.0 to 3.2 px, half on each side of the edge, swelling and tapering over 200u or more (direction-02.md §1);
  // creases half that, dropped where the brush runs dry. The weight is the place's, not the part's: both sides of an
  // edge draw the same half, so the line's middle stays on the edge.
  float n = smoothstep(0.2, 0.8, vnoise(q / 200.0 + 7.31));
  float w = 0.5 + 1.1 * n;
  vec2 tx = uPx / uRes;
  vec3 N0 = nrm(nd);
  vec3 N1 = N0;
  bool sil = false;
  bool crease = false;
  bool pool = false;
  bool jade = hot(nd.w);
  vec4 other = nd;
  vec2 ouv = uv;
  vec2 cuv = uv;
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.7853982;
    vec2 d = vec2(cos(ang), sin(ang)) * tx;
    vec4 s = textureLod(tND, uv + d * w, 0.0);
    if (differ(nd, s)) {
      if (!sil) { other = s; ouv = uv + d * w; }
      sil = true;
      if (hot(s.w)) jade = true;
    }
    vec4 k = textureLod(tND, uv + d * w * 0.5, 0.0);
    if (abs(nd.w) > 0.5 && k.w > MARK && !differ(nd, k)) {
      vec3 Nk = nrm(k);
      if (dot(N0, Nk) < 0.866) { crease = true; N1 = Nk; cuv = uv + d * w * 0.5; }
    }
    if (wash && differ(nd, textureLod(tND, uv + d * (w + 3.0), 0.0))) pool = true;
  }
  if (crease && !sil) {
    if (n < 0.25) crease = false; // dry break
    vec3 e = cross(N0, N1);
    vec2 p = vec2(-e.y, e.x);
    float l = length(p);
    if (crease && l > 1e-3) {
      p *= tx / l;
      for (int k = 1; k <= 4; k++) {
        float r = float(k) + 0.25;
        if (differ(nd, textureLod(tND, uv + p * r, 0.0)) || differ(nd, textureLod(tND, uv - p * r, 0.0))) crease = false;
      }
    }
  }
  if (sil || crease) {
    vec4 oc = textureLod(tCol, sil ? ouv : cuv, 0.0);
    float of; float ow; float orim;
    decode(oc.a, of, ow, orim);
    // rim 3: the nearer part's lines are jade whatever stands behind
    bool mine = !sil || abs(other.w) < 0.5 || other.z > nd.z;
    if (jade || (rim > 2.5 && mine) || (orim > 2.5 && !mine)) return JADE;
    if (uDark < 0.5) return INK;
    // the lit wall is never a dark face: a leaf's shadow on the flank is as dark as wash3, and without this a line
    // against it turned from ink to a rim line wherever a shadow crossed it
    if (uWall > 0.5 && (fam > 5.5 || of > 5.5)) return INK;
    // dark: between two faces of wash3 or darker the line is a rim, in the nearer part's rim colour
    float lim = lum(W3) + 0.004;
    if (lum(c) > lim || lum(tone(oc, of, ow, sh, g)) > lim) return INK;
    float r = sil && (abs(nd.w) < 0.5 || (abs(other.w) > 0.5 && other.z < nd.z)) ? orim : rim;
    return r < 0.5 ? W1 : r < 1.5 ? WARM : JADE;
  }
  if (pool) c = mix(c, top ? mix(darker(cc.rgb), INK, sh) : darker(c), 0.35);
  // the glaze: field and washes only, so ink, paper and the lit faces keep hard silhouettes
  if (fam < 0.5 || wash) {
    if (fam < 0.5) c = mix(c, uFloorCol[0].rgb, uFloorCol[0].a * fk.x * uLamp);
    // direction-02.md §1 glow: two flat steps (k and k/2) of the lit parts' colour, from the mask
    c = mix(c, WARM, (fam < 0.5 ? 0.30 : 0.20) * uGlowK * gk.x * uLamp);
    c = mix(c, JADE, (fam < 0.5 ? 0.30 : 0.12) * uGlowK * gk.y);
  }
  return c;
}

void main() {
  vec2 p = floor(gl_FragCoord.xy);
  vec2 q = (p - vec2(0.5 * uRes.x, uRes.y)) / uU;
  vec2 c0 = (p + 0.5) / uRes;
  if (uOnly > 0.5) {
    // the family asked for: 3 a desk top, 6 the wall (flank, panel and mid; its core is family 5, code 21), 0 the bare field
    float want = uOnly < 1.5 ? 3.0 : uOnly < 2.5 ? 6.0 : 0.0;
    float miss = 0.0;
    for (int i = 0; i < SS * SS; i++) {
      vec2 o = (vec2(float(i % SS), float(i / SS)) + 0.5) / float(SS);
      float code = floor(textureLod(tCol, (p + o) / uRes, 0.0).a * 255.0 + 0.5);
      float core = want > 5.5 && abs(code - 21.0) < 0.5 ? 1.0 : 0.0;
      if (abs(mod(code, 8.0) - want) > 0.5 && core < 0.5) miss = 1.0;
    }
    gl_FragColor = vec4(vec3(1.0 - miss), 1.0);
    return;
  }
  // cast shadow on tops bled over 6 px, floor shadow over 10u: smoothstep on the filtered masks
  float sh = textureLod(tLit, c0, 0.0).a;
  float g = textureLod(tGround, c0, 0.0).a;
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.7853982;
    vec2 d = vec2(cos(ang), sin(ang)) / uRes;
    sh += textureLod(tLit, c0 + d * 3.0 * uPx, 0.0).a;
    g += textureLod(tGround, c0 + d * 5.0 * uU, 0.0).a + textureLod(tGround, c0 + d * 2.5 * uU, 0.0).a;
  }
  sh = smoothstep(0.15, 0.85, sh / 9.0) * uLamp;
  g = 0.0; // direction-02.md §2: the floor is the foot's contact shadow and the warm wash, no cast shadow
  // glaze steps: the glow mask read 12u aside by the noise, so no edge of a glow runs straight; 1 near a lit part, 0.5 further
  vec2 gd = (vec2(vnoise(q / 30.0 + 3.0), vnoise(q / 30.0 + 19.0)) - 0.5) * 24.0 * uU;
  vec2 gm = textureLod(tGlow, (gl_FragCoord.xy + gd) / uRes, 0.0).rg;
  vec2 gk = step(vec2(0.07), gm) * 0.5 + step(vec2(0.28), gm) * 0.5;
  vec2 fk = vec2(0.0);
  vec3 dir = uRay0 + uRayX * gl_FragCoord.x + uRayY * gl_FragCoord.y;
  if (dir.y < -1e-4) {
    vec2 f = uCam.xz - dir.xz * (uCam.y / dir.y);
    // the warm wash under the desk: two flat steps, the edge displaced by the line noise
    vec2 df = f - uFloor[0].xy;
    float e = length(vec2(dot(df, uFloor[1].xy), dot(df, uFloor[1].zw)) / uFloor[0].zw) + (vnoise(q / 36.0 + 5.0) - 0.5) * 0.05;
    fk.x = e < 0.7 ? 1.0 : e < 1.0 ? 0.5 : 0.0;
  }
  vec3 acc = vec3(0.0);
  for (int jy = 0; jy < SS; jy++) {
    for (int ix = 0; ix < SS; ix++) {
      vec2 o = (vec2(float(ix), float(jy)) + 0.5) / float(SS);
      acc += tap((p + o) / uRes, q, sh, g, gk, fk); // no wobble (direction-02.md §1 line): a straight edge prints straight
    }
  }
  vec3 col = acc / float(SS * SS);
  // amendment 02 §B4 fog, after the outlines: jade at an opacity (the one place the look allows it), so the hue holds;
  // clean shapes, no speckle. 2 CONTOURS: islands with a 1.5u sheet outline and two echo contours inset 24u, like a
  // map's. 1 BANDS: stacked square-ended bars, no outline.
  if (uFog.x > 0.0) {
    vec2 mid = vec2(q.x, -q.y) + vec2(0.5, -0.5) / uU; // this pixel's centre: x from the frame's centre, y from its top
    bool deck = mid.x > uFogBox.x && mid.x < uFogBox.z && mid.y > uFogBox.y && mid.y < uFogBox.w;
    float fam; float wt; float rim;
    decode(textureLod(tCol, (p + 0.5) / uRes, 0.0).a, fam, wt, rim);
    float k = uFog.x * (deck ? 0.5 : 1.0);
    float fill = fam > 5.5 ? FOG_FILL.x : FOG_FILL.y;
    if (uFog.y > 1.5) {
      float d = isleField(mid);
      // a line's cover of this pixel: d is in u, a line w u wide about its contour
      vec3 at = abs(vec3(d, d - 24.0, d - 48.0));
      vec3 line = clamp((vec3(0.75, 0.5, 0.5) - at) * uU + 0.5, 0.0, 1.0);
      col = mix(col, JADE, fill * k * clamp(d * uU + 0.5, 0.0, 1.0));
      col = mix(col, PAPER, k * max(line.x * FOG_LINE.x, max(line.y * FOG_LINE.y, line.z * FOG_LINE.z)));
    } else {
      bool inside = false;
      for (int i = 0; i < 16; i++) {
        if (float(i) >= uFog.z) break;
        vec4 b = uFogBar[i];
        if (mid.x > b.x && mid.x < b.z && mid.y > b.y && mid.y < b.w) inside = true;
      }
      if (inside) col = mix(col, JADE, fill * k);
    }
  }
  // paper grain: static, screen-anchored, +-3% luminance
  col *= 1.0 + uGrain * 0.03 * (mix(hash(p), vnoise(p / 2.5), 0.5) * 2.0 - 1.0);
  // dark: the grain may not lift the warm token (240) past the §8.6 ceiling
  if (uDark > 0.5) col = min(col, vec3(245.0 / 255.0));
  gl_FragColor = vec4(col, 1.0);
}`

/**
 * Direction-02.md §1 glow: the mask the ink print pass glazes from. One 480 x 270 target, drawn when a shot is cut to
 * or a caster moved, never per frame: the lit faces seen in tCol (family 5: r the warm ones, g the jade ones) under a
 * gaussian of sigma 32u, gathered in one pass (17 x 17 taps, 10u apart). No full-size target, no bloom.
 */
export const GLOW_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tCol;
uniform vec2 uRes; // this target, px
uniform vec2 uTap; // 10u, in uv of the frame
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 acc = vec2(0.0);
  float sum = 0.0;
  for (int j = -8; j <= 8; j++) {
    for (int i = -8; i <= 8; i++) {
      vec2 d = vec2(float(i), float(j));
      float w = exp(-dot(d, d) / 20.48); // 2 sigma^2 with sigma 3.2 taps
      vec4 c = textureLod(tCol, uv + d * uTap, 0.0);
      float code = floor(c.a * 255.0 + 0.5);
      float lit = abs(mod(code, 8.0) - 5.0) < 0.5 ? 1.0 : 0.0;
      acc += w * lit * (c.r > c.g ? vec2(1.0, 0.0) : vec2(0.0, 1.0));
      sum += w;
    }
  }
  gl_FragColor = vec4(acc / sum, 0.0, 1.0);
}`

/**
 * Amendment 01 §A7 `info().wall`: the wall's zones as the aux pass wrote them, read into one 480 x 270 target on demand
 * (never per frame). r: core, g: mid, b: the pixel's luminance as a fraction of jade's.
 */
export const WALL_MEASURE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tCol;
uniform vec2 uRes;
uniform float uJadeLum;
float lin(float v) { return v <= 0.04045 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4); }
void main() {
  vec4 c = textureLod(tCol, gl_FragCoord.xy / uRes, 0.0);
  float code = floor(c.a * 255.0 + 0.5);
  float l = (0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b)) / uJadeLum;
  gl_FragColor = vec4(abs(code - 21.0) < 0.5 ? 1.0 : 0.0, abs(code - 14.0) < 0.5 ? 1.0 : 0.0, min(l, 1.0), 1.0);
}`
