// Redesign v4, direction 04 §1, §2, §4: the site's print pass. Tone inside one clean 1.5u line, lit per pixel.
// Same buffers as the earlier pass (shaders.ts `inkPrintFrag`, kept for the harness's `?ink=0|a|c|d`): normals, depth
// and part ids, each part's token, the lantern's shadow mask on the frame and on the floor, the four brushed strokes.
// The lantern is a point light that moves; the disc and the figure are small lights without shadow; the screen (the
// back wall, two free panes, the bamboo's shadow) is computed from the ray, lit from behind. No three.js here.
import { RECORD } from './deck'
import { glsl } from './inks'
import type { InkTheme, Palette } from './inks'
import { SS } from './shaders'

/**
 * §2: the screen stands square to MAIN's lens (the table stands at MAIN's yaw to it), so the floor meets it in one level
 * line: `yawDeg` about the plumb line, `z` its place along its own normal, mm.
 */
export const SCREEN = { yawDeg: 15, z: -1200 }
/** §2: the two free panes before the wall, in the wall's own axes, mm: z, x0, x1, top (widths 3:5, 320 mm apart in depth). */
export const PANES = [
  [-560, -700, -220, 1330],
  [-880, -400, 400, 1040],
] as const
/** §4: the lantern's reach, mm: where the light its mouth throws under it is half (`half`), and the glow of its paper all round (`far`). */
export const REACH = { half: 380, far: 700 }
/** §2: the bamboo behind the back pane: its culms' feet along the wall, mm (dense at the left, thinning to the right). */
const CULMS = [-1420, -1210, -1040, -850, -640, -400, -90, 380]
const LEAVES = 11

const f1 = (n: number) => n.toFixed(1)

