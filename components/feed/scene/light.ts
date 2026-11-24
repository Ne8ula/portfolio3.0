// Redesign v4, direction 04 §1, §2, §4: the site's print pass. Tone inside one clean 1.5u line, lit per pixel.
// Same buffers as the earlier pass (shaders.ts `inkPrintFrag`, kept for the harness's `?ink=0|a|c|d`): normals, depth
// and part ids, each part's token, the lantern's shadow mask on the frame and on the floor, the four brushed strokes.
// The lantern is a point light that moves; the disc and the figure are small lights without shadow; the screen (the
// back wall and the bamboo's leaf shadow on it; amendment 01 §4: the two free panes are gone) is computed from the ray, lit from behind. No three.js here.
import { RECORD } from './deck'
import { glsl } from './inks'
import type { InkTheme, Palette } from './inks'
import { SS } from './shaders'

/**
 * §2: the screen stands square to MAIN's lens (the table stands at MAIN's yaw to it), so the floor meets it in one level
 * line: `yawDeg` about the plumb line, `z` its place along its own normal, mm.
 */
export const SCREEN = { yawDeg: 15, z: -1200 }
/** §4: the lantern's reach, mm: where the light its mouth throws under it is half (`half`), and the glow of its paper all round (`far`). */
export const REACH = { half: 380, far: 700 }
/**
 * Amendment 01 §4: the bamboo is leaf shadow on frosted glass. Sprays of three to six slender blades hang from one node, in
 * loose hanging clusters with bare glass between, densest at the upper left; a spray's depth behind the glass (20 to 400 mm)
 * sets its edge's ramp and its tone. In the wall's own axes, mm: a cluster's top (x, height over the floor), its sprays, its length.
 */
const CLUSTERS = [
  // (MAIN sees the wall from its foot to about 1,100 mm up, x -2,070 to 2,250; the name block holds x -2,000 to -1,000 above 350 mm: the dense part hangs just right of it)
  // (run 2: every cluster hangs 250 mm lower: its sprays stood over 1,100 mm, out of MAIN's view or on glass as dark as themselves; now they lie on the lit band of the glass)
  [-800, 1010, 12, 820], [-480, 1050, 11, 780], [-170, 990, 9, 620], [800, 1030, 8, 540], [1250, 990, 6, 430], [1750, 1020, 5, 360], [2120, 970, 3, 300],
] as const
const rnd = (n: number) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x) }
/** each spray: its node (x, height), its depth behind the glass, its seed */
export const SPRAYS: [number, number, number, number][] = CLUSTERS.flatMap(([x, top, n, len], c) =>
  Array.from({ length: n }, (_, i): [number, number, number, number] => {
    const k = c * 31 + i * 7 + 1
    const t = (i + 0.2 + 0.6 * rnd(k)) / n
    // a third of the sprays near the glass, a third far
    const depth = [20 + 60 * rnd(k + 3), 150 + 110 * rnd(k + 3), 330 + 70 * rnd(k + 3)][(i + c) % 3]
    return [x + (rnd(k + 1) - 0.5) * 350 + 90 * t * (rnd(c + 0.5) - 0.5), top - t * len + (rnd(k + 2) - 0.5) * 90, depth, 1 + c * 13 + i]
  }),
)
/** three to five culms, hardly there: foot (x), lean (mm a mm: 2 to 5 degrees, not parallel), half width (14 to 22 mm wide) */
const CULMS = [[-700, 0.07, 10], [-330, -0.045, 9], [950, 0.085, 11], [1300, 0.035, 9], [1600, -0.06, 8]] as const

/**
 * Amendment 01 §2: the far lamps behind the back pane, in the wall's own axes, mm: x, height over the waterline (150 to 700,
 * unequal), radius (36 to 80u across on MAIN's frame), and how far `glow` is drawn from `bed` at its middle (a peak of 0.2
 * to 0.3 of the lantern's core). None behind the name block, none within 0.08 T of the lantern on MAIN's frame.
 * (Fallback, if L2 passes 2.8 or they read as busy at 320 px: three, at 0.2.)
 */
