// Redesign v4, direction 02 (direction-02.md §2): the lamp of the ink look, hung over the deck.
// An ink mast on the slab's back edge (amendment 01 §A1: the blade it stood on is gone) and on its top an ink rod
// reaching +Z like a second tonearm; from the rod's end a cord, a cap, a warm
// lit shade (a lathe) and a foot ring; under it the tassel, which is the pull chain: ink cord, warm block.
// It emits nothing: its light is the print pass's glaze around the shade.
import * as THREE from 'three'

import { LANTERN_LIT, rgb } from './inks'
import type { Kit, V3 } from './kit'

const FLOOR_Y = 270 // desk.ts FLOOR_Y (desk.ts reads kit.ts, which reads this file)
import { SHADE_BODY } from './shaders'

/**
 * Direction 04 §3, §4: the post stands on the floor behind the table and its arm reaches over it, so the lantern hangs
 * over the gap between player and gourd; the disc lies in the inner half of its pool. It is the scene's one light that
 * casts: where its body hangs now is where the light stands (centre).
 */
// run 2: it hangs 200 mm higher (455 mm over the table top, not 255). From 255 the gourd, the kettle and the crate threw
// their shadows the table's whole length, so half the top was unlit and L2 (peak : median) left the pool no room to read.
export const LANTERN = { x: 325, y: 1050, z: 30, r: 58, h: 100, rodY: 1240 }
const HANG = { cord: 134, cap: 6, ring: 8, tassel: 60, block: 44 }
/** §4: it sways this far on its hook (rad) with this period (ms); a push takes it to push and is damped over damp ms. */
export const SWAY = { rest: (1.5 * Math.PI) / 180, period: 7000, push: (7 * Math.PI) / 180, damp: 5000, swing: 1900 }

