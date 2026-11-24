// Direction 04 amendment 06 §1, §2 (it replaces amendment 03 §2's round): the tea view's cup. The cup itself, modelled
// (outer wall, a rounded lip, the inner wall down to the tea line, the tea), is lifted off its tray to the lens and rests
// 215 mm before it at its true size, seen straight down its own axis through its own lens (a shear of the rig: the cup is
// drawn as if it stood on the lens's axis, then moved on the frame, so a wide frame never shows its outside or hides its
// tea). The tea is one flat hex under the DOM's words; everything that says liquid lies in the four segments between the
// text box and the meniscus. Glazed celadon in the cup's own shader (flat tokens, hard edges; lit from the lantern's
// bearing on the frame, its right). No lettering is drawn.
import * as THREE from 'three'

import { FAM_LIT, rgb } from './inks'
import type { Ink } from './inks'
import type { Kit } from './kit'

/**
 * u on the frame (the same at every width): the cup's middle; the tea's radius to the meniscus' outer edge; the meniscus;
 * the inner wall; the lip; the lip's outside; the landing's overshoot; the ring's period, s; the steam plane's half side.
 */
export const TEA_VIEW = { at: [488, 606], tea: 380, meniscus: 4, wall: 34, rim: 18, r: 436, over: 10, ring: 7.5, plane: 580 } as const
const T = TEA_VIEW
/** the tea's level under the lip, mm (the lens cup is fuller than the one on the tray: its wall then shows 34u, not 60) */
const DEEP = 8
const HEAD = /* glsl */ `
uniform vec3 uField;
uniform vec3 uGlaze;
uniform vec3 uPale;
uniform vec3 uPool;
uniform vec3 uSpark;
uniform vec3 uGlint;
uniform vec3 uGlass;
uniform vec3 uSteam;
uniform vec3 uWarm;
uniform vec2 uShade;`
// The cup's wall and lip. vUv.x: round the axis (0 at six o'clock, a quarter at three: the lantern's side); vUv.y x 8: the
// profile's stations (0 the foot, 3 the lip's outer edge, 5 its crest, 7 its inner edge, 8 the tea line). uP.z: 0 on the
// tray .. 1 at the lens. One normal for all of it: its line is its silhouette, the rest is tone.
const CUP_BODY = /* glsl */ `
  if (uMir > 0.5) discard;
  fam = 5.0;
  n = vec3(0.0, 0.0, 1.0);
  float a = vUv.x * 6.28318;
  vec2 dir = vec2(sin(a), -cos(a));
  float v = vUv.y * 8.0;
  col = uGlaze;
  if (v < 3.0) {
    // the outer wall (seen only in flight): the glaze, its side away from the lantern in the darker token
    if (dir.x < -0.25) col = uPool;
  } else if (v < 7.0) {
    // amendment 07 §2 (the ring was one even pale band, the brightest light in the frame): the lip has a light side and a dark
    // side: its full tone between one and five o'clock, nearest the lantern, falling to uShade.x of that at nine
    float off = acos(clamp(dir.x, -1.0, 1.0));
    col = uGlaze * uShade.y * mix(1.0, uShade.x, smoothstep(1.0472, 3.14159, off));
    // the one crisp highlight: an arc 6u by 60u at three o'clock, the only px above the lip's lit tone
    float da = (a - 1.5708) / 0.07;
    if (abs(da) < 1.0 && abs(v - 5.0) < 0.42 * sqrt(1.0 - da * da)) col = uSpark;
  } else {
    float d = v - 7.0;
    float off = acos(clamp(dir.x, -1.0, 1.0));
    // the inner wall, the reverse: lit between seven and eleven o'clock (it faces the lantern) at 0.9 of the lip's lit tone,
    // carrying a little of the lantern's colour; between one and five the darker glaze at 0.4, under the lip's shadow
    vec3 lit = mix(uGlaze * uShade.y * 0.9, uWarm, 0.14 * step(uShade.x, 0.6));
    col = mix(uPool * (uShade.x < 0.6 ? 0.4 : 0.8), lit, smoothstep(1.0472, 2.0944, off));
    // the glaze pools a little darker at the tea line
    col *= 1.0 - 0.14 * smoothstep(0.3, 1.0, d);
  }
`
// The tea. q: u on the frame from the cup's middle (x toward the lantern, y up). uP.x: the ring's age 0..1 (under 0: none).
const TEA_BODY = /* glsl */ `
  if (uMir > 0.5) discard;
  fam = 5.0;
  n = vec3(0.0, 0.0, 1.0);
  vec2 q = (vUv - 0.5) * ${(2 * T.tea).toFixed(1)};
  float r = length(q);
  float ang = atan(q.y, q.x);
  float edge = ${(T.tea - T.meniscus).toFixed(1)};
  // on the tray it is the cup's own jade tea; at the lens its middle is the dark the words stand on
  vec3 field = mix(C_JADE_DEEP, uField, uP.z);
  col = field;
  // nine o'clock, the shallows (tea is paler where it lies thin over the glaze): a crescent of jade, then the darker
  // jade, gone by half past seven and half past ten. 64u deep at its middle, not 100: between the meniscus and the text
  // box a shape 100 deep that ends there is a chord (a moon's phase), and one that curves with the rim is a belly
  // amendment 07 §2 (it replaces the two hard crescents): depth, all the way round: inside the meniscus one graded band, jade
  // to the darker jade to the field (the wall seen through shallow tea): 10u wide at three o'clock growing evenly to 17u toward
  // nine (24 ruled: the words' flat field runs to 356u, and amendment 06's box has its corners at 358.5u), swelling to 60u at nine itself and back by eight and ten
  float phi = abs(atan(q.y, -q.x));
  float band = mix(17.0, 10.0, phi / 3.14159) + (phi < 0.5236 ? 40.0 * pow(cos(3.0 * phi), 2.0) : 0.0);
  float bt = clamp((edge - r) / band, 0.0, 1.0);
  col = bt < 0.5 ? mix(C_JADE, C_JADE_DEEP, bt / 0.5) : mix(C_JADE_DEEP, field, (bt - 0.5) / 0.5);
  // three o'clock, the lantern: three level slits, the longest nearest the lip, its colour at 0.35 of its core
  for (int i = 0; i < 3; i++) {
    vec2 c = i == 0 ? vec2(327.0, 12.0) : i == 1 ? vec2(336.0, -9.0) : vec2(343.0, 31.0);
    vec2 h = vec2(i == 0 ? 45.0 : i == 1 ? 31.0 : 21.0, i == 0 ? 3.6 : 3.0);
    vec2 d = (q - c) / h;
    if (abs(d.x) < 1.0 && abs(d.y) < 1.0 - d.x * d.x) col = uGlint;
  }
  // twelve o'clock, the wall's light: one stroke 10u by 200u along the meniscus, pointed at both ends, 1.3:1 on the field
  float dw = (ang - 1.5708) / 0.276;
  if (abs(dw) < 1.0 && abs(r - 362.0) < 5.0 * sqrt(1.0 - dw * dw)) col = mix(field, uGlass, 0.25);
  // one ring, born at the tea's edge nearest the kettle, 28u inward at most
  if (uP.x >= 0.0) {
    vec2 b = edge * vec2(cos(-0.14), sin(-0.14));
    if (abs(length(q - b) - 28.0 * uP.x) < 1.0 && r < edge - 1.0) col = mix(col, uGlass, 0.5 * (1.0 - uP.x));
  }
  // one bamboo leaf afloat between seven and eight o'clock, 350u out: a lance blade 60u long, widest a third from its base
  vec2 lc = 350.0 * vec2(-0.5, -0.866);
  vec2 lt = normalize(vec2(0.82, -0.57));
  vec2 lq = q - lc;
  float s = dot(lq, lt) / 60.0 + 0.5;
  float bend = 5.0 * sin(s * 3.14159);
  if (s > 0.0 && s < 1.0 && abs(dot(lq, vec2(-lt.y, lt.x)) - bend) < 9.5 * sqrt(s) * pow(1.0 - s, 0.8)) col = C_JADE_DEEP;
  // the meniscus
  if (r > edge) col = C_JADE;
`
// The steam: two slow wisps leaving the tea at one and two o'clock, crossing the lip and ending within 120u of it
// (the lower one ends left of x 960u: the about plate is the frame from there on).
// uP.y: the clock, s; uP.z: how much of them stands (they come when the cup has landed).
const STEAM_BODY = /* glsl */ `
  if (uMir > 0.5) discard;
  fam = 5.0;
  vec2 q = (vUv - 0.5) * ${(2 * T.plane).toFixed(1)};
  float r = length(q);
  float ang = atan(q.y, q.x);
  float s1 = (r - 366.0) / 160.0;
  float s2 = (r - 370.0) / 150.0;
  bool on = (s1 > 0.0 && s1 < uP.z && abs(r * (ang - 0.56) - 13.0 * s1 * sin(5.2 * s1 + 0.6 - 0.5 * uP.y)) < 5.5 * pow(sin(3.14159 * s1), 0.7))
    || (s2 > 0.0 && s2 < uP.z && abs(r * (ang - 1.15) - 10.0 * s2 * sin(4.4 * s2 + 2.1 - 0.37 * uP.y)) < 4.2 * pow(sin(3.14159 * s2), 0.7));
  if (!on) discard;
  col = uSteam;
`

