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
import { TAPER } from './breaks'
import type { Palette } from './inks'

/** The dry breaks' slits the print pass can hold: two breaks of nine. */
export const SLITS = 28
/** Amendment 07 §1(c), (d): the floor's strokes, the dry passes on objects (four of six slits) the print pass can hold. */
export const STROKES = 6
export const DRY = 24

export const SS = 2

export const AUX_VERT = /* glsl */ `
in float aK;
out vec3 vN;
out float vD;
out vec2 vUv;
out float vK;
out float vWy; // run 4 (amendment 03 §5b (4)): its height in the world: what stands under the water's surface is not drawn (auxFrag uSea)
void main() {
  vWy = (modelMatrix * vec4(position, 1.0)).y;
  vN = normalMatrix * normal; // no non-uniform scale anywhere in the scene
  vUv = uv;
  vK = aK;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vD = -mv.z;
  gl_Position = projectionMatrix * mv;
}`

/** `body` may rewrite `col`, `fam`, `wt`, `id` per fragment (sheet marks, sleeve fronts); `head` declares its uniforms. */
export const auxFrag = (body = '', head = '', pal: { readonly [K in keyof typeof HEX]: string } = HEX): string => /* glsl */ `
precision highp float;
layout(location = 0) out highp vec4 oND;
layout(location = 1) out highp vec4 oCol;
layout(location = 2) out highp vec4 oFlag; // r = 1 brushed + 2 round + 4 * warp (0..3) + 16 protected + 32 * its group in the opening; g = the wash's grade (amendment 10: byte 127 body, 0 the load token, 254 the lift token); b = its strokes; a = its travel t
uniform vec3 uFlag;
uniform vec3 uCol;
uniform vec3 uAux; // family, line weight, part id
uniform vec4 uP;   // per-material parameters for procedural bodies
uniform float uD0;
uniform float uMir; // direction 04 amendment 01 §3: 1 while the scene is drawn a second time, mirrored under the water
uniform vec4 uWipe;    // run 4 (amendment 06 §3): the tea view's cup covers what stands under it: a round on this target (centre, radius, px; 0: none)
uniform vec4 uWipeIds; // the two runs of part ids it covers (the player, the crate)
uniform float uSea; // amendment 03 §5b (4): the water's surface, world mm (far below everything in the looks that have none)
in float vWy;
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
const vec3 C_TOP_SHADE = ${glsl(pal.topShade)};
${head}
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 col = uCol;
  float fam = uAux.x;
  float wt = uAux.y;
  float id = uAux.z;
  float stk = uFlag.z; // amendment 08 §1: the strokes that lie on this fragment (bits 1, 2, 4), 8 a lap, 16 a load
  float tv = 0.0; // amendment 10 §1(a): the travel t of the wash that lies here (0 where the brush lands, 1 where it leaves)
  float gv = 0.0; // its grade: -1 the load token, 0 the body, 1 the lift token
  bool mirKeep = false; // a mark that has a mirror image in the pool (the gourd's figure)
  ${body}
  // amendment 06 §3 (run 4): the player and the crate go under the arriving cup as a round that opens from its lip, never in one frame
  if (uWipe.z > 0.0 && ((abs(id) >= uWipeIds.x && abs(id) <= uWipeIds.y) || (abs(id) >= uWipeIds.z && abs(id) <= uWipeIds.w)) && distance(gl_FragCoord.xy, uWipe.xy) < uWipe.z) discard;
  // amendment 03 §5b (4): a thing stands IN the water: its part under the surface is not drawn, nor that part's mirror image above it
  if (uMir > 0.5 ? vWy > uSea + 0.05 : vWy < uSea - 0.05) discard;
  // a mirrored fragment is flagged by its depth's sign (the print pass lights it at its true point); marks and the old wall have no mirror image
  if (uMir > 0.5 && ((id < 0.0 && !mirKeep) || (fam > 5.5 && fam < 6.5))) discard;
  oND = vec4(n.xy, (uMir > 0.5 ? -1.0 : 1.0) * (vD - uD0) * 0.001, id);
  oCol = vec4(col, (fam + 8.0 * wt) / 255.0);
  oFlag = vec4((uFlag.x + 32.0 * uFlag.y) / 255.0, floor(127.5 + 127.0 * clamp(gv, -1.0, 1.0)) / 255.0, stk / 255.0, clamp(tv, 0.0, 1.0));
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
uniform sampler2D tMap;
uniform float uRow;`
/**
 * Sleeve front: the cover painter's poster texture, bytes as painted. uP.x = 1 when the record is out:
 * the cover stays and a die-cut window opens on the empty sleeve (uP.y its radius, uP.z the ring's width, in uv).
 * uP.w = 1 on the highlighted sleeve (amendment 02 §B5): its spine band, the cover's top 0.14, prints jade
 * where it is paper and ink where it is printed (the type, the rule, and the disc, which would be lost on jade).
 * uP.w = -1 on a sleeve shut in the row: the top tenth of its cover, all of it that could show, stays bare paper.
 * Direction 03 §2 (who is brightest), ink look (uRow > 0): a sleeve that is not the raised one prints its paper in `row`:
 * the cover's share of `sheet` (how far it stands from `top` toward `sheet`) is moved to `row`, so its inks keep their places.
 */
export const COVER_BODY = /* glsl */ `
  col = texture(tMap, vUv).rgb;
  // run 4 (amendment 02 §4): a cover names itself to the print pass (gv 1: its paper is set down to row; 0.5: it prints its own paper) and says how far across it a point is (tv)
  gv = uRow > 0.5 && uP.w < 0.5 ? 1.0 : 0.5;
  tv = vUv.x;
  // direction 04 §6: uP.w + 0.25 where the cover is in view: the strip's title (left of its numeral) is its own ground
  if (fract(uP.w + 1.0) > 0.1 && vUv.y > 0.9 && vUv.x < 0.72) col = texture(tMap, vec2(vUv.x, 0.994)).rgb;
  if (uRow > 0.5 && uP.w < 0.5 && distance(col, C_JADE) < 0.02) col = C_JADE_DEEP;
  if (uP.w > 0.5 && vUv.y > 0.86) col = mix(C_INK, C_JADE, clamp((col.r - C_INK.r) / (C_SHEET.r - C_INK.r), 0.0, 1.0));
  if (uP.w < -0.5 && vUv.y > 0.9) col = C_SHEET;
  float hole = length(vUv - 0.5);
  if (uP.x > 0.5 && hole < uP.y + uP.z) col = hole < uP.y ? C_RULE : C_INK;
  if (uRow > 0.5 && uP.w < 0.5) col += clamp(dot(col - C_TOP, C_SHEET - C_TOP) / dot(C_SHEET - C_TOP, C_SHEET - C_TOP), 0.0, 1.0) * (C_ROW - C_SHEET);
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
 * A steam stroke (amendment 06 §1): `sheet`, no line, no tide; one whole stroke that tapers to nothing at both ends, its
 * top third a dry break: two slits along it, one after the other, the ground showing through (a stroke 9u wide holds no
 * two side by side: each leaves a thread of 1.2 px or more on both sides, or it would print as dots). vUv.x runs 0..1
 * across the stroke, vUv.y up it. uP.y = the stroke's seed. Nothing of it prints under 1.6 px wide.
 */
export const STEAM_BODY = /* glsl */ `
  float wpx = 1.0 / max(length(vec2(dFdx(vUv.x), dFdy(vUv.x))) * float(${SS}), 1e-4); // the stroke's width here, device px
  if (wpx < 1.6 || vUv.y > 1.0 - uP.w) discard; // uP.w: the share of it not yet drawn, from its tip (§4 Arrive)
  for (int i = 0; i < 2; i++) {
    vec2 key = vec2(uP.y + float(i) * 7.3, 1.0);
    float c = 0.44 + 0.12 * hash(key);                                              // its middle, across the stroke
    float t0 = i == 0 ? 0.668 + 0.02 * hash(key + vec2(0.0, 1.0)) : 0.79;          // the top third, one after the other
    float t1 = i == 0 ? 0.775 : 0.86 + 0.02 * hash(key + vec2(0.0, 2.0));
    float tm = (vUv.y - t0) / (t1 - t0);
    float hw = (1.0 + 0.2 * hash(key + vec2(0.0, 3.0))) * min(1.0, min(tm, 1.0 - tm) / 0.3); // half its width, px
    if (tm > 0.0 && tm < 1.0 && hw >= 0.8 && abs(vUv.x - c) * wpx < hw && min(c, 1.0 - c) * wpx - hw >= 1.2) discard;
  }