// (run 2: smaller, unequal, a bright point with a soft ramp from its middle; the first moved from under the name block)
export const FAR_LAMPS = [[-900, 215, 30, 0.5], [-420, 610, 24, 0.42], [1520, 300, 38, 0.46], [1760, 640, 27, 0.36]] as const
/** §2 the screen, the fill: its peak, as `glass` drawn from `bed` (0.3 of the lantern's core) */
const WALL_PEAK = 0.66
/** §3 the pool: a mirror's strength by the view ray's angle to the water (0.42 at 10 degrees or less, 0.30 at MAIN's, 0.08 at 45 and steeper), and the height over which a reflection fades, mm */
export const POOL = { k: [0.42, 0.08] as [number, number], fade: 700 }

const f1 = (n: number) => n.toFixed(1)
const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const lumOf = (c: number[]) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2])
const hexOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
const mixOf = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k)
/** §4: how far a spray 20 mm behind the glass moves the wall toward `bed` so that it stands `ratio`:1 on the wall at its peak */
const bamK = (pal: Palette, ratio: number) => {
  const [bed, wall] = [hexOf(pal.bed), mixOf(hexOf(pal.bed), hexOf(pal.glass), WALL_PEAK)]
  let k = 0
  while (k < 1 && (lumOf(wall) + 0.05) / (lumOf(mixOf(wall, bed, k)) + 0.05) < ratio) k += 0.005
  return k
}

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
uniform float uHaloD; // amendment 01 §8: the lantern's depth before the lens, in tND's unit: its halo is tested against the awning's depth
uniform float uFocal;
uniform vec3 uAxis;   // the way the lantern's mouth points (down its cord, unit): it throws most of its light under itself, so the pool swings with it
uniform vec3 uL;      // the light, world mm: by night the lantern's body where it hangs now, by day a point far toward the wall's light
uniform vec4 uLk;     // the lantern's level (0..1), the clock (s), the bamboo's keep-out on (1), the screen's level (0 under DECK's overhead lens)
uniform vec4 uDisc;   // the record on the platter: its top's centre (world mm) and its radius (0: none)
uniform vec4 uFig;    // the figure's light: its place (world mm) and its level
uniform vec4 uKeep;   // the name block on the frame, device px from the bottom-left: x0, y0, x1, y1
uniform vec3 uValA;   // amendment 01 §2: the row of valves, its two ends (world mm)
uniform vec3 uValB;
uniform vec3 uWarmer; // the tea warmer's slot
uniform vec3 uPilot;  // the pilot lamp on the plinth
uniform vec4 uSpecA;  // the kettle's shoulder and the gourd's upper bulb (centre, radius): each takes one small highlight
uniform vec4 uSpecB;
uniform vec3 uArmA;   // the deck arm's tube, its two ends
uniform vec3 uArmB;
uniform vec4 uFigHead;  // amendment 01 §9: the figure's halo round its head: centre and radius (device px from the bottom-left), level
uniform vec4 uFigWaist; // and the smaller one at its waist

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
// how far a spray 20 mm behind the glass moves the wall toward bed (1.45:1 asked; set from a measured frame)
const float BAM_K = ${bamK(pal, 1.85).toFixed(3)};
const float WALL_PEAK = ${WALL_PEAK.toFixed(2)};
// §2 the small lamps' levels: valves, tea warmer, pilot lamp, far lamps (day constants: half, half, on, off)
const vec4 SMALL = ${theme === 'dark' ? 'vec4(1.0, 1.0, 1.0, 1.0)' : 'vec4(0.5, 0.5, 1.0, 0.0)'};
const vec4 FAR[${FAR_LAMPS.length}] = vec4[${FAR_LAMPS.length}](${FAR_LAMPS.map((l) => `vec4(${l[0].toFixed(1)}, ${l[1].toFixed(1)}, ${l[2].toFixed(1)}, ${l[3].toFixed(2)})`).join(', ')});
// how far the lantern's cone draws the top toward glow (set from L2: 2.4 to 2.8)
const float POOL_K = 1.5;
const float FLOOR_Y = ${f1(floorY)};
const float WALL_Z = ${f1(SCREEN.z)};
const vec2 WALL_CS = vec2(${Math.cos((SCREEN.yawDeg * Math.PI) / 180).toFixed(5)}, ${Math.sin((SCREEN.yawDeg * Math.PI) / 180).toFixed(5)});
const vec3 CULM[${CULMS.length}] = vec3[${CULMS.length}](${CULMS.map((c) => `vec3(${c[0].toFixed(1)}, ${c[1].toFixed(3)}, ${c[2].toFixed(1)})`).join(', ')});
const vec4 SPRAY[${SPRAYS.length}] = vec4[${SPRAYS.length}](${SPRAYS.map((p) => `vec4(${p.map(f1).join(', ')})`).join(', ')});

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