/** `cup`: the modelled cup's rim radius and height, mm (tea.ts); `fovDeg`: the lens it rests before (MAIN's). */
export function buildTeaView(kit: Kit, camera: THREE.PerspectiveCamera, cup: { r: number; h: number }, fovDeg: number) {
  const pal = kit.look?.pal
  const dark = kit.look?.theme === 'dark'
  const flat = (c: readonly number[]): Ink => ({ fam: FAM_LIT, weight: 0, col: [c[0], c[1], c[2]] })
  const mix = (a: string, b: string, k: number) => rgb(a).map((v, i) => v + (rgb(b)[i] - v) * k)
  // night: the insert's hex under the pale words; day: the lightest jade tint under ink words
  const fieldHex = pal ? (dark ? pal.topShade : pal.glass) : '#C3D8C8'
  // celadon: by night between `glass` and `rain` (pale grey green), its lighter step nearer `rain`, its pool `glass`;
  // by day `top`, `glass` and `topShade`
  const tone = pal
    ? dark
      ? { glaze: mix(pal.glass, pal.rain, 0.62), pale: mix(pal.glass, pal.rain, 0.88), pool: mix(pal.glass, pal.rain, 0.4), spark: rgb(pal.rain) }
      : { glaze: rgb(pal.top), pale: rgb(pal.glass), pool: rgb(pal.topShade), spark: rgb(pal.sheet) }
    : { glaze: rgb('#C3D8C8'), pale: rgb('#EEF2E6'), pool: rgb('#9DB8A5'), spark: rgb('#FAF8F0') }
  const f = 540 / Math.tan((fovDeg * Math.PI) / 360)
  /** mm a u at the lip; the lip's depth before the lens at rest, mm */
  const mm = cup.r / T.r
  const depth = cup.r * (f / T.r)
  const v3 = (c: readonly number[]) => ({ value: new THREE.Vector3(c[0], c[1], c[2]) })
  const params = new THREE.Vector4(-1, 0, 0, 0)
  const extra = () => ({ uField: v3(rgb(fieldHex)), uGlaze: v3(tone.glaze), uPale: v3(tone.pale), uPool: v3(tone.pool), uSpark: v3(tone.spark), uGlint: v3(pal ? (dark ? mix(fieldHex, pal.warm, 0.85) : mix(pal.warm, pal.glow, 0.55)) : rgb('#F2A65A')), uWarm: v3(pal ? rgb(pal.glow) : rgb('#F2A65A')), /** amendment 07 §2: the lip's dark side as a share of its lit side; the lip's lit tone as a share of the glaze (night: the ring's mean falls to about half of round 12's) */ uShade: { value: new THREE.Vector2(dark ? 0.45 : 0.78, dark ? 0.97 : 1) }, uGlass: v3(pal ? rgb(dark ? pal.glass : pal.rule) : rgb('#9DB8A5')), uSteam: v3(pal ? rgb(pal.sheet) : rgb('#FAF8F0')) })

  // (its parts are no brushed mass: whatever the builder before it left on the brush is put back after)
  const brushWas = { ...kit.brush }
  Object.assign(kit.brush, { tag: null, round: 0, warp: 0, stroke: 0 })
  const group = new THREE.Group()
  group.matrixAutoUpdate = false
  group.visible = false
  kit.scene.add(group)
  const id = kit.newId()
  // the profile, mm from the lip's plane (y up): the tray's cup outside; a rounded lip 18u wide; a steep inner wall to the tea line
  const R = cup.r
  const rTea = T.tea * mm * ((depth + DEEP) / depth)
  const lipIn = (T.r - T.rim) * mm
  const profile: [number, number][] = [[0.6 * R, -cup.h], [0.633 * R, -0.917 * cup.h], [0.867 * R, -0.393 * cup.h], [R - 0.35, -1.2], [R, -0.45], [R - 0.9, 0], [lipIn + 0.35, -0.4], [lipIn, -1], [rTea, -DEEP]]
  const wall = kit.mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 128), flat(tone.glaze), [0, 0, 0], { id, cast: false, parent: group, side: THREE.DoubleSide })
  wall.material = kit.mat(flat(tone.glaze), id, THREE.DoubleSide, CUP_BODY, params, HEAD, extra())
  const teaMesh = kit.mesh(new THREE.CircleGeometry(rTea, 128).rotateX(-Math.PI / 2), flat(rgb(fieldHex)), [0, -DEEP, 0], { id, cast: false, parent: group })
  teaMesh.material = kit.mat(flat(rgb(fieldHex)), id, THREE.FrontSide, TEA_BODY, params, HEAD, extra())
  // the steam: a mark (a negative id: no line), just over the lip's plane
  const steamId = -kit.newId()
  const steam = kit.mesh(new THREE.PlaneGeometry(2 * T.plane * mm, 2 * T.plane * mm).rotateX(-Math.PI / 2), flat(rgb(pal ? pal.sheet : '#FAF8F0')), [0, 0.6, 0], { id: steamId, cast: false, parent: group })
  steam.material = kit.mat(flat(rgb(pal ? pal.sheet : '#FAF8F0')), steamId, THREE.FrontSide, STEAM_BODY, params, HEAD, extra())
  for (const m of [wall, teaMesh, steam]) { m.frustumCulled = false; m.receiveShadow = false }
  Object.assign(kit.brush, brushWas)

  /** the cup as last placed, u from the frame's left and top: its middle and its lip's radius */
  const boxU: { at: number[]; r: number } = { at: [T.at[0], T.at[1]], r: T.r }
  const [q0, q1, qr, m4, sh] = [new THREE.Quaternion(), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), new THREE.Quaternion(), new THREE.Matrix4(), new THREE.Matrix4()]
  const [ray, axis] = [new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]
  const clamp = (k: number) => Math.min(1, Math.max(0, k))

  return {
    /**
     * Stand the cup. `grow`: 0 on its tray (not drawn: the tray's own cup stands there) .. 1 at rest before the lens;
     * `home`: the tray's cup on the frame now (u: its lip's middle and radius); `w`: the frame's width, u. It rises for the
     * first 120 ms of 700, comes to the lens on one arc, lands 10u over size and settles in the last 100.
     */
    place(grow: number, home: [number, number, number], w: number) {
      group.visible = grow > 0
      if (!group.visible) return
      camera.updateMatrixWorld()
      const s = clamp((grow - 0.1) / 0.757)
      const e = s * s * (3 - 2 * s)
      // off the tray: away from the plumb point of the frame (where upright things point from under a high lens)
      const up = 14 * clamp(grow / 0.17)
      const n = Math.hypot(home[0] - w / 2, home[1] - 1080) || 1
      const [x0, y0] = [home[0] + (up * (home[0] - w / 2)) / n, home[1] + (up * (home[1] - 1080)) / n]
      const r = home[2] * (1 + 0.1 * clamp(grow / 0.17)) * (1 - e) + T.r * e + (grow < 1 ? T.over * Math.sin(Math.PI * clamp((grow - 0.714) / 0.286)) : 0)
      const [x, y] = [x0 + (T.at[0] - x0) * e, y0 + (T.at[1] - y0) * e - 70 * Math.sin(Math.PI * e)]
      const d = (R * f) / r
      const [tx, ty] = [(x - w / 2) / f, (540 - y) / f]
      // on the tray it stands upright in the world, seen along its own ray; at the lens its axis is the lens's
      q0.copy(camera.quaternion).invert().premultiply(qr.setFromUnitVectors(ray.set(tx, ty, -1).normalize(), axis))
      q0.slerp(q1, e)
      // its own lens: drawn on the axis, then sheared to its place on the frame (x' = x - tx z, y' = y - ty z)
      sh.set(1, 0, -tx, 0, 0, 1, -ty, 0, 0, 0, 1, 0, 0, 0, 0, 1)
      m4.makeRotationFromQuaternion(q0).setPosition(0, 0, -d)
      group.matrix.copy(camera.matrixWorld).multiply(sh).multiply(m4)
      group.updateMatrixWorld(true)
      params.z = clamp((grow - 0.1) / 0.5)
      steam.visible = grow >= 1
      boxU.at = [x, y]
      boxU.r = r
    },
    /** the ring's age, 0..1 (under 0: none) */
    ring(age: number) {
      params.x = age
    },
    /** the steam's clock, s */
    clock(sec: number) {
      params.y = sec
    },
    get shown() {
      return group.visible
    },
    /** the resting cup's depth before the lens, m (the print pass's rig) */
    depth: depth / 1000,
    boxU,
    fieldHex,
    id,
  }
}
