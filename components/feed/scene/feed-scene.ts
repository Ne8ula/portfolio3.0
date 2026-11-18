// Redesign v4 — FEED TABLE scene (direction.md §2, §4, §5, §14). Imperative
// three.js, WebGL2. Engineer A owns this folder; `three` is imported only here.
//
// A1: the rest state on camera A. setHover / feed / printIn and the crate view
// are stubs until A2 / A3. Renders on demand: one frame per invalidation.
import * as THREE from 'three'

import type { Anchors, FeedScene, FeedSceneOptions } from '@/components/feed/contract'

import { EDGE, FOLD_YU, FOV_DEG, FRAME_U, PITCH_DEG, SHEET_FLOOR_Y, SHEET_U, solveCameraA } from './camera'
import { buildCrate, SLEEVE } from './crate'
import { buildDeck, PLATTER } from './deck'
import { buildDesk } from './desk'
import { createKit } from './kit'
import { buildLamp } from './lamp'
import { createPasses } from './passes'
import { buildSheetStrip } from './sheet-strip'

/** Internal knobs (harness and comparisons only); the product uses the defaults. */
export type FeedSceneDebug = { yawDeg?: number; pitchDeg?: number; shiftX?: number; stripTaper?: boolean }
export type FeedSceneWithInfo = FeedScene & { info(): Record<string, unknown> }

