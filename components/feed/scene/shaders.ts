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
export const auxFrag = (body = '', head = '', pal: { readonly [K in keyof typeof HEX]: string } = HEX): string => /* glsl */ `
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
 * Amendment 04 §4.3, the dry break: a brush run dry leaves streaks. `s.x` counts lanes across the stroke (one a unit, of
 * uneven width), `s.y` runs along it. Each lane is cut into dashes 0.4 to 1.2 units long, and a whole dash prints or
 * does not (no speck is left inside a fill): the wash prints where its cover (1: all of it, 0: none) is over the value
 * returned, and the caller reads that cover at the dash's middle, `back` units from this place (x across, y along). Every other lane
 * is a gap that closes only near the wash's body, so the streaks stand apart. Static: keyed on the place alone.
 */
export const STREAK = /* glsl */ `
float streak(vec2 s, out vec2 back) {
  float x = s.x + 0.2 * sin(s.x * 2.3);
  float lane = floor(x);
  float dash = 0.4 + 0.8 * hash(vec2(lane, 5.0));
  float y = s.y / dash + hash(vec2(lane, 3.0)) * 57.0;
  // round 5: the lane's middle is found on the uneven lanes themselves (three Newton steps). Taken as lane + 0.5 - x it
  // lay up to a fifth of a lane off, differently for each pixel across the lane: one dash got two answers, and dots.
  float sc = s.x;
  for (int i = 0; i < 3; i++) sc += (lane + 0.5 - sc - 0.2 * sin(sc * 2.3)) / (1.0 + 0.46 * cos(sc * 2.3));
  back = vec2(sc - s.x, (floor(y) + 0.5 - y) * dash);
  float h = hash(vec2(lane * 17.31, floor(y)));
  return mod(lane, 2.0) < 0.5 ? 0.8 * h : 0.8 + 0.2 * h;
}`

/**
 * Steam ribbon (direction-02.md §1: one stroke per ribbon; amendment 04 §4.3, §4.4: `sheet`, no line, no tide): a whole
 * stroke whose top 40% runs dry, in streaks along it that thin to none. vUv.x = 3 x ribbon + 0..1 across, vUv.y up the
 * ribbon. uP.y = source seed, uP.z = the stroke's full width, mm.
 */
export const STEAM_BODY = /* glsl */ `
  vec2 back;
  // Round 5: the lanes are 2.4 mm wide, counted from the stroke's middle line, whatever its width (they were a seventh
  // of it: toward its point they thinned under a pixel and printed as dots). uP.z: the stroke's full width, mm.
  float wide = uP.z * pow(max(sin(3.14159265 * vUv.y), 0.0), 0.8) / 2.4; // its width here, in lanes
  float base = floor(vUv.x / 3.0) * 13.0 + floor(uP.y * 5.0) + 40.5;
  float sx = (fract(vUv.x / 3.0) * 3.0 - 0.5) * wide + base;
  float dry = streak(vec2(sx, vUv.y * 5.0), back);
  float cover = (1.0 - vUv.y - back.y / 5.0) / 0.4;
  // (the last dashes, whose middle lies in the stroke's top twelfth, are not laid: one stood alone as a 2 px dot)
  if (dry >= cover || cover < 0.2) discard;
  if (cover < 1.0) {
    // in the dry part a lane is whole or not there: one that the stroke's edge cuts, here or at its dash's middle (a
    // dash is no stub), is not drawn
    // shortcut: a lane is 2.4 mm whatever the lens, so under 1 px where a shot stands 3 m and more from the tray (none does); then size it from the lens
    float sc = sx + back.x;
    float wm = uP.z * pow(max(sin(3.14159265 * (vUv.y + back.y / 5.0)), 0.0), 0.8) / 2.4;
    if (abs(sc - base) + 0.5 / (1.0 + 0.46 * cos(sc * 2.3)) > 0.5 * min(wide, wm)) discard;
  }
