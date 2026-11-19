// Redesign v4 — FEED TABLE scene (direction.md §4, §5; amendment 01 §A2, §A3, §A6-§A8).
// Imperative three.js, WebGL2. `three` is imported only in this folder.
//
// One camera, never moved. The stage owns the tape (it paints `options.printed`
// and calls `reprint()`); the scene owns the objects: fan, lift, record, arm,
// platter, carriage, lamp plate, picking. Frames are printed on invalidation and
// while something moves; the turning platter re-prints only its own box, and the
// shadows are baked only when a caster moved.
import * as THREE from 'three'

import type { Anchors, FeedScene, FeedSceneOptions, FeedState, SceneTarget } from '@/components/feed/contract'

import { FOV_DEG, FRAME_U, PITCH_DEG, SHEET_U, SHEET_W, YAW_DEG, add, solvePose } from './camera'
import type { Pose, V3 } from './camera'
import { buildCrate, REST, SLEEVE, face } from './crate'
import type { SleevePose } from './crate'
import { buildDeck, PLATTER, RECORD } from './deck'
import { buildDesk, CARRIAGE, TOP_Y } from './desk'
import { createKit } from './kit'
import { buildLamp } from './lamp'
import { createTimeline } from './motion'
import { createPasses } from './passes'
import { pickSleeve } from './pick'
import { SS } from './shaders'
import { buildSheetStrip } from './sheet-strip'
import { FAN, LIFT, createVinyl } from './vinyl'

/** Internal knobs (harness and comparisons only); the product uses the defaults. */
export type FeedSceneDebug = { yawDeg?: number; pitchDeg?: number; fovDeg?: number; foldYU?: number }
export type FeedSceneWithInfo = FeedScene & { info(): Record<string, unknown> }

const NEAR = 1500
const FAR = 12000
/** Join J in u from the top of the frame: where the DOM sheet takes over (§A0: 834-840). */
const FOLD_YU = 838
/** The DOM sheet's cut edge is a 1.5 px box; Chrome snaps both of its sides to device pixels. */
const DOM_EDGE_PX = 1.5
/** §A2: a sleeve lifted by the highlight while the fan is down keeps its top this far from the frame's top. */
const LIFT_CLEAR_U = 90
/** §B5: the fanned back sleeve's top corners stay 16 px under the 48 px bail (CSS px from the canvas's top, which is the page's). */
const FAN_CLEAR_PX = 48 + 16
/** The platter alone is re-printed about 12 times a second. */
const SPIN_MS = 1000 / 12
/** §A7: the bead's dip. */
const BEAD = { mm: 12, ms: 120 }

