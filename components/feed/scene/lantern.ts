// Redesign v4, direction 02 (direction-02.md §2): the lamp of the ink look, hung over the deck.
// An ink mast on the slab's back edge (amendment 01 §A1: the blade it stood on is gone) and on its top an ink rod
// reaching +Z like a second tonearm; from the rod's end a cord, a cap, a warm
// lit shade (a lathe) and a foot ring; under it the tassel, which is the pull chain: ink cord, warm block.
// It emits nothing: its light is the print pass's glaze around the shade.
import * as THREE from 'three'

import { rgb } from './inks'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'
import { SHADE_BODY } from './shaders'

/** §2: shade r80 x 120, centre (200, 900, 40), on a 44 cord from the end of a 14 x 14 x 290 rod at y 1010 (amendment 01 §A1: on a 14 x 14 mast, y 570..1010). */
export const LANTERN = { x: 200, y: 900, z: 40, r: 80, h: 120, rodY: 1010 }
const HANG = { cord: 44, cap: 6, ring: 8, tassel: 56, block: 40 }

export function buildLantern(kit: Kit) {
  const { span, mesh, box } = kit
  const { INK, WARM } = kit.ink
  const object = 'lamp'
  const { x, y, z, r, h, rodY } = LANTERN

  // shortcut: the rod runs z -243..47, not §2's -266..24, so its end stands over the shade's centre (z 40); 290 long as written
  const first = kit.scene.children.length
  const rod = span([x - 7, x + 7], [rodY, rodY + 14], [z - 283, z + 7], INK, { object })
  // §A1 mast: on the slab's back edge (z -230), under the rod's back end; one part with the rod
  span([x - 7, x + 7], [TOP_Y, rodY], [z - 283, z - 269], INK, { object, id: rod.userData.id as number })
  mesh(new THREE.CylinderGeometry(2, 2, HANG.cord, 8), INK, [x, rodY - HANG.cord / 2, z], { object, cast: false }) // cord
  mesh(new THREE.CylinderGeometry(29, 29, HANG.cap, 32), INK, [x, y + h / 2 + HANG.cap / 2, z], { object }) // cap
  mesh(new THREE.CylinderGeometry(34, 34, HANG.ring, 32), INK, [x, y - h / 2 - HANG.ring / 2, z], { object }) // foot ring

  // shade: nine profile points, widest at mid height; light theme: one 12 mm paper stripe down a meridian that faces the lens
  const profile = [[0.36, -0.5], [0.65, -0.41], [0.86, -0.27], [0.97, -0.13], [1, 0], [0.97, 0.13], [0.86, 0.27], [0.65, 0.41], [0.36, 0.5]]
  const shade = mesh(new THREE.LatheGeometry(profile.map(([pr, py]) => new THREE.Vector2(pr * r, py * h)), 64), WARM, [x, y, z], { object, side: THREE.DoubleSide })
  const shadeMat = kit.mat(WARM, shade.userData.id as number, THREE.DoubleSide, SHADE_BODY, new THREE.Vector4(kit.look?.theme === 'light' ? 1 : 0, 0.84))
  shade.material = shadeMat

  // tassel (the pull chain; in this look it toggles the theme)
  const under = y - h / 2 - HANG.ring
  const chain = new THREE.Group()
  chain.position.set(x, under, z)
  kit.scene.add(chain)
  const cord = box(4, HANG.tassel, 4, [0, -HANG.tassel / 2, 0], INK, { parent: chain, object, cast: false })
  const block = box(12, HANG.block, 12, [0, -HANG.tassel - HANG.block / 2, 0], WARM, { parent: chain, object, cast: false })

  const uCol = (m: THREE.Mesh | THREE.ShaderMaterial) =>
    ((m instanceof THREE.Mesh ? (Array.isArray(m.material) ? m.material[0] : m.material) : m) as THREE.ShaderMaterial).uniforms.uCol.value as THREE.Vector3
  const pal = kit.look!.pal
  const lit = [uCol(shadeMat), uCol(block)]
  const rodInk = uCol(cord)
  /** everything this file built, at the scene's root */
  const parts = kit.scene.children.slice(first)

  return {
    chain,
    chainY: under,
    /** Amendment 01 §A2: an overhead shot (DECK, ASK) stands above the lantern, which would cover the plinth: it is left out there. */
    show(on: boolean) {
      if (parts[0].visible === on) return false
      for (const p of parts) p.visible = on
      return true
    },
    /** off: the shade and the tassel block print wash3 (the pass drops the glaze with the same switch) */
    setLit(on: boolean) {
      for (const c of lit) c.set(...(rgb(on ? pal.warm : pal.topShade) as unknown as V3))
    },
    /** hover / focus: the tassel's cord prints jade */
    setHot(on: boolean) {
      rodInk.set(...(rgb(on ? pal.jade : pal.ink) as unknown as V3))
    },
    anchor: [x, y + h / 2, z] as V3,
    /** shade and tassel, for the button's box */
    box: { min: [x - r, under - HANG.tassel - HANG.block, z - r] as V3, max: [x + r, y + h / 2, z + r] as V3 },
    /** the lit part: the shade alone */
    glow: { min: [x - r, y - h / 2, z - r] as V3, max: [x + r, y + h / 2, z + r] as V3 },
    /** rod to tassel, for the box report */
    all: { min: [x - r, TOP_Y, z - 283] as V3, max: [x + r, rodY + 14, z + r] as V3 },
  }
}