`
/**
 * Amendment 04 §4.3: the kettle's handle runs dry once: a break of streaks along the bail (vUv.x along it, vUv.y round it).
 * Round 5: it stands on the arm that faces MAIN's lens (the bail's crown is behind the lantern's tassel there), over 40% of
 * the bail's length, so it is seen at 100%.
 */
export const BAIL_BODY = /* glsl */ `
  vec2 back;
  float dry = streak(vec2(vUv.y * 11.0, vUv.x * 5.0), back);
  if (dry >= 0.15 + 0.85 * abs(vUv.x + back.y / 5.0 - 0.74) / 0.2) discard;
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
${NOISE}
${STREAK}`
/**
 * The glass wall (amendment 01 §A1; amendment 04 §4): flat tokens only. The flank, and the lit panel behind the deck (the
 * core): a wash on the wall, with a tide line inside its upright edges and a lower edge that runs dry. Before it the
 * leaves, boneless strokes at three depths: near the darkest token, crisp; the middle one step lighter; far one step
 * under the wall where they fall, dry-broken. uP.xyz: each layer's sway, mm. The zone is written for the measure pass:
 * core family 6 weight 2, its fall weight 1, flank weight 0.
 */
export const WALL_BODY = /* glsl */ `
  vec2 w = vec2((vUv.x - 0.5) * uSize.x, uSize.z + vUv.y * uSize.y);
  float d = length(max(vec2(max((uCore.x - w.x) / uFall.x, (w.x - uCore.y) / uFall.y), (uCore.z - w.y) / uFall.z), 0.0));
  float k = d <= 0.0 ? uLum.y : uLum.x;
  // the bar of light crosses the flank only (§A3)
  if (d >= 1.0 && inBar(w.x, w.y - uSize.z)) k = max(k, uBar.w);
  int flank = uLum.x < -0.5 ? 0 : 1;
  int ti = k < -0.5 ? 0 : k < 0.25 ? 1 : k < 0.75 ? 2 : 3;
  col = uTone[ti];
  vec3 under = uUnder[ti];
  if (d <= 0.0 && ti > flank) {
    vec2 back;
    float dry = streak(vec2(w.x / (2.0 * uMm), w.y / (44.0 * uMm)), back);
    if (w.y - uCore.z < 108.0 * uMm && dry >= (w.y - uCore.z + back.y * 44.0 * uMm) / (64.0 * uMm)) { col = uTone[flank]; under = uUnder[flank]; }
    else if (min(w.x - uCore.x, uCore.y - w.x) < 2.5 * uMm) col = under = uUnder[flank];
  }
  if (uLum.z > 0.5 && w.x > uCore.w) {
    vec2 tuv = (w - uTile.xy) / uTile.zw;
    vec2 far = w + vec2(uP.z, 0.0);
    // round 5: a far leaf's streak is a whole lane or none: it prints where its middle line lies in the leaf, here, 4 px
    // up and down the lane (a stub under 8 px is none) and at its dash's middle. Cut by the leaf's edge pixel by pixel, a
    // lane was left as dots.
    vec2 fb;
    // (lanes of 3 uMm: the wall stands behind the slab that uMm is measured at, and 2 uMm was under a pixel there)
    float fv = streak(vec2((far.x + far.y * 0.5) / (3.0 * uMm), (far.y - far.x * 0.5) / (36.0 * uMm)), fb);
    vec2 fuv = tuv + (vec2(uP.z, 0.0) + vec2(2.4, 1.2) * fb.x * uMm) / uTile.zw;
    vec2 fe = vec2(-1.8, 3.6) * uMm / uTile.zw;
    if (fv < 0.9 && texture(tMap, fuv).b > 0.5 && texture(tMap, fuv + fe).b > 0.5 && texture(tMap, fuv - fe).b > 0.5 && texture(tMap, fuv + vec2(-14.4, 28.8) * fb.y * uMm / uTile.zw).b > 0.5) col = under;
    if (texture(tMap, tuv + vec2(uP.y / uTile.z, 0.0)).g > 0.5) col = uLeaf[1];
    if (texture(tMap, tuv + vec2(uP.x / uTile.z, 0.0)).r > 0.5) col = uLeaf[0];
  }
  // the wall is no lit part (it feeds no glaze); the measure pass reads its zones: core weight 2, its fall 1, flank 0
  fam = 6.0;
  wt = d <= 0.0 && uLum.y > 0.75 ? 2.0 : d < 1.0 ? 1.0 : 0.0;
