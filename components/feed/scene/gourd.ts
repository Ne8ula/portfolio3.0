// Redesign v4, direction 04 §8: the 问 gourd, in the question single's place, and the figure that leaves it.
// The gourd: two bulbs (a lathe), an ink stand and stopper, a cord at the waist, 问 on the upper bulb. At rest it does
// not glow, pulse or move. The figure (amendment 09 §3) is ten brush marks of small oblong particles: laid from the mouth up,
// re-laid a stroke at a time while it is held, un-laid into the mouth. One instanced draw; its motion is its vertex stage's.
import * as THREE from 'three'

import { FAM_JADE, rgb } from './inks'
import type { Ink } from './inks'
import type { FigureMark } from '../contract'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'
import { GLYPH_BODY } from './shaders'

/** Where it stands on the table (between player and tea), its height (1.25 of the kettle's), the yaw 问 faces (MAIN's lens). */
export const GOURD = { x: 465, z: 70, h: 230, mouth: 11.7, yawDeg: -14, glyph: 49 }
/**
 * Amendment 09 §3: the figure's height over the mouth (2.4 gourd heights = 3.38 head heights) and its beats, ms. `ready` is the
 * end of the last mark's laying (the ears, 2,150): the event is sent on the first frame after it (the stage's 2,300 is the test).
 */
export const FIGURE = { h: 2.4 * GOURD.h, ready: 2160, drain: 600, scatter: 500, cloud: 600, stopper: 250, dim: 600, halo: 300 }

const hash = (n: number) => {
  const v = Math.sin(n * 12.9898) * 43758.5453
  return v - Math.floor(v)
}
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/**
 * Amendment 09 §3 (the owner: "an abstract panda with the particles comprising the ink strokes"): ten brush marks and nothing
 * else, in head heights H from the head's middle, x away from the questions. Six blots ride one head (two ears, two eye patches,
 * a nose, a mouth); three sweeping strokes are the body and one long stroke trails to the gourd's mouth. The face is not drawn:
 * it is the ground between the marks. A blot: where it lies, its length by its width, the way the brush leaves it (degrees from
 * +x), how far it narrows toward that end, when in the rise it is laid (ms). A stroke: its path (a cubic, from where the brush
 * lands to where it leaves), its width where it lands, its bristle tracks, how far it narrows, when it is laid, `up`: laid from its dry end.
 */
