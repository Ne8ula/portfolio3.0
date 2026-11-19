// Redesign v4, direction 02 spike (direction-02-spike.md §3): the lamp of the ink look.
// A lantern on a stand, nine parts: ink base, post, arm, cord, cap and foot ring; a warm
// lit shade (a lathe); and the tassel, which is the pull chain: ink cord, warm block.
// It emits nothing: its light is the print pass's glaze around the shade's projected box.
import * as THREE from 'three'

import { rgb } from './inks'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'
import { SHADE_BODY } from './shaders'

/** §3 as written; the post is shortened by the caller where the frame's top limit asks for it. */
export const LANTERN = { x: 580, z: -235, post: 330, postX: [808, 830] as const, postZ: [-246, -224] as const, base: 24 }
const SHADE = { r: 95, h: 140 }
/** Under the arm: cord 40 (as far as it shows above the cap), cap 14, then the shade. */
const HANG = { cord: 40, cap: 14, ring: 12, tassel: 90, block: 46, clear: 14 }

export function buildLantern(kit: Kit, post = LANTERN.post) {
  const { span, mesh, box } = kit
  const { INK, WARM } = kit.ink
  const object = 'lamp'
  const { x, z } = LANTERN
  const top = TOP_Y + LANTERN.base + post
  /** the shade's centre */
  const cy = top - 18 - HANG.cord - HANG.cap - SHADE.h / 2

  span([720, 830], [TOP_Y, TOP_Y + LANTERN.base], [-290, -180], INK, { object }) // base 110 x 24 x 110
  span([...LANTERN.postX], [TOP_Y + LANTERN.base, top], [...LANTERN.postZ], INK, { object }) // post 22 x 22 at the base's right end
  span([LANTERN.postX[0] - 242, LANTERN.postX[0]], [top - 18, top], [z - 9, z + 9], INK, { object }) // arm 18 x 18 toward -X, to the post's face
  mesh(new THREE.CylinderGeometry(2, 2, HANG.cord, 8), INK, [x, top - 18 - HANG.cord / 2, z], { object, cast: false }) // cord
  mesh(new THREE.CylinderGeometry(34, 34, HANG.cap, 32), INK, [x, cy + SHADE.h / 2 + HANG.cap / 2, z], { object }) // cap
  mesh(new THREE.CylinderGeometry(40, 40, HANG.ring, 32), INK, [x, cy - SHADE.h / 2 - HANG.ring / 2, z], { object }) // foot ring

  // shade: nine profile points, widest at mid height; light theme: one 12 mm paper stripe down a meridian that faces the lens
  const profile = [[34, -70], [62, -58], [82, -38], [92, -18], [95, 0], [92, 18], [82, 38], [62, 58], [34, 70]]
  const shade = mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 64), WARM, [x, cy, z], { object, side: THREE.DoubleSide })
  const shadeId = shade.userData.id as number
  const shadeMat = kit.mat(WARM, shadeId, THREE.DoubleSide, SHADE_BODY, new THREE.Vector4(kit.look?.theme === 'light' ? 1 : 0, 0.84))
  shade.material = shadeMat

  // tassel (the pull chain): as long as §3 says, or as the room over the desk top allows
  const under = cy - SHADE.h / 2 - HANG.ring
  const cord = Math.max(10, Math.min(HANG.tassel, under - TOP_Y - HANG.block - HANG.clear))
  const chain = new THREE.Group()
  chain.position.set(x, under, z)
  kit.scene.add(chain)
  const rod = box(4, cord, 4, [0, -cord / 2, 0], INK, { parent: chain, object, cast: false })
  const block = box(12, HANG.block, 12, [0, -cord - HANG.block / 2, 0], WARM, { parent: chain, object, cast: false })

  const uCol = (m: THREE.Mesh | THREE.ShaderMaterial) =>
    ((m instanceof THREE.Mesh ? (Array.isArray(m.material) ? m.material[0] : m.material) : m) as THREE.ShaderMaterial).uniforms.uCol.value as THREE.Vector3
  const pal = kit.look!.pal
  const lit = [uCol(shadeMat), uCol(block)]
  const rodInk = uCol(rod)

  return {
    chain,
    chainY: under,
    /** off: the shade and the tassel block print wash3 (the pass drops the glaze with the same switch) */
    setLit(on: boolean) {
      for (const c of lit) c.set(...(rgb(on ? pal.warm : pal.topShade) as unknown as V3))
    },
    /** hover / focus: the tassel's cord prints jade */
    setHot(on: boolean) {
      rodInk.set(...(rgb(on ? pal.jade : pal.ink) as unknown as V3))
    },
    anchor: [x, cy + SHADE.h / 2, z] as V3,
    /** shade and tassel, for the button's box */
    box: { min: [x - SHADE.r, under - cord - HANG.block, z - SHADE.r] as V3, max: [x + SHADE.r, cy + SHADE.h / 2, z + SHADE.r] as V3 },
    /** the lit part: the shade alone (the glaze is measured from its projected box) */
    glow: { min: [x - SHADE.r, cy - SHADE.h / 2, z - SHADE.r] as V3, max: [x + SHADE.r, cy + SHADE.h / 2, z + SHADE.r] as V3 },
    /** the whole stand, for the spike's box report */
    all: { min: [x - SHADE.r, TOP_Y, -290] as V3, max: [830, top, -180] as V3 },
    /** what was built: post height, shade centre, tassel cord, mm */
    built: { post, shadeY: cy, tasselCord: cord },
  }
}