`

/** §A3 Arrive: the bar of light, behind the glass: x at the wall's foot, half its width (mm; 0: none), its lean (mm per mm of height), its place between flank (0) and core (1). */
const BAR = /* glsl */ `
uniform vec4 uBar;
bool inBar(float x, float up) { return abs(x - uBar.x - up * uBar.z) < uBar.y; }`
export const WALL_HEAD = /* glsl */ `
uniform sampler2D tMap; // the leaves, hard masks: r near, g mid, b far (screen.ts)
${BAR}
uniform vec4 uCore;     // the core: x0, x1, y0 (mm); w: the wall's left end of the leaves (mm)
uniform vec3 uFall;     // the width of the fall around it, mm: to the left, to the right, below
uniform vec3 uLum;      // the flank's and the core's place between flank (0) and core (1); z = 1: the leaves are drawn
uniform vec4 uTile;     // the leaf tile on the wall: x0, y0, width, height (mm)
uniform vec3 uSize;     // the wall: width, height, y0 (mm)
uniform vec3 uTone[4];  // the wall's flat tokens: before it comes on, flank, mid, core
uniform vec3 uUnder[4]; // the token one step under each
uniform vec3 uLeaf[2];  // the near and the middle leaves' tokens
uniform float uMm;      // mm per device px where the shot's subject stands
${NOISE}`
/**
 * The glass wall (amendment 01 §A1; amendment 04 §4; amendment 06 §1, §2): flat tokens only. The flank, and the lit
 * panel behind the deck (the core): one wash on the wall, a tide line inside about half of its edge, in unequal runs,
 * and no dry break (its foot is a plain edge: the print pass's tooth moves it). Before it the leaves, boneless strokes
 * at two depths: near the darkest token, the middle one step lighter; they cast no shadow on the wall. uP.xy: each
 * layer's sway, mm. The zone is written for the measure pass: core family 6 weight 2, its fall weight 1, flank weight 0.
 */
export const WALL_BODY = /* glsl */ `
  vec2 w = vec2((vUv.x - 0.5) * uSize.x, uSize.z + vUv.y * uSize.y);
  // amendment 08 §5: the core is the low band behind the table: between uCore.x and .y, from the wall's foot up to uCore.z
  float d = length(max(vec2(max((uCore.x - w.x) / uFall.x, (w.x - uCore.y) / uFall.y), (w.y - uCore.z) / uFall.z), 0.0));
  float k = d <= 0.0 ? uLum.y : uLum.x;
  // the bar of light crosses the flank only (§A3)
  if (d >= 1.0 && inBar(w.x, w.y - uSize.z)) k = max(k, uBar.w);
  int flank = uLum.x < -0.5 ? 0 : 1;
  int ti = k < -0.5 ? 0 : k < 0.25 ? 1 : k < 0.75 ? 2 : 3;
  col = uTone[ti];
  // amendment 10 §1(g): the band is no cut shape: the wall's wash lifts into it. Its head: the flank's token to row to the
  // band's over 120u, no edge; its side toward the lantern: the same grade over 60u (10 §1(g)'s shortest: at 160 and 120 the
  // head read as an airbrushed glow); its side toward the crate: a hard wet
  // edge with its tide line, in runs. By night the band's token is the wall's and nothing shows.
  int tc = uLum.y < -0.5 ? 0 : uLum.y < 0.25 ? 1 : uLum.y < 0.75 ? 2 : 3;
  float band = 0.0;
  if (distance(uTone[tc], uTone[flank]) > 0.01 && w.x > uCore.x) {
    float wy = w.y + 5.0 * sin(w.x / 23.0) + 3.0 * sin(w.x / 11.0);
    band = min(clamp((uCore.z + 60.0 - wy) / 120.0, 0.0, 1.0), clamp((uCore.y + 30.0 - w.x) / 60.0, 0.0, 1.0));
    if (band > 0.0) {
      col = tc == 3 ? (band < 0.5 ? mix(uTone[flank], C_ROW, 2.0 * band) : mix(C_ROW, uTone[3], 2.0 * band - 1.0)) : mix(uTone[flank], uTone[tc], band);
      if (w.x - uCore.x < 2.5 * uMm && band > 0.5 && vnoise(vec2(w.y / (55.0 * uMm), 3.0)) > 0.46) col = uUnder[flank];
    }
  }
  if (uLum.z > 0.5 && w.x > uCore.w) {
    vec2 tuv = (w - uTile.xy) / uTile.zw;
    if (texture(tMap, tuv + vec2(uP.y / uTile.z, 0.0)).g > 0.5) { col = uLeaf[1]; stk = 128.0; }
    if (texture(tMap, tuv + vec2(uP.x / uTile.z, 0.0)).r > 0.5) { col = uLeaf[0]; stk = 128.0; }
  }
  // the wall is no lit part (it feeds no glaze); the measure pass reads its zones: core weight 2, its fall 1, flank 0
  fam = 6.0;
  wt = d <= 0.0 && uLum.y > 0.75 ? 2.0 : d < 1.0 ? 1.0 : 0.0;
  if (stk < 100.0 && band > 0.0) { stk = 64.0; tv = 1.0 - band; }
`
export const PANEL_HEAD = /* glsl */ `
uniform vec3 uLit; // the panel under the bar of light
${BAR}`
/**
 * The panel before the wall's left flank (§A1): the flank's token, flat. uP: x0, width, height (mm). Round 6: its ribs,
 * ruled strokes rising from the wall's foot, are gone (amendment 06 §1's "no comb").
 */
export const PANEL_BODY = /* glsl */ `
  vec2 w = vec2(uP.x + vUv.x * uP.y, vUv.y * uP.z);
  if (inBar(w.x, w.y)) col = uLit;
`
/**
 * A record's top in the ink look. Lead-in 151-146 mm and run-out 66-59 ink; five 16 mm bands between, parted by 1 mm
 * ink grooves. Direction 03 §2 (jade's job, who is brightest): the disc on the platter is lit `jade` (family 5, as the
 * platter's mat is); with a band under the stylus (uP.x, 0 outermost; -1 none) that band alone is `jade` and the
 * others stand in its shade, `jadeDeep`. vUv is the cap's (rim at 0.5).
 */
export const RECORD_BODY = /* glsl */ `
  float r = length(vUv - 0.5) * 315.0;
  float k = (146.0 - r) / 16.0;
  // direction 04 amendment 03 §4: the whole top is jade stone (family 7: the stone function of light.ts lays its bands, gaps, clear ring, overhang and sheen); C_JADE marks the playing band
  // (amendment 07 §1: with no band under the stylus every band is the body's own tone: the playing one alone stands over the others)
  col = k > 0.0 && k < 5.0 && abs(floor(k) - uP.x) < 0.5 ? C_JADE : C_JADE_DEEP;
  fam = 7.0;
  // amendment 09 section 8, the handover from the projects page: the first beat shows the bar's own record form in flat tokens (uP.y 1: the darker jade, a jade
  // rim, ink grooves and inner ring, a pale label field), and the lit stone takes it over from the label outward as uP.y falls to 0
  float rn = r / 157.5;
  if (uP.y > 0.0 && rn > 1.0 - uP.y) {
    fam = 5.0;
    col = abs(rn - 0.62) < 0.02 || abs(rn - 0.68) < 0.0075 || abs(rn - 0.8) < 0.0075 || abs(rn - 0.86) < 0.0075 || abs(rn - 0.94) < 0.0075 ? C_INK : rn > 0.94 ? C_JADE : rn < 0.56 ? C_SHEET : C_JADE_DEEP;
  }
