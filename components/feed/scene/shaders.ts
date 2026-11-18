// Redesign v4 — print pass shaders, moved from app/v4-spike/spike-scene.ts and
// adapted to direction.md §5 (flat masses first, authored line weights, two
// outline weights with the crease-near-silhouette rule, tapered ground shadow).
//
// Buffers (SS = supersampled x2, nearest; no MSAA):
//   tLit    1x  RGBA8   a = cast-shadow mask from the key light's shadow map
//   tND     SS  RGBA16F view normal xy, view depth (m), part id (negative: no outline against the bed)
//   tCol    SS  RGBA8   flat colour, a = family + 8 * line weight
//   tGround 1/2 RGBA8   a = blurred floor shadow (baked on resize)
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

/** `body` may rewrite `col`, `fam`, `wt`, `id` per fragment (sheet marks, sleeve fronts). */
export const auxFrag = (body = ''): string => /* glsl */ `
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
const vec3 C_RULE = ${glsl(HEX.rule)};
const vec3 C_FOLD = ${glsl(HEX.fold)};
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

/**
 * Sheet strip marks (§3 edge construction). vUv.x runs -1..1 across, vUv.y is mm
 * upstream of fold J along the paper, vK is the strip's half-width in u at this
 * point. uP = (mm per u at J, arc mm where the floor bend starts, where it ends, 0).
 */
export const SHEET_BODY = /* glsl */ `
  float inU = (1.0 - abs(vUv.x)) * vK;          // distance in from the cut edge, u
  float alongU = vUv.y / uP.x;                  // distance from J along the paper, u
  if (vUv.y < uP.z && vUv.y > uP.y) col = C_FOLD; // floor bend
  if (vUv.y >= 0.0 && vUv.y < 10.0) col = C_FOLD; // 10 mm shade band above J
  if (abs(inU - 28.0) < 0.5 && mod(alongU, 10.0) < 6.0) col = C_RULE; // tear perforation
  float hole = mod(alongU + 12.0, 24.0) - 12.0;
  if (length(vec2(inU - 14.0, hole)) < 5.0) col = C_BED; // sprocket hole
  if (vUv.y < 0.0) id = -id;                    // below J the DOM sheet owns the edges
`

/** A1 stand-in for a cover (§11 grammar): ground colour, spine-band rule at 14%, jade disc. */
export const SLEEVE_BODY = /* glsl */ `
  if (vUv.y > 0.86) {
    if (length(vUv - vec2(0.9, 0.93)) < 0.045) col = C_JADE;
  } else if (vUv.y > 0.85) col = C_INK;
`

export const BLUR_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tSrc;
uniform vec2 uStep; // uv step between taps
uniform vec2 uSize;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float acc = 0.0;
  float wsum = 0.0;
  for (int i = -11; i <= 11; i++) {
    float x = float(i) / 11.0 * 3.0; // +-3 sigma
    float w = exp(-0.5 * x * x);
    acc += w * textureLod(tSrc, uv + uStep * float(i), 0.0).a;
    wsum += w;
  }
  gl_FragColor = vec4(0.0, 0.0, 0.0, acc / wsum);
}`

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
uniform vec3 uL;       // toward the key light, view space

const vec3 SHEET = ${glsl(HEX.sheet)};
const vec3 INK = ${glsl(HEX.ink)};
const vec3 TOP = ${glsl(HEX.top)};
const vec3 TOP_SHADE = ${glsl(HEX.topShade)};

vec3 nrm(vec4 nd) { return vec3(nd.xy, sqrt(max(0.0, 1.0 - dot(nd.xy, nd.xy)))); }

// silhouette or part boundary between two taps
bool differ(vec4 a, vec4 b) {
  float ia = abs(a.w);
  float ib = abs(b.w);
  if (abs(ia - ib) > 0.5) {
    if ((a.w < -0.5 && ib < 0.5) || (b.w < -0.5 && ia < 0.5)) return false;
    return true;
  }
  return ia > 0.5 && abs(a.z - b.z) > 0.04; // self-occlusion inside one part
}

// 1.5 px at silhouettes and part boundaries, 1 px at creases over 30 degrees;
// a crease with a silhouette within 4 px across it is dropped (no double line).
float edge(vec2 uv, vec4 n0) {
  vec2 tx = uPx / uRes;
  vec3 N0 = nrm(n0);
  vec3 N1 = N0;
  bool sil = false;
  bool crease = false;
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.7853982;
    vec2 d = vec2(cos(ang), sin(ang)) * tx;
    if (differ(n0, textureLod(tND, uv + d * 0.75, 0.0))) sil = true;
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
vec4 tap(vec2 uv, float row, float gw) {
  vec4 nd = textureLod(tND, uv, 0.0);
  vec4 cc = textureLod(tCol, uv, 0.0);
  float code = floor(cc.a * 255.0 + 0.5);
  float wt = floor(code / 8.0);
  float fam = code - wt * 8.0;
  bool shadow = textureLod(tLit, uv, 0.0).a > 0.5;
  vec4 c;
  if (fam < 0.5) {
    float cov = clamp(gw - row, 0.0, 1.0);
    c = vec4(INK * cov, cov);
  } else if (fam < 1.5) {
    // authored weight; a cast shadow on a face turned to the light adds one
    if (shadow && dot(nrm(nd), uL) > 0.15) wt = min(wt + 1.0, 3.0);
    float cov = clamp(wt * uPeriod * 0.25 - row, 0.0, 1.0);
    c = vec4(mix(SHEET, INK, cov), 1.0);
  } else if (fam < 2.5) {
    c = vec4(cc.rgb, 1.0);
  } else if (fam < 3.5) {
    c = vec4(shadow ? TOP_SHADE : TOP, 1.0);
  } else {
    c = vec4(shadow ? TOP : SHEET, 1.0);
  }
  return mix(c, vec4(INK, 1.0), edge(uv, nd));
}

void main() {
  vec2 p = floor(gl_FragCoord.xy);
  float fromTop = floor(uRes.y - gl_FragCoord.y);
  float row = mod(fromTop, uPeriod);
  // Ground shadow: 0 at its true outline, 1 a blur radius inside, so it never
  // spills past the caster. Lines thin 2 px -> 1 px, then end at staggered lengths.
  float g = textureLod(tGround, (p + 0.5) / uRes, 0.0).a;
  float s = clamp(g * 2.0 - 1.0, 0.0, 1.0);
  float j = fract(sin(floor(fromTop / uPeriod) * 12.9898) * 43758.5453);
  float gw = s > 0.3 + 0.2 * j ? 2.0 : (s > 0.03 + 0.2 * j ? 1.0 : 0.0);
  gw *= uPeriod * 0.25;
  vec4 acc = vec4(0.0);
  for (int jy = 0; jy < SS; jy++) {
    for (int ix = 0; ix < SS; ix++) {
      vec2 o = (vec2(float(ix), float(jy)) + 0.5) / float(SS);
      acc += tap((p + o) / uRes, row, gw);
    }
  }
  gl_FragColor = acc / float(SS * SS);
}`
