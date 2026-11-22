// Direction 03 §8: the sleeve is a scene object until the DOM takes its published cover box.
import * as THREE from 'three'

import type { AnchorBox } from '../contract'

import type { buildCrate } from './crate'
import { SLEEVE } from './crate'
import type { Kit } from './kit'
import { COVER_BODY, COVER_HEAD } from './shaders'

export function buildSleeveTurn(kit: Kit, crate: ReturnType<typeof buildCrate>, camera: THREE.PerspectiveCamera) {
  const group = new THREE.Group()
  group.visible = false
  kit.scene.add(group)
  const half = SLEEVE.size / 2
  const faceSize = SLEEVE.size * .62
  const id = kit.newId()
  const map = { value: null as THREE.Texture | null }
  const coverMat = kit.mat(kit.ink.SHEET, id, THREE.FrontSide, COVER_BODY, new THREE.Vector4(), COVER_HEAD, { tMap: map, uRow: { value: 0 } })
  const paper = kit.mat(kit.ink.SHEET, id)
  const sleeve = kit.mesh(new THREE.BoxGeometry(SLEEVE.size, SLEEVE.size, 5), kit.ink.SHEET, [0, 0, 0], { parent: group, id, cast: false })
  sleeve.material = [paper, paper, paper, paper, coverMat, paper]
  const coverId = kit.newId()
  const cover = kit.mesh(new THREE.PlaneGeometry(faceSize, faceSize).rotateY(Math.PI), kit.ink.SHEET, [0, 0, -3], { parent: group, id: coverId, cast: false })
  cover.material = kit.mat(kit.ink.SHEET, coverId, THREE.FrontSide, COVER_BODY, new THREE.Vector4(), COVER_HEAD, { tMap: map, uRow: { value: 0 } })
  const from = new THREE.Vector3(), start = new THREE.Quaternion()
  let index: number | null = null
  let amount = 0
  const select = (next: number) => {
    if (!crate.sleeves[next]) return false
    index = next
    const s = crate.sleeves[next]
    s.group.updateWorldMatrix(true, true)
    from.copy(s.group.localToWorld(new THREE.Vector3(0, half, 0)))
    start.copy(s.group.quaternion)
    map.value = crate.textures[next]
    return true
  }
  const place = (k: number, target: AnchorBox, width: number, height: number) => {
    amount = k
    group.visible = k > 0
    if (index === null) return
    const x = (target.left + target.right) / width - 1
    const y = 1 - (target.top + target.bottom) / height
    const distance = 300
    const centre = new THREE.Vector3(x, y, .5).unproject(camera)
    const dir = centre.clone().sub(camera.position)
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion)
    centre.copy(camera.position).addScaledVector(dir, distance / dir.dot(forward))
    const end = camera.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI))
    group.position.copy(from).lerp(centre, k)
    group.position.y += Math.sin(k * Math.PI) * 130
    group.quaternion.copy(start).slerp(end, k)
    // The perspective's vertical frame may be offset; projectionMatrix carries the actual pixel scale.
    const worldPx = 2 * distance / (height * camera.projectionMatrix.elements[5])
    const sx = (target.right - target.left) * worldPx / faceSize
    const sy = (target.bottom - target.top) * worldPx / faceSize
    group.scale.set(1 + (sx - 1) * k, 1 + (sy - 1) * k, 1)
    if (k === 1) group.position.addScaledVector(forward, 3) // back cover sits exactly at the solved plane
    group.updateMatrixWorld(true)
  }
  return { select, place, cover, get index() { return index }, get amount() { return amount } }
}