`
/**
 * The lantern's shade. Light theme: one 12 mm paper stripe down a meridian (uP.x on, uP.y where around). Round 5: the
 * first and the last of its eight rings (vUv.y runs up its profile) are ink collars, flat and unlit, as a paper
 * lantern's two ends are: less of it is lit.
 */
export const SHADE_BODY = /* glsl */ `
  // Direction 04 amendment 09 §4 (the owner: "the lines on the lantern make it less realistic"): no line on the paper at all. The shade is a mark
  // (a negative id: the print pass lays it flat as written here, with no contour and no light of its own, and keeps its mirror image); its roundness
  // is tone alone. By night, lit from inside: a glow core 0.20 of the radius (amendment 17 row 3: 0.35 before, a flat core), 0.08 of the height under the middle; one cosine from it to warm at
  // 0.6 of the radius and on to warm carried 45% toward bed at the limb (by the face's turn from the lens: the fall follows the true outline);
  // toward each pole the same fall, at the limb's tone 0.15 of the height from the cap; one soft crescent on the side away from the post,
  // 1.10:1, no edge. By day, unlit: three tones of its red on 15% ramps. Its ink caps are the first and the last 9% of its height.
  tv = vUv.y;
  id = -abs(id);
  mirKeep = true;
  fam = 2.0;
  wt = 0.0;
  if (vUv.y < 0.09 || vUv.y > 0.91) col = C_INK;
  else {
    float rho = sqrt(max(0.0, 1.0 - n.z * n.z));
    float pole = 0.5 - 0.5 * cos(3.14159 * clamp((abs(vUv.y - 0.5) - 0.1) / 0.16, 0.0, 1.0));
    if (uP.x > 0.0) {
      float limb = 0.5 - 0.5 * cos(3.14159 * clamp((rho - 0.6) / 0.4, 0.0, 1.0));
      float core = 0.5 + 0.5 * cos(3.14159 * clamp((length(n.xy + vec2(0.0, 0.16)) - 0.20) / 0.40, 0.0, 1.0)); // (on the frame, by the face's turn: laid by the height along the shade its lower edge was a step where the globe turns under)
      vec3 c = mix(mix(uCol, C_GLOW, core), mix(uCol, C_BED, 0.45), 1.0 - (1.0 - limb) * (1.0 - pole));
      float cres = sin(3.14159 * clamp((rho - 0.5) / 0.45, 0.0, 1.0));
      c *= 1.0 + 0.05 * cres * cres * smoothstep(0.1, 0.7, n.x);
      col = mix(mix(C_BED, uCol, 0.18), c, 0.3 + 0.7 * uP.x);
    } else {
      vec3 c = mix(uCol, mix(uCol, C_SHEET, 0.14), smoothstep(0.2, 0.35, 0.8 * n.y - 0.45 * n.x));
      col = mix(c, mix(C_INK, uCol, 0.62), 1.0 - (1.0 - smoothstep(0.7, 0.85, rho)) * (1.0 - pole));
    }
  }
`
/** A glyph cut from a canvas's alpha, in the material's own colour. */
export const GLYPH_BODY = /* glsl */ `
  if (texture(tMap, vUv).a < 0.5) discard;
`

/**
 * The ink look's print pass. Same buffers as PRINT_FRAG; no line screen. Amendment 04 §4, brush and wash: the player
 * and its records are drawn tight (a brush line on every silhouette, edges as the geometry gives them); the room is
 * washed. A washed part (tCol.a's top bit), the wall and the floor are `loose`: the paper's tooth, a static field,
 * displaces their boundaries; every loose pixel is one token hex (no blend); where a wash meets open ground a tide line
 * runs inside about half of its edge, one step down the `LAD` ladder from the darker of the two; a washed object carries
 * a line on its shade edges only. Amendment 06 §1: a floor wash (the pool, a cast shadow) runs dry once, where it lies
 * farthest from the light: ground shows through it in a few slits (breaks.ts). No grain in a fill.
 * tCol.a = family + 8 * weight + 32 * rim colour + 128 * washed. `floorY`: the floor's height, mm.
 * `cand` (amendment 11, harness only): a bake-off candidate's code (bakeoff.ts); without it the source is the default picture's, byte for byte.
 */
export const inkPrintFrag = (pal: Palette, theme: 'dark' | 'light', floorY: number, cand: { head: string; body: string } = { head: '', body: '' }): string => /* glsl */ `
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
uniform float uOnly;    // diagnostic masks: tops, wall, field, slab, unshadowed slab
uniform float uMeasureId;
uniform vec4 uHot;
uniform vec3 uCam;        // the floor point under a pixel: uCam + t * (uRay0 + x * uRayX + y * uRayY)
uniform vec3 uRay0;
uniform vec3 uRayX;
uniform vec3 uRayY;
uniform vec4 uHalo; // centre and radii in device pixels, bottom-left origin
uniform vec4 uFloor; // neutral ellipse: centre xz and semiaxes, mm
uniform vec2 uFlat;        // the glass wall's part id and the ribbed panel's: neither outlines itself
uniform float uWall;       // 1: the glass wall is on (0 only before it comes on, §A3 Arrive)
uniform vec4 uPool;        // round 5, the lantern's light on what stands under it: its axis x, z (mm), the pool's radius (mm; 0: none), the shade's foot over the floor (mm)
uniform float uFocal;      // the lens's focal length, device px: a pixel at view depth d stands at uCam + ray * (d / uFocal)
uniform mat4 uVP;          // world to clip
uniform vec2 uKey;         // the light on the frame, device px from the bottom-left (by day: far over the frame's top)
uniform vec2 uMm;          // mm per device px where the shot's subject stands, and the sine of the lens's pitch
uniform vec4 uSlitA[${SLITS}]; // amendment 06 §1, a slit of a dry break on the floor (mm): its middle x, z and its direction (unit)
uniform vec4 uSlitB[${SLITS}]; // its half length and half width, mm (0: none), and the half width under which it is not printed (under 1.6 px)
uniform vec4 uBandA[4];    // a break's band on the floor (measurement, mask 'runout'): a corner x, z; z = 1: there is one
uniform vec4 uBandB[4];    // the rows that take a floor point from that corner to the band's own 0..1 square
uniform sampler2D tFlag;   // amendment 07: the parts' brush flags (auxFrag oFlag)
uniform sampler2D tLine;   // amendment 07 §1(a): the brush line's ribbons (lines.ts): r = cover, g = ink by night
uniform float uStage[4];   // §4 Arrive, per group: 0 not painted yet, 1 its light tones, 2 whole
uniform float uHaloStep;   // §4 Arrive: 0 no halo, 1 its first step, 2 both
uniform vec4 uStrokeA[${STROKES}]; // §1(c), a stroke of a floor wash (mm): its middle x, z and its bearing (unit)
uniform vec4 uStrokeB[${STROKES}]; // its half length and half width (0: none), its wash (0: the pool, about the lantern's axis; 1: a cast shadow), its group
uniform vec4 uDryA[${DRY}];  // §1(d), a slit of a dry pass on an object, u on the frame from its top centre (y up): its middle and its direction
uniform vec4 uDryB[${DRY}];  // its half length and half width (0: none), the half width under which it is not printed, its pass
uniform vec4 uDryP[4];     // a pass: its part ids from, to; its face's view normal x, y (9: any face: a round body's shade stroke)

