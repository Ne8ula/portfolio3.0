// Direction 04 amendment 03 §2: the tea view. The cup seen from straight above rides the camera as one round: the tea's
// field (one flat hex: the blank ground the DOM sets the about text on), its meniscus, the cup's inner wall and its rim.
// What says liquid lives at the edge only: the rim's shadow on the lantern's side, one slow ring born at the rim nearest
// the kettle, one bamboo leaf afloat. It is tea, not a record: no groove, label, spindle or hole. No lettering is drawn.
import * as THREE from 'three'

import { SLEEVE } from './crate'
import { FAM_LIT, rgb } from './inks'
import type { Ink } from './inks'
import type { Kit } from './kit'
import { SLEEVE_VIEW } from './sleeve-view'

/**
 * u on the frame (the same at every width): the round's middle, the tea's radius (to the meniscus' outer edge), the
 * meniscus (the Fallback's 6u: no jade token is both green and 7:1 under the pale words, so the field is the insert's
 * hex), the inner wall, the rim; `over`: the growth's overshoot.
 */
// (run 1: the rim the Fallback's 32u in the cup's own cream: at 20u in a grey glaze the round read as a porthole or a dial.
// Run 2: a flat cream band round a flat field still read as a plate. A cup has depth: a thin lip (12u) over an inner wall
// (32u) that is lit on the side away from the lantern and shaded on the lantern's side; the lantern lies broken on the
// tea; steam crosses the lip; the cup's shadow lies outside it. `plane`: the mesh's half side, u (the steam and the shadow
// stand outside the round). All of it lies outside the DOM's 560c x 500c box + 16c.)
export const TEA_VIEW = { at: [488, 606], tea: 400, meniscus: 6, wall: 32, rim: 12, r: 444, over: 10, ring: 7.5, plane: 540 } as const
const T = TEA_VIEW
const HEAD = /* glsl */ `
uniform vec3 uField;
uniform vec3 uWall;
uniform vec3 uRim;
uniform vec3 uLift;
uniform vec3 uDeep;
uniform vec3 uGlint;`
// uP.x: the ring's age, 0..1 of its life (under 0: none)
const BODY = /* glsl */ `
  vec2 q = (vUv - 0.5) * ${(2 * T.plane).toFixed(1)};
  float r = length(q);
  if (uMir > 0.5) discard;
  fam = 5.0;
  col = uField;
  float ang = atan(q.y, q.x);
  // steam: two wisps rising off the tea and across the lip at one and two o'clock (pointed at both ends, wavering)
  float s1 = (r - 396.0) / 124.0;
  float s2 = (r - 400.0) / 92.0;
  bool steam = (s1 > 0.0 && s1 < 1.0 && abs(r * (ang - 0.74) - 11.0 * sin(5.2 * s1 + 0.6)) < 5.5 * pow(sin(3.14159 * s1), 0.7))
    || (s2 > 0.0 && s2 < 1.0 && abs(r * (ang - 1.04) - 8.0 * sin(4.4 * s2 + 2.1)) < 4.0 * pow(sin(3.14159 * s2), 0.7));
  if (r > ${T.r.toFixed(1)}) {
    // outside the cup: its shadow on what it stands on, away from the lantern (a crescent, 18u at the most); the steam; else nothing
    float sh = 18.0 * smoothstep(0.2, 1.0, dot(q / r, vec2(-0.82, -0.57)));
    if (steam) col = uWall;
    else if (r < ${T.r.toFixed(1)} + sh) col = C_BED;
    else discard;
  } else {
    // the rim's shadow on the tea: a crescent 20u at most on the lantern's side, within 30 degrees of level
    float cres = 20.0 * (1.0 - smoothstep(0.0, 0.52, abs(ang)));
    if (r > ${(T.tea - T.meniscus).toFixed(1)} - cres) col = C_BED;
    // the lantern lies on the tea, broken: three lens-shaped dashes toward it, each smaller (liquid, not a plate)
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      vec2 d = (q - vec2(362.0 - 16.0 * fi, 6.0 - 9.0 * fi)) / vec2(2.6 - 0.5 * fi, 17.0 - 5.0 * fi);
      if (dot(d, d) < 1.0) col = mix(uField, uGlint, 0.5);
    }
    // one ring, born at the rim point nearest the kettle, growing 36u inward
    if (uP.x >= 0.0) {
      vec2 b = ${T.tea.toFixed(1)} * vec2(cos(-0.14), sin(-0.14));
      if (abs(length(q - b) - 36.0 * uP.x) < 1.0 && r < ${(T.tea - T.meniscus - 1).toFixed(1)}) col = mix(col, uLift, 0.4 * (1.0 - uP.x));
    }
    // one bamboo leaf afloat at seven o'clock, 350u out: a lance blade 60u long, widest a third from its base
    vec2 lc = 350.0 * vec2(-0.5, -0.866);
    vec2 lt = normalize(vec2(0.82, -0.57));
    vec2 lq = q - lc;
    float s = dot(lq, lt) / 60.0 + 0.5;
    float bend = 5.0 * sin(s * 3.14159);
    if (s > 0.0 && s < 1.0 && abs(dot(lq, vec2(-lt.y, lt.x)) - bend) < 9.5 * sqrt(s) * pow(1.0 - s, 0.8)) col = C_JADE_DEEP;
    if (r > ${(T.tea - T.meniscus).toFixed(1)}) col = C_JADE;
    // the inner wall: lit where it faces the lantern (the far side), in the cup's own shade on the lantern's side
    if (r > ${T.tea.toFixed(1)}) col = mix(uWall, uDeep, smoothstep(-0.35, 0.85, cos(ang)));
    if (r > ${(T.tea + T.wall).toFixed(1)}) col = uRim;
    if (steam) col = uWall;
  }
`

