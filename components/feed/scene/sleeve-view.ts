// Direction 04 amendment 03 §1: the sleeve view. The chosen record's sleeve and its insert ride the camera: both are
// placed in u on the frame at the depth where a real sleeve (315 mm) is 800u across, so they are true in size, square to
// the lens and held by nothing. Their faces are flat tokens (the lantern does not reach the lens); the insert's face is
// the blank field the DOM sets its words on. No lettering is drawn here but the cover's own print.
import * as THREE from 'three'

import type { buildCrate } from './crate'
import { SLEEVE } from './crate'
import { FAM_LIT, rgb } from './inks'
import type { Ink } from './inks'
import type { Kit } from './kit'
import { COVER_BODY, COVER_HEAD } from './shaders'

/**
 * u from the frame's left and top (the same at every width): the sleeve's side and the insert's; the sleeve at rest
 * (`home`), alone before the insert comes (`alone`), the insert at rest (`sheet`). `out`: how far the insert leaves the
 * sleeve's mouth on the slide's first leg (of its width); `proud`: how far it stands before the cover, mm; `shadow`: its
 * shadow on the cover, mm; `over`: the landing's overshoot, u.
 */
export const SLEEVE_VIEW = { side: 800, insert: 776, home: [40, 164], alone: [80, 186], sheet: [136, 260], out: 0.7, proud: 6, spine: 3, shadow: 10, over: 12, px: 2048 } as const
const V = SLEEVE_VIEW
/** a rig part: its token flat, and no mirror image in the pool */
const RIG = 'fam = 5.0; if (uMir > 0.5) discard;'
// the insert's shadow on the cover: a ramp `uIns.z` wide (uv) left of its left edge (uIns.x) and over its top edge (uIns.y), `ink` at uIns.w
const SHADOW = /* glsl */ `
  if (uIns.w > 0.0) {
    vec2 o = max(vec2(uIns.x - vUv.x, vUv.y - uIns.y), 0.0);
    col = mix(col, C_INK, uIns.w * clamp(1.0 - length(o) / uIns.z, 0.0, 1.0));
  }
`
const clamp = (k: number) => Math.min(1, Math.max(0, k))
const smooth = (k: number) => k * k * (3 - 2 * k)