const vec3 FIELD = ${glsl(pal.bed)};
const vec3 W1 = ${glsl(pal.row)};
const vec3 W2 = ${glsl(pal.top)};
const vec3 W3 = ${glsl(pal.topShade)};
const vec3 INK = ${glsl(pal.ink)};
const vec3 JADE = ${glsl(pal.jade)};
// amendment 04 §4.1: the steps, darkest first
const vec3 LAD[6] = vec3[6](${(theme === 'dark' ? [pal.ink, pal.bed, pal.topShade, pal.top, pal.row, pal.glass] : [pal.ink, pal.jadeDeep, pal.topShade, pal.top, pal.row, pal.bed]).map(glsl).join(', ')});
// direction 03 §2 (H3, open point g): the lantern's pool on what stands under it is light, not a stain. Round 5: the slab
// within this share of the pool's radius is lit (one token step)
const float POOL_LIT = 0.35;
// amendment 10 §1(h): the floor's ladder from the bare floor up: a wash's place on it is graded between neighbours
const vec3 FL[4] = vec3[4](${theme === 'dark' ? 'FIELD, W3, W2, W1' : 'FIELD, W1, W2, W3'});
const float MARK = -4000.0; // a part id under this is a mark (marks.ts MARK_ID)
const float FLOOR_Y = ${floorY.toFixed(1)};
${NOISE}

// silhouette or part boundary between two taps (a negative id is never outlined)
bool differ(vec4 a, vec4 b) {
  float ia = abs(a.w);
  float ib = abs(b.w);
  if (abs(ia - ib) > 0.5) return a.w > -0.5 && b.w > -0.5 && (min(ia, ib) < 0.5 || abs(a.z - b.z) > 0.006);
  return ia > 0.5 && (ia < uFlat.x || ia > uFlat.y) && abs(a.z - b.z) > 0.04;
}
bool hot(float id) {
  float a = abs(id);
  return (a >= uHot.x && a <= uHot.y) || (a >= uHot.z && a <= uHot.w);
}
void decode(float a, out float fam, out float wt, out float rim, out float soft) {
  float code = floor(a * 255.0 + 0.5);
  soft = floor(code / 128.0);
  code -= soft * 128.0;
  rim = floor(code / 32.0);
  code -= rim * 32.0;
  wt = floor(code / 8.0);
  fam = code - wt * 8.0;
}
vec3 darker(vec3 c) { return distance(c, W1) < 0.01 ? W2 : distance(c, W2) < 0.01 ? W3 : INK; }
// a token's step on the ladder; 6: none of them (paper, jade, the accent: lighter than any ground)
int stepOf(vec3 c) {
  for (int i = 0; i < 6; i++) if (distance(c, LAD[i]) < 0.01) return i;
  return 6;
}
// one step down the ladder (a round body's shade stroke); paper and the accents step to row
// (amendment 08: by day the step under topShade is jadeDeep, the accent's: a topShade body keeps its hue, its bone stroke is its shade)
vec3 stepDown(vec3 c) { int at = stepOf(c); return at == 6 ? W1 : at == 2 && uDark < 0.5 ? c : at > 0 ? LAD[at - 1] : c; }
// (by day the step over ink is jadeDeep, which is the accent's: a slit in an ink face shows topShade)
vec3 stepUp(vec3 c) { int at = stepOf(c); return at == 0 && uDark < 0.5 ? LAD[2] : at < 5 ? LAD[at + 1] : c; }
// amendment 07: a part's brush flags
float flagsAt(vec2 uv) { return mod(floor(textureLod(tFlag, uv, 0.0).r * 255.0 + 0.5), 32.0); }
float warpOf(float fl) { return mod(floor(fl / 4.0), 4.0); }
// §4 Arrive: a part not painted yet shows the bare ground; at its first step only its light tones (top and lighter, paper, the accents)
vec3 gate(vec3 c, vec2 uv) { return c; }
// amendment 08 §1(d): one step deeper (farther from bed), and only where that is still a mid tone: by day on row and
// top, by night on topShade and top
vec3 deeper(vec3 c) {
  if (uDark > 0.5) return distance(c, W3) < 0.01 ? W2 : distance(c, W2) < 0.01 ? W1 : c;
  return distance(c, W1) < 0.01 ? W2 : distance(c, W2) < 0.01 ? W3 : c;
}
// amendment 10 §1(a): one step toward bed (a stroke's lift token); by night topShade is the ground an object's strokes lie on: no lift under it
vec3 lighter(vec3 c) {
  if (uDark > 0.5) return distance(c, W1) < 0.01 ? W2 : distance(c, W2) < 0.01 ? W3 : c;
  return distance(c, W3) < 0.01 ? W2 : distance(c, W2) < 0.01 ? W1 : distance(c, W1) < 0.01 ? FIELD : c;
}
// a wash's grade: a linear mix between two neighbouring ladder tokens: g -1 the load token, 0 the body, 1 the lift token
vec3 grade(vec3 c, float g) { return g < 0.0 ? mix(c, deeper(c), min(-g, 1.0)) : mix(c, lighter(c), min(g, 1.0)); }
// what a part is to a wash's edge: 0 the floor, 1 the wall, 2 the ribbed panel, 3 an object. Ground is whatever ranks lower.
float rankOf(float id) {
  float a = abs(id);
  return a < 0.5 ? 0.0 : abs(a - uFlat.x) < 0.5 ? 1.0 : abs(a - uFlat.y) < 0.5 ? 2.0 : 3.0;
}
// the flat tone of a surface that is not the floor: sh = cast shadow on a top
vec3 tone(vec4 cc, float fam, float wt, float sh) {
  if (fam < 1.5) return wt < 0.5 ? W1 : wt < 1.5 ? W2 : wt < 2.5 ? W3 : INK;
  // a top is its own wash (wash2, or the slab's wash3); amendment 08 §2: by night the slab top is one hex (no cast shadow printed on it)
  if (fam > 2.5 && fam < 3.5) return mix(cc.rgb, darker(cc.rgb), sh * (1.0 - uDark));
  return cc.rgb;
}
// round 5: toward what stands about a place: the sum of the eight directions, r px out, along which a part differs from
// nd (with me over 0: only ground, a part of a lower rank). Zero: nothing does.
vec2 sumDir(vec2 uv, vec4 nd, float r, float me) {
  vec2 s = vec2(0.0);
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.7853982;
    vec2 d = vec2(cos(ang), sin(ang));
    vec4 t = textureLod(tND, uv + d * (uPx / uRes) * r, 0.0);
    if (differ(nd, t) && (me < 0.0 || rankOf(t.w) < me)) s += d;
  }
  return s;
}