export function createFeedScene(canvas: HTMLCanvasElement, options: FeedSceneOptions, debug: FeedSceneDebug = {}): FeedSceneWithInfo {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true, // the bed shows through around the plate
    antialias: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true, // printed on demand; the frame must persist
  })
  renderer.setClearColor(0x000000, 0)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false

  const gl = renderer.getContext()
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const rendererString: string = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'no debug ext'

  const yawDeg = debug.yawDeg ?? YAW_DEG
  const pitchDeg = debug.pitchDeg ?? PITCH_DEG
  const fovDeg = debug.fovDeg ?? FOV_DEG
  const foldYU = debug.foldYU ?? FOLD_YU
  const reduced = options.reducedMotion

  const kit = createKit()
  const desk = buildDesk(kit)
  const lamp = buildLamp(kit, desk.slabId)
  const deckIds: [number, number] = [kit.peekId(), 0]
  const deck = buildDeck(kit)
  deckIds[1] = kit.peekId() - 1
  const crateIds: [number, number] = [kit.peekId(), 0]
  const crate = buildCrate(kit, renderer.capabilities.getMaxAnisotropy())
  crateIds[1] = kit.peekId() - 1
  const strip = buildSheetStrip(kit, yawDeg, pitchDeg)

  // the tape: the stage's canvas, row for row on the fall and the floor run
  let printed: THREE.CanvasTexture | null = null
  let printedSize = ''
  const upload = () => {
    const source = options.printed
    if (!source || !source.width || !source.height) return
    const key = `${source.width}x${source.height}`
    if (!printed || key !== printedSize) {
      printed?.dispose() // storage is immutable: a resized canvas takes a new texture
      printed = new THREE.CanvasTexture(source)
      printed.flipY = false
      printed.anisotropy = renderer.capabilities.getMaxAnisotropy()
      printedSize = key
      strip.print(printed)
    }
    printed.needsUpdate = true
  }
  upload()

  // what the plate box frames: the desk and what stands on it at rest, as each part's own box (world corners)
  const plateCorners: THREE.Vector3[] = []
  const pickable: THREE.Mesh[] = []
  kit.scene.updateMatrixWorld(true)
  kit.scene.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    if (m.userData.object) pickable.push(m)
    if (m === strip.mesh || (m.userData.id as number) < 0 || !m.parent?.visible) return
    m.geometry.computeBoundingBox()
    const { min, max } = m.geometry.boundingBox!
    for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) plateCorners.push(new THREE.Vector3(x, y, z).applyMatrix4(m.matrixWorld))
  })

  const camera = new THREE.PerspectiveCamera(fovDeg, 1, NEAR, FAR)
  camera.rotation.order = 'YXZ'
  const passes = createPasses(renderer, kit.scene, camera)
  const timeline = createTimeline()

  let sheet = { width: 0, left: -1 }
  let size = { w: 0, h: 0, u: 1, dpr: 1 }
  let pose: Pose | null = null
  let fold = { y: 0, left: 0, right: 0 }
  let frame = 0
  let last = 0
  let spun = 0
  let dirty = true
  let bake = true
  let disposed = false
  let ready = false
  let visible = true
  let lampOn = true
  let hover: { target: SceneTarget; index?: number } = { target: null }
  let pointer: { target: SceneTarget; index?: number } = { target: null }
  let state: FeedState = { view: 'desk', record: null }
  let platterRect: { x: number; y: number; w: number; h: number } | null = null

  const v = new THREE.Vector3()
  const toCss = (x: number, y: number, z: number) => {
    v.set(x, y, z).project(camera)
    return { x: ((v.x + 1) / 2) * size.w, y: ((1 - v.y) / 2) * size.h }
  }
  /** CSS-px box of a world box's eight corners. */
  const boxCss = (min: V3, max: V3) => {
    const b = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
    for (const x of [min[0], max[0]]) for (const y of [min[1], max[1]]) for (const z of [min[2], max[2]]) {
      const p = toCss(x, y, z)
      b.left = Math.min(b.left, p.x)
      b.right = Math.max(b.right, p.x)
      b.top = Math.min(b.top, p.y)
      b.bottom = Math.max(b.bottom, p.y)
    }
    return b
  }

  /** A sleeve's top face in `pose`, CSS px: front edge left and right, back edge left and right. */
  const sleeveTop = (k: number, pose: SleevePose) => {
    const f = face(crate.sleeves[k].base, pose)
    const half = SLEEVE.size / 2
    return [0, -SLEEVE.thick].flatMap((back) =>
      [-half, half].map((x) => {
        const p = add(add(f.o, f.up, SLEEVE.size), f.normal, back)
        return toCss(p[0] + x, p[1], p[2])
      }),
    )
  }

  const schedule = () => {
    if (!frame && !disposed) frame = requestAnimationFrame(tick)
  }
  /** Print a whole frame on the next tick; `cast` when something that throws a shadow moved. */
  const invalidate = (cast = false) => {
    dirty = true
    bake ||= cast
    schedule()
  }

  const vinyl = createVinyl({
    crate,
    deck,
    timeline,
    reduced,
    now: () => performance.now(),
    onBusy: (busy) => options.onEvent({ type: 'busy', busy }),
    invalidate,
  })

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

    // §B5: the fan's rise is the most, 30 mm down to 16, that keeps the back sleeve's top corners 16 px under the
    // bail at its seat (drawn out by the highlight its far corner stands about 2 px higher). §A2: the highlight's
    // lift while the fan is down, 150 mm down to 110, keeps a sleeve's top 90u from the frame's top.
    const clear = (k: number, pose: SleevePose, y: number) => sleeveTop(k, pose).every((p) => p.y >= y)
    const back = SLEEVE.count - 1
    let rise = FAN.rise
    while (rise > FAN.floor && !clear(back, { lift: rise * back, x: FAN.slide * back }, FAN_CLEAR_PX)) rise = Math.max(FAN.floor, rise - 0.5)
    vinyl.setFit(
      rise,
      crate.sleeves.map((_, k) => {
        let mm = LIFT.max
        while (mm > LIFT.min && !clear(k, { lift: mm, x: 0 }, LIFT_CLEAR_U * u)) mm -= 2
        return mm
      }),
    )
    // the covers are painted at the size the front sleeve is drawn at in the supersampled buffer
    const [l, r] = sleeveTop(0, REST)
    crate.repaint(Math.hypot(r.x - l.x, r.y - l.y) * dpr * SS)
    // the platter's own box, device px from the bottom-left: all that is re-printed while only it turns
    const b = boxCss([PLATTER.x - PLATTER.r, PLATTER.top - PLATTER.h, PLATTER.z - PLATTER.r], [PLATTER.x + PLATTER.r, PLATTER.top + 6, PLATTER.z + PLATTER.r])
    const x0 = Math.max(0, Math.floor((b.left - 4) * dpr))
    const y0 = Math.max(0, Math.floor((b.top - 4) * dpr))
    const x1 = Math.min(canvas.width, Math.ceil((b.right + 4) * dpr))
    const y1 = Math.min(canvas.height, Math.ceil((b.bottom + 4) * dpr))
    platterRect = x1 > x0 && y1 > y0 ? { x: x0, y: canvas.height - y1, w: x1 - x0, h: y1 - y0 } : null
    dirty = bake = true
    return true
  }

  const print = () => {
    passes.render(canvas.width, canvas.height, size.dpr, bake)
    dirty = bake = false
    if (ready) return
    ready = true
    options.onEvent({ type: 'ready' })
  }

  function tick(now: number) {
    frame = 0
    if (disposed || !size.w) return
    const dt = last ? Math.min(now - last, 250) : 0
    last = now
    const { moved, cast } = timeline.tick(now)
    if (moved) {
      dirty = true
      bake ||= cast
    }
    spun += dt
    const turned = (dirty || spun >= SPIN_MS) && vinyl.spin(spun)
    if (turned) spun = 0
    if (dirty) print()
    else if (turned && platterRect) passes.render(canvas.width, canvas.height, size.dpr, false, platterRect)
    if (timeline.active() || (!reduced && visible)) schedule()
    else last = 0
  }

  // -- hover and pick ---------------------------------------------------------
  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  /** What is under a client point. Hover and pick both ask this, on the same state. */
  const under = (clientX: number, clientY: number): { target: SceneTarget; index?: number } => {
    const r = canvas.getBoundingClientRect()
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2)
    raycaster.setFromCamera(ndc, camera)
    const hits = raycaster.intersectObjects(pickable, false).filter((h) => h.object.parent?.visible)
    const named = (h?: THREE.Intersection) => h?.object.userData.object as string | undefined
    if (!vinyl.fan) {
      // the fan is down: the crate and its sleeves are one target
      const name = named(hits[0])
      return { target: name ? (name.startsWith('sleeve-') ? 'crate' : (name as SceneTarget)) : null }
    }
    // the fan is up: sleeves answer one by one, by their seats (pick.ts), unless something else stands in front
    const other = hits.find((h) => !named(h)!.startsWith('sleeve-'))
    const { origin, direction } = raycaster.ray
    const seats = crate.sleeves.map((s, k) => face(s.base, vinyl.seat(k)))
    const lit = vinyl.highlight
    const out = lit === null ? null : { index: lit, face: face(crate.sleeves[lit].base, vinyl.target(lit)) }
    const sleeve = pickSleeve(origin.toArray(), direction.toArray(), seats, out, SLEEVE.size)
    if (sleeve && !(other && other.distance < sleeve.distance - 1)) return { target: 'sleeve', index: sleeve.index }
    return { target: (named(other) as SceneTarget) ?? null }
  }
  const none: [number, number] = [-1, -1]
  /** The hovered object's outline prints jade (the lamp's chain and bead instead, §A7); the sheet's edge is the DOM's and stays ink. */
  const applyHover = () => {
    const { target, index } = hover
    lamp.setHot(target === 'lamp')
    const sleeve = target === 'sleeve' && index !== undefined ? crate.sleeves[index] : undefined
    const lit = vinyl.highlight === null ? undefined : crate.sleeves[vinyl.highlight]
    passes.setHot(target === 'crate' ? crateIds : target === 'deck' ? deckIds : sleeve ? [sleeve.id, sleeve.id] : none, lit ? [lit.id, lit.id] : none)
    invalidate()
  }
  /** where the pointer last was over the canvas (client px), or null */
  let at: { x: number; y: number } | null = null
  /** Report what the pointer is on, if that changed. Also run when the fan turns: the same point then means a sleeve, or the crate. */
  const point = () => {
    const next = at ? under(at.x, at.y) : { target: null }
    if (next.target === pointer.target && next.index === pointer.index) return next
    pointer = next
    hover = next
    canvas.style.cursor = next.target ? 'pointer' : ''
    applyHover()
    options.onEvent({ type: 'hover', ...next })
    return next
  }
  const onMove = (e: PointerEvent) => {
    at = e.type === 'pointerleave' ? null : { x: e.clientX, y: e.clientY }
    point()
  }
  const onClick = (e: MouseEvent) => {
    // A click's coordinates are whole px and a pointermove's are not: on a band's edge the same pointer named two
    // sleeves (hover 01 at y 191.6, pick 02 at y 191). The pick is asked at the pointer's own last position when
    // the click is that pointer; a touch has no hover and is asked where it landed. Either way the click reports
    // its hover first, on the state as it is now, so the pick is always what the hover says.
    if (!at || Math.abs(at.x - e.clientX) > 1 || Math.abs(at.y - e.clientY) > 1) at = { x: e.clientX, y: e.clientY }
    const picked = point()
    if (picked.target) options.onEvent({ type: 'pick', ...picked })
  }
  // The context is back (three.js has rebuilt its GL state on this same event, registered before this one):
  // nothing of the old frame exists, so print a whole one, tape and shadows included.
  const onRestored = () => {
    upload()
    invalidate(true)
  }
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerleave', onMove)
  canvas.addEventListener('click', onClick)
  canvas.addEventListener('webglcontextrestored', onRestored)

  // out of view: nothing is printed and the platter's clock stops (§A4)
  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) schedule()
  })
  watcher.observe(canvas)

  /** A point on one of the sheet's cut edges (side -1 left, 1 right) at strip section `i`. */
  const edge = (i: number, side: number): V3 => {
    const { c, r } = strip.secs[i]
    return [c[0] + (r[0] * side * SHEET_W) / 2, c[1], c[2] + (r[2] * side * SHEET_W) / 2]
  }

  const anchors = (): Anchors => {
    const mid = (b: { min: V3; max: V3 }) => toCss((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2)
    const objects: Anchors['objects'] = {
      crate: toCss(...crate.anchor),
      deck: toCss(...deck.anchor),
      lamp: mid(lamp.box),
      sheet: toCss(...strip.anchor),
      // the middle of the carriage's top face (its head stands 46 high on the bridge), where it is now
      carriage: toCss(desk.carriage.position.x, desk.carriage.position.y + 46, desk.carriage.position.z),
    }
    // each object's projected box as two more points (top-left, bottom-right), for the stage's DOM targets
    for (const [name, b] of [['lamp', lamp.box], ['crate', crate.box], ['deck', deck.box]] as const) {
      const css = boxCss(b.min, b.max)
      objects[`${name}Min`] = { x: css.left, y: css.top }
      objects[`${name}Max`] = { x: css.right, y: css.bottom }
    }
    // Sleeves, where they are going (never half way through a move). `sleeveTop-k`: the middle of its top edge,
    // drawn out if it is the highlighted one. `sleeve-k`: the middle of its spine label's row at its seat, which
    // is inside its hit region whatever is highlighted.
    crate.sleeves.forEach((s, i) => {
      const [tl, tr] = sleeveTop(i, vinyl.target(i))
      objects[`sleeveTop-${i}`] = { x: (tl.x + tr.x) / 2, y: (tl.y + tr.y) / 2 }
      const f = face(s.base, vinyl.seat(i))
      objects[`sleeve-${i}`] = toCss(...add(f.o, f.up, SLEEVE.size * 0.95))
    })
    const plate = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
    for (const c of plateCorners) {
      const p = toCss(c.x, c.y, c.z)
      plate.left = Math.min(plate.left, p.x)
      plate.right = Math.max(plate.right, p.x)
      plate.top = Math.min(plate.top, p.y)
      plate.bottom = Math.max(plate.bottom, p.y)
    }
    // the head panel on the straight fall: both cut edges at the bridge lip (tape row 0) and the landing perforation (row H)
    const { lip, floor } = strip.marks
    const head = { tl: toCss(...edge(lip, -1)), tr: toCss(...edge(lip, 1)), bl: toCss(...edge(floor, -1)), br: toCss(...edge(floor, 1)) }
    return { foldY: fold.y, sheetLeft: fold.left, sheetRight: fold.right, objects, plate, rows: { ...strip.rows }, head }
  }

  /** Solved numbers for the harness and the capture script; u = CSS px / u unless named otherwise. */
  const info = () => {
    const { w, u } = size
    const pu = (p: V3) => {
      const c = toCss(...p)
      return { x: (c.x - w / 2) / u, y: c.y / u } // x from the frame centre
    }
    const dist = (a: V3, b: V3) => Math.hypot(pu(a).x - pu(b).x, pu(a).y - pu(b).y)
    // on-screen angle from horizontal of an edge, degrees
    const angle = (a: V3, b: V3) => {
      const [p, q] = [pu(a), pu(b)]
      const deg = Math.abs((Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI)
      return Math.min(deg, 180 - deg)
    }
    const a = anchors()
    const { secs, marks } = strip
    // the name's baseline: across the fall, 60% of the way down the head panel
    const across = (side: number): V3 => {
      const [a, b] = [edge(marks.lip, side), edge(marks.floor - 1, side)]
      return [a[0], a[1] + (b[1] - a[1]) * 0.6, a[2]]
    }
    return {
      renderer: rendererString,
      canvas: size,
      camera: { fovDeg, pitchDeg, yawDeg, position: pose?.pos, joinDepthMm: pose?.d, focalU: pose?.f },
      rows: a.rows,
      sheetWidthMm: SHEET_W,
      deskTopY: TOP_Y,
      fold: { yU: fold.y / u, widthU: (fold.right - fold.left) / u },
      deskTopFrontEdgeU: dist([-900, TOP_Y, 310], [900, TOP_Y, 310]),
      deskTopFrontEdgeDeg: angle([-900, TOP_Y, 310], [900, TOP_Y, 310]),
      nameBaselineDeg: angle(across(-1), across(1)),
      perforationDeg: angle(edge(marks.floor, -1), edge(marks.floor, 1)),
      plateU: { left: (a.plate!.left - w / 2) / u, right: (a.plate!.right - w / 2) / u, top: a.plate!.top / u, bottom: a.plate!.bottom / u },
      sheetU: {
        lip: [pu(edge(marks.lip, -1)), pu(edge(marks.lip, 1))],
        perforation: [pu(edge(marks.floor, -1)), pu(edge(marks.floor, 1))],
        roll: [pu(edge(marks.roll, -1)), pu(edge(marks.roll, 1))],
        // each cut edge from the landing perforation to J, for the single-arc check
        near: secs.slice(marks.floor, marks.join + 1).map((_, i) => pu(edge(marks.floor + i, -1))),
        far: secs.slice(marks.floor, marks.join + 1).map((_, i) => pu(edge(marks.floor + i, 1))),
      },
      // Each sleeve as it stands, in CSS px, for the capture script's M3 (§B10): its top face (front edge `left`,
      // `right`; back edge `backLeft`, `backRight`), its cover's bottom right corner, and the spine label's cap
      // line and baseline at the label's left end (0.022 and 0.022 + 0.06 x 0.698 of the cover under the top edge).
      fan: { riseMm: vinyl.rise, slideMm: FAN.slide, drawMm: FAN.draw, liftCapsMm: [...vinyl.caps] },
      sleeves: crate.sleeves.map((s, k) => {
        const [left, right, backLeft, backRight] = sleeveTop(k, s.pose)
        const f = face(s.base, s.pose)
        const on = (x: number, down: number) => toCss(...add(add(f.o, f.up, SLEEVE.size * (1 - down)), [1, 0, 0], SLEEVE.size * (x - 0.5)))
        return { ...s.pose, left, right, backLeft, backRight, bottomRight: on(1, 1), capTop: on(0.035, 0.022), capBase: on(0.035, 0.022 + 0.06 * 0.698) }
      }),
      // a record in the air or on the platter: its rim's box, CSS px
      records: deck.records.filter((r) => r.group.visible).map((r) => {
        r.group.updateMatrixWorld()
        const b = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
        for (let i = 0; i < 24; i++) {
          const p = r.group.localToWorld(v.set(RECORD.r * Math.cos((i * Math.PI) / 12), 0, RECORD.r * Math.sin((i * Math.PI) / 12)))
          const c = toCss(p.x, p.y, p.z)
          b.left = Math.min(b.left, c.x)
          b.right = Math.max(b.right, c.x)
          b.top = Math.min(b.top, c.y)
          b.bottom = Math.max(b.bottom, c.y)
        }
        return b
      }),
      state: { ...state, fan: vinyl.fan, highlight: vinyl.highlight, lamp: lampOn, busy: timeline.active('move'), carriageX: desk.carriage.position.x },
      anchors: a,
      // CSS px of flat, unshadowed spots, for the capture script's hex check
      probes: {
        top: toCss(-880, TOP_Y, 150),
        light: toCss(430, TOP_Y + 1, -150),
        jade: toCss(PLATTER.x - 120, PLATTER.top, PLATTER.z + 30),
        sheet: toCss(strip.join[0], strip.join[1] + 12, strip.join[2]),
        ink: toCss(-860, 18, 300),
      },
    }
  }

  /** Amendment 02 §B9: a place on the bridge (0 parked right, 1 the left end) and nothing else; the stage's stepper owns the timing. */
  const carriageAt = (t: number) => {
    const x = CARRIAGE.right + (CARRIAGE.left - CARRIAGE.right) * Math.min(1, Math.max(0, t))
    if (x === desk.carriage.position.x) return
    desk.carriage.position.x = x
    invalidate(true)
  }

  layout()
  schedule()

  return {
    setState(next, opts) {
      state = next
      vinyl.setRecord(next.record, !!opts?.instant || !ready)
    },
    setHover(target, index) {
      hover = { target, index }
      applyHover()
    },
    setFan(on) {
      vinyl.setFan(on, !ready)
      point()
    },
    setHighlight(index) {
      vinyl.setHighlight(index)
      applyHover()
    },
    setLamp(on) {
      if (on === lampOn) return
      lampOn = on
      let flipped = false
      const flip = () => {
        if (flipped) return
        flipped = true
        passes.setLamp(on)
        lamp.setLit(on)
        invalidate()
      }
      if (reduced || !ready) return flip()
      // the bead dips 12 mm and comes back; the plate changes at the bottom of the pull
      const run = (k: number) => {
        lamp.chain.position.y = lamp.chainY - (k < 1 ? BEAD.mm * Math.sin(Math.PI * k) : 0)
        if (k >= 0.5) flip()
      }
      timeline.add(performance.now(), [{ at: 0, dur: BEAD.ms, key: 'bead', group: 'fx', run }])
      schedule()
    },
    reprint() {
      upload()
      invalidate()
    },
    carriage(step) {
      // Alternating crossings from the park at the right end, about one per four steps, in two legs that each
      // end parked: the head's H steps (the entry's name: four crossings, §A5) and the rest of a feed
      // (D - H steps, D = H + F + 11: four more). So the last step of either run is the park, and
      // `carriage(0)` after it moves nothing. Each crossing turns on a whole step.
      const { H, F } = strip.rows
      const s = Math.max(0, Math.floor(step))
      const [from, n] = s <= H ? [0, H] : [H, F + 11]
      let k = 0
      for (let j = 0; j < 4; j++) {
        const [a, b] = [Math.round((j * n) / 4), Math.round(((j + 1) * n) / 4)]
        if (s - from <= a || s - from > b) continue
        const along = (s - from - a) / (b - a)
        k = j % 2 ? 1 - along : along
      }
      carriageAt(k)
    },
    carriageAt,
    resize(widthPx, leftPx) {
      const next = { width: widthPx, left: leftPx ?? -1 }
      const same = next.width === sheet.width && next.left === sheet.left
      if (same && canvas.clientWidth === size.w && canvas.clientHeight === size.h && window.devicePixelRatio === size.dpr) return
      sheet = next
      if (layout()) print() // synchronous: resizing the buffer clears it
    },
    anchors,
    info,
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      watcher.disconnect()
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onMove)
      canvas.removeEventListener('click', onClick)
      canvas.removeEventListener('webglcontextrestored', onRestored)
      canvas.style.cursor = ''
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