// amendment 01 §4: the bamboo's shadow on the frosted glass at a place of the wall (mm): how far the wall there falls toward bed (1: a spray 20 mm behind the glass)
float bamboo(vec2 w) {
  float b = 0.0;
  float h = w.y - FLOOR_Y;
  for (int i = 0; i < ${CULMS.length}; i++) {
    vec3 c = CULM[i];
    // a node is a 2 mm gap
    float node = smoothstep(0.0, 2.0, abs(mod(h + 97.0 * float(i), 330.0) - 165.0) - 1.0);
    b = max(b, 0.24 * node * (1.0 - smoothstep(c.z - 6.0, c.z + 6.0, abs(w.x - c.x - c.y * h))));
  }
  for (int i = 0; i < ${SPRAYS.length}; i++) {
    vec4 s = SPRAY[i];
    float ramp = 6.0 + 0.12 * s.z;
    // each spray sways 6 mm at most, on its own period (5 to 9 s) and phase
    vec2 q0 = w - vec2(s.x + 6.0 * sin(uLk.y * 6.2832 / (5.0 + 4.0 * hash(s.w)) + s.w * 2.4), FLOOR_Y + s.y);
    if (dot(q0, q0) > (130.0 + ramp) * (130.0 + ramp)) continue;
    // 1.45:1 on the wall at 20 mm behind the glass, 1.1:1 at 400
    float tone = mix(1.0, 0.22, clamp((s.z - 20.0) / 380.0, 0.0, 1.0));
    float n = 3.0 + floor(3.99 * pow(hash(s.w + 1.0), 0.7));
    float mid = -1.5708 + (hash(s.w + 2.0) - 0.5) * 0.8;
    for (int j = 0; j < 6; j++) {
      if (float(j) >= n) break;
      float k = s.w + float(j) * 3.7;
      // the blades fan from the node within 100 degrees, hanging
      float ang = mid + ((float(j) + 0.2 + 0.6 * hash(k)) / n - 0.5) * 1.745;
      float len = 98.0 + 22.0 * hash(k + 5.0);
      vec2 d = vec2(cos(ang), sin(ang));
      float t = dot(q0, d) / len;
      float tc = clamp(t, 0.0, 1.0);
      float lens = 4.0 * tc * (1.0 - tc);
      // a slender blade (7:1 to 10:1), pointed at both ends, slightly curved
      float side = q0.x * d.y - q0.y * d.x - (hash(k + 8.0) - 0.5) * 0.18 * len * lens;
      float sd = max(abs(side) - 0.5 * len / (7.0 + 0.6 * hash(k + 6.0)) * lens, (abs(t - 0.5) - 0.5) * len);
      b = max(b, tone * (1.0 - smoothstep(-0.5 * ramp, 0.5 * ramp, sd)));
    }
  }
  return b;
}

// §4 the lantern's light at a place (before the face's turn and the shadow). x: its paper glows all round, far and even;
// y: its mouth throws a soft cone under it, the pool, which swings with it
vec2 lamp(vec3 P) {
  vec3 L = P - uL;
  float dist = length(L);
  // amendment 01 §2: a smaller, brighter pool: nothing of it left 0.22 T from its middle
  float cone = smoothstep(0.72, 0.97, dot(L / dist, uAxis)) / (1.0 + pow(dist / ${f1(REACH.half)}, 2.0));
  return uLk.x * vec2(1.0 / (1.0 + pow(dist / ${f1(REACH.far)}, 2.0)), cone);
}