export function buildSleeveView(kit: Kit, crate: ReturnType<typeof buildCrate>, camera: THREE.PerspectiveCamera) {
  const S = SLEEVE.size
  const pal = kit.look?.pal
  const flat = (hex: string): Ink => ({ fam: FAM_LIT, weight: 0, col: rgb(hex) })
  const group = new THREE.Group()
  const sheet = new THREE.Group()
  group.visible = sheet.visible = false
  kit.scene.add(group, sheet)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = V.px
  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 8
  const uIns = { value: new THREE.Vector4(2, 2, V.shadow / S, 0) }
  const id = kit.newId()
  // (uP.w 0.25: the cover is in view, so its strip keeps the numeral and prints no second title: shaders.ts COVER_BODY)
  const coverMat = kit.mat(flat(pal?.sheet ?? '#FAF8F0'), id, THREE.FrontSide, COVER_BODY + SHADOW + RIG, new THREE.Vector4(0, 66 / S, 4 / S, 0.25), `${COVER_HEAD}\nuniform vec4 uIns;`, { tMap: { value: texture }, uRow: { value: 0 }, uIns })
  const paper = kit.mat(flat(pal?.row ?? '#EEF2E6'), id, THREE.FrontSide, RIG, new THREE.Vector4())
  const sleeve = kit.mesh(new THREE.BoxGeometry(S, S, V.spine), kit.ink.ROW, [0, 0, 0], { parent: group, id, cast: false })
  sleeve.material = [paper, paper, paper, paper, coverMat, paper]
  // the insert: night, the next darker token under the grooved panels' ground (`top` gives 6.5:1 under the pale words, `topShade` 9.3:1); day, the covers' cream
  const sheetHex = pal ? (kit.look?.theme === 'dark' ? pal.topShade : pal.sheet) : '#FAF8F0'
  const side = (S * V.insert) / V.side
  const sheetId = kit.newId()
  const insert = kit.mesh(new THREE.BoxGeometry(side, side, 0.6), kit.ink.SHEET, [0, 0, 0], { parent: sheet, id: sheetId, cast: false })
  insert.material = kit.mat(flat(sheetHex), sheetId, THREE.FrontSide, RIG, new THREE.Vector4())
  // the leader: a 1u jade line from a point of the frame to a point of the world, a mark (flat, no outline, no mirror image)
  const lineGeo = new THREE.BufferGeometry()
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3))
  lineGeo.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3))
  lineGeo.setIndex([0, 1, 2, 2, 1, 3])
  const leader = kit.mesh(lineGeo, kit.ink.JADE, [0, 0, 0], { cast: false })
  leader.material = kit.mat(flat(pal?.jade ?? '#0E9F6E'), leader.userData.id as number, THREE.DoubleSide, `id = -id; ${RIG}`, new THREE.Vector4())
  leader.frustumCulled = false
  leader.visible = false

  let index: number | null = null
  /** the two boxes as last placed, u from the frame's left and top: x, y, side */
  const boxU: { sleeve: number[]; insert: number[] } = { sleeve: [V.alone[0], V.alone[1], V.side], insert: [V.sheet[0], V.sheet[1], V.insert] }
  const from = new THREE.Vector3(), start = new THREE.Quaternion(), end = new THREE.Vector3()
  /** u at 1 mm before the lens, the rig's depth (mm) and mm a u there */
  const lens = () => {
    const f = 540 / Math.tan((camera.fov * Math.PI) / 360)
    return { f, depth: (S * f) / V.side, mm: S / V.side }
  }
  /** the middle of a square of the frame (u from its left and top; `w`: the frame's width, u), `z` mm nearer the lens than the rig's plane, in the world */
  const at = (out: THREE.Vector3, x: number, y: number, s: number, w: number, z = 0) => {
    const { depth, mm } = lens()
    return out.set((x + s / 2 - w / 2) * mm, (540 - y - s / 2) * mm, -depth + z).applyMatrix4(camera.matrixWorld)
  }

  return {
    /** the sleeve view's record (catalogue index): its cover is painted at the lens's size */
    select(next: number) {
      if (!crate.sleeves[next]) return false
      if (next === index) return true
      index = next
      const ctx = canvas.getContext('2d')
      if (ctx) {
        try { crate.paint(ctx, next, V.px) } catch { /* the painter is not ready: the sleeve's ground stands */ }
        texture.needsUpdate = true
      }
      return true
    },
    /**
     * Stand both. `fly`: 0 the sleeve in the crate (not drawn here) .. 1 at the lens, alone and centred; `open`: 0 the
     * insert inside the sleeve .. 1 out of its mouth by `out` of its width .. 2 at rest over the cover, the sleeve moved up
     * and left to its own box. `w`: the frame's width, u.
     */
    place(fly: number, open: number, w: number) {
      group.visible = index !== null && fly > 0
      sheet.visible = group.visible && fly >= 1 && open > 0
      if (!group.visible || index === null) return
      camera.updateMatrixWorld()
      const t = clamp(open - 1)
      const e = smooth(t)
      const [sx, sy] = [V.alone[0] + (V.home[0] - V.alone[0]) * e, V.alone[1] + (V.home[1] - V.alone[1]) * e]
      const { depth } = lens()
      // the landing's overshoot: toward the lens, gone in the flight's last eighth
      const over = fly < 1 ? (V.over / V.side) * depth * Math.sin(Math.PI * clamp((fly - 0.72) / 0.28)) : 0
      at(end, sx, sy, V.side, w, over)
      boxU.sleeve = [sx, sy, V.side]
      if (fly < 1) {
        const s = crate.sleeves[index].group
        s.updateWorldMatrix(true, false)
        from.set(0, S / 2, 0).applyMatrix4(s.matrixWorld)
        s.getWorldQuaternion(start)
        const k = smooth(clamp(fly / 0.86))
        group.position.copy(from).lerp(end, k)
        group.position.y += Math.sin(k * Math.PI) * 70
        group.quaternion.copy(start).slerp(camera.quaternion, k)
      } else {
        group.position.copy(end)
        group.quaternion.copy(camera.quaternion)
      }
      // the insert: out of the mouth (leg 1), on out and toward the lens, then back over the cover to its box (leg 2)
      const inset = (V.side - V.insert) / 2
      const lead = clamp(t / 0.3)
      const back = smooth(clamp((t - 0.3) / 0.7))
      const out = open <= 1 ? V.out * smooth(clamp(open)) : V.out + (1 - V.out) * (1 - (1 - lead) * (1 - lead))
      const [ax, ay] = [V.alone[0] + inset + out * V.insert, V.alone[1] + inset]
      const [ix, iy] = [ax + (V.sheet[0] - ax) * back, ay + (V.sheet[1] - ay) * back]
      const proud = V.proud * smooth(clamp((t - 0.12) / 0.2))
      at(sheet.position, ix, iy, V.insert, w, proud)
      sheet.quaternion.copy(camera.quaternion)
      boxU.insert = [ix, iy, V.insert]
      uIns.value.set((ix - sx) / V.side, 1 - (iy - sy) / V.side, V.shadow / S, 0.4 * (proud / V.proud))
      group.updateMatrixWorld(true)
      sheet.updateMatrixWorld(true)
    },
    /**
     * The leader: from a point of the frame (u from its left and top; null: none) to a point of the world. It lies level,
     * at that point's own height: its near end is where the ray through the frame's point meets that level, so it runs
     * over the table and passes behind (or through) whatever stands between.
     */
    lead(fromU: [number, number] | null, to: THREE.Vector3 | null, w: number) {
      leader.visible = !!fromU && !!to
      if (!fromU || !to || !leader.visible) return
      camera.updateMatrixWorld()
      const { f } = lens()
      const ray = new THREE.Vector3(fromU[0] - w / 2, 540 - fromU[1], -f).transformDirection(camera.matrixWorld)
      const far = new THREE.Vector3().subVectors(to, camera.position).length()
      const t = ray.y < -1e-4 ? Math.min((to.y - camera.position.y) / ray.y, 4 * far) : far
      const a = new THREE.Vector3().copy(camera.position).addScaledVector(ray, t)
      const d = new THREE.Vector3().subVectors(a, camera.position).dot(new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld))
      const fwd = new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld)
      const across = new THREE.Vector3().subVectors(to, a).cross(fwd).normalize()
      const pos = lineGeo.getAttribute('position') as THREE.BufferAttribute
      // 1u wide at each end's own depth
      ;[[a, d], [to, new THREE.Vector3().subVectors(to, camera.position).dot(fwd)]].forEach(([p, depth], i) => {
        const half = (0.5 * (depth as number)) / f
        const q = p as THREE.Vector3
        pos.setXYZ(i * 2, q.x + across.x * half, q.y + across.y * half, q.z + across.z * half)
        pos.setXYZ(i * 2 + 1, q.x - across.x * half, q.y - across.y * half, q.z - across.z * half)
      })
      pos.needsUpdate = true
    },
    /** the rig's depth before the lens, m (the print pass keeps the halo and the brushed strokes off what stands this near) */
    get depth() {
      return lens().depth / 1000
    },
    get index() {
      return index
    },
    get shown() {
      return group.visible
    },
    boxU,
    sheetHex,
    ids: { sleeve: id, insert: sheetId },
    dispose: () => texture.dispose(),
  }
}