const NEAR = 2500
const FAR = 12000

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

  const kit = createKit()
  const desk = buildDesk(kit)
  const lamp = buildLamp(kit, desk.slabId)
  const deck = buildDeck(kit)
  const crate = buildCrate(kit)
  const strip = buildSheetStrip(kit)

  const camera = new THREE.PerspectiveCamera(FOV_DEG, 1, NEAR, FAR)
  camera.rotation.order = 'YXZ'
  const passes = createPasses(renderer, kit.scene, camera)

  const pitchDeg = debug.pitchDeg ?? PITCH_DEG
  const yaw = ((debug.yawDeg ?? 0) * Math.PI) / 180
  const camA = solveCameraA(pitchDeg)
  let sheetWidthPx = 0
  let size = { w: 0, h: 0, u: 1, dpr: 1 }
  let solved = { widthAtFold: 0, widthAtDesk: 0 }
  let frame = 0
  let disposed = false
  let ready = false

  /** Fit the drawing buffer, camera A and the sheet strip to the canvas. */
  const layout = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return false
    const u = Math.min(h / FRAME_U, w / 1500)
    // backing store = device pixels exactly, so the screen period is whole device rows
    const dpr = window.devicePixelRatio || 1
    size = { w, h, u, dpr }
    renderer.setPixelRatio(1)
    renderer.setSize(Math.round(w * dpr), Math.round(h * dpr), false)

    // FOV 22 over a 1080u frame whose principal point is (50% x, 540u); a taller canvas only adds rows below
    camera.aspect = w / (FRAME_U * u)
    // shiftX (internal, 0 in the product): the camera steps sideways at yaw 0 and the lens shifts back,
    // so the front edge and fold J stay where §2 puts them while one end of the desk comes into view
    const shiftX = debug.shiftX ?? 0
    camera.setViewOffset(w, FRAME_U * u, (-shiftX * camA.f * u) / camA.d, 0, w, h)
    // the pose is solved at yaw 0; yaw (internal, 0 in the product) orbits it about the desk's centre
    camera.position.set(camA.pos.x + shiftX, camA.pos.y, camA.pos.z).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw)
    camera.rotation.set((-pitchDeg * Math.PI) / 180, yaw, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    kit.uD0.value = camA.d - 500

    solved = strip.update(camA, sheetWidthPx > 0 ? sheetWidthPx / u : SHEET_U, debug.stripTaper ?? true)
    return true
  }

  const render = () => {
    frame = 0
    if (disposed || !size.w) return
    passes.render(canvas.width, canvas.height, size.dpr, (size.u * camA.f) / camA.d)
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
    const half = solved.widthAtFold / 2
    const objects: Anchors['objects'] = {
      crate: toCss(...crate.anchor),
      deck: toCss(...deck.anchor),
      lamp: toCss(...lamp.anchor),
      sheet: toCss(0, 380, 360),
    }
    crate.sleeves.forEach((g, i) => {
      g.updateMatrixWorld()
      const top = g.localToWorld(v.set(0, SLEEVE.size, 0))
      objects[`sleeve-${i}`] = toCss(top.x, top.y, top.z)
    })
    return {
      foldY: toCss(0, SHEET_FLOOR_Y, camA.foldZ).y,
      sheetLeft: toCss(-half, SHEET_FLOOR_Y, camA.foldZ).x,
      sheetRight: toCss(half, SHEET_FLOOR_Y, camA.foldZ).x,
      objects,
    }
  }

  /** Solved numbers and the spec's *check* values, in u (CSS px / u) unless named otherwise. */
  const info = () => {
    const { w, u } = size
    const pu = (x: number, y: number, z: number) => {
      const p = toCss(x, y, z)
      return { x: (p.x - w / 2) / u + 960, y: p.y / u } // x as §2 writes it: V16 px, centre 960
    }
    const el = pu(-EDGE.halfX, EDGE.y, EDGE.z)
    const er = pu(EDGE.halfX, EDGE.y, EDGE.z)
    const a = anchors()
    const pl = pu(PLATTER.x - PLATTER.r, PLATTER.top, PLATTER.z)
    const pr = pu(PLATTER.x + PLATTER.r, PLATTER.top, PLATTER.z)
    const pb = pu(PLATTER.x, PLATTER.top, PLATTER.z - PLATTER.r)
    const pf = pu(PLATTER.x, PLATTER.top, PLATTER.z + PLATTER.r)
    return {
      renderer: rendererString,
      canvas: size,
      camera: { fovDeg: FOV_DEG, pitchDeg, yawDeg: debug.yawDeg ?? 0, position: camA.pos, edgeDepthMm: camA.d, edgeAboveAxisMm: camA.yv, focalU: camA.f },
      frontEdge: { spanU: er.x - el.x, yU: el.y, centreXU: (el.x + er.x) / 2 },
      fold: { yU: a.foldY / u, z: camA.foldZ, targetYU: FOLD_YU },
      sheet: { widthAtFoldMm: solved.widthAtFold, widthAtDeskMm: solved.widthAtDesk, widthAtFoldU: (a.sheetRight - a.sheetLeft) / u },
      feetLineYU: pu(925, 0, 350).y,
      plateTopYU: Math.min(pu(535, 1022, -220).y, a.objects['sleeve-5'].y / u),
      plateXU: [pu(-925, 0, 350).x, pu(925, 0, 350).x],
      platterU: { w: pr.x - pl.x, h: pf.y - pb.y },
      anchors: a,
      // CSS px of flat, unshadowed spots at yaw 0, for the capture script's hex check
      probes: {
        top: toCss(860, 680, -100),
        light: toCss(400, 681, -120),
        jade: toCss(PLATTER.x - 60, PLATTER.top, PLATTER.z),
        jadeShade: toCss(450, 981, -162),
        sheet: toCss(0, SHEET_FLOOR_Y, camA.foldZ - 60),
        topShade: toCss(0, 750, 195),
        ink: toCss(0, 715, 290),
      },
    }
  }

  layout()
  invalidate()

  return {
    setState() {
      invalidate() // A1 has the rest state only; A2 adds the crate view and loaded records
    },
    setHover() {},
    feed() {},
    printIn() {},
    resize(px: number) {
      sheetWidthPx = px
      if (layout()) render() // synchronous: resizing the buffer clears it
    },
    anchors,
    info,
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      passes.dispose()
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