export function buildLantern(kit: Kit) {
  const { span, mesh, box } = kit
  const { INK, WARM } = kit.ink
  const object = 'lantern'
  const { x, y, z, r, h, rodY } = LANTERN

  const mastZ = z - 245
  kit.brush.tag = { name: 'mast', group: 0, protect: true }
  const mast = span([x - 6, x + 6], [FLOOR_Y, rodY], [mastZ - 6, mastZ + 6], INK, { object })
  /** the rod and what hangs from it, about the mast's axis; the shade's centre stands reach mm out along the rod */
  const arm = new THREE.Group()
  arm.position.set(x, 0, mastZ)
  kit.scene.add(arm)
  const reach = z - mastZ
  span([-6, 6], [rodY, rodY + 12], [-6, reach + 6], INK, { object, parent: arm, id: mast.userData.id as number })
  /** what hangs: cord, cap, shade, ring and tassel, about the hook */
  const hang = new THREE.Group()
  hang.position.set(0, rodY, reach)
  arm.add(hang)
  const parent = hang
  const cy = y - rodY
  kit.brush.tag = { name: 'lantern', group: 0, line: false, protect: true }
  mesh(new THREE.CylinderGeometry(2, 2, HANG.cord, 8), INK, [0, -HANG.cord / 2, 0], { object, parent, cast: false }) // cord
  // the cap is as wide as the shade's mouth (0.36 r), the foot ring 5 mm wider
  mesh(new THREE.CylinderGeometry(0.36 * r, 0.36 * r, HANG.cap, 32), INK, [0, cy + h / 2 + HANG.cap / 2, 0], { object, parent }) // cap
  mesh(new THREE.CylinderGeometry(0.36 * r + 5, 0.36 * r + 5, HANG.ring, 32), INK, [0, cy - h / 2 - HANG.ring / 2, 0], { object, parent }) // foot ring

  // shade: widest at mid height. Run 4 (amendment 02 §3 (1)): one smooth curve of 41 points (nine read as a polygon at 200%),
  // through the nine it was drawn by; its ink caps are the first and the last 9% of its height (shaders.ts SHADE_BODY)
  const profile = Array.from({ length: 41 }, (_, i) => { const t = i / 40 - 0.5; return [0.36 + 0.64 * (1 - (2 * t) ** 2) ** 0.62, t] })
  const bodyHex = kit.look?.lantern === 'lit' ? LANTERN_LIT : kit.look!.pal.warm
  const BODY = { ...WARM, col: rgb(bodyHex) }
  const shade = mesh(new THREE.LatheGeometry(profile.map(([pr, py]) => new THREE.Vector2(pr * r, py * h)), 64), BODY, [0, cy, 0], { object, parent, side: THREE.DoubleSide })
  // (amendment 09 §4, r27 run 5: the paper is shaded here, in the shade's own fragment, and printed as a mark: flat as written, no contour, no rib. x: its level by night, 0 by day)
  const uShade = new THREE.Vector4(0, 0, 0, 0)
  const shadeMat = kit.mat(BODY, shade.userData.id as number, THREE.DoubleSide, SHADE_BODY, uShade, `const vec3 C_GLOW = vec3(${rgb(kit.look!.pal.glow).map((c) => c.toFixed(4)).join(', ')});`)
  shade.material = shadeMat

  // tassel (the pull chain: it switches the theme)
  const under = cy - h / 2 - HANG.ring
  const chain = new THREE.Group()
  chain.position.set(0, under, 0)
  hang.add(chain)
  const cord = box(4, HANG.tassel, 4, [0, -HANG.tassel / 2, 0], INK, { parent: chain, object: 'tassel', cast: false })
  const block = box(14, HANG.block, 14, [0, -HANG.tassel - HANG.block / 2, 0], WARM, { parent: chain, object: 'tassel', cast: false })

  kit.brush.tag = null
  const uCol = (m: THREE.Mesh | THREE.ShaderMaterial) =>
    ((m instanceof THREE.Mesh ? (Array.isArray(m.material) ? m.material[0] : m.material) : m) as THREE.ShaderMaterial).uniforms.uCol.value as THREE.Vector3
  const pal = kit.look!.pal
  const lit = [uCol(shadeMat), uCol(block)]
  const rodInk = uCol(cord)
  /** the shade's centre in the world, as the rod stands */
  const at = new THREE.Vector3()
  const centre = (): V3 => { hang.updateWorldMatrix(true, false); return hang.localToWorld(at.set(0, cy, 0)).toArray() as V3 }
  const about = (lo: number, hi: number) => {
    const [cx, , cz] = centre()
    return { min: [cx - r, lo, cz - r] as V3, max: [cx + r, hi, cz + r] as V3 }
  }

  // The printed source cannot occlude its own shadow light from inside its closed shade.
  kit.scene.traverse(o => { if (o.userData.object === object || o.userData.object === 'tassel') o.castShadow = false })
  return {
    chain,
    chainY: under,
    /** §4: the angle it hangs at on its hook, rad (it swings left and right on the frame) */
    swing(angle: number) { hang.rotation.z = angle; hang.updateMatrixWorld(true) },
    /** amendment 09 §4: how far its paper is lit from inside (0: by day, or off) */
    level(k: number) { uShade.x = k },
    /** where its body hangs now: the light */
    centre,
    /** the way its mouth points now (down its cord): the axis of the light it throws under itself */
    axis: (): V3 => { const c = centre(); const hook = hang.getWorldPosition(new THREE.Vector3()); const d = Math.hypot(c[0] - hook.x, c[1] - hook.y, c[2] - hook.z); return [(c[0] - hook.x) / d, (c[1] - hook.y) / d, (c[2] - hook.z) / d] },
    /** the post and arm as one bent path, floor to hook (stroke 1) */
    path: [[x, FLOOR_Y, mastZ], [x, rodY + 6, mastZ], [x, rodY + 6, z]] as V3[],
    /** Direction 03 §3 DECK ("the lantern's view: lantern and mast are not drawn; their glow stays"): an overhead lens draws neither. */
    show(on: boolean) {
      if (mast.visible === on) return false
      mast.visible = arm.visible = on
      return true
    },
    get shown() {
      return mast.visible
    },
    /** off: the shade and the tassel block print wash3 (the pass drops the glaze with the same switch) */
    setLit(on: boolean) {
      lit.forEach((c, i) => c.set(...(rgb(on ? (i ? pal.warm : bodyHex) : pal.topShade) as unknown as V3)))
    },
    /** hover / focus: the tassel's cord prints jade */
    setHot(on: boolean) {
      rodInk.set(...(rgb(on ? pal.jade : pal.ink) as unknown as V3))
    },
    anchor: [x, y + h / 2, z] as V3,
    ids: [mast.userData.id as number, block.userData.id as number] as [number, number],
    tasselIds: [cord.userData.id as number, block.userData.id as number] as [number, number],
    /** R43 (wire.ts): the paper's part id (a mark in the print's buffers: negative there): the change of theme outlines the globe */
    shadeId: shade.userData.id as number,
    /** shade and tassel, for the button's box (where the lantern hangs now) */
    get box() {
      return about(y - h / 2 - HANG.ring - HANG.tassel - HANG.block, y + h / 2)
    },
    /** the lit part: the shade alone */
    get glow() {
      return about(y - h / 2, y + h / 2)
    },
    /** mast to tassel, for the box report (the rod over the deck) */
    all: { min: [x - r, FLOOR_Y, mastZ - 6] as V3, max: [x + r, rodY + 12, z + r] as V3 },
  }
}