export const lightPrintFrag = (pal: Palette, theme: InkTheme, floorY: number): string => /* glsl */ `
precision highp float;
precision highp sampler2D;
uniform sampler2D tLit;
uniform sampler2D tND;
uniform sampler2D tCol;
uniform sampler2D tGround;
uniform sampler2D tFlag;
uniform sampler2D tLine;
uniform vec2 uRes;
uniform float uU;
uniform float uDark;
uniform float uOnly;
uniform float uMeasureId;
uniform vec4 uHot;
uniform vec3 uCam;
uniform vec3 uRay0;
uniform vec3 uRayX;
uniform vec3 uRayY;
uniform vec4 uHalo;   // the lantern's shade on the frame: centre and radii, device px from the bottom-left
uniform float uFocal;
uniform vec3 uAxis;   // the way the lantern's mouth points (down its cord, unit): it throws most of its light under itself, so the pool swings with it
uniform vec3 uL;      // the light, world mm: by night the lantern's body where it hangs now, by day a point far toward the wall's light
uniform vec4 uLk;     // the lantern's level (0..1), the clock (s), the bamboo's keep-out on (1), the screen's level (0 under DECK's overhead lens)
uniform vec4 uDisc;   // the record on the platter: its top's centre (world mm) and its radius (0: none)
uniform vec4 uFig;    // the figure's light: its place (world mm) and its level
uniform vec4 uKeep;   // the name block on the frame, device px from the bottom-left: x0, y0, x1, y1

const int SS = ${SS};
const vec3 BED = ${glsl(pal.bed)};
const vec3 INK = ${glsl(pal.ink)};
const vec3 ROW = ${glsl(pal.row)};
const vec3 TOP = ${glsl(pal.top)};
const vec3 SHADE = ${glsl(pal.topShade)};
const vec3 JADE = ${glsl(pal.jade)};
const vec3 GLASS = ${glsl(pal.glass)};
const vec3 WARM = ${glsl(pal.warm)};
const vec3 GLOW = ${glsl(pal.glow)};
const vec3 RAIN = ${glsl(pal.rain)};
const vec3 LINE = ${glsl(theme === 'dark' ? pal.row : pal.ink)};
const float MARK = -4000.0;
const float FLOOR_Y = ${f1(floorY)};
const float WALL_Z = ${f1(SCREEN.z)};
const vec2 WALL_CS = vec2(${Math.cos((SCREEN.yawDeg * Math.PI) / 180).toFixed(5)}, ${Math.sin((SCREEN.yawDeg * Math.PI) / 180).toFixed(5)});
const vec4 PANE[2] = vec4[2](${PANES.map((p) => `vec4(${p.map(f1).join(', ')})`).join(', ')});
const float CULM[${CULMS.length}] = float[${CULMS.length}](${CULMS.map(f1).join(', ')});

float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
vec3 rayOf(vec2 fc) { return uRay0 + uRayX * fc.x + uRayY * fc.y; }
vec3 eye() { return uCam + vec3(0.0, FLOOR_Y, 0.0); }
// the world in the wall's own axes (the wall is z = WALL_Z there)
vec3 toWall(vec3 v) { return vec3(WALL_CS.x * v.x + WALL_CS.y * v.z, v.y, WALL_CS.x * v.z - WALL_CS.y * v.x); }
vec3 viewN(vec4 nd) { return vec3(nd.xy, sqrt(max(0.0, 1.0 - dot(nd.xy, nd.xy)))); }
vec3 worldN(vec4 nd) { vec3 n = viewN(nd); vec3 R = normalize(uRayX); vec3 U = normalize(uRayY); return n.x * R + n.y * U + n.z * cross(R, U); }
bool hot(float id) { float a = abs(id); return (a >= uHot.x && a <= uHot.y) || (a >= uHot.z && a <= uHot.w); }
// 0 the floor and the wall (ground), 1 an object, 2 a mark or a loose thing (steam, a decal's own id): flat, no line
int kindOf(vec4 nd, float fam) { return nd.w < -0.5 ? 2 : nd.w < 0.5 || fam > 5.5 ? 0 : 1; }
float famOf(vec4 cc) { return mod(floor(cc.a * 255.0 + 0.5), 8.0); }

// §2 the bamboo's shadow on the back pane at a place of the wall (mm): soft, the only soft thing in the room
float bamboo(vec2 w) {
  float b = 0.0;
  float h = w.y - FLOOR_Y;
  for (int i = 0; i < ${CULMS.length}; i++) {
    float fi = float(i);
    float lean = (hash(fi + 3.0) - 0.5) * 0.16;
    float cx = CULM[i] + lean * h + 24.0 * sin(h / 620.0 + fi);
    float hw = 9.0 + 6.0 * hash(fi + 9.0);
    // the culm, with a hair of light at each node
    float node = smoothstep(0.0, 5.0, abs(mod(h + 90.0 * fi, 260.0) - 130.0) - 1.0);
    b = max(b, (1.0 - smoothstep(hw - 4.0, hw + 5.0, abs(w.x - cx))) * (0.55 + 0.45 * node));
    for (int j = 0; j < ${LEAVES}; j++) {
      float k = fi * 17.0 + float(j);
      float ly = 330.0 + 1150.0 * hash(k + 1.0);
      float side = hash(k + 2.0) < 0.5 ? -1.0 : 1.0;
      vec2 a = vec2(CULM[i] + lean * ly + 24.0 * sin(ly / 620.0 + fi), FLOOR_Y + ly);
      float ang = -(0.25 + 0.75 * hash(k + 4.0)) + 0.05 * sin(uLk.y * 0.9 + k);
      float len = 190.0 + 170.0 * hash(k + 5.0);
      vec2 d = vec2(side * cos(ang), sin(ang));
      vec2 q = w - a;
      float t = dot(q, d) / len;
      if (t < 0.0 || t > 1.0) continue;
      float wide = (20.0 + 14.0 * hash(k + 6.0)) * 4.0 * t * pow(1.0 - t, 0.8);
      b = max(b, 1.0 - smoothstep(wide - 5.0, wide + 5.0, abs(q.x * d.y - q.y * d.x)));
    }
  }
  return b;
}

// §4 the lantern's light at a place (before the face's turn and the shadow). x: its paper glows all round, far and even;
// y: its mouth throws a soft cone under it, the pool, which swings with it
vec2 lamp(vec3 P) {
  vec3 L = P - uL;
  float dist = length(L);
  float cone = smoothstep(0.45, 0.95, dot(L / dist, uAxis)) / (1.0 + pow(dist / ${f1(REACH.half)}, 2.0));
  return uLk.x * vec2(1.0 / (1.0 + pow(dist / ${f1(REACH.far)}, 2.0)), cone);
}

// how many free panes a ray (in the wall's axes) passes before it meets the ground at tHit
float panes(vec3 ew, vec3 dw, float tHit) {
  float n = 0.0;
  if (dw.z < -1e-5) {
    for (int i = 0; i < 2; i++) {
      float t = (PANE[i].x - ew.z) / dw.z;
      vec3 P = ew + t * dw;
      if (t > 0.0 && t < tHit && P.x > PANE[i].y && P.x < PANE[i].z && P.y > FLOOR_Y && P.y < PANE[i].w) n += 1.0;
    }
  }
  return n;
}

// the ground a ray meets: the one floor, or the screen behind it; and the free panes it passes on the way. sh: the floor's cast shadow there
vec3 ground(vec3 d, float bam, float sh) {
  vec3 e = eye();
  vec3 ew = toWall(e);
  vec3 dw = toWall(d);
  float tF = d.y < -1e-5 ? -uCam.y / d.y : 1e9;
  float tW = dw.z < -1e-5 ? (WALL_Z - ew.z) / dw.z : 1e9;
  vec3 c;
  float tHit = min(tF, tW);
  if (tF < tW) {
    vec3 P = e + tF * d;
    if (uDark > 0.5) {
      // run 2 (owner: "the floor is all weirdly colored and shadowed"): one hex by night. The lantern hangs over the table,
      // which hides the floor under it; what light passed the table's edges lay as a brown patch far from the lantern.
      c = BED;
      vec3 F = uFig.xyz - P;
      c = mix(c, RAIN, 0.22 * uFig.w * max(F.y, 0.0) / length(F) / (1.0 + dot(F, F) / 160000.0));
    } else c = mix(BED, ROW, 0.9 * sh);
  } else {
    vec3 P = ew + tW * dw;
    float h = max(P.y - FLOOR_Y, 0.0);
    if (uDark > 0.5) {
      // lit from behind: brightest low behind the table, falling to bed at the top and the far ends
      float g = uLk.w * exp(-pow((P.x - 60.0) / 1700.0, 2.0)) * exp(-pow(h / 760.0, 2.0));
      c = mix(BED, GLASS, clamp(0.92 * g * (1.0 - 0.82 * bam), 0.0, 1.0));
    } else {
      float g = 0.35 + 0.65 * exp(-pow((P.x - 60.0) / 2600.0, 2.0)) * exp(-pow(h / 1500.0, 2.0));
      c = mix(BED, mix(mix(BED, GLASS, g), SHADE, 0.42 * bam), uLk.w);
    }
  }
  float through = panes(ew, dw, tHit);
  if (through > 0.5) c = uDark > 0.5 ? mix(c, GLASS, 0.2 * uLk.w) : mix(c, TOP, 0.3 * uLk.w);
  if (through > 1.5) c = uDark > 0.5 ? mix(c, GLASS, 0.2 * uLk.w) : mix(c, TOP, 0.3 * uLk.w);
  return c;
}

// an object's fill under the light: its token toward bed in the dark, toward glow under the lantern, toward glass by the disc
vec3 lit(vec3 tok, vec3 P, vec3 N, float sh, float fam) {
  if (fam > 4.5) return tok; // a lit face (the stylus head, the lit band, the shards): its token flat
  vec3 c;
  if (uDark > 0.5) {
    float ndl = clamp((dot(N, normalize(uL - P)) + 0.15) / 1.15, 0.0, 1.0);
    vec2 k = lamp(P) * ndl * (1.0 - sh);
    // unlit (a cast shadow, a face turned away, far from the lantern): well toward bed, so the light and its shadows read
    c = mix(mix(BED, tok, 0.3), tok, clamp(0.1 * uLk.w + 1.9 * k.x + k.y, 0.0, 1.0));
    c = mix(c, GLOW, min(0.85 * k.y + 0.04 * k.x, 0.5));
    vec3 F = uFig.xyz - P;
    float fd = length(F);
    c = mix(c, RAIN, 0.3 * uFig.w * clamp((dot(N, F / fd) + 0.3) / 1.3, 0.0, 1.0) / (1.0 + fd * fd / 160000.0));
  } else {
    float ndl = clamp((dot(N, normalize(uL - P)) + 0.15) / 1.15, 0.0, 1.0);
    c = mix(mix(tok, SHADE, 0.45), tok, clamp(0.45 + 0.75 * ndl * (1.0 - sh), 0.0, 1.0));
  }
  // the disc's own small light on what lies round it (no shadow)
  if (uDisc.w > 0.0 && N.y > 0.5) {
    float r = length(P.xz - uDisc.xz);
    c = mix(c, GLASS, 0.5 * pow(1.0 - smoothstep(uDisc.w, 2.0 * uDisc.w, r), 2.0) * step(abs(P.y - uDisc.y + 20.0), 30.0) * step(uDisc.w, r));
  }
  return c;
}

vec3 sampleAt(vec2 uv, float bam, out float isLine) {
  vec4 nd = textureLod(tND, uv, 0.0);
  vec4 cc = textureLod(tCol, uv, 0.0);
  float fam = famOf(cc);
  int kind = kindOf(nd, fam);
  isLine = 0.0;
  vec3 d = rayOf(uv * uRes);
  if (kind == 0) {
    // the one line where an object's silhouette stands on the ground
    bool jade = false;
    for (int i = 0; i < 8; i++) {
      float ang = float(i) * 0.7853982;
      vec2 at = uv + vec2(cos(ang), sin(ang)) * (0.75 * uU / uRes);
      vec4 s = textureLod(tND, at, 0.0);
      if (kindOf(s, famOf(textureLod(tCol, at, 0.0))) == 1) { isLine = 1.0; jade = jade || hot(s.w); }
    }
    if (isLine > 0.5) return jade ? JADE : LINE;
    return ground(d, bam, textureLod(tGround, uv, 0.0).a);
  }
  if (kind == 2) return cc.rgb;
  vec3 N0 = viewN(nd);
  bool jade = hot(nd.w);
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.7853982;
    vec2 at = uv + vec2(cos(ang), sin(ang)) * (0.75 * uU / uRes);
    vec4 s = textureLod(tND, at, 0.0);
    int sk = kindOf(s, famOf(textureLod(tCol, at, 0.0)));
    if (sk == 2) continue;
    bool edge = sk == 0;
    if (!edge) {
      bool crease = dot(N0, viewN(s)) < 0.866;
      edge = abs(nd.w - s.w) > 0.5 ? abs(nd.z - s.z) > 0.006 || crease : abs(nd.z - s.z) > 0.04 || crease;
      if (edge && hot(s.w)) jade = true;
    }
    if (edge) isLine = 1.0;
  }
  if (isLine > 0.5) return jade ? JADE : LINE;
  vec3 P = eye() + d * (nd.z * 1000.0 / uFocal);
  vec3 N = worldN(nd);
  vec3 tok = cc.rgb;
  float sh = textureLod(tLit, uv, 0.0).a;
  // the record on the platter glows as glass: its rim brighter, one warm highlight on its grooves turned to the lantern
  if (uDisc.w > 0.0 && abs(P.y - uDisc.y) < 2.5 && N.y > 0.9) {
    vec2 q = P.xz - uDisc.xz;
    float r = length(q);
    if (r < uDisc.w + 1.0 && r > ${f1(RECORD.label)}) {
      vec3 c = mix(tok, JADE, 0.22 + 0.5 * smoothstep(uDisc.w - 7.0, uDisc.w - 2.0, r));
      vec2 toL = normalize(uL.xz - uDisc.xz + vec2(1e-3));
      float hl = pow(abs(dot(q / r, toL)), 36.0) * (0.75 + 0.25 * sin(r * 1.9));
      return mix(c, GLOW, 0.5 * uLk.x * uDark * hl * (1.0 - 0.6 * sh));
    }
  }
  // the lantern's body: lit from inside, warm at its rim to glow at its core
  if (fam > 4.5 && distance(tok, WARM) < 0.02 && uLk.x > 0.0) {
    vec2 o = (uv * uRes - uHalo.xy) / max(uHalo.zw, vec2(1.0));
    // dimmed (§8 beat 1: 40%) it falls toward a dark red, plainly
    if (dot(o, o) < 2.2) return mix(mix(BED, WARM, 0.45), mix(WARM, GLOW, uLk.x * (1.0 - smoothstep(0.1, 1.25, length(o)))), uLk.x);
  }
  return lit(tok, P, N, sh, fam);
}

void main() {
  vec2 p = gl_FragCoord.xy;
  if (uOnly > 1.5 && uOnly < 3.5) {
    // measurement: the screen (2) or the floor (3) where the ground shows, white (make-plate.cjs F-1: the screen meets both frame edges)
    float m = 0.0;
    if (kindOf(textureLod(tND, p / uRes, 0.0), famOf(textureLod(tCol, p / uRes, 0.0))) == 0) {
      vec3 d = rayOf(p);
      vec3 dw = toWall(d);
      float tF = d.y < -1e-5 ? -uCam.y / d.y : 1e9;
      float tW = dw.z < -1e-5 ? (WALL_Z - toWall(eye()).z) / dw.z : 1e9;
      m = (tW < tF) == (uOnly < 2.5) ? 1.0 : 0.0;
      // the floor seen through a free pane is the pane, not bare floor
      if (uOnly > 2.5 && panes(toWall(eye()), dw, min(tF, tW)) > 0.5) m = 0.0;
    }
    gl_FragColor = vec4(vec3(m), 1.0);
    return;
  }
  if (uOnly > 0.5) {
    // measurement: the part named by uMeasureId alone, white (the desk top mask); slab-lit (5): outside the lantern's cast shadows
    float hit = abs(textureLod(tND, p / uRes, 0.0).w - uMeasureId) < 0.5 ? 1.0 : 0.0;
    if (uOnly > 4.5) hit *= step(textureLod(tLit, p / uRes, 0.0).a, 0.5);
    gl_FragColor = vec4(vec3(uOnly > 3.5 && uOnly < 5.5 ? hit : 0.0), 1.0);
    return;
  }
  // the bamboo once a pixel (it is soft), kept off the name block
  float bam = 0.0;
  vec3 d0 = toWall(rayOf(p));
  if (d0.z < -1e-5) {
    vec3 e = toWall(eye());
    float tW = (WALL_Z - e.z) / d0.z;
    if (d0.y >= -1e-5 || tW < -uCam.y / d0.y) {
      bam = bamboo((e + tW * d0).xy);
      if (uLk.z > 0.5) {
        vec2 o = max(max(uKeep.xy - p, p - uKeep.zw), vec2(0.0));
        bam *= smoothstep(48.0 * uU, 130.0 * uU, length(o));
      }
    }
  }
  vec3 sum = vec3(0.0);
  float line = 0.0;
  for (int i = 0; i < SS * SS; i++) {
    float l;
    sum += sampleAt((p - 0.5 + (vec2(float(i % SS), float(i / SS)) + 0.5) / float(SS)) / uRes, bam, l);
    line += l;
  }
  vec3 c = sum / float(SS * SS);
  // the lantern's halo: soft, 1.2 of its height at most
  if (uDark > 0.5 && uHalo.w > 0.0) {
    float r = length((p - uHalo.xy) / (2.4 * uHalo.w));
    c = mix(c, GLOW, 0.34 * uLk.x * uLk.x * pow(1.0 - smoothstep(0.3, 1.0, r), 2.0) * (1.0 - line / float(SS * SS)));
  }
  // the four brushed strokes: ink, over everything, answering to no light
  float ln = textureLod(tLine, p / uRes, 0.0).r;
  if (ln > 0.0) c = mix(c, INK, ln);
  gl_FragColor = vec4(c, 1.0);
}
`