float gLine = 0.0; // measurement (mask 'line'): a tap of this pixel printed the brush line
float gDry = 0.0;  // measurement (mask 'runout'): a tap of this pixel lies in a slit of an object's dry pass
float gProt = 0.0; // amendment 08: 1 within 6u of a protected part (the disc, a label, a cover, the single, the lantern's body)
vec2 gUv = vec2(0.0); // amendment 08 (measurement, mask 'strokes'): where this tap was read, the tooth applied
float gRun = 1.0;  // amendment 06 §1: the tide line stands on about half of an edge, in unequal runs: 1 where it does
// one tap; q = this pixel in u from the frame's top centre; dv = the tooth's displacement, uv. Returns the colour, and 1 if it is loose.
vec4 tap(vec2 uv, vec2 q, vec2 dv, float sh, vec3 floorC, vec2 gk, float pk) {
  vec2 uv0 = uv;
  vec4 nd = textureLod(tND, uv, 0.0);
  vec4 cc = textureLod(tCol, uv, 0.0);
  float fam; float wt; float rim; float soft;
  decode(cc.a, fam, wt, rim, soft);
  // amendment 01 §A3: a mark (marks.ts) prints its token flat: no line, no glaze
  gUv = uv;
  if (nd.w < MARK) return vec4(cc.rgb, 0.0);
  // loose: read through the tooth, unless that would move a tight part's edge
  bool loose = abs(nd.w) < 0.5 || fam > 5.5 || soft > 0.5;
  // amendment 10 §2, one line per edge: the half of a protected part's contour that lies on loose ground (the floor, the
  // wall, a wash behind the part) is found here, in place: the tooth moved it, and printed a second, broken line 2 to 6u off
  if (loose && gProt > 0.5) {
    for (int i = 0; i < 8; i++) {
      float ang = float(i) * 0.7853982;
      vec2 at = uv + vec2(cos(ang), sin(ang)) * (0.875 * uU / uRes);
      vec4 s = textureLod(tND, at, 0.0);
      if (flagsAt(at) > 15.5 && differ(nd, s) && (abs(nd.w) < 0.5 || s.z < nd.z)) {
        gLine = 1.0;
        return vec4(hot(s.w) || mod(floor(textureLod(tCol, at, 0.0).a * 255.0 + 0.5), 128.0) > 95.5 ? JADE : INK, 0.0);
      }
    }
  }
  if (loose) {
    // read through the tooth, unless that would move a tight part's edge. Amendment 08 §1 (07's warp is gone): a mass's
    // strokes lie in its own face; the tooth moves their edges with the part's. Within 6u of a protected part (gProt) an
    // object is read in place: no stroke, paper or tail moves there.
    vec4 nd2 = textureLod(tND, uv + dv, 0.0);
    vec4 c2 = textureLod(tCol, uv + dv, 0.0);
    float f2; float w2; float r2; float s2;
    decode(c2.a, f2, w2, r2, s2);
    loose = nd2.w >= MARK && (abs(nd2.w) < 0.5 || f2 > 5.5 || s2 > 0.5);
    if (gProt > 0.5 && ((abs(nd.w) > 0.5 && fam < 5.5) || (abs(nd2.w) > 0.5 && f2 < 5.5))) loose = false;
    if (loose) { uv += dv; nd = nd2; cc = c2; fam = f2; wt = w2; rim = r2; soft = s2; }
    loose = abs(nd.w) < 0.5 || fam > 5.5 || soft > 0.5;
  }
  float fl = flagsAt(uv);
  gUv = uv;
  vec4 flag = textureLod(tFlag, uv, 0.0);
  float stk = floor(flag.b * 255.0 + 0.5);
  // a cast shadow on a top is read where the top is read
  if (loose) sh = step(0.4, textureLod(tLit, uv, 0.0).a);
  vec3 c = fam < 0.5 ? floorC : tone(cc, fam, wt, sh);
  bool top = fam > 2.5 && fam < 3.5;
  vec2 away = normalize(gl_FragCoord.xy - uKey);
  // Amendment 07 §1(c): a one-tone round body takes one flat shade stroke on the side away from the light, one step darker.
  bool shaded = mod(floor(fl / 2.0), 2.0) > 0.5 && dot(nd.xy, away) > 0.3;
  if (shaded) c = stepDown(c);
  // amendment 08 §1(c): and its paper: the stroke leaves a crescent bare on the side toward the light
  if (mod(floor(fl / 2.0), 2.0) > 0.5 && dot(nd.xy, -away) > 0.66) c = uDark > 0.5 ? W3 : FIELD; // (10 §1(f): by night the ground is topShade)
  // amendment 10 §1: the wash grades (its load, its lift, a lap, a tide line), laid when the part's group takes its second layer (§3)
  vec3 cb = c; // its body's token: the print pass's own tide line steps from this
  float gvv = (floor(flag.g * 255.0 + 0.5) - 127.0) / 127.0;
  if (abs(gvv) > 0.004 && uStage[int(floor((flag.r * 255.0 + 0.5) / 32.0))] > 1.5) c = grade(c, gvv);
  // §1(d): a dry pass on an object: the wash under the stroke shows through a few slits (one step up the ladder)
  if (abs(nd.w) > 0.5 && fl > 0.5) {
    vec2 qd = q + (uv - uv0) * uRes / uU;
    for (int i = 0; i < ${DRY}; i++) {
      vec4 B = uDryB[i];
      if (B.x <= 0.0) continue;
      vec4 P = uDryP[int(B.w + 0.5)];
      if (abs(nd.w) < P.x - 0.5 || abs(nd.w) > P.y + 0.5 || (P.z > 8.0 ? !shaded : distance(nd.xy, P.zw) > 0.25)) continue;
      vec2 d = qd - uDryA[i].xy;
      float t = abs(dot(d, uDryA[i].zw)) / B.x;
      float hw = B.y * min(1.0, (1.0 - t) / ${TAPER.toFixed(2)});
      if (t < 1.0 && hw >= B.z && abs(dot(d, vec2(-uDryA[i].w, uDryA[i].z))) < hw) { c = stepUp(c); gDry = 1.0; break; }
    }
  }
  float me = rankOf(nd.w);

  // the edges about this place: a part boundary within 1.6 px (the line), and for a wash open ground within 2.5 px (the tide)
  vec2 tx = uPx / uRes;
  bool sil = false;
  bool jade = hot(nd.w);
  vec4 other = nd;
  vec2 ouv = uv;
  vec2 o1 = vec2(0.0);
  vec2 osum = vec2(0.0);
  bool tide = false;
  vec2 tsum = vec2(0.0);
  vec2 tuv = uv;
  float trank = 0.0;
  // round 5: a washed part's line stands whole on its own side, to 3.2 px in from the edge: the edge is looked for that far
  float reach = loose && soft > 0.5 ? 3.3 : 1.6;
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.7853982;
    vec2 d = vec2(cos(ang), sin(ang));
    vec4 s = textureLod(tND, uv + d * tx * reach, 0.0);
    if (differ(nd, s)) {
      if (!sil) { other = s; ouv = uv + d * tx * reach; o1 = d; }
      sil = true;
      osum += d;
      if (hot(s.w)) jade = true;
    }
    if (loose && me > 0.5) {
      vec4 t = textureLod(tND, uv + d * tx * 2.5, 0.0);
      if (rankOf(t.w) < me && differ(nd, t)) {
        if (!tide) { tuv = uv + d * tx * 2.5; trank = rankOf(t.w); }
        tide = true;
        tsum += d;
      }
    }
  }
  if (sil) {
    vec4 oc = textureLod(tCol, ouv, 0.0);
    float of; float ow; float orim; float osoft;
    decode(oc.a, of, ow, orim, osoft);
    // the nearer part owns the edge (the floor owns none)
    bool own = abs(nd.w) > 0.5 && (abs(other.w) < 0.5 || other.z > nd.z);
    float ownRank = own ? me : rankOf(other.w);
    vec2 o = length(osum) > 0.3 ? normalize(osum) : o1; // toward the other part
    // the line: 1.0 to 3.2 px, half on each side of the edge, swelling and tapering over 200u or more (direction-02.md §1).
    // The weight is the place's, not the part's: both sides of an edge draw the same half, so the line's middle stays on the edge.
    float hw = 0.5 + 1.1 * (0.5 + 0.5 * sin((q.x + q.y * 0.37) * 0.018));
    float gap = 600.0;
    float phase = 400.0;
    bool washed = false;
    if (!jade && ownRank < 2.5) hw = 0.0; // the wall and the panel end in a tide line, not a drawn one
    // amendment 07 §1(a): a brushed part's line is the ribbon's (lines.ts), not this one; hover and highlight still outline it whole
    else if (!jade && mod(flagsAt(own ? uv : ouv), 2.0) > 0.5) hw = 0.0;
    else if (!jade && (own ? soft : osoft) > 0.5) {
      // amendment 04 §4.4, a washed object: no line on its lit edges; on its shade edges and undersides 1.0 to 3.2 px,
      // heaviest where the edge faces straight away from the light, to nothing as it turns to the light; one gap per 300u
      float shade = dot(own ? o : -o, away);
      // round 5: where the line begins is decided over 5 px of the edge, not at one place (a direction read off eight
      // taps wavers there, and left dots)
      for (int k = -1; k <= 1; k += 2) {
        vec2 n = sumDir(uv + vec2(-o.y, o.x) * tx * 2.5 * float(k), nd, reach, -1.0);
        shade = dot(n, n) > 0.09 ? min(shade, dot(own ? normalize(n) : -normalize(n), away)) : 0.0; // no edge there: under 5 px of line is none
      }
      hw = shade > 0.25 ? 0.5 + 1.1 * smoothstep(0.25, 0.9, shade) : 0.0;
      washed = true;
      gap = 300.0;
      phase = 20.0; // round 5: in MAIN at V16 a gap falls under the kettle's belly
    }
    // round 5: a loose pixel is one hex, read at one tap, so a part of a line under 1 px wide printed there as dots. A
    // washed part's line stands whole on its own side (1.0 to 3.2 px); a tight part's reaches a whole pixel onto loose
    // ground, or none.
    if (washed) hw = own ? 2.0 * hw : 0.0;
    // amendment 08 §1(f): a protected part keeps one closed contour, 1.75u wide, and nothing more
    else if (!jade && hw > 0.0) { hw = 0.875 * uU / uPx; gap = 1e9; }
    else if (loose && !own) hw = floor(hw + 0.25);
    // (amendment 10 §2: a protected part's contour on loose ground was laid in place, above: not again through the tooth)
    if (loose && !own && flagsAt(ouv) > 15.5) hw = 0.0;
    // amendment 06 §1, the dark steps: two sleeves of the row are parted by a 2u gap of rule (the night's line, row, is their own paper)
    bool parted = uDark > 0.5 && !jade && abs(rim - 1.0) < 0.5 && abs(orim - 1.0) < 0.5;
    if (parted) hw = 1.0;
    if (hw > 0.0 && mod(q.x + q.y * 0.37 + phase, gap) >= 10.0 && (differ(nd, textureLod(tND, uv + o * tx * hw, 0.0)) || differ(nd, textureLod(tND, uv + o1 * tx * hw, 0.0)))) {
      gLine = 1.0;
      // rim 3: the nearer part's lines are jade whatever stands behind
      bool mine = abs(other.w) < 0.5 || other.z > nd.z;
      if (jade || (rim > 2.5 && mine) || (orim > 2.5 && !mine)) return vec4(gate(JADE, mine ? uv : ouv), 0.0);
      // round 5: by night the line is W1 (row); on a washed part that is row or lighter (the kettle, the cup) it would be lost, and is ink
      bool pale = (own ? soft : osoft) > 0.5 && stepOf(own ? c : oc.rgb) > 3;
      // amendment 08 §1(f): no line under 3u wide is lighter than what it lies on: the thin line is ink in both themes (06's 2u sleeve gaps stay rule)
      return vec4(gate(parted ? W3 : INK, own ? uv : ouv), loose ? 1.0 : 0.0);
    }
  }
  // amendment 04 §4.2, the tide line: 2 to 3 px inside a wash where it meets open ground, one step darker than the
  // darker of the two; on an object only where no line is drawn (its lit edges)
  float lit = 0.0;
  if (tide && me > 2.5) {
    // round 5: and where the tide ends, likewise
    vec2 td = normalize(tsum + 1e-4);
    lit = dot(td, away);
    // (round 6: over 10 px, four places: under the slower tooth a tide of 1 px was left at a leg's foot)
    for (int k = -2; k <= 2; k++) {
      if (k == 0) continue;
      vec2 n = sumDir(uv + vec2(-td.y, td.x) * tx * 2.5 * float(k), nd, 2.5, me);
      lit = dot(n, n) > 0.09 ? max(lit, dot(normalize(n), away)) : 1.0;
    }
  }
  if (tide && lit <= 0.15 && gRun > 0.5) {
    int at = min(stepOf(cb), stepOf(trank < 0.5 ? FIELD : textureLod(tCol, tuv, 0.0).rgb));
    // (amendment 10 §1(d): one step deeper; by night that is the lighter one, and never bed inside an object)
    if (uDark > 0.5) c = deeper(cb);
    else if (at > 0 && at < 6) c = LAD[at - 1];
  }
  // The lantern's light stays on the slab top, not its legs or the floor; its halo on the wall is two flat steps.
  // Round 5, tokens only: the slab under the lantern is one step up the ladder where no shadow falls (a small patch: the
  // lamp ratio is a mean over it and the slab about it); the halo is the wall's next two steps, row and glass.
  // amendment 08 §5: the halo is one step up from the night wall
  if (fam > 5.5 && gk.x * uDark * uLamp > 0.0) c = W2;
  return vec4(gate(c, uv), loose ? 1.0 : 0.0);
}