// the screen at a place of itself (x along it, world y): lit from behind, brightest low behind the table; the far lamps; the bamboo's shadow
vec3 wallAt(vec2 w, float bam) {
  float h = max(w.y - FLOOR_Y, 0.0);
  if (uDark < 0.5) {
    float g = 0.35 + 0.65 * exp(-pow((w.x - 60.0) / 2600.0, 2.0)) * exp(-pow(h / 1500.0, 2.0));
    return mix(BED, mix(mix(BED, GLASS, g), SHADE, 0.3 * bam), uLk.w);
  }
  float g = uLk.w * exp(-pow((w.x - 60.0) / 1700.0, 2.0)) * exp(-pow(h / 760.0, 2.0));
  vec3 c = mix(BED, GLASS, clamp(WALL_PEAK * g, 0.0, 1.0));
  // the far lamps, seen through the frosted glass: soft discs, each edge a ramp of half its radius
  for (int i = 0; i < ${FAR_LAMPS.length}; i++)
    c = mix(c, mix(BED, GLOW, FAR[i].w), SMALL.w * uLk.w * pow(1.0 - smoothstep(0.12 * FAR[i].z, FAR[i].z, length(w - vec2(FAR[i].x, FLOOR_Y + FAR[i].y))), 1.6));
  // one hue: the wall's own, moved toward bed
  return mix(c, BED, BAM_K * bam);
}
// amendment 01 §3: how strongly the water mirrors along a view ray, by the ray's angle to it (by day halved)
float poolK(vec3 d) { return (uDark > 0.5 ? 1.0 : 0.5) * mix(mix(${POOL.k[0].toFixed(2)}, 0.30, smoothstep(0.174, 0.45, -normalize(d).y)), ${POOL.k[1].toFixed(2)}, smoothstep(0.45, 0.707, -normalize(d).y)); } // (amendment 01 §3: 0.42 at grazing, 0.30 at MAIN's angle, 0.08 at 45 degrees)

// the ground a ray meets: the pool (still water: it mirrors the screen along the reflected ray, mixed toward bed), or the screen behind it
vec3 ground(vec3 d, float bam) {
  vec3 e = eye();
  vec3 ew = toWall(e);
  vec3 dw = toWall(d);
  float tF = d.y < -1e-5 ? -uCam.y / d.y : 1e9;
  float tW = dw.z < -1e-5 ? (WALL_Z - ew.z) / dw.z : 1e9;
  if (tF >= tW) return wallAt((ew + tW * dw).xy, bam);
  vec3 P = e + tF * d;
  vec3 c = BED;
  // the reflected ray: the same ray from the lens's mirror image under the water
  if (dw.z < -1e-5) {
    vec3 Q = vec3(ew.x, 2.0 * FLOOR_Y - ew.y, ew.z) + ((WALL_Z - ew.z) / dw.z) * vec3(dw.x, -dw.y, dw.z);
    c = mix(BED, wallAt(Q.xy, bam), poolK(d) * exp(-max(Q.y - FLOOR_Y, 0.0) / ${f1(POOL.fade)}));
  }
  if (uDark > 0.5) {
    vec3 F = uFig.xyz - P;
    c = mix(c, RAIN, 0.22 * uFig.w * max(F.y, 0.0) / length(F) / (1.0 + dot(F, F) / 160000.0));
  }
  return c;
}

