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
// (the rim is the Fallback's 32u, in the cup's own cream: at 20u in a grey glaze the round read as a porthole or a dial, not as a cup)
export const TEA_VIEW = { at: [488, 606], tea: 400, meniscus: 6, wall: 12, rim: 32, r: 444, over: 10, ring: 7.5 } as const
const T = TEA_VIEW
const HEAD = /* glsl */ `
uniform vec3 uField;
uniform vec3 uWall;
uniform vec3 uRim;
uniform vec3 uLift;`
// uP.x: the ring's age, 0..1 of its life (under 0: none)
const BODY = /* glsl */ `
  vec2 q = (vUv - 0.5) * ${(2 * T.r).toFixed(1)};
  float r = length(q);
  if (r > ${T.r.toFixed(1)} || uMir > 0.5) discard;
  fam = 5.0;
  col = uField;
  float ang = atan(q.y, q.x);
  // the rim's shadow on the tea: a crescent 20u at most on the lantern's side, within 30 degrees of level
  float cres = 20.0 * (1.0 - smoothstep(0.0, 0.52, abs(ang)));
  if (r > ${(T.tea - T.meniscus).toFixed(1)} - cres) col = C_BED;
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
  if (r > ${T.tea.toFixed(1)}) col = uWall;
  if (r > ${(T.tea + T.wall).toFixed(1)}) col = uRim;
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
  const round = kit.mesh(new THREE.PlaneGeometry(2 * T.r * mm, 2 * T.r * mm), kit.ink.SHEET, [0, 0, 0], { id, cast: false })
  round.material = kit.mat(flat(fieldHex), id, THREE.FrontSide, BODY, params, HEAD, { uField: v3(fieldHex), uWall: v3(pal ? pal.row : '#9DB8A5'), uRim: v3(pal ? pal.sheet : '#EEF2E6'), uLift: v3(pal ? (dark ? pal.top : pal.row) : '#EEF2E6') })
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
