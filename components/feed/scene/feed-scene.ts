// Redesign v4 — FEED TABLE scene (direction.md §4, §5, §14; stage 1b frame).
// Imperative three.js, WebGL2. `three` is imported only in this folder.
//
// The rest state on the turned plate camera. setHover / feed / printIn and the
// crate view are stubs until the vinyl sequence. Renders on demand: one frame
// per invalidation, and the shadow bakes only when the layout changed.
import * as THREE from 'three'

import type { Anchors, FeedScene, FeedSceneOptions, FeedVariant } from '@/components/feed/contract'

import { FOV_DEG, FRAME_U, PITCH_DEG, SHEET_U, SHEET_W, YAW_DEG, add, solvePose } from './camera'
import type { Pose, V3 } from './camera'
import { buildCrate, SLEEVE } from './crate'
import { buildDeck, PLATTER } from './deck'
import { buildDesk, CARRIAGE_PARK_X } from './desk'
import { createKit } from './kit'
import { buildLamp } from './lamp'
import { createPasses } from './passes'
import { buildSheetStrip } from './sheet-strip'

/** Internal knobs (harness and comparisons only); the product uses the defaults. */
export type FeedSceneDebug = { yawDeg?: number; pitchDeg?: number; fovDeg?: number; foldYU?: number; variant?: FeedVariant }
export type FeedSceneWithInfo = FeedScene & { info(): Record<string, unknown> }

const NEAR = 2000
const FAR = 12000
/** Join J in u from the top of the frame: where the DOM sheet takes over. */
const FOLD_YU: Record<FeedVariant, number> = { v1: 834, v2: 526 }
/** The DOM sheet's cut edge is a 1.5 px box; Chrome snaps both of its sides to device pixels. */
const DOM_EDGE_PX = 1.5