// an object's fill under the light: its token toward bed in the dark, toward glow under the lantern, toward glass by the disc
vec3 lit(vec3 tok, vec3 P, vec3 N, float sh, float fam) {
  if (fam > 4.5) return tok; // a lit face (the stylus head, the lit band, the shards): its token flat
  vec3 c;
  if (uDark > 0.5) {
    float ndl = clamp((dot(N, normalize(uL - P)) + 0.15) / 1.15, 0.0, 1.0);
    // amendment 01 §8: the awning's outer faces (its cloth turned away from the lantern) take none of the lantern's light
    if (abs(fam - 4.0) < 0.5 && dot(N, uL - P) < 0.0) ndl = 0.0;
    vec2 k = lamp(P) * ndl * (1.0 - sh);
    // unlit (a cast shadow, a face turned away, far from the lantern): well toward bed, so the light and its shadows read
    c = mix(mix(BED, tok, 0.3), tok, clamp(0.1 * uLk.w + 1.9 * k.x + k.y, 0.0, 1.0));
    // amendment 01 §2: warm light, never brown paint: toward glow under the cone, and a pale token is never darkened by it
    float pale = 1.0 - smoothstep(0.2, 0.45, dot(c, vec3(0.2126, 0.7152, 0.0722)));
    c = mix(c, GLOW, pale * min(POOL_K * k.y + 0.03 * k.x, 0.62));
    // one small highlight on the kettle's shoulder and on the gourd's upper bulb: it moves with the lantern
    vec3 H = normalize(normalize(uL - P) + normalize(eye() - P));
    float round2 = min(step(length(P - uSpecA.xyz), uSpecA.w) + step(length(P - uSpecB.xyz), uSpecB.w), 1.0);
    c = mix(c, GLOW, round2 * 0.85 * uLk.x * (1.0 - sh) * pow(max(dot(N, H), 0.0), 140.0));
    // and on the deck arm's tube: where the lantern mirrors along it
    vec3 ab = uArmB - uArmA;
    float ta = clamp(dot(P - uArmA, ab) / dot(ab, ab), 0.0, 1.0);
    if (N.y > 0.7 && length(P - uArmA - ab * ta) < 9.0) {
      vec3 E = eye();
      vec2 M = (E.xz * (uL.y - P.y) + uL.xz * (E.y - P.y)) / (uL.y + E.y - 2.0 * P.y);
      float tm = clamp(dot(vec3(M.x, P.y, M.y) - uArmA, ab) / dot(ab, ab), 0.08, 0.92);
      c = mix(c, GLOW, 0.8 * uLk.x * exp(-pow((ta - tm) * length(ab) / 12.0, 2.0)));
    }
    vec3 F = uFig.xyz - P;
    float fd = length(F);
    c = mix(c, RAIN, 0.3 * uFig.w * clamp((dot(N, F / fd) + 0.3) / 1.3, 0.0, 1.0) / (1.0 + fd * fd / 160000.0));
  } else {
    float ndl = clamp((dot(N, normalize(uL - P)) + 0.15) / 1.15, 0.0, 1.0);
    c = mix(mix(tok, SHADE, 0.45), tok, clamp(0.45 + 0.75 * ndl * (1.0 - sh), 0.0, 1.0));
  }
  // amendment 01 §2: the small warm lamps, steady, no shadow. The valves: the shadow gap and the top's underside over them, within 160 mm
  vec3 vb = uValB - uValA;
  float dv = length(P - uValA - vb * clamp(dot(P - uValA, vb) / dot(vb, vb), 0.0, 1.0));
  if (P.y > uValA.y + 30.0) c = mix(c, mix(WARM, GLOW, 0.5), 0.5 * SMALL.x * (1.0 - smoothstep(40.0, 160.0, dv)));
  // the tea warmer: the tray's edge and the kettle's belly within 110 mm
  vec3 Wm = uWarmer - P;
  float dw = length(Wm);
  c = mix(c, mix(WARM, GLOW, 0.5), 0.32 * SMALL.y * clamp((dot(N, Wm / dw) + 0.5) / 1.5, 0.0, 1.0) * (1.0 - smoothstep(20.0, 110.0, dw)));
  // the pilot lamp: the plinth within 30 mm
  c = mix(c, GLOW, 0.5 * SMALL.z * step(0.5, N.y) * (1.0 - smoothstep(4.0, 30.0, length(uPilot - P))));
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
    // the one line where an object's silhouette stands on the ground; a mirrored object's line is in the water with it
    bool jade = false;
    float real = 0.0;
    float deep = 0.0;
    for (int i = 0; i < 8; i++) {
      float ang = float(i) * 0.7853982;
      vec2 at = uv + vec2(cos(ang), sin(ang)) * (0.75 * uU / uRes);
      vec4 s = textureLod(tND, at, 0.0);
      if (kindOf(s, famOf(textureLod(tCol, at, 0.0))) == 1) { isLine = 1.0; jade = jade || hot(s.w); if (s.z > 0.0) real = 1.0; else deep = -s.z; }
    }
    if (isLine > 0.5 && real > 0.5) return jade ? JADE : LINE;
    vec3 g = ground(d, bam);
    if (isLine > 0.5) {
      isLine = 0.0;
      float h = FLOOR_Y - (eye() + d * (deep * 1000.0 / uFocal)).y;
      return mix(g, LINE, 0.6 * poolK(d) * exp(-max(h, 0.0) / ${f1(POOL.fade)}));
    }
    return g;
  }
  // a mark: its colour flat; the figure's mirror image in the pool is mixed toward the water as any reflection
  if (kind == 2) return nd.z < 0.0 ? mix(ground(d, bam), cc.rgb, poolK(d) * exp(-max(FLOOR_Y - (eye() + d * (-nd.z * 1000.0 / uFocal)).y, 0.0) / ${f1(POOL.fade)})) : cc.rgb;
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
  if (nd.z < 0.0) {
    // amendment 01 §3: a mirrored fragment (the scene drawn a second time under the water): lit at its true point with the
    // same lights (no cast shadow is looked up for it), its line included, then mixed toward the water by 1 - k x fade
    vec3 Pm = eye() + d * (-nd.z * 1000.0 / uFocal);
    vec3 Nm = worldN(nd);
    // (its line at three fifths: a reflection is tone before it is drawing)
    float km = (isLine > 0.5 ? 0.6 : 1.0) * poolK(d) * exp(-max(FLOOR_Y - Pm.y, 0.0) / ${f1(POOL.fade)});
    vec3 c = isLine > 0.5 ? LINE : lit(cc.rgb, vec3(Pm.x, 2.0 * FLOOR_Y - Pm.y, Pm.z), vec3(Nm.x, -Nm.y, Nm.z), 0.0, fam);
    isLine = 0.0;
    return mix(ground(d, bam), c, km);
  }
  if (isLine > 0.5) return jade ? JADE : LINE;
  vec3 P = eye() + d * (nd.z * 1000.0 / uFocal);
  vec3 N = worldN(nd);
  // amendment 01 §3: the waterline: where a thing stands in the pool (a sled's lower bar, a post's or a pole's foot) its lowest 1u is the line's token
  if (P.y - FLOOR_Y < uU * length(uRayX) * (nd.z * 1000.0 / uFocal) && N.y < 0.5) { isLine = 1.0; return LINE; }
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
  vec3 c = lit(tok, P, N, sh, fam);
  // amendment 01 §2: a rim from the wall: an edge that stands against what is farther up the frame takes glass, 3u wide
  if (uDark > 0.5 && fam < 4.5) {
    vec2 up = uv + vec2(0.0, 3.0 * uU / uRes.y);
    vec4 s = textureLod(tND, up, 0.0);
    int sk = kindOf(s, famOf(textureLod(tCol, up, 0.0)));
    if (sk == 0 || (sk == 1 && (s.z < 0.0 || s.z > nd.z + 0.03))) c = mix(c, GLASS, 0.55 * uLk.w);
  }
  return c;
}