const H = FIGURE.h / 3.38
const HC: [number, number] = [0.65 * H, 2.7 * H]
export const FIGURE_MARKS: readonly FigureMark[] = ['ear-far', 'ear-near', 'patch-far', 'patch-near', 'nose', 'mouth', 'back', 'arm', 'haunch', 'tail']
/** §3's Fallback ladder, the rung stood on: 0 as ruled; 1 the patches and the nose 1.2 times */
const RUNG = 0
const BIG = RUNG >= 1 ? 1.2 : 1
const BLOTS = [
  { at: [0.4, 0.46], size: [0.38, 0.32], dir: -40, taper: 0.1, k: 1, lay: [1800, 2000] },
  { at: [-0.46, 0.42], size: [0.34, 0.3], dir: 230, taper: 0.1, k: 1, lay: [1950, 2150] },
  { at: [0.14, -0.04], size: [0.3, 0.24], dir: -35, taper: 0.15, k: BIG, lay: [1500, 1680] },
  { at: [-0.26, -0.02], size: [0.32, 0.2], dir: -115, taper: 0.45, k: BIG, lay: [1620, 1800] },
  { at: [-0.1, -0.38], size: [0.16, 0.09], dir: 185, taper: 0.4, k: BIG, lay: [1300, 1420] },
  { at: [0.02, -0.47], size: [0.14, 0.08], dir: -20, taper: 0.3, k: 1, lay: [1380, 1500] },
]
const STROKES = [
  { p: [[-0.53, 0.61], [0.18, -0.13], [1.96, 0.72], [1.5, -1.3]], wide: 0.22, tracks: 14, thin: 0.2, lay: [650, 1150], up: false },
  { p: [[0.1, -1.1], [0.71, -0.76], [0.75, -0.25], [0.07, 0.07]], wide: 0.45, tracks: 20, thin: 0.2, lay: [350, 800], up: false },
  { p: [[0.5, -1.5], [0.8, -1.25], [1.15, -1.35], [1.4, -1.7]], wide: 0.22, tracks: 12, thin: 0.2, lay: [1000, 1300], up: false },
  { p: [[0.1, -1.1], [0.25, -1.8], [-0.85, -2.0], [-0.65, -2.7]], wide: 0.25, tracks: 12, thin: 0.35, lay: [0, 500], up: true },
]
/** spatter: the stroke's end it lies by (a mark's index), where from that end (H), its width (H), when it lands (ms) */
const SPATTER: [number, number, number, number, number][] = [
  [6, 0.1, -0.22, 0.05, 1150], [6, -0.12, -0.3, 0.025, 1180], [6, 0.2, 0.25, 0.03, 1120],
  [8, 0.12, -0.1, 0.045, 1300], [8, 0.2, 0.08, 0.02, 1320], [8, -0.1, -0.22, 0.03, 1280],
  [7, -0.2, 0.05, 0.03, 800], [7, -0.3, -0.12, 0.02, 830],
  [9, 0.22, 0.2, 0.06, 120], [9, -0.2, 0.3, 0.025, 160], [9, 0.3, 0.42, 0.02, 200],
  [0, 0.3, 0.12, 0.04, 2000],
]
/** the figure's own vertex stage: every particle placed from its seat by three clocks (the rise, the hold, a shake); no buffer is written after the build */
const figureVert = () => {
  const v2 = (p: number[]) => `vec2(${p[0].toFixed(2)}, ${p[1].toFixed(2)})`
  const mm = (p: number[]) => [HC[0] + p[0] * H, HC[1] + p[1] * H]
  const lay = [...BLOTS.map((b) => b.lay), ...STROKES.map((s) => s.lay), [0, 2150]]
  return /* glsl */ `
in vec4 aA; // its seat from the mouth (mm), when in its mark it is laid (0 first, 1 last), its mark (10: spatter)
in vec4 aB; // half its width and half its length (mm), the way it lies (rad), how wet (1 where the brush lands, 0 a hair line; under 0: spatter)
in vec4 aC; // three numbers by chance, and how far along its stroke it lies
uniform float uAt;    // ms into the rise
uniform float uClock; // the hold's clock, s
uniform float uHover; // a question is hovered, 0..1
uniform vec2 uShake;  // 1 an answer, 2 the unavailable row; how far through it
uniform float uLife;  // run 22: the particles' own clock, s (it runs through a hover; 0 under reduced motion)
uniform float uRow;   // the hovered row's place in the list: -1 the first, 1 the last
out vec3 vN;
out float vD;
out vec2 vUv;
out float vK;
out float vWy;
out vec3 vHeadPoint;
flat out vec3 vEarCentre;
flat out vec3 vArmCentre;
flat out vec3 vHeadEye;
flat out int vMark;
out float vZ; // run 22: its depth, -1 the farthest to 1 the nearest
const float H = ${H.toFixed(2)};
const vec2 HC = ${v2(HC)};
const vec2 LAY[11] = vec2[11](${lay.map(v2).join(', ')});
const vec2 MC[6] = vec2[6](${BLOTS.map((b) => v2(mm(b.at))).join(', ')});
const vec2 BZ[16] = vec2[16](${STROKES.flatMap((s) => s.p.map((p) => v2(mm(p)))).join(', ')});
float chance(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
vec2 bez(int k, float u) { float v = 1.0 - u; return v * v * v * BZ[k] + 3.0 * v * v * u * BZ[k + 1] + 3.0 * v * u * u * BZ[k + 2] + u * u * u * BZ[k + 3]; }
void main() {
  int m = int(aA.w + 0.5);
  vec2 p = aA.xy;
  vec2 wl = aB.xy;
  float lay = aA.z;
  float ang = aB.z;
  float s = aC.w;
  // the rise: a mark is laid from its start to its end, fast then slow; what the brush has not reached is a loose knot at its tip
  vec2 W = LAY[m];
  float tau = clamp((uAt - W.x) / (W.y - W.x), 0.0, 1.0);
  float front = m == 10 ? tau : 1.0 - (1.0 - tau) * (1.0 - tau);
  float ahead = lay - 1.15 * front;
  float loose = smoothstep(0.0, 0.1, ahead);
  float size = (1.0 - smoothstep(0.08, 0.15, ahead)) * step(W.x + 1.0, uAt);
  // run 22 (owner direction 18: "make it have depth, act like 3D"): where it lies in depth, mm toward the lens. The head is a dome (the nose foremost, the ears behind it);
  // the back lies behind the arm; the tail swings back and comes to the mouth at 0. A stroke is as thick as it is dry: a hair line stands farther off its stroke than a wet mark
  float calm = 1.0 - loose;
  float dry = m == 10 ? 1.0 : 1.0 - max(aB.w, 0.0);
  float z = 0.0;
  if (m < 6) { vec2 hq = (p - HC) / (0.7 * H); z = 36.0 * sqrt(max(0.0, 1.0 - dot(hq, hq))) - 14.0 + (m < 2 ? -18.0 : m == 4 ? 8.0 : 0.0); }
  else if (m == 6) z = -48.0 + 14.0 * sin(3.1416 * s);
  else if (m == 7) z = 36.0 + 16.0 * s;
  else if (m == 8) z = 6.0 + 12.0 * sin(3.1416 * s);
  else if (m == 9) z = 18.0 * (1.0 - s) - 16.0 * sin(3.1416 * s);
  z = (z + (aC.z - 0.5) * (m == 10 ? 70.0 : mix(14.0, 26.0, dry)) + 4.0 * (1.0 - dry)) * calm;
  if (m < 6) {
    // the head: six marks on one head, drifting 2 degrees over 6 s; hovered, it goes 0.10 H toward the questions and tilts 6 degrees, the near marks narrower, the far ones wider
    float k = m == 1 || m == 3 ? 0.7 : m == 0 || m == 2 ? 1.1 : 1.0;
    p.x = MC[m].x + (p.x - MC[m].x) * mix(1.0, k, uHover);
    float a = 0.0349 * sin(1.0472 * uClock) + 0.1047 * uHover;
    vec2 q = p - HC + vec2(0.0, 0.5 * H); // (it turns about its chin: every mark of the six goes toward the questions)
    p = HC + vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a)) - vec2(0.1 * H * uHover, 0.5 * H);
    ang += a;
    // (run 22) and it turns to the hovered row in depth: 12.6 degrees about its own upright, and down or up to the row (uRow: -1 the first, 1 the last): the nose goes
    // farther than the ears, which is what shows it is not flat
    float yw = 0.22 * uHover;
    float hx = p.x - HC.x + 0.1 * H * uHover;
    p.x -= z * sin(yw);
    p.y -= 0.16 * z * uRow * uHover;
    z = z * cos(yw) + hx * sin(yw);
  } else if (m < 10) {
    float i = float(m - 6);
    // a stroke's path sways 0.04 H on its own period (7 to 13 s), held where it is tied (the tail at both ends)
    float sw = 0.04 * H * sin(6.2832 * uClock / (7.0 + 2.0 * i) + 2.4 * i) * (m == 9 ? sin(3.1416 * s) : s);
    p += vec2(-sin(ang), cos(ang)) * sw;
    if (m == 6) {
      p.x -= 0.05 * H * uHover * (1.0 - s) * (1.0 - s);
      // The arch rolls behind the right ear. Its two sides remain visible on the crown
      // while its middle passes behind the solid ear at the bottom of its excursion.
      float crown = smoothstep(0.0, 0.17, s) * (1.0 - smoothstep(0.42, 0.69, s));
      p.x += 0.46 * H * (1.0 - smoothstep(0.0, 0.45, s));
      p.y += H * crown * (0.17 + 0.26 * sin(6.2832 * uLife / 6.4));
    }
    // every 7.5 s one stroke (back, arm, haunch, tail) is laid again in 1,200 ms: a wave runs its length, a particle lifts 0.05 H ahead of it and settles behind, a hair's breadth from where it lay
    float ci = (uClock / 7.5 - 0.53 - i) / 4.0; // (the back first, 4 s into the hold)
    float pr = min(fract(ci) * 25.0, 1.0);
    float wv = -0.15 + 1.3 * (1.0 - (1.0 - pr) * (1.0 - pr));
    float lift = sin(3.1416 * clamp((lay - wv) / 0.15, 0.0, 1.0));
    // an answer: the body's strokes laid again together from the gourd up
    if (uShake.x > 0.5 && uShake.x < 1.5) lift = max(lift, sin(3.1416 * clamp((p.y / (3.0 * H) - (-0.15 + 1.3 * uShake.y)) / 0.15, 0.0, 1.0)));
    p += vec2(-sin(ang), cos(ang)) * (chance(aC.y + 0.37 * (floor(ci) + step(lay, wv + 0.075))) - 0.5) * 0.02 * H;
    p.y += 0.05 * H * lift * (0.4 + 0.6 * aC.x);
    wl.x *= 1.0 - 0.4 * lift;
  }
  // run 22 ("currently the particles are stiff, make it feel like each particle is moving"): no particle is locked to its mark. Each slides the way the brush went and back
  // on its own period (2.6 to 5.4 s), a wet one 2 mm each way (its stroke stays whole), a dry one up to 9; at a stroke's dry end it scatters across the stroke as well, on a second period; it bobs in depth on a third. One slow
  // breath runs up the figure from the gourd (5.2 s): the marks part 2% about the body's middle and fatten with it. uLife is 0 under reduced motion: formed and still
  float ph = 6.2832 * aC.x;
  vec2 way = vec2(cos(ang), sin(ang));
  p += way * sin(6.2832 * uLife / (2.6 + 2.8 * aC.y) + ph) * (0.012 + 0.045 * dry) * H * calm;
  p += vec2(-way.y, way.x) * sin(6.2832 * uLife / (1.7 + 1.9 * aC.z) + 2.3 * ph) * 0.03 * H * dry * smoothstep(0.45, 1.0, s) * calm;
  z += 5.0 * sin(6.2832 * uLife / (3.1 + 2.3 * aC.x) + 4.1 * ph) * calm;
  float br = sin(6.2832 * uLife / 5.2 - 1.6 * p.y / H) * calm;
  p += (p - HC - vec2(0.6, -0.9) * H) * 0.02 * br * smoothstep(0.0, 0.8 * H, p.y);
  wl.x *= 1.07 + 0.07 * br; // (never thinner than it was laid: the wet land keeps its cover)
  // and at rest the whole figure turns a little about its upright (22 degrees each way, 11 s), held at the gourd's mouth: near and far marks slide past each other
  float turn = (m < 6 ? 0.09 : 0.38) * sin(6.2832 * uLife / 11.0) * smoothstep(0.0, 1.2 * H, p.y) * calm;
  float tx = p.x - HC.x - 0.45 * H;
  p.x += tx * (cos(turn) - 1.0) - z * sin(turn);
  z = clamp(z * cos(turn) + tx * sin(turn), -58.0, 58.0); // (the room is 60 mm deep each way: gourd.ts figure)
  if (m == 6) z = min(z, -45.0 * calm); // the back stays behind both ears throughout the turn
  if (uShake.x > 1.5) {
    // the unavailable row: the strokes break into spatter and are laid again, the head last
    float o = sin(3.1416 * clamp(uShake.y * 1.3 - (m < 6 ? 0.3 : 0.0), 0.0, 1.0));
    p += vec2(cos(6.2832 * aC.x), sin(6.2832 * aC.x)) * 0.45 * H * o * (0.3 + 0.7 * aC.z);
    wl.y = mix(wl.y, wl.x, o);
  }
  if (loose > 0.0) {
    vec2 tip = m < 6 ? MC[m] : m < 10 ? bez((m - 6) * 4, m == 9 ? 1.0 - front : front) : p;
    p = mix(p, tip + (aC.xy - 0.5) * 0.1 * H, loose);
  }
  // a mark nearer the lens is larger (over what the lens itself gives) and brighter (the fragment stage: vZ)
  vZ = z / 58.0;
  wl *= 1.0 + (vZ > 0.0 ? 0.3 : 0.12) * vZ; // (a far one shrinks less than a near one grows: a blot behind the face keeps its cover)
  vec2 ax = vec2(cos(ang), sin(ang));
  vec4 at = vec4(p + (ax * position.x * wl.y + vec2(-ax.y, ax.x) * position.y * wl.x) * 2.0 * size, z + 0.4 * aC.y, 1.0);
  // Transform the camera ray into the head's ellipsoid. The ground between its six
  // blots masks only the back stroke, so the head can occlude ink without a filled face.
  vec3 centre = vec3(HC - vec2(0.10 * H * uHover, 0.0), -8.0);
  vec3 radii = vec3(0.54 * H, 0.51 * H, 31.0);
  vec3 eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  // Positions of the solid cores of the upper-right ear and the dry arm tip.
  // Carry them in the head's scaled coordinate space for ray/brush intersections.
  vec2 earOffset = MC[0] - HC;
  float earZ = 36.0 * sqrt(max(0.0, 1.0 - dot(earOffset, earOffset) / (0.49 * H * H))) - 32.0;
  float headAngle = 0.0349 * sin(1.0472 * uClock) + 0.1047 * uHover;
  vec2 earLever = earOffset + vec2(0.0, 0.5 * H);
  vec2 ear = HC + mat2(cos(headAngle), sin(headAngle), -sin(headAngle), cos(headAngle)) * earLever
    - vec2(0.1 * H * uHover, 0.5 * H);
  float headYaw = 0.09 * sin(6.2832 * uLife / 11.0);
  ear.x -= earZ * (sin(headYaw) + sin(0.22 * uHover));
  vEarCentre = (vec3(ear, earZ) - centre) / radii;
  vec2 arm = HC + vec2(0.18, 0.01) * H;
  float armYaw = 0.38 * sin(6.2832 * uLife / 11.0);
  arm.x += (arm.x - HC.x - 0.45 * H) * (cos(armYaw) - 1.0) - 51.0 * sin(armYaw);
  vArmCentre = (vec3(arm, 51.0) - centre) / radii;
  vHeadPoint = (at.xyz - centre) / radii;
  vHeadEye = (eye - centre) / radii;
  vMark = m;
  vWy = (modelMatrix * at).y;
  vN = normalMatrix * vec3(0.0, 0.0, 1.0);
  vUv = position.xy + 0.5;
  vK = aB.w;
  vec4 mv = modelViewMatrix * at;
  vD = -mv.z;
  gl_Position = projectionMatrix * mv;
}`
}

