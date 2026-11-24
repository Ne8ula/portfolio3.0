// Redesign v4, direction 04 amendment 01 §2: the small warm lamps that are not the table's own (its valves are desk.ts's).
// The tea warmer: a slot 56 x 8 mm in the tray's near face, under the kettle. The pilot lamp: a disc 6 mm on the plinth's
// top, at its near right corner. Each is a lit face (its token flat, no shadow, no line of its own); what each lights
// round itself is the print pass's (light.ts `lit`). Steady: nothing here moves.
import * as THREE from 'three'

import { rgb } from './inks'
import type { Ink } from './inks'
import type { Kit, V3 } from './kit'

type Bounds = { min: V3; max: V3 }
const mix = (a: readonly number[], b: readonly number[], k: number) => a.map((v, i) => v + (b[i] - v) * k) as [number, number, number]

export function buildLamps(kit: Kit, at: { tray: Bounds; pot: Bounds; plinth: Bounds; plinthTop: number }) {
  const pal = kit.look!.pal
  const day = kit.look?.theme !== 'dark'
  // a peak of 0.35 (warmer) and 0.5 (pilot) of the lantern's core is `glow` drawn 0.42 and 0.28 toward `bed`; by day the warmer is at half
  const lit = (k: number): Ink => ({ fam: 5, weight: 0, col: mix(rgb(pal.bed), rgb(pal.glow), k) })
  const potX = (at.pot.min[0] + at.pot.max[0]) / 2
  const warmer: V3 = [potX, (at.tray.min[1] + at.tray.max[1]) / 2, at.tray.max[2] + 0.5]
  kit.mesh(new THREE.PlaneGeometry(56, Math.min(8, at.tray.max[1] - at.tray.min[1] - 2)), lit(day ? 0.29 : 0.58), warmer, { cast: false })
  const pilot: V3 = [at.plinth.max[0] - 16, at.plinthTop + 0.5, at.plinth.max[2] - 16]
  kit.mesh(new THREE.CircleGeometry(3, 24).rotateX(-Math.PI / 2), lit(0.72), pilot, { cast: false })
  return { warmer, pilot }
}