void main() {
  vec2 p = gl_FragCoord.xy;
  // the bamboo once a pixel (it is soft), kept off the name block
  float bam = 0.0;
  vec3 d0 = toWall(rayOf(p));
  if (d0.z < -1e-5) {
    vec3 e = toWall(eye());
    float tW = (WALL_Z - e.z) / d0.z;
    if (d0.y < -1e-5 && tW >= -uCam.y / d0.y) {
      // the pool mirrors the bamboo with the wall: the same ray from the lens's mirror image
      bam = bamboo((vec3(e.x, 2.0 * FLOOR_Y - e.y, e.z) + tW * vec3(d0.x, -d0.y, d0.z)).xy);
    } else {
      bam = bamboo((e + tW * d0).xy);
      if (uLk.z > 0.5) {
        vec2 o = max(max(uKeep.xy - p, p - uKeep.zw), vec2(0.0));
        bam *= smoothstep(48.0 * uU, 130.0 * uU, length(o));
      }
      // none within half the lantern's height of the lantern
      if (uHalo.w > 0.0) bam *= smoothstep(2.0, 3.0, length((p - uHalo.xy + vec2(0.0, 0.6 * uHalo.w)) / uHalo.zw));
    }
  }
  if (uOnly > 11.5 && uOnly < 13.5) {
    // measurement: the brushed strokes alone, white
    gl_FragColor = vec4(vec3(step(0.5, textureLod(tLine, p / uRes, 0.0).r)), 1.0);
    return;
  }
  if (uOnly > 17.5) {
    // measurement (amendment 01 §8): the awning's outer faces, white: its cloth (the dry family) where the face the lens sees is turned away from the lantern
    vec4 nd = textureLod(tND, p / uRes, 0.0);
    vec3 P = eye() + rayOf(p) * (nd.z * 1000.0 / uFocal);
    gl_FragColor = vec4(vec3(nd.z > 0.0 && nd.w > 0.5 && abs(famOf(textureLod(tCol, p / uRes, 0.0)) - 4.0) < 0.5 && dot(worldN(nd), uL - P) < 0.0 ? 1.0 : 0.0), 1.0);
    return;
  }
  if (uOnly > 16.5) {
    // measurement: the marks alone (the figure's fragments, steam), not their mirror image, white
    vec4 nd = textureLod(tND, p / uRes, 0.0);
    gl_FragColor = vec4(vec3(nd.w < -0.5 && nd.z > 0.0 ? 1.0 : 0.0), 1.0);
    return;
  }
  if (uOnly > 15.5) {
    // measurement: where a mirrored fragment shows (the scene's second draw under the water), white
    vec4 nd = textureLod(tND, p / uRes, 0.0);
    gl_FragColor = vec4(vec3(nd.z < 0.0 && kindOf(nd, famOf(textureLod(tCol, p / uRes, 0.0))) == 1 ? 1.0 : 0.0), 1.0);
    return;
  }
  if (uOnly > 14.5 && uOnly < 15.5) {
    // measurement: where the bamboo's shadow lies on the wall in view (the ground alone), white
    gl_FragColor = vec4(vec3(kindOf(textureLod(tND, p / uRes, 0.0), famOf(textureLod(tCol, p / uRes, 0.0))) == 0 && bam > 0.06 && (d0.y >= -1e-5 || (WALL_Z - toWall(eye()).z) / d0.z < -uCam.y / d0.y) ? 1.0 : 0.0), 1.0);
    return;
  }
  if (uOnly > 1.5 && uOnly < 3.5) {
    // measurement: the screen (2) or the floor (3) where the ground shows, white (make-plate.cjs F-1: the screen meets both frame edges)
    float m = 0.0;
    if (kindOf(textureLod(tND, p / uRes, 0.0), famOf(textureLod(tCol, p / uRes, 0.0))) == 0) {
      vec3 d = rayOf(p);
      vec3 dw = toWall(d);
      float tF = d.y < -1e-5 ? -uCam.y / d.y : 1e9;
      float tW = dw.z < -1e-5 ? (WALL_Z - toWall(eye()).z) / dw.z : 1e9;
      m = (tW < tF) == (uOnly < 2.5) ? 1.0 : 0.0;
    }
    gl_FragColor = vec4(vec3(m), 1.0);
    return;
  }
  if (uOnly > 0.5) {
    // measurement: the part named by uMeasureId alone, white (the desk top mask); slab-lit (5): outside the lantern's cast shadows
    vec4 at = textureLod(tND, p / uRes, 0.0);
    float hit = abs(at.w - uMeasureId) < 0.5 && at.z > 0.0 ? 1.0 : 0.0; // (its mirror image in the pool is not the part)
    if (uOnly > 4.5) hit *= step(textureLod(tLit, p / uRes, 0.0).a, 0.5);
    gl_FragColor = vec4(vec3(uOnly > 3.5 && uOnly < 5.5 ? hit : 0.0), 1.0);
    return;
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
    // amendment 01 §8: where the awning's cloth (the dry family) is nearer the lens than the lantern, no halo shows on it
    vec4 hN = textureLod(tND, p / uRes, 0.0);
    float open = abs(float(famOf(textureLod(tCol, p / uRes, 0.0))) - 4.0) < 0.5 && hN.z > 0.0 && hN.z < uHaloD ? 0.0 : 1.0;
    c = mix(c, GLOW, open * 0.34 * uLk.x * uLk.x * pow(1.0 - smoothstep(0.3, 1.0, r), 2.0) * (1.0 - line / float(SS * SS)));
  }
  // amendment 01 §9: the figure's halo: 0.9 H round its head, 0.3 H at its waist, none on the tail
  if (uFigHead.w > 0.0) {
    c = mix(c, RAIN, 0.36 * uFigHead.w * pow(1.0 - smoothstep(0.25, 1.0, length(p - uFigHead.xy) / uFigHead.z), 2.0));
    c = mix(c, RAIN, 0.16 * uFigHead.w * pow(1.0 - smoothstep(0.0, 1.0, length(p - uFigWaist.xy) / uFigWaist.z), 2.0));
  }
  // the brushed strokes: ink, over everything, answering to no light
  float ln = textureLod(tLine, p / uRes, 0.0).r;
  if (ln > 0.0) c = mix(c, INK, ln);
  gl_FragColor = vec4(c, 1.0);
}
`
