// Redesign v4 — the sheet strip (direction.md §3, §4.1): one YZ profile swept
// across X. It leaves from under the gantry lip at (Y 686, Z 290), crests the
// desk's front edge on a 30 radius, falls leaning forward to (90, 380), turns on
// a 90 radius and lies on the floor to fold J + 40. Rebuilt on every resize so
// its edges meet the DOM sheet at J.
import * as THREE from 'three'

import { SHEET_FLOOR_Y, stripHalfWidth } from './camera'
import type { CameraA } from './camera'
import { SHEET } from './inks'
import type { Kit } from './kit'
import { SHEET_BODY } from './shaders'

const START = { y: 686, z: 286 } // 4 mm inside the gantry's front face
const C1 = { y: 656, z: 310, r: 30 } // crest over the desk's front edge
const C2 = { y: SHEET_FLOOR_Y + 90, z: 470, r: 90 } // floor bend
const TAIL = 40

type Pt = { y: number; z: number; ny: number; nz: number; s: number }

/** The profile as points with outward normals and arc length; heading a = angle below horizontal. */
export function stripProfile(endZ: number) {
  // the straight fall is the cross tangent of the two bends: Dy cos a + Dz sin a = r1 + r2
  const dz = C2.z - C1.z
  const dy = C2.y - C1.y
  const lean = Math.asin((C1.r + C2.r) / Math.hypot(dz, dy)) - Math.atan2(dy, dz)
  const pts: Pt[] = []
  let s = 0
  const push = (y: number, z: number, a: number) => {
    const last = pts[pts.length - 1]
    if (last) s += Math.hypot(y - last.y, z - last.z)
    pts.push({ y, z, ny: Math.cos(a), nz: Math.sin(a), s })
  }
  push(START.y, START.z, 0)
  for (let i = 0; i <= 12; i++) {
    const a = (lean * i) / 12
    push(C1.y + C1.r * Math.cos(a), C1.z + C1.r * Math.sin(a), a)
  }
  const top = pts[pts.length - 1]
  const foot = { y: C2.y - C2.r * Math.cos(lean), z: C2.z - C2.r * Math.sin(lean) }
  for (let i = 1; i < 8; i++) push(top.y + ((foot.y - top.y) * i) / 8, top.z + ((foot.z - top.z) * i) / 8, lean)
  const bendStart = pts.length
  for (let i = 0; i <= 24; i++) {
    const a = lean * (1 - i / 24)
    push(C2.y - C2.r * Math.cos(a), C2.z - C2.r * Math.sin(a), a)
  }
  const bend: [number, number] = [pts[bendStart].s, s]
  for (let i = 1; i <= 4; i++) push(SHEET_FLOOR_Y, C2.z + ((endZ - C2.z) * i) / 4, 0)
  return { pts, bend, lean, foot }
}

export function buildSheetStrip(kit: Kit) {
  const params = new THREE.Vector4()
  const geo = new THREE.BufferGeometry()
  const id = kit.newId()
  const mesh = new THREE.Mesh(geo, kit.mat(SHEET, id, THREE.DoubleSide, SHEET_BODY, params))
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  mesh.userData.id = id
  mesh.userData.object = 'sheet'
  kit.scene.add(mesh)

  /** Fit the strip to the DOM sheet: `sheetU` is its width in u at J. Returns the solved world widths. */
  const update = (cam: CameraA, sheetU: number, taper: boolean) => {
    const { pts, bend } = stripProfile(cam.foldZ + TAIL)
    const sFold = pts[pts.length - 1].s - TAIL
    const pos: number[] = []
    const nor: number[] = []
    const uv: number[] = []
    const k: number[] = []
    const index: number[] = []
    pts.forEach((p, i) => {
      const { half, halfU } = stripHalfWidth(cam, p.y, p.z, sheetU, taper)
      for (const side of [-1, 1]) {
        pos.push(side * half, p.y, p.z)
        nor.push(0, p.ny, p.nz)
        uv.push(side, sFold - p.s)
        k.push(halfU)
      }
      if (i) index.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1)
    })
    geo.dispose() // release the previous fit's GPU buffers; the geometry re-registers on the next render
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geo.setAttribute('aK', new THREE.Float32BufferAttribute(k, 1))
    geo.setIndex(index)
    const fold = cam.project(0, SHEET_FLOOR_Y, cam.foldZ)
    // mm per u at J; the floor bend's extent in mm upstream of J
    params.set(fold.zv / cam.f, sFold - bend[1], sFold - bend[0], 0)
    return {
      widthAtFold: 2 * stripHalfWidth(cam, SHEET_FLOOR_Y, cam.foldZ, sheetU, taper).half,
      widthAtDesk: 2 * stripHalfWidth(cam, START.y, C1.z, sheetU, taper).half,
    }
  }

  return { mesh, update }
}
