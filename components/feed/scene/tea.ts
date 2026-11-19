// Redesign v4, direction 02 spike (direction-02-spike.md §3, §4): the tea tray, front right.
// Ink teapot (lathe body, lid, knob, spout, bail handle) and a paper cup of jade tea on an
// ink tray, with steam from the spout and the cup: flat ribbons that face the lens, cut into
// dry strokes by a noise threshold in the aux pass, stepped through eight baked phases.
import * as THREE from 'three'

import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'
import { NOISE, STEAM_BODY } from './shaders'

const TRAY = { x: [520, 820] as [number, number], z: [30, 210] as [number, number], h: 10 }
const POT = { x: 712, z: 118 }
const CUP = { x: 578, z: 150 }
const STEAM = { ribbons: 3, segs: 12, tall: 160, wide: 14, sway: 18, phases: 8 }
const RAD = Math.PI / 180

export function buildTea(kit: Kit, yawDeg: number) {
  const { span, mesh } = kit
  const { INK, SHEET, TOP_SHADE, JADE_LIT } = kit.ink
  const y0 = TOP_Y + TRAY.h
  const lathe = (pts: number[][]) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 48)
  const both = { side: THREE.DoubleSide }

  span(TRAY.x, [TOP_Y, y0], TRAY.z, { py: TOP_SHADE, rest: INK }) // tray 300 x 10 x 180

  // teapot: body r62 x 80, lid r34 x 12, knob r8, spout r9 to r6 x 60 at 40 degrees, bail R36 r5 over the lid
  mesh(lathe([[40, 0], [56, 10], [62, 30], [60, 50], [50, 68], [34, 80]]), INK, [POT.x, y0, POT.z], both)
  mesh(lathe([[34, 0], [33, 6], [24, 11], [7, 12]]), INK, [POT.x, y0 + 80, POT.z], both)
  mesh(new THREE.SphereGeometry(8, 32, 16), INK, [POT.x, y0 + 98, POT.z])
  const lean = 50 * RAD // from upright toward -X: the spout rises 40 degrees
  const tip: V3 = [POT.x - 50 - 60 * Math.sin(lean), y0 + 34 + 60 * Math.cos(lean), POT.z]
  const spout = mesh(new THREE.CylinderGeometry(6, 9, 60, 32), INK, [POT.x - 50 - 30 * Math.sin(lean), y0 + 34 + 30 * Math.cos(lean), POT.z])
  spout.rotation.z = lean
  mesh(new THREE.TorusGeometry(36, 5, 16, 48, Math.PI), INK, [POT.x, y0 + 78, POT.z])

  // teacup r30 at the rim, r18 at the foot, 36 tall, paper; tea r26, jade
  mesh(lathe([[18, 0], [19, 3], [26, 22], [30, 36]]), SHEET, [CUP.x, y0, CUP.z], both)
  mesh(new THREE.CircleGeometry(26, 48).rotateX(-Math.PI / 2), JADE_LIT, [CUP.x, y0 + 27, CUP.z], { cast: false })

  // steam: paper in dark, wash3 in light; no outline (negative id), no shadow (layer 2)
  const right: V3 = [Math.cos(yawDeg * RAD), 0, -Math.sin(yawDeg * RAD)]
  const ink = kit.look?.theme === 'light' ? TOP_SHADE : SHEET
  const rows = STEAM.segs + 1
  const sources = [tip, [CUP.x, y0 + 30, CUP.z] as V3].map((from, s) => {
    /** vertex positions of this source's ribbons at one baked phase */
    const bake = (phase: number) => {
      const pos: number[] = []
      for (let r = 0; r < STEAM.ribbons; r++) {
        const tall = STEAM.tall * (1 - 0.14 * r)
        for (let i = 0; i < rows; i++) {
          const t = i / STEAM.segs
          // an S-curve that grows from the source, turning through the phases
          const mid = (r - 1) * 9 * t + STEAM.sway * Math.sqrt(t) * Math.sin(2 * Math.PI * (1.15 * t - phase / STEAM.phases) + r * 2.1 + s * 1.3)
          const half = (STEAM.wide / 2) * Math.sin(Math.PI * t) ** 0.8
          for (const side of [-1, 1]) pos.push(from[0] + right[0] * (mid + side * half), from[1] + tall * t, from[2] + right[2] * (mid + side * half))
        }
      }
      return new Float32Array(pos)
    }
    const baked = Array.from({ length: STEAM.phases }, (_, k) => bake(k))
    const uv: number[] = []
    const index: number[] = []
    for (let r = 0; r < STEAM.ribbons; r++) {
      for (let i = 0; i < rows; i++) uv.push(r * 3, i / STEAM.segs, r * 3 + 1, i / STEAM.segs)
      for (let i = 0; i < STEAM.segs; i++) {
        const a = (r * rows + i) * 2
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(baked[0].slice(), 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geo.setIndex(index)
    geo.computeVertexNormals()
    const id = -kit.newId()
    const m = mesh(geo, ink, [0, 0, 0], { id, cast: false, side: THREE.DoubleSide })
    const params = new THREE.Vector4(0, s * 3.7 + 1)
    m.material = kit.mat(ink, id, THREE.DoubleSide, STEAM_BODY, params, NOISE)
    m.receiveShadow = false
    m.frustumCulled = false
    m.layers.set(2)
    return { geo, baked, params }
  })

  return {
    /** Show baked phase `k` (0..7): six steps a second while the scene moves, one phase under reduced motion. */
    steam(k: number) {
      for (const s of sources) {
        const attr = s.geo.getAttribute('position') as THREE.BufferAttribute
        ;(attr.array as Float32Array).set(s.baked[k % STEAM.phases])
        attr.needsUpdate = true
        s.params.x = k % STEAM.phases
      }
    },
    /** the teapot alone (tray excluded), for the spike's box report */
    pot: { min: [tip[0], y0, POT.z - 62] as V3, max: [POT.x + 62, y0 + 119, POT.z + 62] as V3 },
    /** a point on the tea's far half (the near wall hides the near one), for the hue probe */
    tea: [CUP.x + 5.5, y0 + 27, CUP.z - 8.5] as V3,
  }
}
