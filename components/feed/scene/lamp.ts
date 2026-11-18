// Redesign v4 — the lamp (direction.md §4.2; amendment 01 §A7). An ink block and
// post carrying a jade half-cylinder trough, with its light printed on the desk
// top as a paper knock-out. It emits nothing: the chain switches a printing plate.
import * as THREE from 'three'

import { HEX, INK, JADE, JADE_DEEP, LIGHT, SHEET, rgb } from './inks'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'

// The post is 214, not §4.2's 290: with the camera re-solved for the 1300 mm sheet the shade's far
// end has to stand 104u clear of the frame's top (§A6).
const SHADE = { x0: 325, x1: 745, y: TOP_Y + 204, z: -220, r: 62 }
const DEG = Math.PI / 180

export function buildLamp(kit: Kit, slabId: number) {
  const { span, box, mesh, decal } = kit
  const object = 'lamp'

  span([615, 765], [TOP_Y, TOP_Y + 50], [-275, -165], INK, { object }) // base block 150 x 50 x 110
  span([733, 757], [TOP_Y + 50, SHADE.y + 60], [-232, -208], INK, { object }) // post 24 x 24 at the base's right end

  // shade: upper half of a cylinder along X, closed below; one part id, smooth normals
  const len = SHADE.x1 - SHADE.x0
  const at: V3 = [(SHADE.x0 + SHADE.x1) / 2, SHADE.y, SHADE.z]
  const id = kit.newId()
  // theta runs from the front rim (0) over the top (90) to the back rim (180)
  const arc = (from: number, to: number, seg: number) =>
    new THREE.CylinderGeometry(SHADE.r, SHADE.r, len, seg, 1, true, from * DEG, (to - from) * DEG).rotateZ(Math.PI / 2)
  const cap = () => new THREE.CircleGeometry(SHADE.r, 32, 0, Math.PI)
  const shade = [
    mesh(arc(0, 48, 12), JADE, at, { id, object }),
    mesh(arc(48, 59, 3), SHEET, at, { id, object }), // 12 mm highlight stripe along the upper front
    mesh(arc(59, 180, 30), JADE, at, { id, object }),
    mesh(cap().rotateY(-Math.PI / 2), JADE_DEEP, [SHADE.x0, SHADE.y, SHADE.z], { id, object }),
    mesh(cap().rotateY(Math.PI / 2), JADE_DEEP, [SHADE.x1, SHADE.y, SHADE.z], { id, object }),
    mesh(new THREE.PlaneGeometry(len, SHADE.r * 2).rotateX(Math.PI / 2), JADE_DEEP, at, { id, object }),
  ]
  const shadeInks = new Map<THREE.ShaderMaterial, THREE.Vector3>()
  for (const m of shade) {
    const material = m.material as THREE.ShaderMaterial
    shadeInks.set(material, (material.uniforms.uCol.value as THREE.Vector3).clone())
  }

  // pull chain 5 x 110 x 5 from the shade's left end, bead dia 18; one part
  const chain = new THREE.Group()
  chain.position.set(SHADE.x0 + 16, SHADE.y, SHADE.z + 48)
  kit.scene.add(chain)
  const chainId = kit.newId()
  // no cast: a 5 mm chain's shadow prints as a 2 px scratch across the light patch
  const rod = box(5, 110, 5, [0, -55, 0], INK, { parent: chain, object, cast: false, id: chainId })
  mesh(new THREE.SphereGeometry(9, 16, 12), INK, [0, -118, 0], { parent: chain, object, cast: false, id: chainId })
  const chainInk = ((Array.isArray(rod.material) ? rod.material[0] : rod.material) as THREE.ShaderMaterial).uniforms.uCol.value as THREE.Vector3

  // the light: the top left unprinted under the shade, 1 mm above it, no outline.
  // shortcut: 545 x 250 (X 255-800), not §4.2's 560: the base's shadow ends at X 802 and the
  // last 13 mm printed as a detached white sliver beside it; restore 560 if the base moves.
  decal(545, 250, [527.5, TOP_Y + 1, SHADE.z + 45], LIGHT, slabId)

  const sheet = rgb(HEX.sheet)
  const jade = rgb(HEX.jade)
  const ink = rgb(HEX.ink)
  return {
    chain,
    /** rest height of the chain group; the bead dips from here */
    chainY: SHADE.y,
    /** §A7: off, the shade prints --sheet inside its ink outline */
    setLit(on: boolean) {
      for (const [material, col] of shadeInks) (material.uniforms.uCol.value as THREE.Vector3).set(...(on ? (col.toArray() as V3) : (sheet as unknown as V3)))
    },
    /** §A7 hover / focus: chain and bead print jade */
    setHot(on: boolean) {
      chainInk.set(...((on ? jade : ink) as unknown as V3))
    },
    anchor: [at[0], SHADE.y + SHADE.r, SHADE.z] as V3,
    /** the shade and chain, for the button's box */
    box: { min: [SHADE.x0, SHADE.y - 127, SHADE.z - SHADE.r] as V3, max: [SHADE.x1, SHADE.y + SHADE.r, SHADE.z + SHADE.r] as V3 },
  }
}
