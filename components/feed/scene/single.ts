// Direction 03 §4/§10: the single, its cradle, question bands and travelling light patch.
import * as THREE from 'three'

import { PLATTER, RECORD } from './deck'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'
import { GLYPH_BODY } from './shaders'

export const SINGLE = { r: RECORD.r * .59, h: 3, label: 30, x: 365, z: -110, yawDeg: -25, cradle: [124, 16, 36] as const, sunk: 6 }
export const questionRadius = (band: number, count: number, progress = 0) => SINGLE.r - 9 - (band + .5) * (SINGLE.r - 45) / count - progress * 3

export function buildSingle(kit: Kit) {
  const { INK, JADE, JADE_DEEP, SHEET } = kit.ink
  const { r, h, label, x, z, cradle, sunk } = SINGLE
  const object = 'single'
  const stand = new THREE.Group()
  stand.position.set(x, TOP_Y, z)
  stand.rotation.y = SINGLE.yawDeg * Math.PI / 180
  kit.scene.add(stand)
  kit.box(...cradle, [0, cradle[1] / 2, 0], INK, { parent: stand, object })
  const group = new THREE.Group()
  kit.scene.add(group)
  const home = new THREE.Vector3(x, TOP_Y + cradle[1] - sunk + r, z)
  const upright = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, stand.rotation.y, 0, 'YXZ'))
  const flat = new THREE.Quaternion()
  const params = new THREE.Vector4(0, -1, 5, 0) // open, question, ready bands, answer progress
  const blank = { value: 0 }
  const disc = kit.mesh(new THREE.CylinderGeometry(r, r, h, 96), JADE_DEEP, [0, 0, 0], { parent: group, object })
  const id = disc.userData.id as number
  const body = `
    float r = length(vUv - .5) * ${2 * r};
    float k = (${r - 9} - r) / ((${r - 45}) / uP.z);
    if (uP.x > 0.0) {
      col = C_JADE_DEEP;
      if (k >= 0.0 && k < uP.z) {
        if (uP.y < -.5 || abs(floor(k) - uP.y) < .5) col = C_JADE;
        if (abs(fract(k) - .5) < .035) col = C_INK;
        if (abs(floor(k) - uP.y) < .5 && fract(k) > .2 + .6 * uP.w) col = C_JADE_DEEP;
      }
      if (r < 45.0 && r > 32.0) {
        col = uBlank > .5 ? C_JADE_DEEP : C_RULE;
        if (uBlank > .5 && abs(r - 39.0) < .7) col = C_INK;
      }
    }
  `
  disc.material = [kit.mat(JADE_DEEP, id), kit.mat(JADE_DEEP, id, THREE.FrontSide, body, params, 'uniform float uBlank;', { uBlank: blank }), kit.mat(INK, id)]
  kit.mesh(new THREE.CircleGeometry(label, 48).rotateX(-Math.PI / 2), SHEET, [0, h / 2 + .3, 0], { parent: group, object, id, cast: false })
  let tex: THREE.CanvasTexture | null = null
  if (kit.look?.han) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.font = `104px ${kit.look.han}`
      ctx.fillText('问', 64, 68)
      tex = new THREE.CanvasTexture(canvas)
      const glyph = kit.mesh(new THREE.PlaneGeometry(label * 1.5, label * 1.5).rotateX(-Math.PI / 2), INK, [0, h / 2 + .6, 0], { parent: group, object, id, cast: false })
      glyph.material = kit.mat(INK, id, THREE.FrontSide, GLYPH_BODY, new THREE.Vector4(), 'uniform sampler2D tMap;', { tMap: { value: tex } })
    }
  }
  kit.mesh(new THREE.CircleGeometry(3.6, 16).rotateX(-Math.PI / 2), INK, [0, h / 2 + .9, 0], { parent: group, object, id, cast: false })
  const patch = kit.mesh(new THREE.RingGeometry(r + 8, r + 17, 64).rotateX(-Math.PI / 2), JADE, [x, TOP_Y + .7, z], { cast: false })
  patch.visible = false
  let k = 0
  const place = (progress: number, over: boolean, marks: boolean) => {
    k = Math.min(1, Math.max(0, progress))
    const end = new THREE.Vector3(PLATTER.x + 30, PLATTER.top + (over ? RECORD.h : 0) + h / 2 + 1, PLATTER.z + 120)
    group.position.copy(home).lerp(end, k)
    group.position.y += Math.sin(Math.PI * k) * 160
    group.quaternion.copy(upright).slerp(flat, k)
    params.x = k
    patch.position.set(group.position.x, k === 1 ? PLATTER.top + .7 : TOP_Y + .7, group.position.z)
    patch.scale.setScalar(k === 1 ? (PLATTER.r + 8) / (r + 8) : 1)
    patch.visible = marks && k > 0
    group.updateMatrixWorld(true)
  }
  place(0, false, false)
  return {
    group, place,
    blank(cut: boolean) { blank.value = cut ? 1 : 0 },
    question(band: number | null, count: number, progress = 0) { params.y = band ?? -1; params.z = count; params.w = progress },
    get progress() { return k },
    get anchor(): V3 { return group.position.toArray() },
    get box() {
      const box = new THREE.Box3().setFromObject(group)
      return { min: box.min.toArray() as V3, max: box.max.toArray() as V3 }
    },
    dispose: () => tex?.dispose(),
  }
}