${cand.head}void main() {
  vec2 p = floor(gl_FragCoord.xy);
  vec2 q = (p - vec2(0.5 * uRes.x, uRes.y)) / uU;
  vec2 c0 = (p + 0.5) / uRes;
  // the paper's tooth: static, anchored to the frame. Amendment 06 §1: it moves a wash's edge by 2 to 6u, in swells 40
  // to 160u long (a finer burr would break a slit's point into dots).
  vec2 pc = p / uU;
  vec2 dp = ((vec2(vnoise(pc / 22.0), vnoise(pc / 22.0 + 41.3)) - 0.5) * 5.0 + (vec2(vnoise(pc / 70.0 + 17.1), vnoise(pc / 70.0 + 63.9)) - 0.5) * 7.0) * uU;
  gRun = step(0.46, vnoise(pc / 55.0 + 7.7));
  vec2 dv = dp / uRes;
  // legibility beats ink on the player: 6u about a protected part nothing of an object's wash is moved
  for (int i = 0; i < 9; i++) {
    float ang = float(i) * 0.7853982;
    if (flagsAt((gl_FragCoord.xy + (i == 8 ? vec2(0.0) : vec2(cos(ang), sin(ang)) * 6.0 * uU)) / uRes) > 15.5) gProt = 1.0;
  }
  vec3 dir = uRay0 + uRayX * (gl_FragCoord.x + dp.x) + uRayY * (gl_FragCoord.y + dp.y);
  // the floor under this pixel (mm; meaningless over the horizon, where no floor is drawn)
  vec2 f = uCam.xz - dir.xz * (uCam.y / min(dir.y, -1e-4));
  // the same without the tooth: the streaks of a dry break are laid straight, only a wash's boundary is moved
  vec3 dir0 = uRay0 + uRayX * gl_FragCoord.x + uRayY * gl_FragCoord.y;
  vec2 f0 = uCam.xz - dir0.xz * (uCam.y / min(dir0.y, -1e-4));
  vec2 pe = (f - uFloor.xy) / uFloor.zw;
  float e = length(pe);
  float fe = fwidth(e);
  float g = step(0.4, textureLod(tGround, c0 + dv, 0.0).a);
  // round 5: a cast shadow under 3 px wide is not printed, nor a gap in one (the mask's hairlines printed as dots): a
  // pixel goes with the eight places 2 px about it when fewer than three, or more than five, are with it
  float gn = 0.0;
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.7853982;
    gn += step(0.4, textureLod(tGround, c0 + dv + vec2(cos(ang), sin(ang)) * 2.0 * uPx / uRes, 0.0).a);
  }
  if (g > 0.5 ? gn < 2.5 : gn > 5.5) g = 1.0 - g;
  // amendment 10: the shadow map leaves a lit hairline on the floor along the foot of what stands on it (it printed as a row of
  // paper dots in the wash): a floor place with an object 3.5 px to one side and the shadow 4 px to the other is in the shadow
  if (g < 0.5) {
    for (int i = 0; i < 8; i++) {
      float ang = float(i) * 0.7853982;
      vec2 d = vec2(cos(ang), sin(ang)) * uPx / uRes;
      if (rankOf(textureLod(tND, c0 + dv + d * 3.5, 0.0).w) > 2.5 && textureLod(tGround, c0 + dv - d * 4.0, 0.0).a >= 0.4) g = 1.0;
    }
  }
  if (uOnly > 8.5 && uOnly < 9.5) {
    float id = floor(abs(textureLod(tND, c0, 0.0).w) + 0.5);
    gl_FragColor = vec4(mod(id, 256.0), floor(id / 256.0), 0.0, 255.0) / 255.0;
    return;
  }
  if (uOnly > 5.5 && uOnly < 7.5) {
    // the pool as it is laid (its whole ellipse, before it runs dry) and the cast shadow
    gl_FragColor = vec4(vec3(uOnly < 6.5 ? (dir.y < -1e-4 && e <= 1.0 ? 1.0 : 0.0) : g), 1.0);
    return;
  }
  if (uOnly > 0.5 && uOnly < 9.5) {
    // the family asked for: 3 a desk top, 6 the wall (flank, panel, mid and core), 0 the bare field
    float want = uOnly > 3.5 || uOnly < 1.5 ? 3.0 : uOnly < 2.5 ? 6.0 : 0.0;
    float miss = 0.0;
    for (int i = 0; i < SS * SS; i++) {
      vec2 o = (vec2(float(i % SS), float(i / SS)) + 0.5) / float(SS);
      float code = floor(textureLod(tCol, (p + o) / uRes, 0.0).a * 255.0 + 0.5);
      if (uOnly > 7.5) { if (min(abs(mod(code, 8.0)), abs(mod(code, 8.0) - 6.0)) > 0.5) miss = 1.0; }
      else {
        if (abs(mod(code, 8.0) - want) > 0.5) miss = 1.0;
        if (uOnly > 3.5 && abs(textureLod(tND, (p + o) / uRes, 0.0).w - uMeasureId) > 0.5) miss = 1.0;
        if (uOnly > 4.5 && textureLod(tLit, (p + o) / uRes, 0.0).a > 0.05) miss = 1.0;
      }
    }
    gl_FragColor = vec4(vec3(1.0 - miss), 1.0);
    return;
  }

  // The floor's washes (amendment 06 §1). Night: one neutral pool under the lantern, the cast shadows knocked out of it;
  // by day the shadows are the wash. A wash is one flat token to its edge, which the tooth has moved, with the tide inside
  // that edge where it runs.
  // Amendment 07 §1(c): a wash is two or three strokes, each blunt at its start (a rounded square) and straight at its
  // end, on one bearing; where two lie over each other the tone is one step further from the ground. §1(d): each ends in a
  // dry pass: a slit takes its own stroke away, so what lies under it shows (the other stroke, or the ground).
  vec3 floorC = FIELD;
  bool onFloor = dir.y < -1e-4;
  float fpx = max(length(dFdx(f)), length(dFdy(f))); // mm of floor per device px here
  float laid = 0.0;   // strokes over this floor point
  float full = 0.0;   // of them, those whose group has taken its second layer (their laps are laid, §3)
  float bits = 0.0;   // which (measurement, mask 'strokes')
  float edge = 1e6;   // px to the nearest edge of a stroke that lies here alone
  float fT = 0.0;     // amendment 10: the travel t of the first stroke laid here, and which stroke it is
  float fI = 0.0;
  float zone = 0.0;   // measurement (mask 'runout'): this floor pixel lies in a wash, in a pass's band
  bool night = uDark * uLamp > 0.5;
  // Amendment 10 §1(h): a floor wash is one stroke on its bearing: hard at its sides (the cast shadow's own edge, the
  // stroke's) and where it lands; loaded where it lands (one step deeper), a body, and at its far end a lift down the
  // ladder to the bare floor: no edge there. Its tone is its travel's alone; the isolines wander. Before its group's
  // second layer (§3) it stands whole in its body.
  float fp = -1.0;
  if (onFloor) for (int i = 0; i < ${STROKES}; i++) {
    vec4 A = uStrokeA[i];
    vec4 B = uStrokeB[i];
    bool pool = B.z < 0.5;
    // by night the cast shadows are knocked out of the pool; by day they are the wash
    if (B.y <= 0.0 || (pool ? !night || g > 0.5 || uHaloStep < 1.5 : uDark > 0.5 || g < 0.5)) continue;
    vec2 d = f - A.xy - (pool ? uFloor.xy : vec2(0.0));
    vec2 at = vec2(dot(d, A.zw), dot(d, vec2(-A.w, A.z)));
    float r = 0.06 * B.y;
    vec2 o = abs(at) - B.xy + r;
    float sd = length(max(o, 0.0)) + min(max(o.x, o.y), 0.0) - r;
    if (sd >= 0.0) continue;
    bool whole = (pool ? uHaloStep : uStage[int(B.w + 0.5)]) > 1.5;
    float len = 2.0 * B.x;
    float s = at.x + B.x + 5.0 * sin(at.y / 23.0 + float(i)) + 3.0 * sin(at.y / 11.0 + 2.0 * float(i));
    float body = pool ? 1.0 : 2.0;
    // (the pool's load is half a step: at a whole one a lighter slab of floor under the lantern stood as a second subject)
    // (a cast shadow under 320 mm long, the crate's, takes no load, and its lift is half of it at most: it was all grade, no body)
    float load = !pool && len < 320.0 ? 0.0 : (pool ? 0.5 : 1.0) * (1.0 - clamp((s - 0.08 * len) / clamp(0.15 * len, 60.0, 400.0), 0.0, 1.0));
    // the pool's rim is a lift over 200u at most; a cast shadow runs two steps down to the bare floor over its last 30% (its body keeps 45% or more)
    float reach = pool ? min(0.4 * len, 200.0) : min(clamp(0.3 * len, 120.0, 600.0), 0.5 * len);
    float lift = clamp((s - (len - reach)) / reach, 0.0, 1.0);
    if (laid < 0.5) { fT = clamp(0.5 + 0.5 * at.x / B.x, 0.0, 1.0); fI = float(i); }
    laid += 1.0;
    fp = max(fp, whole ? body + load - body * lift : body);
    if (whole) full += 1.0;
    bits += exp2(float(i));
    edge = min(edge, -sd / max(fpx, 1e-4));
  }
  if (laid > 0.5) {
    floorC = fp < 1.0 ? mix(FL[0], FL[1], max(fp, 0.0)) : fp < 2.0 ? mix(FL[1], FL[2], fp - 1.0) : mix(FL[2], FL[3], min(fp - 2.0, 1.0));
    // the tide: inside the cast shadow's own edge, in runs, where it still holds its body: one step deeper (by night the pool has none: ink at a stroke's edge inside the other stroke read as scratches)
    bool rim = false;
    if (uDark < 0.5) for (int i = 0; i < 8; i++) {
      float ang = float(i) * 0.7853982;
      if (textureLod(tGround, c0 + dv + vec2(cos(ang), sin(ang)) * 2.5 * uPx / uRes, 0.0).a < 0.4) rim = true;
    }
    if (uDark < 0.5 && rim && gRun > 0.5 && full > 0.5 && fp > 1.7) floorC = FL[3];
  }
  // The dry break: ground shows through the wash, never ink beyond it. A slit holds its width over its middle and tapers
  // to nothing over the last two fifths of each end; it is not printed where it would be under 1.6 px wide (dots).
  if (onFloor && (floorC != FIELD || laid > 0.5)) {
    for (int i = 0; i < 4; i++) {
      vec2 d = f0 - uBandA[i].xy;
      vec2 ab = vec2(dot(d, uBandB[i].xy), dot(d, uBandB[i].zw));
      if (uBandA[i].z > 0.5 && ab.x > 0.0 && ab.x < 1.0 && ab.y > 0.0 && ab.y < 1.0) zone = 1.0;
    }
  }

  // One flat projected shadow per receiving top, with no noisy or blurred edge.
  float sh = step(0.4, textureLod(tLit, c0, 0.0).a);
  // Two clean, concentric ellipses; the object silhouette does not distort their edges.
  float he = length((gl_FragCoord.xy - uHalo.xy) / max(uHalo.zw, vec2(0.001)));
  vec2 gk = vec2(uHalo.z > 0.0 && uHaloStep > 0.5 ? (he < 0.75 && uHaloStep > 1.5 ? 1.0 : he < 1.0 ? 0.5 : 0.0) : 0.0, 0.0);
  // round 5 (owner: the lantern's glow "is light"): what stands under the lantern within the pool's radius takes the
  // glaze in two flat steps. Found in the world, from the depth. Direction 03: a clean circle about the plumb point.
  vec4 nd0 = textureLod(tND, c0, 0.0);
  float pk = 0.0;
  if (uPool.z > 0.0 && abs(nd0.w) > 0.5) {
    vec3 ray = uRay0 + uRayX * gl_FragCoord.x + uRayY * gl_FragCoord.y;
    vec3 at = uCam + ray * (nd0.z * 1000.0 / uFocal);
    float r = length(at.xz - uPool.xy) / uPool.z;
    if (at.y < uPool.w) pk = r < POOL_LIT ? 1.0 : 0.0;
  }
  vec4 acc = vec4(0.0);
  vec3 first = vec3(0.0);
  vec2 uvFirst = c0;
  for (int jy = 0; jy < SS; jy++) {
    for (int ix = 0; ix < SS; ix++) {
      vec2 o = (vec2(float(ix), float(jy)) + 0.5) / float(SS);
      vec4 t = tap((p + o) / uRes, q, dv, sh, floorC, gk, pk); // no wobble on a tight part (direction-02.md §1 line): a straight edge prints straight
      if (ix + jy == 0) { first = t.rgb; uvFirst = gUv; }
      acc += t;
    }
  }
  // amendment 07 §1(a): the brush line lies over the washes, unwarped: ink; by night row, but ink on a pale part
  vec4 ln = textureLod(tLine, c0, 0.0);
  if (uOnly > 13.5) {
    // 'wash' (amendment 10): r the travel t; g the stroke: 1, 2, 4 a mass's strokes (8 in a lap, 16 in a tide line), 32 + i the floor's stroke i, 64 the band on the wall, 128 a leaf; b the part's id (low byte)
    vec4 at = textureLod(tND, uvFirst, 0.0);
    vec4 fg = textureLod(tFlag, uvFirst, 0.0);
    bool onF = abs(at.w) < 0.5;
    float sb = floor(fg.b * 255.0 + 0.5);
    gl_FragColor = vec4(onF ? fT : fg.a, onF ? (laid > 0.5 ? (32.0 + fI) / 255.0 : 0.0) : (sb > 127.5 ? 128.0 : sb > 63.5 ? 64.0 : mod(sb, 32.0)) / 255.0, mod(floor(abs(at.w) + 0.5), 256.0) / 255.0, 1.0);
    return;
  }
  if (uOnly > 12.5) {
    // 'bone' (amendment 08 §1(e)): the bone strokes alone
    gl_FragColor = vec4(vec3(step(0.25, ln.r)), 1.0);
    return;
  }
  if (uOnly > 11.5) {
    // 'strokes': r the floor's strokes (bit i * 4), g the strokes of the mass read here (auxFrag stk), b that part's id (low byte)
    vec4 at = textureLod(tND, uvFirst, 0.0);
    gl_FragColor = vec4(abs(textureLod(tND, c0, 0.0).w) < 0.5 ? bits * 4.0 / 255.0 : 0.0, textureLod(tFlag, uvFirst, 0.0).b, mod(floor(abs(at.w) + 0.5), 256.0) / 255.0, 1.0);
    return;
  }
  if (uOnly > 10.5) {
    gl_FragColor = vec4(vec3(max(gLine, step(0.25, ln.r))), 1.0);
    return;
  }
  if (uOnly > 9.5) {
    gl_FragColor = vec4(vec3(max(gDry, abs(textureLod(tND, c0 + dv, 0.0).w) < 0.5 ? zone : 0.0)), 1.0);
    return;
  }
  // a loose pixel is one hex (amendment 04 §4.1, §4.2: hard steps); a tight edge keeps its supersampling
  vec3 outc = acc.a > float(SS * SS) - 0.5 ? first : acc.rgb / float(SS * SS);
  // amendment 08 §1(e), §2: the bone strokes lie over the masses: ink by day, glass by night
  ${cand.body}if (ln.r > 0.0) outc = mix(outc, INK, ln.r); // (amendment 10 §2: ink in both themes; glass stands on no object)
  gl_FragColor = vec4(outc, 1.0);
}`

/**
 * The mask the ink print pass glazes from. One 480 x 270 target, drawn when a shot is cut to or a caster moved, never
 * per frame: the lit faces seen in tCol (family 5: r the warm ones, g the jade ones) under a gaussian, gathered in one
 * pass (17 x 17 taps, 10u apart). Direction 03 §2: the lantern's halo ends within half the shade's shorter side, so
 * the warm faces are gathered under sigma 14u (its two steps end about 9u and 22u from the silhouette, 12u more where
 * the print pass's noise carries them); the jade ones under sigma 32u as before. No full-size target, no bloom.
 */
export const GLOW_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tCol;
uniform vec2 uRes; // this target, px
uniform vec2 uTap; // 10u, in uv of the frame
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 acc = vec2(0.0);
  vec2 sum = vec2(0.0);
  for (int j = -8; j <= 8; j++) {
    for (int i = -8; i <= 8; i++) {
      vec2 d = vec2(float(i), float(j));
      vec2 w = exp(-dot(d, d) / vec2(3.92, 20.48)); // 2 sigma^2 with sigma 1.4 and 3.2 taps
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
 * (never per frame). r: core, g: mid, b: the pixel's relative luminance.
 */
export const WALL_MEASURE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tCol;
uniform vec2 uRes;
float lin(float v) { return v <= 0.04045 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4); }
void main() {
  vec4 c = textureLod(tCol, gl_FragCoord.xy / uRes, 0.0);
  float code = floor(c.a * 255.0 + 0.5);
  float l = 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  gl_FragColor = vec4(abs(code - 22.0) < 0.5 ? 1.0 : 0.0, abs(code - 14.0) < 0.5 ? 1.0 : 0.0, min(l, 1.0), 1.0);
}`
