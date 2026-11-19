// Redesign v4 — the sheet strip (direction.md §3; amendment 01 §A0, §A6): the mesh
// over path.ts. Flat --sheet with its own marks; the stage's tape canvas is mapped
// on it row for row from the bridge lip to join J; the floor run prints one tint
// darker (another plane) and has a narrow contact shadow along its far edge.
import * as THREE from 'three'

import { SHEET_W, add, cross } from './camera'
import { RULE, SHEET } from './inks'
import type { Kit } from './kit'
import { walk } from './path'
import { SHEET_BODY, SHEET_HEAD } from './shaders'

/** §3 edge construction: content margin 44u in, as mm on the paper. */
const MARGIN = (44 / 760) * SHEET_W

export function buildSheetStrip(kit: Kit, yawDeg: number, pitchDeg: number) {
  const { secs, marks, rows } = walk({ yawDeg, pitchDeg })
  const { floor, roll, join } = marks
  // columns: cut edge, content margin, content margin, cut edge
  const cols = [-SHEET_W / 2, -SHEET_W / 2 + MARGIN, SHEET_W / 2 - MARGIN, SHEET_W / 2]

  const pos: number[] = []
  const nor: number[] = []
  const uv: number[] = []
  const k: number[] = []
  const index: number[] = []
  secs.forEach((sec, i) => {
    const n = cross(sec.t, sec.r)
    cols.forEach((x, j) => {
      pos.push(...add(sec.c, sec.r, x))
      nor.push(...n)
      uv.push(x, sec.hole[j < 2 ? 0 : 1])
      k.push(sec.row)
    })
    if (!i) return
    for (let j = 0; j < 3; j++) {
      const a = 4 * (i - 1) + j
      index.push(a, a + 4, a + 1, a + 1, a + 4, a + 5)
    }
  })
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setAttribute('aK', new THREE.Float32BufferAttribute(k, 1))
  geo.setIndex(index)

  const uniforms = {
    uP: new THREE.Vector4(1, SHEET_W / 2, 1, 1), // CSS px per mm at J, half width mm, CSS px per u, device px per CSS px
    uE: new THREE.Vector4(0, 1.5, 0, 1.5), // cut edges as the DOM paints them: left [x, y), right [z, w) CSS px in
    uT: new THREE.Vector4(rows.H, rows.H + rows.F, secs[roll].row, 0), // perforation row, canvas rows, roll row, canvas loaded
    uX: new THREE.Vector4(secs[floor].hole[0], secs[floor].hole[1], secs[marks.turn].row, secs[marks.flat].row), // z, w: the rows where the fan and the roll end
    uH: new THREE.Vector4(14, 24, 5, 28), // hole centre in, hole pitch, hole radius, tear line centre in: CSS px
  }
  const id = kit.newId()
  const material = kit.mat(SHEET, id, THREE.DoubleSide, SHEET_BODY, uniforms.uP, SHEET_HEAD, {
    uE: { value: uniforms.uE },
    uT: { value: uniforms.uT },
    uX: { value: uniforms.uX },
    uH: { value: uniforms.uH },
    tPrint: { value: null },
  })
  const mesh = new THREE.Mesh(geo, material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  mesh.userData.id = id
  mesh.userData.object = 'sheet'
  kit.scene.add(mesh)

  // Contact: a band on the floor just outside the far cut edge of the floor run, widest under the
  // fall and gone where the paper rolls up. No outline (negative id, like the sheet), no cast.
  const band: number[] = []
  for (let i = floor; i <= roll; i++) {
    const sec = secs[i]
    const w = 26 * (1 - (i - floor) / (roll - floor))
    const a = add(sec.c, sec.r, SHEET_W / 2 - 4)
    const b = add(sec.c, sec.r, SHEET_W / 2 + w)
    band.push(a[0], 0.4, a[2], b[0], 0.4, b[2])
  }
  const bandGeo = new THREE.BufferGeometry()
  bandGeo.setAttribute('position', new THREE.Float32BufferAttribute(band, 3))
  const bandIndex: number[] = []
  for (let i = 0; i < roll - floor; i++) bandIndex.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2)
  bandGeo.setIndex(bandIndex)
  bandGeo.computeVertexNormals()
  const contact = kit.mesh(bandGeo, RULE, [0, 0, 0], { id: -kit.newId(), cast: false, side: THREE.DoubleSide })
  // direction 02 spike: no hanging sheet in the ink look (hidden, not unbuilt: the stage's contract still reads its path)
  if (kit.look) mesh.visible = contact.visible = false

  /** Map the stage's tape canvas (760u x (H + F) rows) on the sheet from the bridge lip down; null clears it. */
  const print = (texture: THREE.Texture | null) => {
    material.uniforms.tPrint.value = texture
    uniforms.uT.w = texture ? 1 : 0
  }

  return {
    mesh,
    uniforms,
    print,
    rows,
    /** centre of join J */
    join: secs[join].c,
    /** middle of the fall, for the 'sheet' anchor */
    anchor: secs[Math.round((marks.lip + floor) / 2)].c,
    /** cross-sections, for the harness's numbers */
    secs,
    marks,
  }
}