export function createFeedScene(canvas: HTMLCanvasElement, options: FeedSceneOptions, debug: FeedSceneDebug = {}): FeedSceneWithInfo {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true, // the bed shows through around the plate
    antialias: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true, // rendered on demand; the frame must persist
  })
  renderer.setClearColor(0x000000, 0)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false

  const gl = renderer.getContext()
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const rendererString: string = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'no debug ext'

  const variant = debug.variant ?? options.variant ?? 'v1'
  const yawDeg = debug.yawDeg ?? YAW_DEG
  const pitchDeg = debug.pitchDeg ?? PITCH_DEG
  const fovDeg = debug.fovDeg ?? FOV_DEG
  const foldYU = debug.foldYU ?? FOLD_YU[variant]

  const kit = createKit()
  const desk = buildDesk(kit)
  const lamp = buildLamp(kit, desk.slabId)
  const deck = buildDeck(kit)
  const crate = buildCrate(kit, options.paintCover, renderer.capabilities.getMaxAnisotropy())
  const strip = buildSheetStrip(kit, variant, yawDeg, pitchDeg)

  // v1: the machine has just printed the name; the carriage stands at the end of the line
  let printed: THREE.CanvasTexture | null = null
  if (variant === 'v1' && options.printed) {
    printed = new THREE.CanvasTexture(options.printed)
    printed.flipY = false
    printed.anisotropy = renderer.capabilities.getMaxAnisotropy()
    strip.print(printed, options.printed.width / options.printed.height)
    desk.carriage.position.x = strip.lineEndX
  } else {
    desk.carriage.position.x = CARRIAGE_PARK_X
  }

  // what the plate box frames: the desk and what stands on it, as each part's own box (corners in world space)
  const plateCorners: THREE.Vector3[] = []
  kit.scene.updateMatrixWorld(true)
  kit.scene.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || m === strip.mesh) return
    m.geometry.computeBoundingBox()
    const { min, max } = m.geometry.boundingBox!
    for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) plateCorners.push(new THREE.Vector3(x, y, z).applyMatrix4(m.matrixWorld))
  })

  const camera = new THREE.PerspectiveCamera(fovDeg, 1, NEAR, FAR)
  camera.rotation.order = 'YXZ'
  const passes = createPasses(renderer, kit.scene, camera)

  let sheet = { width: 0, left: -1 }
  let size = { w: 0, h: 0, u: 1, dpr: 1 }
  let pose: Pose | null = null
  let fold = { y: 0, left: 0, right: 0 }
  let frame = 0
  let bake = true
  let disposed = false
  let ready = false

  /** Fit the drawing buffer and the camera to the canvas and to the DOM sheet. */
  const layout = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return false
    const u = Math.min(h / FRAME_U, w / 1500)
    // backing store = device pixels exactly, so the screen period is whole device rows
    const dpr = window.devicePixelRatio || 1
    const snap = (px: number) => Math.round(px * dpr) / dpr
    size = { w, h, u, dpr }
    renderer.setPixelRatio(1)
    renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false)

    // J on a whole device row; the sheet exactly as wide as the DOM sheet and where it is
    const width = sheet.width > 0 ? sheet.width : SHEET_U * u
    const left = sheet.left >= 0 ? sheet.left : (w - width) / 2
    fold = { y: snap(foldYU * u), left, right: left + width }
    pose = solvePose({ yawDeg, pitchDeg, fovDeg, join: strip.join, foldYU: fold.y / u, sheetU: width / u })

    // FOV over a 1080u frame whose principal point is (50% x, 540u); a taller canvas only adds rows below.
    // The lens shifts sideways by whatever the DOM sheet's centre is off the canvas centre (sub-pixel as a rule).
    camera.aspect = w / (FRAME_U * u)
    camera.setViewOffset(w, FRAME_U * u, w / 2 - (left + width / 2), 0, w, h)
    camera.position.set(...pose.pos)
    camera.rotation.set((-pitchDeg * Math.PI) / 180, (yawDeg * Math.PI) / 180, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    kit.uD0.value = pose.d - 1000

    strip.uniforms.uP.set(width / SHEET_W, SHEET_W / 2, u, dpr)
    strip.uniforms.uE.set(
      snap(left) - left,
      snap(left + DOM_EDGE_PX) - left,
      left + width - snap(left + width),
      left + width - snap(left + width - DOM_EDGE_PX),
    )
    // Chrome paints the DOM sheet's 28u x 24u hole tile and its 1 px tear line on whole device pixels
    strip.uniforms.uH.set(snap(28 * u) / 2, snap(24 * u), 5 * u, snap(28 * u))
    bake = true
    return true
  }

  const render = () => {
    frame = 0
    if (disposed || !size.w) return
    passes.render(canvas.width, canvas.height, size.dpr, bake)
    bake = false
    if (!ready) {
      ready = true
      options.onEvent({ type: 'ready' })
    }
  }
  const invalidate = () => {
    if (!frame && !disposed) frame = requestAnimationFrame(render)
  }

  const v = new THREE.Vector3()
  const toCss = (x: number, y: number, z: number) => {
    v.set(x, y, z).project(camera)
    return { x: ((v.x + 1) / 2) * size.w, y: ((1 - v.y) / 2) * size.h }
  }

  const anchors = (): Anchors => {
    const objects: Anchors['objects'] = {
      crate: toCss(...crate.anchor),
      deck: toCss(...deck.anchor),
      lamp: toCss(...lamp.anchor),
      sheet: toCss(...strip.anchor),
    }
    crate.sleeves.forEach((g, i) => {
      g.updateMatrixWorld()
      const top = g.localToWorld(v.set(0, SLEEVE.size, 0))
      objects[`sleeve-${i}`] = toCss(top.x, top.y, top.z)
    })
    const plate = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
    for (const c of plateCorners) {
      const p = toCss(c.x, c.y, c.z)
      plate.left = Math.min(plate.left, p.x)
      plate.right = Math.max(plate.right, p.x)
      plate.top = Math.min(plate.top, p.y)
      plate.bottom = Math.max(plate.bottom, p.y)
    }
    return { foldY: fold.y, sheetLeft: fold.left, sheetRight: fold.right, objects, plate }
  }

  /** Solved numbers for the harness and the capture script; u = CSS px / u unless named otherwise. */
  const info = () => {
    const { w, u } = size
    const pu = (p: V3) => {
      const c = toCss(...p)
      return { x: (c.x - w / 2) / u, y: c.y / u } // x from the frame centre
    }
    // on-screen angle from horizontal of an edge, degrees (the 1-12 degree wedge band must stay empty)
    const angle = (a: V3, b: V3) => {
      const [p, q] = [pu(a), pu(b)]
      const deg = Math.abs((Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI)
      return Math.min(deg, 180 - deg)
    }
    const a = anchors()
    const j = strip.join
    return {
      renderer: rendererString,
      variant,
      canvas: size,
      camera: { fovDeg, pitchDeg, yawDeg, position: pose?.pos, joinDepthMm: pose?.d, focalU: pose?.f },
      fold: { yU: fold.y / u, join: j, widthU: (fold.right - fold.left) / u },
      joinEnds: [pu(add(j, pose?.right ?? [1, 0, 0], -SHEET_W / 2)), pu(add(j, pose?.right ?? [1, 0, 0], SHEET_W / 2))],
      plateU: { left: (a.plate!.left - w / 2) / u, right: (a.plate!.right - w / 2) / u, top: a.plate!.top / u, bottom: a.plate!.bottom / u },
      lampTop: pu([535, 1022, -220]),
      nearFoot: pu([-925, 0, 350]),
      farFoot: pu([925, 0, -350]),
      edgeAngles: {
        topFrontNear: angle([-900, 680, 310], [0, 680, 310]),
        topFrontFar: angle([0, 680, 310], [900, 680, 310]),
        topBack: angle([-900, 680, -310], [900, 680, -310]),
        footRailNear: angle([-925, 0, -350], [-925, 0, 350]),
        topEndNear: angle([-900, 680, -310], [-900, 680, 310]),
        topEndFar: angle([900, 680, -310], [900, 680, 310]),
        supplyBoxBottom: angle([-820, 416, 280], [820, 416, 280]),
      },
      anchors: a,
      // CSS px of flat, unshadowed spots, for the capture script's hex check
      probes: {
        top: toCss(-880, 680, 250),
        light: toCss(400, 681, -120),
        jade: toCss(PLATTER.x - 60, PLATTER.top, PLATTER.z),
        sheet: toCss(j[0], j[1] + 20, j[2]),
        topShade: toCss(0, 750, 195),
        ink: toCss(-860, 18, 300),
      },
    }
  }

  layout()
  invalidate()

  return {
    setState() {
      invalidate() // the rest state only; the vinyl sequence adds the crate view and loaded records
    },
    setHover() {},
    feed() {},
    printIn() {},
    resize(widthPx: number, leftPx?: number) {
      const next = { width: widthPx, left: leftPx ?? -1 }
      const same = next.width === sheet.width && next.left === sheet.left
      if (same && canvas.clientWidth === size.w && canvas.clientHeight === size.h && window.devicePixelRatio === size.dpr) return
      sheet = next
      if (layout()) render() // synchronous: resizing the buffer clears it
    },
    anchors,
    info,
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      passes.dispose()
      crate.dispose()
      printed?.dispose()
      kit.scene.traverse((o) => {
        const m = o as THREE.Mesh
        if (!m.isMesh) return
        m.geometry.dispose()
        for (const mat of Array.isArray(m.material) ? m.material : [m.material]) mat.dispose()
      })
      renderer.dispose()
    },
  }
}
