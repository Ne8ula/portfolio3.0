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
export const auxFrag = (body = '', head = ''): string => /* glsl */ `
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
const vec3 C_INK = ${glsl(HEX.ink)};
const vec3 C_JADE = ${glsl(HEX.jade)};
const vec3 C_BED = ${glsl(HEX.bed)};
const vec3 C_SHEET = ${glsl(HEX.sheet)};
const vec3 C_RULE = ${glsl(HEX.rule)};
const vec3 C_ROW = ${glsl(HEX.row)};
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
