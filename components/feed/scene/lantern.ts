// Redesign v4, direction 02 (direction-02.md §2): the lamp of the ink look, hung over the deck.
// An ink mast on the slab's back edge (amendment 01 §A1: the blade it stood on is gone) and on its top an ink rod
// reaching +Z like a second tonearm; from the rod's end a cord, a cap, a warm
// lit shade (a lathe) and a foot ring; under it the tassel, which is the pull chain: ink cord, warm block.
// It emits nothing: its light is the print pass's glaze around the shade.
import * as THREE from 'three'

import { LANTERN_LIT, rgb } from './inks'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'
import { SHADE_BODY } from './shaders'

/**
 * §2: the shade, on a 44 cord from the end of a 14 x 14 x 290 rod at y 1010 (amendment 01 §A1: on a 14 x 14 mast, y
 * 570..1010). Round 5 (owner: "the lantern out-shining the player in CRATE"; the brief: shrink the lantern's lit area,
 * do not hide it): r50 x 78, centre (200, 921, 40); it was r80 x 120 at y 900, three times the platter's lit area as
 * CRATE's level lens sees the two. Its top hangs where it did. Its two ends are ink collars (shaders.ts SHADE_BODY).
 */
export const LANTERN = { x: 200, y: 921, z: 40, r: 50, h: 78, rodY: 1010 }
const HANG = { cord: 44, cap: 6, ring: 8, tassel: 56, block: 40 }

/** Round 3b, fix 3: over an overhead shot the rod swings a quarter turn on its mast, to +X, and the lantern hangs clear of the plinth. */
const SWING = Math.PI / 2

export function buildLantern(kit: Kit) {
  const { span, mesh, box } = kit
  const { INK, WARM } = kit.ink
  const object = 'lamp'
  const { x, y, z, r, h, rodY } = LANTERN

  // §A1 mast: on the slab's back edge (z -230), under the rod's back end. It stands; the rod turns on it.
  const mastZ = z - 276
  const mast = span([x - 7, x + 7], [TOP_Y, rodY], [mastZ - 7, mastZ + 7], INK, { object })
  /** the rod and what hangs from it, about the mast's axis; the shade's centre stands `reach` mm out along the rod */
  const arm = new THREE.Group()
  arm.position.set(x, 0, mastZ)
  kit.scene.add(arm)
  const reach = z - mastZ
  const parent = arm
  // shortcut: the rod runs z -243..47, not §2's -266..24, so its end stands over the shade's centre (z 40); 290 long as written
  span([-7, 7], [rodY, rodY + 14], [-7, reach + 7], INK, { object, parent, id: mast.userData.id as number })
  mesh(new THREE.CylinderGeometry(2, 2, HANG.cord, 8), INK, [0, rodY - HANG.cord / 2, reach], { object, parent, cast: false }) // cord
  // the cap is as wide as the shade's mouth (0.36 r), the foot ring 5 mm wider
  mesh(new THREE.CylinderGeometry(0.36 * r, 0.36 * r, HANG.cap, 32), INK, [0, y + h / 2 + HANG.cap / 2, reach], { object, parent }) // cap
  mesh(new THREE.CylinderGeometry(0.36 * r + 5, 0.36 * r + 5, HANG.ring, 32), INK, [0, y - h / 2 - HANG.ring / 2, reach], { object, parent }) // foot ring

  // shade: nine profile points, widest at mid height; light theme: one 12 mm paper stripe down a meridian that faces the lens
  const profile = [[0.36, -0.5], [0.65, -0.41], [0.86, -0.27], [0.97, -0.13], [1, 0], [0.97, 0.13], [0.86, 0.27], [0.65, 0.41], [0.36, 0.5]]
  // amendment 02 §B5: the body follows the `warm` token; under `?lantern=lit` it alone keeps the red-orange
  const bodyHex = kit.look?.lantern === 'lit' ? LANTERN_LIT : kit.look!.pal.warm
  const BODY = { ...WARM, col: rgb(bodyHex) }
  const shade = mesh(new THREE.LatheGeometry(profile.map(([pr, py]) => new THREE.Vector2(pr * r, py * h)), 64), BODY, [0, y, reach], { object, parent, side: THREE.DoubleSide })
  const shadeMat = kit.mat(BODY, shade.userData.id as number, THREE.DoubleSide, SHADE_BODY, new THREE.Vector4(kit.look?.theme === 'light' ? 1 : 0, 0.84))
  shade.material = shadeMat

  // tassel (the pull chain; in this look it toggles the theme)
  const under = y - h / 2 - HANG.ring
  const chain = new THREE.Group()
  chain.position.set(0, under, reach)
  arm.add(chain)
  const cord = box(4, HANG.tassel, 4, [0, -HANG.tassel / 2, 0], INK, { parent: chain, object, cast: false })
  const block = box(12, HANG.block, 12, [0, -HANG.tassel - HANG.block / 2, 0], WARM, { parent: chain, object, cast: false })

  const uCol = (m: THREE.Mesh | THREE.ShaderMaterial) =>
    ((m instanceof THREE.Mesh ? (Array.isArray(m.material) ? m.material[0] : m.material) : m) as THREE.ShaderMaterial).uniforms.uCol.value as THREE.Vector3
  const pal = kit.look!.pal
  const lit = [uCol(shadeMat), uCol(block)]
  const rodInk = uCol(cord)
  /** the shade's centre in the world, as the rod stands */
  const centre = (): V3 => [x + reach * Math.sin(arm.rotation.y), y, mastZ + reach * Math.cos(arm.rotation.y)]
  const about = (lo: number, hi: number) => {
    const [cx, , cz] = centre()
    return { min: [cx - r, lo, cz - r] as V3, max: [cx + r, hi, cz + r] as V3 }
  }

  return {
    chain,
    chainY: under,
    /**
     * Fix 3: `k` 0 the lantern over the deck, 1 swung clear of it (the overhead shots: DECK, ASK, 叁). Round 3a hid
     * the lantern there, and it popped out of the frame in mid travel; now it is a part that moves, in steps.
     */
    swing(k: number) {
      if (arm.rotation.y === SWING * k) return false
      arm.rotation.y = SWING * k
      arm.updateMatrixWorld(true)
      return true
    },
    get swung() {
      return arm.rotation.y / SWING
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
    /** shade and tassel, for the button's box (where the lantern hangs now) */
    get box() {
      return about(under - HANG.tassel - HANG.block, y + h / 2)
    },
    /** the lit part: the shade alone */
    get glow() {
      return about(y - h / 2, y + h / 2)
    },
    /** mast to tassel, for the box report (the rod over the deck) */
    all: { min: [x - r, TOP_Y, z - 283] as V3, max: [x + r, rodY + 14, z + r] as V3 },
  }
}
