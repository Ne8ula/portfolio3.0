// Direction 04 amendment 04 §2, §3: the contact card as an object of the scene: it sits in the gourd's slot, answers a
// hover by standing out of it, pops, tips up about its grip edge and crosses the room to the lens, where the DOM card
// takes its place. Flat fields only: shell, label window, five caps, ridges, the eject's track and slider, grip stripe. No lettering at any time.
import * as THREE from 'three'

import type { AnchorBox } from '../contract'

import { FAM_LIT, rgb } from './inks'
import type { Ink } from './inks'
import type { Kit, V3 } from './kit'

/** the card's own space (amendment 04 §3: 1,000 x 680, y down from its top edge): each field's box */
export const CARD = {
  w: 1000, h: 680,
  // (amendment 09 §6, r27 run 5: the stage's cartridge: a label window, five caps of one make with their side faces, the eject track in the left edge)
  label: [64, 44, 936, 292], caps: [[64, 212], [215, 363], [366, 514], [517, 785], [788, 936]], cap: [316, 476, 484],
  track: [0, 132, 56, 268], switch: [4, 132, 52, 196], grip: [80, 637, 920, 653], ridges: [[200, 541, 800, 547], [200, 577, 800, 583], [200, 613, 800, 619]],
  /** the shell's outline (the DOM shell's own path: the cut corner at the top right, two notches in the right edge), corner radius 19 */
  shell: [[20, 1], [928, 1], [999, 72], [999, 220], [991, 220], [991, 256], [999, 256], [999, 402], [991, 402], [991, 438], [999, 438], [999, 660], [980, 679], [20, 679], [1, 660], [1, 20]],
} as const
/** its beats, ms from the call: the latch, the pop out of the slot (55% of its depth, 6% past and back), the flight, the handoff; and the way back */
export const CARD_MS = { latch: 200, pop: [850, 1100], flight: [1100, 1700], tip: 250, back: [120, 620], close: 900, hover: 160 }

