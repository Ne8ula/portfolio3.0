// Redesign v4, direction 02 (direction-02.md §1 tea set, §2): the tea tray on the slab's front right corner.
// Ink teapot (lathe body r100 x 128, lid, knob, spout, bail handle) and a paper cup (r48 x 58) of jade tea on
// an ink tray, with one steam stroke, over the cup behind the spout's mouth (amendment 06 §1: two at most; a second, from
// the spout's tip, rose across the label of the single that lies behind the tray, amendment 06 §2): a flat ribbon that faces the MAIN lens, on a smooth S, tapering to
// nothing, its top third dry-broken; stepped through eight baked phases.
import * as THREE from 'three'

import { FAM_LIT, rgb } from './inks'
import type { Kit, V3 } from './kit'
import { TOP_Y } from './path'
import { NOISE, STEAM_BODY } from './shaders'

// D03a E1: the tray occupies .30 of the 750 mm slab; the set shrinks with it.
// Direction 04 §3: the table's right end, 0.06 T clear of the gourd; the set stands 1.55 to the player's 1 (the spec
// scales the player and the sleeves down by the same ratio and leaves the tea set: on the frame the two are one picture,
// and the player's own mm, which the flight, the bands and the track shots are written in, stand).
export const TRAY = { x: [650, 925] as [number, number], z: [30, 250] as [number, number], h: 10 }
const POT = { x: 822, z: 118 }
const CUP = { x: 700, z: 202 }
const S = 1.55
/**
 * Amendment 06 §1: one stroke. `wide`: 9u at its widest in MAIN (1.02 px a mm at the tray). The S: `sway`
 * mm to each side over `turns` of a wave, in 48 segments (12 showed their corners); its least radius on the frame is
 * measured by the capture script (24u asked).
 */
// (amendment 09 §2, the steam re-ruled: "never a cream slash": a wisp 2.5 mm wide (8 before), its tone what lies behind it carried 35% toward rain)
const STEAM = { ribbons: [1, 1], segs: 48, tall: 132, wide: 2.5, sway: 12, turns: 0.9, phases: 8 }
const RAD = Math.PI / 180

