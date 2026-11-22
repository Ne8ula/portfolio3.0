// Redesign v4, direction 03 §2 (objects), §4 "The jade single": the language model is one more record on the desk.
// A 7-inch disc of jade glass (r 89), label 问, upright in a low ink cradle on the slab between the deck and the tea
// tray, facing MAIN's lens. At rest it is `jadeDeep` with one `jade` rim line (jade in shade: it is not "this one,
// now" until it is asked). Its flight to the spindle and Ask's shot come in a later pass.
import * as THREE from 'three'

import { RIM } from './inks'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'
import { GLYPH_BODY } from './shaders'

/** mm: the disc, its cradle, where the cradle stands on the slab, and the yaw that turns its face to MAIN's lens. */
export const SINGLE = { r: 89, h: 3, label: 30, x: 360, z: -90, yawDeg: -25, cradle: [124, 16, 36] as const, sunk: 6 }

export function buildSingle(kit: Kit) {
  const { INK, JADE_DEEP, SHEET } = kit.ink
  const object = 'single'
  const { r, h, label, x, z, cradle, sunk } = SINGLE
  const yaw = (SINGLE.yawDeg * Math.PI) / 180
  const group = new THREE.Group()
  group.position.set(x, TOP_Y, z)
  group.rotation.y = yaw
  kit.scene.add(group)

  kit.box(cradle[0], cradle[1], cradle[2], [0, cradle[1] / 2, 0], INK, { parent: group, object })
  const cy = cradle[1] - sunk + r
  const was = kit.rim.value
  kit.rim.value = RIM.line // every line of the disc is jade: its one rim line
  const disc = kit.mesh(new THREE.CylinderGeometry(r, r, h, 64).rotateX(Math.PI / 2), JADE_DEEP, [0, cy, 0], { parent: group, object })
  kit.rim.value = was
  const id = disc.userData.id as number
  // the label, paper, and 问 on it in ink (the scene's only lettering: a mark of the record, as a label's is)
  kit.mesh(new THREE.CircleGeometry(label, 48), SHEET, [0, cy, h / 2 + 0.3], { parent: group, object, id, cast: false })
  const han = kit.look?.han
  let tex: THREE.CanvasTexture | null = null
  if (han && typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = `104px ${han}`
      ctx.fillText('问', 64, 68)
      tex = new THREE.CanvasTexture(canvas)
      const glyph = kit.mesh(new THREE.PlaneGeometry(label * 1.5, label * 1.5), INK, [0, cy, h / 2 + 0.6], { parent: group, object, id, cast: false })
      glyph.material = kit.mat(INK, id, THREE.FrontSide, GLYPH_BODY, new THREE.Vector4(), 'uniform sampler2D tMap;', { tMap: { value: tex } })
    }
  }
  kit.mesh(new THREE.CircleGeometry(3.6, 16), INK, [0, cy, h / 2 + 0.9], { parent: group, object, id, cast: false }) // the spindle hole

  // its box in the world: the turned disc's reach along X and Z, the cradle's corners
  const [c, s] = [Math.abs(Math.cos(yaw)), Math.abs(Math.sin(yaw))]
  const reach = Math.max(r, cradle[0] / 2)
  const [bx, bz] = [reach * c + (cradle[2] / 2) * s, reach * s + (cradle[2] / 2) * c]
  return {
    /** the label's centre, for the anchor */
    anchor: [x, TOP_Y + cy, z] as V3,
    box: { min: [x - bx, TOP_Y, z - bz] as V3, max: [x + bx, TOP_Y + cy + r, z + bz] as V3 },
    dispose: () => tex?.dispose(),
  }
}