export function buildCard(kit: Kit, camera: THREE.PerspectiveCamera, slot: { at: V3; n: V3; W: number; cardW: number; cardT: number }) {
  const pal = kit.look?.pal
  const dark = kit.look?.theme === 'dark'
  const flat = (hex: string): Ink => ({ fam: FAM_LIT, weight: 0, col: rgb(hex) })
  /** mm a unit of the card's space: at rest it is 0.42 W wide and 0.035 W thick */
  const mm = slot.cardW / CARD.w
  const [wide, deep, thick] = [CARD.w * mm, CARD.h * mm, slot.cardT]
  const group = new THREE.Group()
  group.visible = false
  kit.scene.add(group)
  const id = kit.newId()
  const RIG = 'if (uMir > 0.5) discard;'
  const mat = (hex: string) => kit.mat(flat(hex), id, THREE.FrontSide, RIG, new THREE.Vector4())
  const outline = new THREE.Shape(CARD.shell.map(([x, y]) => new THREE.Vector2((x - CARD.w / 2) * mm, (CARD.h / 2 - y) * mm)))
  const shell = kit.mesh(new THREE.ExtrudeGeometry(outline, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2), kit.ink.INK, [0, 0, 0], { parent: group, id, cast: false })
  shell.material = mat(pal?.ink ?? '#13251E')
  /** a flat field on the card's face: its box in the card's space, a step over the one under it */
  const field = (b: readonly number[], hex: string, step: number) => {
    const m = kit.mesh(new THREE.PlaneGeometry((b[2] - b[0]) * mm, (b[3] - b[1]) * mm), kit.ink.INK, [((b[0] + b[2]) / 2 - CARD.w / 2) * mm, (CARD.h / 2 - (b[1] + b[3]) / 2) * mm, thick / 2 + 0.04 * step], { parent: group, id, cast: false })
    m.material = mat(hex)
    return m
  }
  // (the DOM cartridge's own tokens: the paper `topShade` by night and `sheet` by day; a cap's side face `bed` by night and `rule` by day)
  const paper = pal ? (dark ? pal.topShade : pal.sheet) : '#C3D8C8'
  field(CARD.label, paper, 1)
  for (const [x0, x1] of CARD.caps) {
    field([x0, CARD.cap[0], x1, CARD.cap[1]], paper, 2)
    field([x0, CARD.cap[1], x1, CARD.cap[2]], pal ? (dark ? pal.bed : pal.rule) : '#0A1310', 1)
  }
  for (const r of CARD.ridges) field(r, pal?.row ?? '#435A4D', 1)
  field(CARD.track, pal?.bed ?? '#0A1310', 1)
  field(CARD.switch, pal?.warm ?? '#BE2A1F', 2)
  // the grip stripe (the edge seen in the slot): `jade` seated, `rain` while it stands out for a hover
  const grip = field(CARD.grip, pal?.jade ?? '#0E9F6E', 1)
  const gripCol = (grip.material as THREE.ShaderMaterial).uniforms.uCol.value as THREE.Vector3
  const edge = kit.mesh(new THREE.PlaneGeometry(wide * 0.84, thick).rotateX(Math.PI / 2), kit.ink.INK, [0, -deep / 2 - 0.02, 0], { parent: group, id, cast: false })
  edge.material = mat(pal?.jade ?? '#0E9F6E')
  const edgeCol = (edge.material as THREE.ShaderMaterial).uniforms.uCol.value as THREE.Vector3
  const tint = (hex: string) => { gripCol.set(...rgb(hex)); edgeCol.set(...rgb(hex)) }

  // lying level in the slot: its long side along the slot, its upper face up, its top edge deepest in the gourd
  const [n, up] = [new THREE.Vector3(...slot.n), new THREE.Vector3(0, 1, 0)]
  const right = new THREE.Vector3(slot.n[2], 0, -slot.n[0])
  const lying = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, n.clone().negate(), up))
  /** its middle when its grip edge stands `out` mm proud of the collar */
  const seatAt = (out: number) => new THREE.Vector3(...slot.at).addScaledVector(n, out - deep / 2)
  const boxNow = { corners: [] as { x: number; y: number }[] }

  return {
    /**
     * Stand it. `out`: how far its grip edge stands out of the slot, mm (the hover's 0.10 W, the pop's 55% of its depth);
     * `fly`: 0 in the slot .. 1 on `box` (the DOM card's shell, CSS px of the canvas: `w`, `h` its size) facing the lens.
     */
    place(out: number, fly: number, box: AnchorBox | null, w: number, h: number) {
      const from = seatAt(out)
      if (fly <= 0 || !box) {
        group.position.copy(from)
        group.quaternion.copy(lying)
      } else {
        camera.updateMatrixWorld()
        // on the box, at its true size: where a card this wide is as wide as the box
        const px = (h / 2) * camera.projectionMatrix.elements[5] // px at 1 mm before the lens, a mm
        const dist = (wide * px) / (box.right - box.left)
        const to = new THREE.Vector3(((box.left + box.right) / 2 - w / 2) / px * dist, (camera.projectionMatrix.elements[9] * h / 2 + h / 2 - (box.top + box.bottom) / 2) / px * dist, -dist).applyMatrix4(camera.matrixWorld)
        // it tips up about its grip edge in the flight's first part, and travels on one eased path
        const tip = Math.min(1, fly / 0.42)
        const e = fly * fly * (3 - 2 * fly)
        group.quaternion.copy(lying).slerp(camera.quaternion, tip * tip * (3 - 2 * tip))
        // (even on the frame: its size there goes as one over its distance, so the path is paced by that, not by mm: paced by mm it stayed small and then burst)
        const fwd = new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld)
        const d0 = Math.max(dist + 1, from.clone().sub(camera.position).dot(fwd))
        const along = (d0 - 1 / (1 / d0 + (1 / dist - 1 / d0) * e)) / (d0 - dist)
        group.position.copy(from).lerp(to, along)
      }
      group.updateMatrixWorld(true)
    },
    show(on: boolean) { group.visible = on },
    get shown() { return group.visible },
    /** `rain` while it answers a hover; `jade` else */
    pale(on: boolean) { tint(on ? pal?.rain ?? '#C3F1DD' : pal?.jade ?? '#0E9F6E') },
    /** its four corners (top left, top right, bottom right, bottom left of its face), world */
    corners: (): V3[] => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => new THREE.Vector3((a * wide) / 2, (b * deep) / 2, thick / 2).applyMatrix4(group.matrixWorld).toArray() as V3),
    boxNow,
    size: { wide, deep, thick },
    id,
  }
}
