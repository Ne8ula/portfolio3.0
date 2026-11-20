// Redesign v4, direction 02 (direction-02.md §1 bamboo glass, §2 blade): the tea table's glass blade.
// One box, 560 x 740 x 36, standing on the foot behind the slab. Its front face above the desk top
// (y 586) is lit jade and carries a bamboo leaf shadow: one baked canvas mask, two layers (sharp near
// leaves in R, soft far leaves in G), no leaf geometry. Below that the face is unlit glass, jadeDeep.
import * as THREE from 'three'

import { RIM } from './inks'
import type { Kit, V3 } from './kit'
import { GLASS_BODY, GLASS_HEAD } from './shaders'

const X = [-290, 270] as const
const Y = [270, 1010] as const
const Z = [-266, -230] as const
/** the face is lit from here up */
const LIT_Y = 586
const LIT = { w: X[1] - X[0], h: Y[1] - LIT_Y }
const MASK = { w: 1024, h: 768 }
/** §1: sway +-6 mm */
const SWAY = 6

/**
 * §1: six clusters of three to five lanceolate leaves in two layers, each clear of the others so that it counts
 * as one on the frame scaled to 320 px wide. Near (R): leaves 110-150 x 26-34 mm, edge blur 2 mm; far (G): 1.5 x
 * that, so a leaf outlasts its 14 mm edge blur.
 */
function leafMask() {
  const out = document.createElement('canvas')
  out.width = MASK.w
  out.height = MASK.h
  const octx = out.getContext('2d')
  if (!octx) return out
  // a fixed seed: the same shadow on every load
  let seed = 20261120
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const px = MASK.w / LIT.w // canvas px per mm of glass
  const layer = (nodes: number[][], blur: number, scale: number) => {
    const canvas = document.createElement('canvas')
    canvas.width = MASK.w
    canvas.height = MASK.h
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, MASK.w, MASK.h)
    // shortcut: canvas `filter` is Chromium and Firefox only; bake the blur by hand if the look ships
    ctx.filter = `blur(${blur * px}px)`
    ctx.fillStyle = '#fff'
    for (const [nx, ny, lean] of nodes) {
      const count = 3 + Math.floor(rnd() * 3)
      const fan = (30 + rnd() * 40) * (Math.PI / 180)
      const main = Math.PI / 2 + lean + (rnd() - 0.5) * 0.3 // down the glass, leaning as given
      for (let i = 0; i < count; i++) {
        const a = main + (i / (count - 1) - 0.5) * fan
        const len = (110 + rnd() * 40) * px * scale
        const wide = (26 + rnd() * 8) * px * scale
        ctx.save()
        ctx.translate(nx * MASK.w, ny * MASK.h)
        ctx.rotate(a)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(len * 0.4, -wide / 2, len, 0)
        ctx.quadraticCurveTo(len * 0.4, wide / 2, 0, 0)
        ctx.fill()
        ctx.restore()
      }
    }
    const data = ctx.getImageData(0, 0, MASK.w, MASK.h).data
    // a blur thins a narrow leaf to a grey: stretch back to the full range
    let peak = 1
    for (let i = 0; i < data.length; i += 4) peak = Math.max(peak, data[i])
    return { data, peak }
  }
  // the clusters hang in from the top and the sides; the lantern stands before the face's right third, mid height
  // [x, y, lean]: the node in uv of the lit face (y down), and how far the cluster leans from straight down (+: to the left)
  const near = layer([[0.08, -0.03, -0.35], [0.6, -0.03, 0.2], [1.02, 0.55, 1.0]], 2, 1)
  const far = layer([[0.36, 0.38, -0.15], [0.88, -0.06, -0.1], [-0.04, 0.62, -1.0]], 14, 1.5)
  const image = octx.createImageData(MASK.w, MASK.h)
  for (let i = 0; i < image.data.length; i += 4) {
    image.data[i] = Math.round((near.data[i] * 255) / near.peak)
    image.data[i + 1] = Math.round((far.data[i] * 255) / far.peak)
    image.data[i + 3] = 255
  }
  octx.putImageData(image, 0, 0)
  return out
}

export function buildScreen(kit: Kit) {
  const { mesh, mat } = kit
  const { JADE_DEEP, JADE_LIT } = kit.ink

  // §2: edges one jade line (rim 3: the print pass draws this part's lines jade whatever stands behind)
  kit.rim.value = RIM.line
  const glass = mesh(new THREE.BoxGeometry(X[1] - X[0], Y[1] - Y[0], Z[1] - Z[0]), JADE_DEEP, [(X[0] + X[1]) / 2, (Y[0] + Y[1]) / 2, (Z[0] + Z[1]) / 2])
  const mask = new THREE.CanvasTexture(leafMask())
  const drift = new THREE.Vector4(0, 0, 0, 0) // not the default (w 1): under reduced motion `drift` is never called and the far layer read one face up
  const face = mat(JADE_LIT, glass.userData.id as number, THREE.FrontSide, GLASS_BODY, drift, GLASS_HEAD, {
    tMap: { value: mask },
    // x: where the lit part starts up the face (uv); y: 1 = the light theme's 12 mm paper stripe
    uGlass: { value: new THREE.Vector2((LIT_Y - Y[0]) / (Y[1] - Y[0]), kit.look?.theme === 'light' ? 1 : 0) },
  })
  kit.rim.value = RIM.wash
  const edge = glass.material as THREE.ShaderMaterial
  // BoxGeometry groups: +X, -X, +Y, -Y, +Z, -Z
  glass.material = [edge, edge, edge, edge, face, edge]

  return {
    /** Leaf sway (§1): step 0..23 of a 6 s cycle at 4 steps a second, the two layers +-6 mm against each other; uv offsets. */
    drift(step: number) {
      const a = (step / 24) * Math.PI * 2
      drift.set((SWAY * Math.sin(a)) / LIT.w, (2 * Math.cos(a)) / LIT.h, (-SWAY * Math.sin(a + 1.3)) / LIT.w, (3 * Math.sin(2 * a)) / LIT.h)
    },
    /** the lit part: the face above the desk top */
    glow: { min: [X[0], LIT_Y, Z[1]] as V3, max: [X[1], Y[1], Z[1]] as V3 },
    /** the whole blade, for the box report */
    all: { min: [X[0], Y[0], Z[0]] as V3, max: [X[1], Y[1], Z[1]] as V3 },
    /** a point on the lit face clear of the leaves, for the hue probe */
    probe: [X[0] + 40, Y[1] - 150, Z[1]] as V3,
    dispose: () => mask.dispose(),
  }
}