`
export const PANEL_HEAD = /* glsl */ `
uniform vec3 uRib;
uniform vec3 uLit; // the panel under the bar of light
${BAR}`
/**
 * The ribbed panel (§A1): the flank's token, one brush line per rib at 40 mm pitch, 1.0 to 3.2 px wide, its weight
 * swelling along the rib. uP: x0, width, height (mm); w: how high a rib rises from the wall's foot (mm). Round 5: a rib is
 * a token (one step under the flank), so it no longer runs behind the lettering: it rises from the foot to 0.7 to 1.3 of
 * uP.w and tapers out there, cut where it would be under 1 px.
 */
export const PANEL_BODY = /* glsl */ `
  vec2 w = vec2(uP.x + vUv.x * uP.y, vUv.y * uP.z);
  float rib = floor(w.x / 40.0 + 0.5);
  float px = 1.0 + 2.2 * smoothstep(0.2, 0.8, vnoise(vec2(rib * 3.7, w.y / 300.0)));
  bool lit = inBar(w.x, w.y);
  if (lit) col = uLit;
  float centre = rib * 40.0 + 12.0 * (hash(vec2(rib, 7.0)) - 0.5);
  float dry = mod(w.y + hash(vec2(rib, 19.0)) * 360.0, 360.0);
  px *= min(1.0, (uP.w * (0.7 + 0.6 * hash(vec2(rib, 31.0))) - w.y) / 160.0);
  if (!lit && px >= 1.0 && dry > 12.0 && abs(w.x - centre) < 0.5 * px * fwidth(w.x) * float(${SS})) col = uRib;
`
/** The wall's reflection on the floor (§A1): one flat band broken by four dry horizontal gaps, their edges torn by the noise. */
export const REFLECT_BODY = /* glsl */ `
  for (int i = 0; i < 4; i++) {
    float at = (float(i) + 0.9) / 4.6;
    if (abs(vUv.y - at) < 0.02 + 0.035 * (vnoise(vec2(vUv.x * 14.0, float(i) * 9.1)) - 0.35)) discard;
  }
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
  if (k > 0.0 && k < 5.0) { col = uP.x < -0.5 || abs(floor(k) - uP.x) < 0.5 ? C_JADE : C_JADE_DEEP; fam = 5.0; }
  if (k > -0.04 && k < 5.04 && abs(fract(k + 0.5) - 0.5) * 16.0 < 0.5) { col = C_INK; fam = 2.0; }
`
/**
 * The lantern's shade. Light theme: one 12 mm paper stripe down a meridian (uP.x on, uP.y where around). Round 5: the
 * first and the last of its eight rings (vUv.y runs up its profile) are ink collars, flat and unlit, as a paper
 * lantern's two ends are: less of it is lit.
 */
export const SHADE_BODY = /* glsl */ `
  if (uP.x > 0.5 && abs(vUv.x - uP.y) < 0.01) col = C_SHEET;
  if (vUv.y < 0.125 || vUv.y > 0.875) { col = C_INK; fam = 2.0; wt = 0.0; }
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
 * runs inside it, one step down the `LAD` ladder from the darker of the two; a washed object carries a line on its
 * shade edges only; the floor's washes (the pool, the cast shadows) run dry at their far ends. No grain in a fill.
 * tCol.a = family + 8 * weight + 32 * rim colour + 128 * washed. `floorY`: the floor's height, mm.
 */
