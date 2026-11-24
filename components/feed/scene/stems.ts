// Direction 04 amendment 03 §5: the real stems: three bamboo culms in one group, standing in the pool in the room,
// between the glass and the table, right of the table's end. Each a different width and lean, nodes as two lines and a
// slight swell, a few twigs with real leaves in two tones by the way they face. They cast no shadow on the glass.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

import type { Kit, V3 } from './kit'
import { CANE_K } from './light'

const rnd = (n: number) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x) }
/** each culm: its foot from the group's (x, z), its radius (22 to 34 mm wide), its lean (degrees, about z and about x), where its first node stands, its nodes' pitch */
// (the two that lean right lean 2.2 and 3 degrees: at 4.2 and 6.4 the group's top reached the Night/Day window in MAIN)
const CULMS = [[-66, 20, 15, 2.2, -1.5, 180, 292], [14, -58, 11, -2.4, 2.2, 250, 236], [88, 8, 17, 3, 1.2, 130, 318]] as const
export const STEMS = { tall: 2500 }
/** a lance blade in its own plane (x along it, y across): widest 32% from its rounded base, the rest a long point; lopsided */
const blade = (len: number, wide: number, bend: number) => {
  const [n, pos, idx] = [10, [] as number[], [] as number[]]
  for (let i = 0; i <= n; i++) {
    const s = i / n
    const prof = s < 0.32 ? Math.sqrt(1 - (1 - s / 0.32) ** 2) : (1 - (s - 0.32) / 0.68) ** 1.25
    const mid = bend * len * s * s
    pos.push(s * len, mid + 0.59 * wide * prof, 0, s * len, mid - 0.41 * wide * prof, 0)
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

export function buildStems(kit: Kit, foot: V3) {
  const { JADE_DEEP } = kit.ink
  const pal = kit.look?.pal
  // Run 2, the amendment's Fallback ladder, taken (in `jadeDeep` with `glass` leaves and a line round every leaf they read
  // as bright cartoon canes): bamboo standing in a dim room at night. The cane is the darker jade carried 70% toward
  // `bed` (the lantern lights its near side by the scene's own light); the leaves lose the line and keep two tones, the
  // darker one the cane's, the paler 42% toward `bed`.
  const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  const mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k) as unknown as typeof JADE_DEEP.col
  // (by day `bed` is the pale floor: the cane keeps `jadeDeep`, its leaves' paler tone is half way to `glass`, its rings go toward ink)
  const night = kit.look?.theme === 'dark'
  const CANE = pal && night ? { ...JADE_DEEP, col: mix(hex(pal.jadeDeep), hex(pal.bed), CANE_K) } : JADE_DEEP
  // (amendment 07 §4: bright leaves at the upper right were notes at the disc's own pitch. By night every leaf stands 1.25:1 or less on the wall
  // behind it, the two tones kept; five lit ones (jade 40% toward the darker jade, brought to 1.6:1) stand on the canes themselves, low on the two
  // twigs clear of the Night/Day window and of the tea)
  const LEAF_DARK = pal && night ? { ...JADE_DEEP, col: mix(hex(pal.jadeDeep), hex(pal.bed), 0.86) } : CANE
  const PALE = pal ? { ...JADE_DEEP, col: night ? mix(hex(pal.jadeDeep), hex(pal.bed), 0.76) : mix(hex(pal.jadeDeep), hex(pal.glass), 0.5) } : JADE_DEEP
  const LIT = pal ? { ...JADE_DEEP, col: night ? mix(hex(pal.bed), [...mix(hex(pal.jade), hex(pal.jadeDeep), 0.4)], 0.27) : mix(hex(pal.jade), hex(pal.jadeDeep), 0.4) } : JADE_DEEP
  const lit: V3[] = []
  // a leaf: no contour (a negative id is never outlined), and it keeps its mirror image in the pool
  const LEAF = 'id = -id; mirKeep = true;'
  const group = new THREE.Group()
  group.position.set(...foot)
  kit.scene.add(group)
  group.updateMatrixWorld(true)
  const points: V3[] = []
  CULMS.forEach(([x, z, r, leanZ, leanX, first, pitch], c) => {
    const culm = new THREE.Group()
    culm.position.set(x, 0, z)
    culm.rotation.set((leanX * Math.PI) / 180, 0, (-leanZ * Math.PI) / 180)
    group.add(culm)
    const id = kit.newId()
    // the cane: a slight swell at each node; and at each node two thin dark rings
    const profile: THREE.Vector2[] = [new THREE.Vector2(r, 0)]
    const rings: THREE.BufferGeometry[] = []
    for (let y = first; y < STEMS.tall; y += pitch + 30 * (rnd(c * 9 + y) - 0.5)) {
      profile.push(new THREE.Vector2(r, y - 14), new THREE.Vector2(r * 1.09, y - 4), new THREE.Vector2(r * 1.09, y + 4), new THREE.Vector2(r, y + 14))
      for (const dy of [-5, 5]) rings.push(new THREE.CylinderGeometry(r * 1.1, r * 1.1, 2.4, 40, 1, true).translate(0, y + dy, 0))
    }
    profile.push(new THREE.Vector2(r * 0.94, STEMS.tall))
    kit.mesh(new THREE.LatheGeometry(profile, 48), CANE, [0, 0, 0], { parent: culm, id, cast: false })
    // (the node's two rings: the cane's own token carried on toward `bed`, not ink: a dark outline was half of the cartoon)
    kit.mesh(mergeGeometries(rings), pal ? { ...JADE_DEEP, col: mix(hex(pal.jadeDeep), hex(night ? pal.bed : pal.ink), night ? 0.85 : 0.6) } : JADE_DEEP, [0, 0, 0], { parent: culm, id, cast: false })
    // one or two twigs from a node in the lens's view, each with leaves standing alternately along it, the end leaf the longest
    const twigs = c === 1 ? 1 : 2
    for (let t = 0; t < twigs; t++) {
      const k = c * 37 + t * 11 + 1
      const y = first + pitch * (2 + t + c) + 6
      const side = (c + t) % 2 ? -1 : 1
      const twig = new THREE.Group()
      twig.position.set(side * r, y, 0)
      // out from the cane and up, a little toward the lens
      twig.rotation.set(0, side > 0 ? -0.35 + 0.5 * rnd(k) : Math.PI + 0.35 - 0.5 * rnd(k), ((38 + 24 * rnd(k + 1)) * Math.PI) / 180, 'YXZ')
      culm.add(twig)
      const len = 300 + 180 * rnd(k + 2)
      const tid = kit.newId()
      kit.mesh(new THREE.CylinderGeometry(1.6, 2.6, len, 8).rotateZ(-Math.PI / 2).translate(len / 2, 0, 0), CANE, [0, 0, 0], { parent: twig, id: tid, cast: false }).material = kit.mat(CANE, tid, THREE.FrontSide, LEAF, new THREE.Vector4())
      const leaves = 6 + Math.floor(3.99 * rnd(k + 3))
      const tones: THREE.BufferGeometry[][] = [[], [], []]
      const lights = (c === 0 && t === 1) || c === 1 ? (c === 1 ? 3 : 2) : 0
      for (let j = 0; j < leaves; j++) {
        const q = k * 13 + j * 5
        const last = j === leaves - 1
        const L = last ? 150 + 30 * rnd(q) : 80 + 70 * rnd(q)
        const geo = blade(L, L / (7 + 4 * rnd(q + 1)), (rnd(q + 2) - 0.5) * 0.22)
        const m = new THREE.Matrix4()
        // 20 to 50 degrees off the twig, alternately; drooping; turned about its own midrib so the two faces catch the light differently
        const off = last ? 0.1 * (rnd(q + 3) - 0.5) : (j % 2 ? -1 : 1) * (0.35 + 0.52 * rnd(q + 3))
        const turn = (rnd(q + 4) - 0.5) * 1.5
        m.makeRotationFromEuler(new THREE.Euler(turn, (rnd(q + 5) - 0.5) * 0.7, off - 0.25 - 0.3 * rnd(q + 6), 'ZYX'))
        m.setPosition(last ? len : (len * (j + 0.6 + 0.3 * rnd(q + 7))) / leaves, 0, 0)
        geo.applyMatrix4(m)
        tones[j < lights ? 2 : turn > 0 ? 1 : 0].push(geo)
        if (j < lights) { culm.updateMatrixWorld(true); lit.push(new THREE.Vector3(m.elements[12], m.elements[13], m.elements[14]).applyMatrix4(twig.matrixWorld).toArray() as V3) }
      }
      tones.forEach((list, i) => { if (!list.length) return; const ink = [LEAF_DARK, PALE, LIT][i]; const lid = kit.newId(); kit.mesh(mergeGeometries(list), ink, [0, 0, 0], { parent: twig, id: lid, cast: false, side: THREE.DoubleSide }).material = kit.mat(ink, lid, THREE.DoubleSide, LEAF, new THREE.Vector4()) })
    }
    culm.updateMatrixWorld(true)
    for (const y of [0, 1400]) for (const dx of [-r, r]) points.push(new THREE.Vector3(dx, y, 0).applyMatrix4(culm.matrixWorld).toArray() as V3)
  })
  return {
    group,
    /** the canes' feet and their run to 1,400 mm up, in the world (the group's box on the frame is read off these) */
    points,
    /** amendment 07 §4: where the lit leaves spring from their twigs, in the world */
    lit,
  }
}