/** `yawDeg`: the yaw of the lens the steam ribbons face. */
export function buildTea(kit: Kit, yawDeg: number) {
  const { span, mesh } = kit
  const { INK, SHEET, TOP_SHADE, TOP_FLAT, ROW, JADE_DEEP } = kit.ink
  const y0 = TOP_Y + TRAY.h
  const lathe = (pts: number[][]) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r * S, y * S)), 48)
  const both = { side: THREE.DoubleSide }

  const trayId = kit.peekId()
  // round 5: the tray's top is `top`, a step off the kettle's wash, so the kettle's foot does not run into it
  kit.brush.tag = { name: 'tray', group: 2 }
  kit.brush.warp = 1
  kit.brush.stroke = 239 // amendment 08 §1
  kit.brush.plain = 'py' // amendment 10: a tray 12 mm high holds no taper: its top is one plain stroke, no lift
  kit.brush.lift = 0
  span(TRAY.x, [TOP_Y, y0], TRAY.z, { py: kit.look?.theme === 'dark' ? TOP_SHADE : TOP_FLAT, rest: INK }) // amendment 08 §2: by night `topShade` on the slab's `top`
  kit.brush.stroke = 0
  kit.brush.plain = ''
  kit.brush.lift = 0.6
  kit.wash.value = 1 // amendment 04 §4: kettle, cup and steam are washed; the tray is the slab's

  // teapot: body, lid, knob, spout at 40 degrees toward the cup (-X), bail over the lid
  const potId = kit.peekId()
  // Round 5: the body is one wash, a step off the wall behind it, so its tide line (one step darker than the darker of
  // the two) shows where they meet; no band rounds it. The lid is told from it by a hard step. By night `row` under a
  // `top` lid (anything darker is lost on the night wall: a flat mass); by day `topShade` under a `row` lid.
  const dark = kit.look?.theme === 'dark'
  // amendment 08 §2: by night the kettle stands toward the lantern: `top` (on the `topShade` wall) under a `row` lid
  const BODY = dark ? TOP_FLAT : TOP_SHADE
  const LID = kit.d04 ? BODY : ROW // direction 04 §1: no second tone
  kit.brush.tag = { name: 'kettle', group: 2, pale: dark }
  kit.brush.warp = 2
  kit.brush.round = 1 // amendment 07 §1(c): body, lid and spout take the one shade stroke
  // amendment 09 §2: the kettle is one group about the foot of its own axis: it lifts, turns its spout over the cup and tips to pour (`pour`, below)
  const pot = new THREE.Group()
  pot.position.set(POT.x, y0, POT.z)
  pot.rotation.order = 'YXZ'
  kit.scene.add(pot)
  mesh(lathe([[40, 0], [56, 10], [62.5, 30], [60, 50], [50, 68], [34, 80]]), BODY, [0, 0, 0], { ...both, parent: pot })
  mesh(lathe([[34, 0], [33, 6], [24, 11], [7, 12]]), LID, [0, 80 * S, 0], { ...both, parent: pot })
  kit.brush.tag = { name: 'kettle', group: 2 }
  kit.brush.warp = 1
  kit.brush.round = 0
  mesh(new THREE.SphereGeometry(8 * S, 32, 16), INK, [0, 98 * S, 0], { parent: pot })
  const lean = 50 * RAD // from upright toward -X: the spout rises 40 degrees
  const tip: V3 = [POT.x - (50 + 60 * Math.sin(lean)) * S, y0 + (34 + 60 * Math.cos(lean)) * S, POT.z]
  // round 6: the spout is of the body's part (one wash): at its root the line between the two was a dash of 2 to 5 px
  kit.brush.tag = { name: 'kettle', group: 2, pale: dark }
  kit.brush.warp = 2
  kit.brush.round = 1
  const spout = mesh(new THREE.CylinderGeometry(6 * S, 9 * S, 60 * S, 32), BODY, [-(50 + 30 * Math.sin(lean)) * S, (34 + 30 * Math.cos(lean)) * S, 0], { id: potId, parent: pot })
  spout.rotation.z = lean
  // round 6: the bail is whole (amendment 06 §1 changes amendment 04 §4.3: MAIN has two dry breaks at most, both on the floor)
  kit.brush.tag = { name: 'kettle', group: 2, thick: 14 * S }
  kit.brush.warp = 1
  kit.brush.round = 0
  // direction 04 amendment 01 §5: the handle is a brushed stroke (feed-scene.ts boneList), one arc from lug to lug, landing at the lug nearer the lens
  const bail = kit.d04 ? Array.from({ length: 13 }, (_, i): V3 => [POT.x - 36 * S * Math.cos((i * Math.PI) / 12), y0 + 78 * S + 36 * S * Math.sin((i * Math.PI) / 12), POT.z]) : null
  const bailHome = bail?.map((p): V3 => [p[0], p[1], p[2]])
  if (!bail) mesh(new THREE.TorusGeometry(36 * S, 7 * S, 16, 48, Math.PI), INK, [0, 78 * S, 0], { parent: pot })

  const cupId = kit.peekId()
  // amendment 03 §4: glazed celadon, the tea view's cup's own glaze (tea-view.ts): by night between `glass` and `rain`, by day `top`
  const pal = kit.look?.pal
  const CELADON = pal && kit.d04 ? { ...SHEET, col: dark ? (rgb(pal.glass).map((v, i) => v + (rgb(pal.rain)[i] - v) * 0.62) as unknown as typeof SHEET.col) : rgb(pal.top) } : SHEET
  // teacup, paper; tea, jade
  kit.brush.tag = { name: 'cup', group: 2, pale: true }
  kit.brush.round = 1
  const cupParts = [
    mesh(lathe([[18, 0], [19, 3], [26, 22], [30, 36.25]]), CELADON, [CUP.x, y0, CUP.z], both),
    // amendment 09 §2 (the owner: "The cup should be empty now"): at rest the cup's floor in the glaze, under the lip's shadow; no tea
    mesh(new THREE.CircleGeometry(19 * S, 48).rotateX(-Math.PI / 2), pal && kit.d04 ? { ...CELADON, col: CELADON.col.map((v) => v * (dark ? 0.55 : 0.86)) as unknown as typeof SHEET.col } : TOP_SHADE, [CUP.x, y0 + 2 * S, CUP.z], { cast: false }),
  ]
  // the tea poured into it as the about view opens (`pour`): it rises from the floor to 0.85 of the cup's depth; not drawn at rest
  const teaDisc = mesh(new THREE.CircleGeometry(26 * S, 48).rotateX(-Math.PI / 2), JADE_DEEP, [CUP.x, y0 + 27 * S, CUP.z], { cast: false })
  teaDisc.visible = false
  teaDisc.scale.setScalar(1e-4)
  // and the stream from the spout: a ribbon 3 mm wide, jade carried 40% toward rain, a lit face (flat, no shadow)
  const stream = mesh(new THREE.BoxGeometry(3, 1, 3), { fam: FAM_LIT, weight: 0, col: pal ? (rgb(pal.jade).map((v, i) => v + (rgb(pal.rain)[i] - v) * 0.4) as unknown as typeof SHEET.col) : JADE_DEEP.col }, [CUP.x, y0, CUP.z], { cast: false })
  stream.visible = false
  stream.scale.setScalar(1e-4)
  const tipAt = new THREE.Vector3()

  kit.brush.tag = null
  kit.brush.warp = kit.brush.round = 0
  // amendment 07 §2: where the cup stood while it is at the lens: one ring of tea on the tray, jade, faint (a mark: flat, no line; shown by the scene)
  const ring = mesh(new THREE.RingGeometry(18 * S, 19.1 * S, 64).rotateX(-Math.PI / 2), { ...JADE_DEEP, col: pal ? (rgb(dark ? pal.topShade : pal.top).map((v, i) => v + (rgb(pal.jade)[i] - v) * 0.3) as unknown as typeof SHEET.col) : JADE_DEEP.col }, [CUP.x, y0 + 0.4, CUP.z], { cast: false, id: -kit.newId() })
  ring.visible = false
  const steamId = kit.peekId()
  // steam: `sheet` in both themes (amendment 04 §4.4); no outline (negative id), no shadow (layer 2)
  const right: V3 = [Math.cos(yawDeg * RAD), 0, -Math.sin(yawDeg * RAD)]
  const ink = pal && kit.d04 ? { ...SHEET, col: rgb(dark ? pal.topShade : pal.top).map((v, i) => v + (rgb(pal.rain)[i] - v) * 0.35) as unknown as typeof SHEET.col } : SHEET
  const rows = STEAM.segs + 1
  const cupTop: V3 = [CUP.x, y0 + 30 * S, CUP.z]
  // The stroke stands 62 mm behind the cup along MAIN's line of sight (the same column of that frame) and starts 70 mm
  // higher, just over the spout that reaches across the cup: it rises from the spout, and touches none of its lines.
  // Before the spout, behind it, or rising past it from the cup, it cut the spout's lines into bits of 1 to 5 px.
  const back = 62
  const pitch = 23 * RAD
  const rise: V3 = [cupTop[0] + back * Math.cos(pitch) * right[2], cupTop[1] - back * Math.sin(pitch) + 70, cupTop[2] - back * Math.cos(pitch) * right[0]]
  const sources = [rise].map((from, s) => {
    const ribbons = STEAM.ribbons[s]
    /** vertex positions of this source's ribbons at one baked phase */
    const bake = (phase: number) => {
      const pos: number[] = []
      for (let r = 0; r < ribbons; r++) {
        const tall = STEAM.tall * (1 - 0.05 * r)
        for (let i = 0; i < rows; i++) {
          const t = i / STEAM.segs
          // an S that grows from the source and turns through the phases; it leaves the source straight (t (2 - t): no corner there)
          const mid = STEAM.sway * t * (2 - t) * Math.sin(2 * Math.PI * (STEAM.turns * t - phase / STEAM.phases) + s * 1.9)
          // (the power: full for most of its length, so the top third can hold a slit, and to a point over its last tenth)
          const half = (STEAM.wide / 2) * Math.sin(Math.PI * t) ** 0.35
          for (const side of [-1, 1]) pos.push(from[0] + right[0] * (mid + side * half), from[1] + tall * t, from[2] + right[2] * (mid + side * half))
        }
      }
      return new Float32Array(pos)
    }
    const baked = Array.from({ length: STEAM.phases }, (_, k) => bake(k))
    const uv: number[] = []
    const index: number[] = []
    for (let r = 0; r < ribbons; r++) {
      for (let i = 0; i < rows; i++) uv.push(0, i / STEAM.segs, 1, i / STEAM.segs)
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
    m.matrixAutoUpdate = false
    const params = new THREE.Vector4(0, s * 3.7 + 1, STEAM.wide, 0) // w: the share of the stroke not yet drawn (§4 Arrive)
    m.material = kit.mat(ink, id, THREE.DoubleSide, STEAM_BODY, params, NOISE)
    m.receiveShadow = false
    m.frustumCulled = false
    m.layers.set(2)
    return { geo, baked, params, mesh: m, from }
  })
  const [leanAxis, leanM] = [new THREE.Vector3(...right), new THREE.Matrix4()]
  kit.wash.value = 0

  return {
    partIds: { tray: [trayId], pot: Array.from({ length: cupId - potId }, (_, i) => potId + i), cup: Array.from({ length: steamId - cupId }, (_, i) => cupId + i), steam: sources.map((_, i) => -(steamId + i)) },
    /**
     * Run 4 (amendment 06 §3): the ribbon faces MAIN's lens and stands upright: under the tea view's high lens it was a white
     * tick on the kettle. It leans away from MAIN's lens about its source by `angle` rad, so a lens over it sees it trail off the spout.
     */
    steamLean(angle: number) {
      for (const s of sources) {
        s.mesh.matrix.makeTranslation(...s.from).multiply(leanM.makeRotationAxis(leanAxis, -angle)).multiply(leanM.makeTranslation(-s.from[0], -s.from[1], -s.from[2]))
        s.mesh.matrixWorldNeedsUpdate = true
      }
    },
    /**
     * Amendment 09 §2, the pour: `tip` 0..1: the kettle lifts 40 mm, turns its spout over the cup and tips 35 degrees; `fill` 0..1: the tea in the tray's
     * cup (0: none, the cup empty; 1: 0.85 of its depth), the stream standing from the spout to it while it rises. The handle's stroke goes with the kettle.
     */
    pour(tip: number, fill: number) {
      pot.position.y = y0 + 40 * tip
      pot.rotation.set(0, Math.atan2(CUP.z - POT.z, POT.x - CUP.x) * tip, 35 * RAD * tip)
      pot.updateMatrixWorld(true)
      if (bail && bailHome) bailHome.forEach((p, i) => { tipAt.set(p[0] - POT.x, p[1] - y0, p[2] - POT.z).applyMatrix4(pot.matrixWorld); bail[i] = [tipAt.x, tipAt.y, tipAt.z] })
      const level = y0 + (3 + 24 * fill) * S
      teaDisc.visible = fill > 0
      teaDisc.position.y = level
      // (hidden by size as well: the scene's own passes over a part's meshes set `visible` for the whole cup)
      teaDisc.scale.setScalar(fill > 0 ? (19.5 + 6.5 * fill) / 26 : 1e-4)
      tipAt.set(-(50 + 60 * Math.sin(lean)) * S, (34 + 60 * Math.cos(lean)) * S, 0).applyMatrix4(pot.matrixWorld)
      stream.visible = fill > 0 && fill < 1 && tip > 0.5
      stream.position.set(tipAt.x, (tipAt.y + level) / 2, tipAt.z)
      stream.scale.set(stream.visible ? 1 : 1e-4, stream.visible ? Math.max(1, tipAt.y - level) : 1e-4, stream.visible ? 1 : 1e-4)
      for (const m of [teaDisc, stream]) m.updateMatrixWorld(true)
    },
    /** amendment 06 §1: the cup's own meshes (while the tea view's cup stands before the lens its place on the tray is empty) */
    cupParts,
    /** amendment 07 §2: the ring of tea left on the tray where the cup stood */
    ring,
    /** Show baked phase `k` (0..7): six steps a second while the scene moves, one phase under reduced motion. */
    steam(k: number) {
      for (const s of sources) {
        const attr = s.geo.getAttribute('position') as THREE.BufferAttribute
        ;(attr.array as Float32Array).set(s.baked[k % STEAM.phases])
        attr.needsUpdate = true
        s.params.x = k % STEAM.phases
      }
    },
    /** §4 Arrive: the stroke is drawn foot to tip: `k` of it stands (1: whole). */
    reveal(k: number) {
      for (const s of sources) s.params.w = 1 - k
    },
    steamBox: { min: [rise[0] - 30, rise[1], rise[2] - 30] as V3, max: [rise[0] + 30, rise[1] + STEAM.tall, rise[2] + 30] as V3 },
    /** the teapot including its spout and bail */
    all: { min: [tip[0] - 10, y0, POT.z - 62.5 * S] as V3, max: [POT.x + 62.5 * S, y0 + 119 * S, POT.z + 62.5 * S] as V3 },
    /** amendment 01 §5: the handle's path, lug to lug (null: it is a modelled bail) */
    bail,
    /** what was built, mm: for the box report and the stroke count */
    built: { potR: 62.5 * S, potH: 80 * S, cupR: 30 * S, cupH: 36.25 * S, strokes: STEAM.ribbons[0] + STEAM.ribbons[1], steamRise: STEAM.tall * 0.95 },
    /** §A3 Arrive: where the three steam ribbons rise from: the spout twice, the cup */
    sources: [tip, tip, cupTop],
    /** the tray */
    tray: { min: [TRAY.x[0], TOP_Y, TRAY.z[0]] as V3, max: [TRAY.x[1], y0, TRAY.z[1]] as V3 },
    /** the teapot's body, lid and knob (spout, bail and tray excluded) */
    pot: { min: [POT.x - 62.5 * S, y0, POT.z - 62.5 * S] as V3, max: [POT.x + 62.5 * S, y0 + 106 * S, POT.z + 62.5 * S] as V3 },
    cup: { min: [CUP.x - 30 * S, y0, CUP.z - 30 * S] as V3, max: [CUP.x + 30 * S, y0 + 36.25 * S, CUP.z + 30 * S] as V3 },
    /** a point on the tea's far half (the near wall hides the near one), for the hue probe */
    tea: [CUP.x + 9, y0 + 27 * S, CUP.z - 14] as V3,
  }
}