export const inkPrintFrag = (pal: Palette, theme: 'dark' | 'light', floorY: number): string => /* glsl */ `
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
uniform mat4 uVP;          // world to clip: where a point of the floor stands in tGround
uniform vec2 uKey;         // the light on the frame, device px from the bottom-left (by day: far over the frame's top)
uniform vec2 uMm;          // mm per device px where the shot's subject stands, and how far the lens foreshortens the floor's depth (the sine of its pitch)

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
const float MARK = -4000.0; // a part id under this is a mark (marks.ts MARK_ID)
const float FLOOR_Y = ${floorY.toFixed(1)};
${NOISE}
${STREAK}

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
// what a part is to a wash's edge: 0 the floor, 1 the wall, 2 the ribbed panel, 3 an object. Ground is whatever ranks lower.
float rankOf(float id) {
  float a = abs(id);
  return a < 0.5 ? 0.0 : abs(a - uFlat.x) < 0.5 ? 1.0 : abs(a - uFlat.y) < 0.5 ? 2.0 : 3.0;
}
// the flat tone of a surface that is not the floor: sh = cast shadow on a top
vec3 tone(vec4 cc, float fam, float wt, float sh) {
  if (fam < 1.5) return wt < 0.5 ? W1 : wt < 1.5 ? W2 : wt < 2.5 ? W3 : INK;
  if (fam > 2.5 && fam < 3.5) return mix(cc.rgb, darker(cc.rgb), sh); // a top is its own wash (wash2, or the slab's wash3)
  return cc.rgb;
}
// the floor (mm) under a place on the frame (device px from the bottom-left)
vec2 floorAt(vec2 px) {
  vec3 d = uRay0 + uRayX * px.x + uRayY * px.y;
  return uCam.xz - d.xz * (uCam.y / min(d.y, -1e-4));
}
bool shadowAt(vec2 f) {
  vec4 h = uVP * vec4(f.x, FLOOR_Y, f.y, 1.0);
  return textureLod(tGround, h.xy / h.w * 0.5 + 0.5, 0.0).a > 0.4;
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
// one tap; q = this pixel in u from the frame's top centre; dv = the tooth's displacement, uv. Returns the colour, and 1 if it is loose.
vec4 tap(vec2 uv, vec2 q, vec2 dv, float sh, vec3 floorC, vec2 gk, float pk) {
  vec4 nd = textureLod(tND, uv, 0.0);
  vec4 cc = textureLod(tCol, uv, 0.0);
  float fam; float wt; float rim; float soft;
  decode(cc.a, fam, wt, rim, soft);
  // amendment 01 §A3: a mark (marks.ts) prints its token flat: no line, no glaze
  if (nd.w < MARK) return vec4(cc.rgb, 0.0);
  // loose: read through the tooth, unless that would move a tight part's edge
  bool loose = abs(nd.w) < 0.5 || fam > 5.5 || soft > 0.5;
  if (loose) {
    vec4 nd2 = textureLod(tND, uv + dv, 0.0);
    vec4 c2 = textureLod(tCol, uv + dv, 0.0);
    float f2; float w2; float r2; float s2;
    decode(c2.a, f2, w2, r2, s2);
    loose = nd2.w >= MARK && (abs(nd2.w) < 0.5 || f2 > 5.5 || s2 > 0.5);
    if (loose) { uv += dv; nd = nd2; cc = c2; fam = f2; wt = w2; rim = r2; soft = s2; }
  }
  vec3 c = fam < 0.5 ? floorC : tone(cc, fam, wt, sh);
  bool top = fam > 2.5 && fam < 3.5;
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
  vec2 away = normalize(gl_FragCoord.xy - uKey);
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
    else if (loose && !own) hw = floor(hw + 0.25);
    if (hw > 0.0 && mod(q.x + q.y * 0.37 + phase, gap) >= 10.0 && (differ(nd, textureLod(tND, uv + o * tx * hw, 0.0)) || differ(nd, textureLod(tND, uv + o1 * tx * hw, 0.0)))) {
      gLine = 1.0;
      // rim 3: the nearer part's lines are jade whatever stands behind
      bool mine = abs(other.w) < 0.5 || other.z > nd.z;
      if (jade || (rim > 2.5 && mine) || (orim > 2.5 && !mine)) return vec4(JADE, 0.0);
      // round 5: by night the line is W1 (row); on a washed part that is row or lighter (the kettle, the cup) it would be lost, and is ink
      bool pale = (own ? soft : osoft) > 0.5 && stepOf(own ? c : oc.rgb) > 3;
      return vec4(uDark > 0.5 && !pale ? W1 : INK, loose ? 1.0 : 0.0);
    }
  }
  // amendment 04 §4.2, the tide line: 2 to 3 px inside a wash where it meets open ground, one step darker than the
  // darker of the two; on an object only where no line is drawn (its lit edges)
  float lit = 0.0;
  if (tide && me > 2.5) {
    // round 5: and where the tide ends, likewise
    vec2 td = normalize(tsum + 1e-4);
    lit = dot(td, away);
    for (int k = -1; k <= 1; k += 2) {
      vec2 n = sumDir(uv + vec2(-td.y, td.x) * tx * 2.5 * float(k), nd, 2.5, me);
      lit = dot(n, n) > 0.09 ? max(lit, dot(normalize(n), away)) : 1.0;
    }
  }
  if (tide && lit <= 0.15) {
    int at = min(stepOf(c), stepOf(trank < 0.5 ? FIELD : textureLod(tCol, tuv, 0.0).rgb));
    if (at > 0 && at < 6) c = LAD[at - 1];
  }
  // The lantern's light stays on the slab top, not its legs or the floor; its halo on the wall is two flat steps.
  // Round 5, tokens only: the slab under the lantern is one step up the ladder where no shadow falls (a small patch: the
  // lamp ratio is a mean over it and the slab about it); the halo is the wall's next two steps, row and glass.
  if (top && nd.w == uMeasureId && pk * uDark * uLamp > 0.5 && sh < 0.5) c = W2;
  if (fam > 5.5 && gk.x * uDark * uLamp > 0.0) c = gk.x > 0.75 ? LAD[5] : LAD[4];
  return vec4(c, loose ? 1.0 : 0.0);
}

void main() {
  vec2 p = floor(gl_FragCoord.xy);
  vec2 q = (p - vec2(0.5 * uRes.x, uRes.y)) / uU;
  vec2 c0 = (p + 0.5) / uRes;
  // the paper's tooth: static, anchored to the frame. It moves a wash's boundary by 2 to 4 px, in a slow swell (a finer
  // burr would break a streak one lane wide into dots).
  vec2 pc = p / uPx;
  vec2 dp = (vec2(vnoise(pc / 20.0), vnoise(pc / 20.0 + 41.3)) - 0.5) * 7.0 * uPx;
  vec2 dv = dp / uRes;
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

  // the floor's washes. Night: one neutral pool under the lantern (amendment 01 G1), laid from the front toward the wall: a
  // tide line inside its rim, and its far rim runs dry over the last fifth of its depth. The cast shadows are knocked out of it; by day they
  // are the wash. A shadow's far end, away from the light, runs dry over its last 110 mm; its other edges carry the tide.
  vec3 floorC = FIELD;
  float zone = 0.0; // measurement (mask 'runout'): this floor pixel lies where a wash runs dry
  // streaks are laid in the floor's plane as the frame shows it (its depth foreshortened), so they keep their size in px
  float lane = 2.6 * uMm.x;
  float along = 50.0 * uMm.x;
  vec2 fs = vec2(f0.x, f0.y * uMm.y);
  bool inPool = false;
  bool poolRim = false; // this pixel's pool dash lies where the pool runs dry
  if (uDark * uLamp > 0.5) {
    vec2 back;
    float dry = streak(vec2(fs.x / lane, fs.y / along), back);
    // the cover at this dash's middle (one answer for the whole dash)
    vec2 pm = (f0 - uFloor.xy) / uFloor.zw + vec2(back.x * lane / uFloor.z, back.y * along / (uMm.y * uFloor.w));
    // the last fifth of the pool's depth, toward the wall: all of the wash where that begins, none at the rim
    float chord = sqrt(max(1.0 - pm.x * pm.x, 1e-4));
    float cover = pm.y < -0.6 ? (chord + pm.y) / max(chord - 0.6, 1e-3) : 1.0;
    if (cover < 1.0) {
      // round 5: a lane of the dry rim is whole or not there: it prints where its middle line lies in the pool as it
      // is laid, whatever the tooth does to the rim (a lane cut along its length printed as dots)
      vec2 pc = (f0 - uFloor.xy) / uFloor.zw + vec2(back.x * lane / uFloor.z, 0.0);
      poolRim = true;
      if (dot(pc, pc) <= 1.0) {
        zone = 1.0;
        // a cast shadow takes a whole dash here, or none of it (two sets of dashes cut each other into bits)
        if (dry < cover && !shadowAt(uFloor.xy + pm * uFloor.zw)) { inPool = true; floorC = W3; }
      }
    } else if (e <= 1.0) {
      inPool = true;
      floorC = e > 1.0 - 2.5 * fe ? INK : W3;
    }
  }
  // the dash this pixel lies in, its middle on the floor (mm) and its lane's middle line at this pixel: the whole dash
  // prints, or none of it
  vec2 back;
  float v;
  vec2 mid;
  vec2 ctr;
  vec2 awayF;
  if (uDark > 0.5) {
    // Lanes fan out from the plumb point: their count doubles with the radius, so each stays 0.67 to 1.33 lanes wide.
    // Round 5: the fan is laid on the frame, about the plumb point as the lens sees it (a line through it on the floor is
    // a line through it there). Laid on the floor, the lens's yaw squeezed the lanes of one side under a pixel: dots.
    // shortcut: a lens with the plumb point behind it would lay the fan about a wrong point; no shot stands so.
    vec4 hp = uVP * vec4(uFloor.x, FLOOR_Y, uFloor.y, 1.0);
    vec2 pp = (hp.xy / max(hp.w, 1e-3) * 0.5 + 0.5) * uRes;
    vec2 sp = gl_FragCoord.xy - pp;
    float ang = atan(sp.y, sp.x);
    float rad = length(sp);
    float ring = 0.75 * exp2(ceil(log2(max(rad, 1.0))));
    v = streak(vec2(ang * ring / 2.6, rad / 50.0), back);
    ang += back.x * 2.6 / ring;
    ctr = floorAt(pp + vec2(cos(ang), sin(ang)) * rad);
    rad += back.y * 50.0;
    mid = floorAt(pp + vec2(cos(ang), sin(ang)) * rad);
    awayF = normalize(mid - uFloor.xy + 1e-3);
  } else {
    v = streak(vec2(fs.x / lane, fs.y / along), back);
    ctr = f0 + vec2(back.x * lane, 0.0);
    mid = f0 + vec2(back.x * lane, back.y * along / uMm.y);
    awayF = vec2(0.0, 1.0);
  }
  // round 5: where a shadow runs dry a lane is whole or not there: it prints where its middle line lies in the shadow
  // as it is cast, also on the pixels the tooth took from it
  bool laneIn = dir0.y < -1e-4 && shadowAt(ctr);
  if (g > 0.5 || laneIn) {
    // how far the shadow runs on from there, away from the light (to 110 mm), and whether that is its far end: a far
    // end is wider than it is deep; an edge that only grazes the light's direction stays whole and carries the tide
    float lo = 0.0;
    float hi = 0.0;
    // (round 5: a shadow under 8 mm deep at the dash's middle is no far end: a hairline of the mask printed as dots)
    if (!shadowAt(mid) || !shadowAt(mid - awayF * 8.0)) hi = 1.0;
    else for (int i = 1; i <= 5; i++) {
      if (shadowAt(mid + awayF * 22.0 * float(i))) lo = 22.0 * float(i);
      else { hi = 22.0 * float(i); break; }
    }
    if (hi > 1.5) for (int i = 0; i < 3; i++) {
      float m = 0.5 * (lo + hi);
      if (shadowAt(mid + awayF * m)) lo = m; else hi = m;
    }
    vec2 across = vec2(-awayF.y, awayF.x);
    bool dry = hi > 0.0 && (hi < 1.5 || (shadowAt(mid + across * (0.5 * lo + 6.0)) && shadowAt(mid - across * (0.5 * lo + 6.0))));
    // a shadow under 14 mm across here (a rod's) is not cut into dashes: it would be left as dots
    // (round 5: judged at the dash's middle, as its far end is. Judged at the pixel, one the tooth had moved out of the
    // shadow was a rod's, and printed alone)
    bool thin = shadowAt(mid) && !shadowAt(mid + across * 7.0) && !shadowAt(mid - across * 7.0);
    if (thin) dry = false;
    if (dry) zone = 1.0;
    // Within 110 mm of a far end every dash is laid as a lane, dry or whole: one piece about its middle (no part of it
    // beyond a gap in the shadow), cut by the shadow as it is cast and not by the tooth, which left pixels of it alone.
    if (hi > 0.0) g = laneIn && (!dry || v < lo / 95.0) && shadowAt(mix(ctr, mid, 0.33)) && shadowAt(mix(ctr, mid, 0.67)) ? 1.0 : 0.0;
    if (g > 0.5) {
      bool rim = false;
      // the tide runs where the shadow goes on (110 mm and more past this dash): within that of a far end, a dash that
      // stays whole (a slanted end, a narrow one) carries none: it was left there in bits
      if (!dry && !thin && hi == 0.0) for (int i = 0; i < 8; i++) {
        float ang = float(i) * 0.7853982;
        if (textureLod(tGround, c0 + dv + vec2(cos(ang), sin(ang)) * 2.5 * uPx / uRes, 0.0).a < 0.4) rim = true;
      }
      if (uDark < 0.5) floorC = rim ? LAD[1] : W3;
      else if (!poolRim) floorC = rim && inPool ? INK : FIELD;
    }
  }

  if (uOnly > 9.5 && uOnly < 10.5) {
    gl_FragColor = vec4(vec3(abs(textureLod(tND, c0 + dv, 0.0).w) < 0.5 ? zone : 0.0), 1.0);
    return;
  }
  // One flat projected shadow per receiving top, with no noisy or blurred edge.
  float sh = step(0.4, textureLod(tLit, c0, 0.0).a);
  // Two clean, concentric ellipses; the object silhouette does not distort their edges.
  float he = length((gl_FragCoord.xy - uHalo.xy) / max(uHalo.zw, vec2(0.001)));
  vec2 gk = vec2(uHalo.z > 0.0 ? (he < 0.75 ? 1.0 : he < 1.0 ? 0.5 : 0.0) : 0.0, 0.0);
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
  for (int jy = 0; jy < SS; jy++) {
    for (int ix = 0; ix < SS; ix++) {
      vec2 o = (vec2(float(ix), float(jy)) + 0.5) / float(SS);
      vec4 t = tap((p + o) / uRes, q, dv, sh, floorC, gk, pk); // no wobble on a tight part (direction-02.md §1 line): a straight edge prints straight
      if (ix + jy == 0) first = t.rgb;
      acc += t;
    }
  }
  if (uOnly > 10.5) {
    gl_FragColor = vec4(vec3(gLine), 1.0);
    return;
  }
  // a loose pixel is one hex (amendment 04 §4.1, §4.2: hard steps); a tight edge keeps its supersampling
  gl_FragColor = vec4(acc.a > float(SS * SS) - 0.5 ? first : acc.rgb / float(SS * SS), 1.0);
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