export function buildTeaView(kit: Kit, camera: THREE.PerspectiveCamera) {
  const pal = kit.look?.pal
  const dark = kit.look?.theme === 'dark'
  const flat = (hex: string): Ink => ({ fam: FAM_LIT, weight: 0, col: rgb(hex) })
  // night: the insert's hex under the pale words; day: the lightest jade tint under ink words
  const fieldHex = pal ? (dark ? pal.topShade : pal.glass) : '#C3D8C8'
  const mm = SLEEVE.size / SLEEVE_VIEW.side // the sleeve view's plane: mm a u
  const id = kit.newId()
  const params = new THREE.Vector4(-1)
  const v3 = (hex: string) => ({ value: new THREE.Vector3(...rgb(hex)) })
  const round = kit.mesh(new THREE.PlaneGeometry(2 * T.plane * mm, 2 * T.plane * mm), kit.ink.SHEET, [0, 0, 0], { id, cast: false })
  round.material = kit.mat(flat(fieldHex), id, THREE.FrontSide, BODY, params, HEAD, { uField: v3(fieldHex), uWall: v3(pal ? pal.row : '#9DB8A5'), uRim: v3(pal ? pal.sheet : '#EEF2E6'), uLift: v3(pal ? (dark ? pal.top : pal.row) : '#EEF2E6'), uDeep: v3(pal ? (dark ? pal.top : pal.rule) : '#9DB8A5'), uGlint: v3(pal ? pal.glow : '#F2A65A') })
  round.visible = false
  round.frustumCulled = false
  /** the round as last placed, u from the frame's left and top: its middle and its radius */
  const boxU: { at: number[]; r: number } = { at: [T.at[0], T.at[1]], r: T.r }

  return {
    /**
     * Stand the round. `grow`: 0 the cup's own tea (not drawn) .. 1 at rest in its box; `cup`: the real cup's tea on the
     * frame now (u: its middle and radius); `w`: the frame's width, u.
     */
    place(grow: number, cup: [number, number, number], w: number) {
      round.visible = grow > 0
      if (!round.visible) return
      camera.updateMatrixWorld()
      const f = 540 / Math.tan((camera.fov * Math.PI) / 360)
      const depth = (SLEEVE.size * f) / SLEEVE_VIEW.side
      const e = grow * grow * (3 - 2 * grow)
      const r = cup[2] + (T.r - cup[2]) * e + (grow < 1 ? T.over * Math.sin(Math.PI * Math.min(1, Math.max(0, (grow - 0.7) / 0.3))) : 0)
      const [x, y] = [cup[0] + (T.at[0] - cup[0]) * e, cup[1] + (T.at[1] - cup[1]) * e]
      round.position.set((x - w / 2) * mm, (540 - y) * mm, -depth).applyMatrix4(camera.matrixWorld)
      round.quaternion.copy(camera.quaternion)
      round.scale.setScalar(r / T.r)
      round.updateMatrixWorld(true)
      boxU.at = [x, y]
      boxU.r = r
    },
    /** the ring's age, 0..1 (under 0: none) */
    ring(age: number) {
      params.x = age
    },
    get shown() {
      return round.visible
    },
    boxU,
    fieldHex,
    id,
  }
}