/**
 * The particle program's fragment (a bristle's mark, tapered at both ends; its tone by depth). Named in run 25 with not one character changed, so that the
 * tile's dabs (dabs.ts, amendment 12 section 1) are drawn by the figure's own fragment text: one particle fragment in the scene, two vertex stages.
 */
export const MARK_HEAD = 'in float vZ; uniform vec3 uHair; uniform vec3 uCore; uniform vec3 uSpat; uniform vec3 uNear; uniform vec3 uFar;'
export const MARK_BODY = `
    vec2 fq = abs(vUv - 0.5) * 2.0;
    if (fq.y > 1.0 - fq.x * fq.x * fq.x) discard;
    col = vK < 0.0 ? uSpat : mix(uHair, uCore, vK);
    // run 22, tone by depth: a mark nearer the lens is brighter, a farther one sinks toward the ground
    col = mix(col, vZ < 0.0 ? uFar : uNear, (vZ < 0.0 ? 0.4 : 0.45) * abs(vZ));
    mirKeep = true;`

export function buildGourd(kit: Kit) {
  const pal = kit.look!.pal
  const { INK } = kit.ink
  const object = 'gourd'
  const { x, z, h } = GOURD
  /** the profile below is drawn 216 high */
  const K = h / 216
  const group = new THREE.Group()
  group.position.set(x, TOP_Y, z)
  group.scale.setScalar(K)
  kit.scene.add(group)
  const parent = group
  const ids: [number, number] = [kit.peekId(), 0]
  kit.brush.tag = { name: 'gourd', group: 2, line: false, protect: true }
  // the stand
  // (run 22, owner direction 18, answer 1C: stand, body and stopper are in no shadow map: from a lantern 455 mm up and 146 mm aside the map threw the upper bulb's shadow 140 mm
  // down the table. Its shade is light.ts lit's: short, round its foot. Set on the mesh, not by the cast option, which would drop the brush tag)
  // (the stand and the cord stood in the bulbs' shadow, which was the map's. Ink in shadow, as light.ts lit prints it: by night 0.37 of the way from bed to ink (its wrap 0.3,
  // the 0.1 of the lantern's level), by day 0.2475 of the way from ink to topShade. They print that flat now, so nothing of the gourd itself changes: without it they took the
  // light: warm brown by night, 1.69:1 over what they were; 1.2:1 darker by day)
  const shaded = (a: string, b: string, k: number) => rgb(a).map((v, i) => v + (rgb(b)[i] - v) * k) as unknown as Ink['col']
  const SHADED: Ink = { fam: 5, weight: 0, col: kit.look?.theme === 'dark' ? shaded(pal.bed, pal.ink, 0.37) : shaded(pal.ink, pal.topShade, 0.2475) }
  kit.mesh(new THREE.CylinderGeometry(36, 40, 8, 48), SHADED, [0, 4, 0], { parent, object }).castShadow = false
  // the body: `top` by night, `sheet` by day
  // (direction 04 amendment 03 §4: the gourd is carved of the disc's jade: family 7, lit as stone by light.ts `stone`)
  const BODY: Ink = { fam: FAM_JADE, weight: 0, col: rgb(pal.jade) }
  const profile = [[0, 8], [30, 9], [48, 22], [56, 44], [57, 62], [52, 84], [38, 104], [24, 118], [20, 124], [27, 134], [35, 148], [36, 160], [30, 176], [17, 190], [11, 198], [11, 203]]
  // amendment 04 §2 (a): no chord off the curve at the contact pose: the profile is a spline through its sixteen points, 96 of it, turned in 128
  const curve = new THREE.SplineCurve(profile.slice(1).map(([r, y]) => new THREE.Vector2(r, y)))
  const outline = [new THREE.Vector2(0, 8), ...curve.getPoints(95)]
  /** the body's radius at a height of the profile */
  const radiusAt = (y: number) => { let best = outline[1]; for (const q of outline) if (Math.abs(q.y - y) < Math.abs(best.y - y)) best = q; return best.x }
  const body = kit.mesh(new THREE.LatheGeometry(outline, 128), BODY, [0, 0, 0], { parent, object, side: THREE.DoubleSide })
  body.castShadow = false
  // the cord at the waist: a line
  const cord = kit.mesh(new THREE.TorusGeometry(21.5, 1.6, 8, 48).rotateX(Math.PI / 2), SHADED, [0, 122, 0], { parent, object, cast: false })
  // the stopper (it lifts and hangs by its cord when the gourd opens)
  const stopper = kit.mesh(new THREE.CylinderGeometry(8, 10, 13, 24), INK, [0, 209.5, 0], { parent, object })
  stopper.castShadow = false
  // 问 on the upper bulb: `letter` by night, `ink` by day; a lit face (it is lettering: its token flat)
  let tex: THREE.CanvasTexture | null = null
  if (kit.look?.han) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1024 // (amendment 04 §2 (b): half a device px a texel at the contact pose)
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = `832px ${kit.look.han}`
      ctx.fillText('问', 512, 544)
      tex = new THREE.CanvasTexture(canvas)
      tex.anisotropy = 16
      // (amendment 03 §4: 问 in `ink` on the stone, in both themes)
      const ink: Ink = { fam: 5, weight: 0, col: rgb(pal.ink) }
      const yaw = (GOURD.yawDeg * Math.PI) / 180
      const glyph = kit.mesh(new THREE.PlaneGeometry(GOURD.glyph, GOURD.glyph), ink, [37 * Math.sin(yaw), 154, 37 * Math.cos(yaw)], { parent, object, id: body.userData.id as number, cast: false })
      glyph.rotation.y = yaw
      // (run 19, reviews 28b and 28c: "a rectangular tonal boundary around the character": the print pass drew a line where each stroke met the stone, in the
      // line's token; the glyph is a mark now (its id negative, as a leaf's): its ink flat, no line round it, the stone under it lit as the stone beside it)
      glyph.material = kit.mat(ink, body.userData.id as number, THREE.FrontSide, `id = -id; mirKeep = true;${GLYPH_BODY}`, new THREE.Vector4(), 'uniform sampler2D tMap;', { tMap: { value: tex } })
    }
  }
  // -- amendment 04 §1: the card slot: a moulded collar on the lower bulb's front, the gourd's third fitting ---------
  // W: the lower bulb at its widest; the slot's middle 12 degrees round from the meridian that faces MAIN's lens, toward the lantern, 0.46 of the lower bulb's height up
  const W = 114
  // (run 2, the amendment's Fallback, taken: under 问 the 0.50 W collar with half-round ends at 0.46 read as a mouth. It is
  // 0.40 W wide and 0.38 of the bulb's height up; and past the Fallback: its corners are a card slot's (2 mm), not lips', and
  // the card stands 0.03 W proud with a 0.05 W grip, so a pale tab is seen standing out of a rectangular frame)
  const FIT = { collar: [0.4, 0.12], slot: [0.35, 0.062], card: [0.33, 0.05], corner: 2, proud: 0.03 }
  const SLOT = { yaw: ((GOURD.yawDeg - 12) * Math.PI) / 180, y: 8 + 0.38 * 114 }
  /** a strip bent to the bulb's curve, its corners rounded by `rad` mm: `wide` and `tall` mm, standing `proud` of the stone */
  const strip = (wide: number, tall: number, proud: number, ink: Ink, id: number, rad = FIT.corner) => {
    const [n, pos, idx] = [56, [] as number[], [] as number[]]
    const r0 = radiusAt(SLOT.y)
    for (let i = 0; i <= n; i++) {
      const u = (i / n - 0.5) * wide
      // the half-rounds at the two ends
      const e = Math.max(0, Math.abs(u) - (wide / 2 - rad))
      const hh = tall / 2 - rad + Math.sqrt(Math.max(0, rad * rad - e * e))
      const a = SLOT.yaw + u / r0
      for (const y of [SLOT.y - hh, SLOT.y + hh]) { const r = radiusAt(y) + proud; pos.push(r * Math.sin(a), y, r * Math.cos(a)) }
      if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    return kit.mesh(geo, ink, [0, 0, 0], { parent, object, id, cast: false, side: THREE.DoubleSide })
  }
  const collarId = kit.newId()
  strip(FIT.collar[0] * W, FIT.collar[1] * W, 0.012 * W, INK, collarId)
  strip(FIT.slot[0] * W, FIT.slot[1] * W, 0.016 * W, { fam: 5, weight: 0, col: rgb(pal.bed) }, collarId, 1)
  // at rest the card is seated: its grip edge, one jade stripe carrying the gourd's own light (the stone's family)
  const stripe = strip(FIT.card[0] * W, FIT.card[1] * W, FIT.proud * W, BODY, collarId, 1)
  ids[1] = kit.peekId() - 1
  kit.brush.tag = null

  // -- the figure (amendment 09 §3): ten brush marks of particles, one instanced draw, placed in its own vertex stage ---------
  const mouth: V3 = [x, TOP_Y + 203 * K, z]
  const [aA, aB, aC] = [[] as number[], [] as number[], [] as number[]]
  /** per mark: its particles' seats (their box and middle, mm from the mouth) */
  const span = FIGURE_MARKS.map(() => ({ n: 0, sx: 0, sy: 0, min: [1e9, 1e9], max: [-1e9, -1e9] }))
  let seed = 1
  const rnd = () => hash(seed++ * 1.618 + 0.37)
  const put = (m: number, px: number, py: number, lay: number, wide: number, long: number, ang: number, wet: number, s: number) => {
    aA.push(px, py, Math.min(1, Math.max(0, lay)), m)
    aB.push(wide / 2, long / 2, ang, wet)
    aC.push(rnd(), rnd(), rnd(), s)
    const b = span[m]
    if (!b) return
    b.n++; b.sx += px; b.sy += py
    b.min = [Math.min(b.min[0], px), Math.min(b.min[1], py)]
    b.max = [Math.max(b.max[0], px), Math.max(b.max[1], py)]
  }
  // a blot: a solid core of short marks lying the way the brush went, its edge ragged, and 12 to 20 short tracks leaving it on one side
  BLOTS.forEach((b, m) => {
    const [cx, cy, ra, rb] = [HC[0] + b.at[0] * H, HC[1] + b.at[1] * H, (b.size[0] * H * b.k) / 2, (b.size[1] * H * b.k) / 2]
    const d = (b.dir * Math.PI) / 180
    const [ux, uy] = [Math.cos(d), Math.sin(d)]
    const at = (u: number, v: number): [number, number] => [cx + ux * u * ra - uy * v * rb, cy + uy * u * ra + ux * v * rb]
    const rows = Math.max(4, Math.round((2 * rb) / 2.4))
    for (let r = 0; r < rows; r++) {
      const v = -1 + (2 * (r + 0.5)) / rows
      const c = Math.sqrt(1 - v * v)
      const u1 = c * (0.88 + 0.22 * rnd())
      for (let u = -c * (0.88 + 0.22 * rnd()); u < u1; ) {
        const wide = 3 + 1.2 * rnd()
        const long = Math.min(wide * (3 + 2 * rnd()), 0.9 * ra)
        put(m, ...at(u, v * (1 - (b.taper * (u + 1)) / 2) + (0.4 * (rnd() - 0.5)) / rows), 0.4 * (u + 1), wide, long, d + 0.1 * (rnd() - 0.5), 1, 0.4 * (u + 1))
        u += (0.5 * long) / ra
      }
    }
    const tracks = 12 + Math.floor(8 * rnd())
    const reach = Math.min(1, (2 * ra) / (0.3 * H))
    for (let k = 0; k < tracks; k++) {
      const v = -0.92 + (1.84 * (k + rnd())) / tracks
      const [a, long] = [d + 0.3 * v * (1 - b.taper), (0.05 + 0.05 * rnd()) * H * reach]
      const from = at(Math.sqrt(1 - v * v) * 0.9, v * (1 - b.taper))
      for (let j = 0; j < 2; j++) put(m, from[0] + Math.cos(a) * long * (0.25 + 0.5 * j), from[1] + Math.sin(a) * long * (0.25 + 0.5 * j), 0.85 + 0.15 * j, 2 + 0.8 * rnd() - 0.6 * j, long * 0.62, a, 0.35 - 0.35 * j, 0.85 + 0.15 * j)
    }
  })
  // a stroke: bristle tracks across its width; cover 95% where the brush lands (the first 35%); from there the tracks end one by one,
  // the outer first, until six hair lines, apart, carry the last 30%
  const ends: [number, number][] = []
  /** captures (§3's cover test): 25 cuts across each stroke, from 2% to 98% of its length: the two ends of each, mm from the mouth */
  const cuts: number[][][] = []
  STROKES.forEach((st, k) => {
    const m = BLOTS.length + k
    const P = st.p.map(([px, py]) => [HC[0] + px * H, HC[1] + py * H])
    const bez = (u: number, j: number) => (1 - u) ** 3 * P[0][j] + 3 * (1 - u) ** 2 * u * P[1][j] + 3 * (1 - u) * u * u * P[2][j] + u ** 3 * P[3][j]
    // (by arc length: 64 chords)
    const len = [0]
    for (let i = 1; i <= 64; i++) len.push(len[i - 1] + Math.hypot(bez(i / 64, 0) - bez((i - 1) / 64, 0), bez(i / 64, 1) - bez((i - 1) / 64, 1)))
    const L = len[64]
    const at = (s: number) => {
      const want = Math.min(1, Math.max(0, s)) * L
      let i = 1
      while (i < 64 && len[i] < want) i++
      const u = (i - 1 + (want - len[i - 1]) / (len[i] - len[i - 1])) / 64
      const [tx, ty] = [bez(Math.min(1, u + 0.01), 0) - bez(Math.max(0, u - 0.01), 0), bez(Math.min(1, u + 0.01), 1) - bez(Math.max(0, u - 0.01), 1)]
      const tl = Math.hypot(tx, ty)
      return { x: bez(u, 0), y: bez(u, 1), tx: tx / tl, ty: ty / tl }
    }
    ends.push([at(1).x, at(1).y])
    cuts.push(Array.from({ length: 25 }, (_, i) => { const s = 0.02 + 0.04 * i; const [q, half] = [at(s), ((st.wide * H) / 2) * (1 - st.thin * (st.up ? s : smooth(0.4, 1, s))) * 1.12]; return [q.x + q.ty * half, q.y - q.tx * half, q.x - q.ty * half, q.y + q.tx * half] }))
    // (six of the tracks, five in the tail that narrows to the mouth, a track or more between any two: they stay apart to the end)
    const hairs = new Set(Array.from({ length: st.up ? 5 : 6 }, (_, h) => Math.round(((h + 0.5) * (st.tracks - 1)) / (st.up ? 5 : 6))))
    for (let j = 0; j < st.tracks; j++) {
      const a = -1 + (2 * (j + 0.5)) / st.tracks
      const hair = hairs.has(j)
      const end = hair ? 1 : 0.38 + 0.3 * (1 - Math.abs(a)) ** 0.8 + 0.06 * (rnd() - 0.5)
      // (each bristle runs dry at its own place: the wet edge is ragged, never a line across the stroke)
      const dryAt = 0.34 + 0.2 * rnd()
      for (let s = 0.05 * a * a + 0.03 * rnd(); s < end; ) {
        const wet = 1 - smooth(dryAt - 0.1, dryAt + 0.1, s)
        const wide = (wet > 0.5 ? 3.2 + 0.8 * rnd() : hair && s > 0.7 ? 2 + 0.3 * rnd() : 2 + 0.9 * rnd()) * (!hair && s > end - 0.06 ? 0.7 : 1)
        const long = wide * (wet > 0.5 ? 3 + 3 * rnd() : 4.5 + 1.5 * rnd())
        const half = ((st.wide * H) / 2) * (1 - st.thin * (st.up ? s : smooth(0.4, 1, s))) * (hair ? 1 + 0.12 * s : 1)
        for (let layer = 0; layer < (wet > 0.5 ? 2 : 1); layer++) {
          const q = at(s + (layer * 0.3 * long) / L)
          const across = (a + (rnd() - 0.5) * ((hair && s > 0.6 ? 0.15 : 0.6) / st.tracks) + layer / st.tracks) * half
          put(m, q.x - q.ty * across, q.y + q.tx * across, st.up ? 1 - s : s, wide, long, Math.atan2(q.ty, q.tx) + 0.06 * (rnd() - 0.5), Math.max(0, wet - 0.25 * rnd() * (1 - wet)), s)
        }
        // (a dry line holds together; a bristle that is about to end breaks here and there; the six hair lines run whole)
        s += (long * (wet > 0.5 ? 0.6 : 0.74 + (!hair && rnd() < 0.1 + 0.25 * s ? 0.9 * rnd() : 0))) / L
      }
    }
  })
  // spatter: twelve dots by the strokes' ends
  for (const [m, dx, dy, wide, when] of SPATTER) {
    const from = m >= BLOTS.length ? ends[m - BLOTS.length] : [HC[0] + BLOTS[m].at[0] * H, HC[1] + BLOTS[m].at[1] * H]
    put(10, from[0] + dx * H, from[1] + dy * H, when / 2150, wide * H, wide * H, 0, -1, 1)
  }
  const N = aA.length / 4
  const geo = new THREE.InstancedBufferGeometry()
  {
    const plane = new THREE.PlaneGeometry(1, 1)
    geo.setIndex(plane.index)
    geo.setAttribute('position', plane.attributes.position)
    for (const [name, list] of [['aA', aA], ['aB', aB], ['aC', aC]] as const) geo.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(list), 4))
    geo.instanceCount = N
  }
  // night: the wet cores `rain` carried 30% toward `jade`, the hair lines `jade`, spatter `jade` at 0.7 over the ground; day: every particle `ink`
  const night = kit.look?.theme === 'dark'
  const mixHex = (a: string, b: string, k: number) => new THREE.Vector3(...rgb(a).map((v, i) => v + (rgb(b)[i] - v) * k))
  const LIT: Ink = { fam: 5, weight: 0, col: rgb(night ? pal.jade : pal.ink) }
  const clocks = { uAt: { value: 0 }, uClock: { value: 0 }, uHover: { value: 0 }, uShake: { value: new THREE.Vector2() }, uLife: { value: 0 }, uRow: { value: 0 } }
  const shards = kit.mesh(geo, LIT, mouth, { id: -kit.newId(), cast: false })
  // (a bristle's mark, not a brick: its two ends taper; `mirKeep`: the figure has a mirror image in the pool, unlike the other marks)
  const figureHead = MARK_HEAD + /* glsl */ `
    in vec3 vHeadPoint;
    flat in vec3 vHeadEye;
    flat in vec3 vEarCentre;
    flat in vec3 vArmCentre;
    flat in int vMark;
    uniform float uAt;
    // The blank edge belongs to the whole brush footprint, including the small gaps
    // between its bristles. A farther mark must end there even inside one of those gaps.
    bool brushCoversRay(vec3 centre, vec2 axis, vec2 radius) {
      vec3 ray = vHeadEye - vHeadPoint;
      float t = (centre.z - vHeadPoint.z) / ray.z;
      if (t < 0.0 || t > 1.0) return false;
      vec2 q = (vHeadPoint.xy + t * ray.xy - centre.xy) * vec2(0.54, 0.51);
      vec2 brush = vec2(dot(q, axis), dot(q, vec2(-axis.y, axis.x))) / radius;
      return dot(brush, brush) < 1.0;
    }`
  const figureBody = MARK_BODY + /* glsl */ `
    if (vMark == 6 && uAt >= 2000.0 &&
        brushCoversRay(vEarCentre, vec2(0.766, -0.643), vec2(0.26, 0.20))) discard;
    if (vMark == 2 &&
        brushCoversRay(vArmCentre, vec2(0.80, -0.60), vec2(0.175, 0.077))) discard;
    if (vMark == 6 && uAt >= 1500.0) {
      vec3 ray = vHeadEye - vHeadPoint;
      float t = clamp(-dot(vHeadPoint, ray) / dot(ray, ray), 0.0, 1.0);
      vec3 closest = vHeadPoint + t * ray;
      if (dot(closest, closest) < smoothstep(1500.0, 1800.0, uAt)) discard;
    }
    // The dry tips of the foreground arm cross the diluted right eye patch.
    float wash = vMark == 6 ? 0.88 : vMark == 2 ? 0.88 : smoothstep(0.12, 0.85, -vZ) * 0.64;
    col = mix(col, uFar, wash);`
  const figureMat = kit.mat(LIT, shards.userData.id as number, THREE.DoubleSide, figureBody, new THREE.Vector4(), figureHead, {
    uHair: { value: new THREE.Vector3(...LIT.col) }, uCore: { value: night ? mixHex(pal.rain, pal.jade, 0.3) : new THREE.Vector3(...LIT.col) }, uSpat: { value: night ? mixHex(pal.bed, pal.jade, 0.7) : new THREE.Vector3(...LIT.col) }, ...clocks,
    // (run 22, tone by depth: the nearest marks go toward `rain` by night and stay `ink` by day; the farthest sink toward the ground they stand before)
    uNear: { value: night ? mixHex(pal.jade, pal.rain, 1) : new THREE.Vector3(...LIT.col) }, uFar: { value: night ? mixHex(pal.bed, pal.jade, 0.4) : mixHex(pal.ink, pal.top, 0.6) },
  })
  figureMat.vertexShader = figureVert()
  shards.material = figureMat
  shards.layers.set(2) // drawn, but in no shadow pass (as the steam)
  shards.frustumCulled = false
  shards.visible = false
  /** the clocks: `at` ms into the rise (`ready` or more: laid); the hold's own, s (it stands while a row is hovered); a shake in hand */
  let at = 0
  let clock = 0
  let held: number | null = null
  let shake: { t0: number; kind: 'scatter' | 'cloud' } | null = null
  let hovered = false
  let hover = 0
  /** run 22: the particles' own clock, s: it runs through a hover (`clock` stands there); the hovered row's place in the list (-1 the first, 1 the last) and where the head is on its way to it */
  let life = 0
  let row = 0
  let rowNow = 0
  let writing = false
  let lastNow: number | null = null
  /** reduced motion: laid, still */
  let still = false
  /**
   * The figure `ms` into the rise (FIGURE.ready or more: laid) at wall-clock `now` (the hold's motion; null: still). Three numbers
   * for the vertex stage and the stopper: nothing else is touched. Closing is the rise run backward over FIGURE.drain (the ears first).
   */
  const place = (ms: number, now: number | null) => {
    at = ms
    shards.visible = ms > 0
    stopper.position.set(26 * smooth(0, FIGURE.stopper, ms), 209.5 + 26 * Math.sin(Math.PI * Math.min(1, ms / FIGURE.stopper)) - 30 * smooth(0, FIGURE.stopper, ms), 0)
    stopper.rotation.z = -1.1 * smooth(0, FIGURE.stopper, ms)
    const dt = now !== null && lastNow !== null ? Math.min(100, now - lastNow) : 0
    lastNow = now
    const laid = ms >= FIGURE.ready
    if (!laid) clock = 0
    else if (now !== null && held === null && !hovered) clock += dt / 1000
    // a hovered row: the head is there in 400 ms
    hover = now === null ? (hovered ? 1 : 0) : hover + ((hovered ? 1 : 0) - hover) * (1 - Math.exp(-dt / 130))
    // (it starts at 0 with each rise and stands through the close, so no particle jumps at either end; reduced motion: 0, formed and still)
    if (ms <= 0) life = 0
    else if (now !== null && laid) life += dt / 1000
    rowNow = now === null ? row : rowNow + (row - rowNow) * (1 - Math.exp(-dt / 130))
    clocks.uLife.value = still ? 0 : (held ?? life)
    clocks.uRow.value = rowNow
    const sk = shake && now !== null ? (now - shake.t0) / (shake.kind === 'cloud' ? FIGURE.cloud : FIGURE.scatter) : 2
    if (sk >= 1) shake = null
    clocks.uAt.value = ms
    clocks.uClock.value = now === null ? 0 : (held ?? clock)
    clocks.uHover.value = laid ? hover : 0
    clocks.uShake.value.set(shake ? (shake.kind === 'cloud' ? 2 : 1) : 0, shake ? sk : 0)
  }
  /** a point of the head (mm from the mouth) as the head lies now: the vertex stage's own turn toward a hovered row (the 2 degree drift apart) */
  const headXf = (px: number, py: number, m: number): [number, number] => {
    const k = m === 1 || m === 3 ? 0.7 : m === 0 || m === 2 ? 1.1 : 1
    const c = HC[0] + BLOTS[m].at[0] * H
    const [qx, qy, a] = [c + (px - c) * (1 + (k - 1) * hover) - HC[0], py - HC[1] + 0.5 * H, 0.1047 * hover]
    return [HC[0] + qx * Math.cos(a) - qy * Math.sin(a) - 0.1 * H * hover, HC[1] - 0.5 * H + qx * Math.sin(a) + qy * Math.cos(a)]
  }
  place(0, null)
  const box = { min: [x - 58 * K, TOP_Y, z - 58 * K] as V3, max: [x + 58 * K, TOP_Y + h, z + 58 * K] as V3 }
  const world = (p: number[]): V3 => [mouth[0] + p[0], mouth[1] + p[1], mouth[2]]
  return {
    group,
    ids,
    box,
    mouth,
    cordId: cord.userData.id as number,
    /** amendment 04 §6 "the room": fixed for the whole of ASK, every mark inside it, hovered or not (world mm) */
    figure: { min: [mouth[0] - 0.2 * H, mouth[1], mouth[2] - 60] as V3, max: [mouth[0] + 2.55 * H, mouth[1] + FIGURE.h, mouth[2] + 60] as V3 },
    /** the head's box as it lies now (world mm) */
    get head() { const c = [HC[0] - 0.1 * H * hover, HC[1]]; return { min: [mouth[0] + c[0] - 0.68 * H, mouth[1] + c[1] - 0.55 * H, mouth[2] - 40] as V3, max: [mouth[0] + c[0] + 0.62 * H, mouth[1] + c[1] + 0.66 * H, mouth[2] + 40] as V3 } },
    /** the body's middle (world mm): between the three strokes */
    get waist(): V3 { return world([HC[0] + 0.85 * H, HC[1] - 0.75 * H]) },
    /** amendment 09 §3: the ten marks as they lie now: each one's middle and box (world mm; a head mark follows a hovered row; the sway is not in it) */
    marks: () => FIGURE_MARKS.map((name, m) => {
      const b = span[m]
      const xf = (p: number[]) => (m < BLOTS.length ? headXf(p[0], p[1], m) : p)
      const [c, lo, hi] = [xf([b.sx / b.n, b.sy / b.n]), xf(b.min), xf(b.max)]
      return { name, cuts: (cuts[m - BLOTS.length] ?? []).map((c) => [world(c), world(c.slice(2))]), at: world(c), min: world([Math.min(lo[0], hi[0]), Math.min(lo[1], hi[1])]), max: world([Math.max(lo[0], hi[0]), Math.max(lo[1], hi[1])]), particles: b.n }
    }),
    /** the hold's clock, s (the four poses are gone: `pose` stands for the scripts that read it) */
    pose: 'form' as const,
    get clock() { return held ?? clock },
    /** captures: hold the clock at `sec` into the hold (null: it runs again) */
    hold(sec: number | null) { held = sec },
    still(on: boolean) { still = on },
    /** amendment 04 §1: the slot: its middle on the stone and its outward normal (world), the lower bulb's width W (mm), the collar's corners (world), and the seated card's stripe (hidden while the card itself is out) */
    slot: (() => {
      const n: V3 = [Math.sin(SLOT.yaw), 0, Math.cos(SLOT.yaw)]
      const r = (radiusAt(SLOT.y) + 0.012 * W) * K
      const at: V3 = [x + n[0] * r, TOP_Y + SLOT.y * K, z + n[2] * r]
      const t: V3 = [n[2], 0, -n[0]]
      const [hw, hh] = [(FIT.collar[0] / 2) * W * K, (FIT.collar[1] / 2) * W * K]
      return { at, n, W: W * K, cardW: FIT.card[0] * W * K, cardT: FIT.card[1] * W * K, corners: [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([a, b]): V3 => [at[0] + t[0] * a, at[1] + b, at[2] + t[2] * a]), collarId, seated(on: boolean) { stripe.visible = on } }
    })(),
    /** amendment 04 §2 (a), (b): what was built: the lathe's segments and the glyph's cell */
    built: { radial: 128, profile: 96, glyphCell: 1024 },
    /** head heights, mm */
    H,
    /** where the figure's own light stands (the body's strokes), and how much of it is laid (0..1); by day it is ink and gives none */
    light: (): [number, number, number, number] => [mouth[0] + HC[0] + 0.6 * H, mouth[1] + 0.6 * FIGURE.h, mouth[2] + 60, night ? smooth(350, FIGURE.ready, at) : 0],
    /** the halo's level: it opens as the head is laid; 1.15:1 while an answer writes */
    halo: () => smooth(FIGURE.ready - FIGURE.halo, FIGURE.ready, at) * (writing ? 1.15 : 1),
    /** a question row is hovered: the head goes to it in 400 ms; `at`: the row's place in the list, -1 the first to 1 the last (the head turns down or up to it) */
    hover(on: boolean, at = 0) { hovered = on; if (on) row = Math.min(1, Math.max(-1, at)) },
    /** the answer is being written in: the halo lifts */
    writing(on: boolean) { writing = on },
    counts: { fragments: N, motes: 0, spatter: SPATTER.length, rung: RUNG, byMark: span.map((b) => b.n), /** the particles seated inside the face (an ellipse 1.12 by 1 H) that are not a patch's, the nose's or the mouth's */ inFace: Array.from({ length: N }, (_, i) => i).filter((i) => (aA[i * 4 + 3] < 2 || aA[i * 4 + 3] > 5) && Math.hypot((aA[i * 4] - HC[0] + 0.03 * H) / (0.56 * H), (aA[i * 4 + 1] - HC[1] + 0.12 * H) / (0.5 * H)) < 1).length },
    place,
    /** a question chosen: the body's strokes are laid again from the gourd up (500 ms); the unavailable row: every stroke breaks into spatter and is laid again (600 ms). Reduced motion: neither */
    shake(kind: 'scatter' | 'cloud', now: number) { if (!still) shake = { t0: now, kind } },
    get shaking() { return shake !== null },
    get at() { return at },
    count: N,
    dispose: () => { tex?.dispose(); geo.dispose() },
  }
}
