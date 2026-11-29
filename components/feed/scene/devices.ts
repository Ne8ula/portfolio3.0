// Redesign v4, direction 02 amendment 01 §A3: the marks of each transition device. Every change of shot has its own
// device, made of things on this desk; this file draws what each one throws (marks.ts), as pure functions of the step.
// The parts a device moves (sleeves, arm, record, the wall's light) are feed-scene.ts's, on the clip list.
// Back is the forward device run backward with its marks halved.
import type * as THREE from 'three'

import type { buildCrate } from './crate'
import { SLEEVE, face } from './crate'
import { PLATTER, RECORD } from './deck'
import { rgb } from './inks'
import type { Palette } from './inks'
import type { V3 } from './kit'
import { STEP_MS, fade, seeded } from './marks'
import type { Fx, P2, Pen } from './marks'

import { sleeveStagger } from './record-layout'

type Ctx = {
  pal: Palette
  crate: ReturnType<typeof buildCrate>
  /** P: the platter's centre on the record's top */
  P(): V3
  /** the stylus tip and the arm's pivot, as they stand */
  tip(): V3
  pivot(): V3
  /** the record in the air or on the platter */
  disc(): THREE.Object3D | null
  /** the lantern's shade, its centre */
  shade(): V3
  /** where the three steam ribbons rise from */
  steam: V3[]
}

const TAU = Math.PI * 2
const dist = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1])
const centre = (p: P2[]): P2 => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]
const corners = (pen: Pen): P2[] => [[pen.frame.x0, 0], [pen.frame.x1, 0], [pen.frame.x1, pen.frame.h], [pen.frame.x0, pen.frame.h]]
/** how far a thrown mark has gone by step `i`: it leaves at `v` u a step and loses a fifth of that each step */
const fly = (v: number, i: number) => (v * (1 - 0.8 ** (i + 1))) / 0.2
/** a circle about `c` on a level plane, in the world */
const circle = (c: V3, r: number, n: number, from = 0, sweep = TAU): V3[] =>
  Array.from({ length: n + 1 }, (_, k): V3 => [c[0] + r * Math.cos(from + (sweep * k) / n), c[1], c[2] + r * Math.sin(from + (sweep * k) / n)])

export function createDevices(d: Ctx) {
  // (R43: the theme's tokens as they stand: `retone`)
  let paper = rgb(d.pal.sheet)
  let jade = rgb(d.pal.jade)
  const retone = () => { paper = rgb(d.pal.sheet); jade = rgb(d.pal.jade) }

  /**
   * `n` paper squares thrown from a point of the frame, fanned `spread` rad about `aim`; `back`: they come home.
   * Both the point and the aim are asked every step: the lens travels while they fly.
   */
  const specks = (at: number, steps: number, n: number, seed: number, from: (pen: Pen) => P2, aim: (pen: Pen) => number, spread: number, v: [number, number], size: [number, number], back = false): Fx => {
    const rnd = seeded(seed)
    const list = Array.from({ length: n }, () => ({ a: (rnd() - 0.5) * spread, v: v[0] + rnd() * (v[1] - v[0]), s: size[0] + rnd() * (size[1] - size[0]), r: rnd() * Math.PI }))
    return {
      at,
      steps,
      run(i, pen) {
        const [o, a0] = [from(pen), aim(pen)]
        for (const m of list) {
          const far = fly(m.v, back ? steps - 1 - i : i)
          const s = m.s * fade(i, steps)
          pen.dot(o[0] + Math.cos(a0 + m.a) * far, o[1] + Math.sin(a0 + m.a) * far, s, s, m.r, paper)
        }
      },
    }
  }
  const tipOnFrame = (pen: Pen) => pen.proj(d.tip())

  return {
    retone,
    /**
     * Needle drop: nine groove rings about P (4u, jade) run out from the record's rim to the frame's corners in six
     * steps, and 96 paper specks fan from the stylus tip along the arm's line (500 ms). The rings are evenly spaced
     * between P and the front one, so the whole record's grooves seem to leave it. On two more steps the inner rings
     * go first. Back: five rings run in, 48 specks come home.
     */
    drop(t0: number, back: boolean): Fx[] {
      const n = back ? 5 : 9
      const rings: Fx = {
        at: t0 + (back ? 0 : 100), // forward: when the stylus has dipped
        steps: 8,
        run(i, pen) {
          const p = d.P()
          const c = pen.proj(p)
          const rim = Math.max(...circle(p, RECORD.r, 4).map((q) => dist(c, pen.proj(q))))
          const far = Math.max(...corners(pen).map((q) => dist(c, q)))
          const front = rim + ((far - rim) * ((back ? 7 - i : i) + 1)) / 6
          const keep = Math.ceil(n * fade(i, 8))
          for (let j = 0; j < keep; j++) pen.ring(c, (front * (n - j)) / n, 4, jade)
        },
      }
      const along = (pen: Pen) => {
        const [o, t] = [pen.proj(d.pivot()), pen.proj(d.tip())]
        return Math.atan2(t[1] - o[1], t[0] - o[0])
      }
      return [rings, specks(t0 + (back ? 0 : 100), 12, back ? 48 : 96, 11, tipOnFrame, along, 2.8, [26, 110], [6, 12], back)]
    },

    /**
     * Track to track, the groove slip: a band of 14 straight groove lines (4u jade, 18u apart, as long as the frame
     * is wide, parallel to the groove under the stylus) slides once across the frame in five steps, the way the
     * stylus hopped; 24 paper specks at the hop (300 ms).
     */
    slip(t0: number, inward: boolean): Fx[] {
      const band: Fx = {
        at: t0 + 96, // the middle step of the five stands on the change's middle frame
        steps: 5,
        run(i, pen) {
          const [p, c] = [d.tip(), d.P()]
          const o = pen.proj(p)
          // along the groove: square to the radius, on the record
          const q = pen.proj([p[0] - (p[2] - c[2]) * 0.2, p[1], p[2] + (p[0] - c[0]) * 0.2])
          const len = dist(o, q) || 1
          const [tx, ty] = [(q[0] - o[0]) / len, (q[1] - o[1]) / len]
          let [nx, ny] = [-ty, tx]
          const cp = pen.proj(c)
          if ((cp[0] - o[0]) * nx + (cp[1] - o[1]) * ny < 0 === inward) [nx, ny] = [-nx, -ny]
          const span = corners(pen).map((k) => k[0] * nx + k[1] * ny)
          const [lo, hi] = [Math.min(...span) - 130, Math.max(...span) + 130]
          const mid = lo + ((hi - lo) * (i + 0.5)) / 5
          const fc: P2 = [(pen.frame.x0 + pen.frame.x1) / 2, pen.frame.h / 2]
          const reach = Math.hypot(pen.frame.x1 - pen.frame.x0, pen.frame.h)
          for (let j = 0; j < 14; j++) {
            const s = mid + (j - 6.5) * 18 - (fc[0] * nx + fc[1] * ny)
            const b: P2 = [fc[0] + nx * s, fc[1] + ny * s]
            pen.line([[b[0] - tx * reach, b[1] - ty * reach], [b[0] + tx * reach, b[1] + ty * reach]], 4, jade, { keep: fade(i, 5) })
          }
        },
      }
      return [band, specks(t0 + 2 * STEP_MS, 7, 24, 23, tipOnFrame, () => 0, TAU, [14, 60], [6, 10])]
    },

    /**
     * Choose, the disc's flight: seven echoes of the disc's outline (6u jade) are left where it was, three quarters
     * of a step apart, four steps each (the last two as dashes); on landing a jade ring (6u) runs from the platter's rim to 1.6 times its radius in five steps
     * and 48 paper specks leave the rim (400 ms). Back: the ring and 24 specks run in as the disc lifts, four echoes.
     * `mid`: the middle of the disc's time in the air, ms into the change; the echoes stand about it.
     */
    flight(t0: number, ms: number, mid: number, back: boolean): Fx[] {
      const echo = (at: number): Fx => {
        let rim: V3[] | null = null
        return {
          at,
          steps: 4,
          run(i, pen) {
            const g = rim ? null : d.disc()
            if (g) {
              g.updateWorldMatrix(true, false)
              const e = g.matrixWorld.elements
              // the disc's rim as it stands: its own X and Z axes, about its middle
              rim = Array.from({ length: 40 }, (_, k): V3 => {
                const [x, z] = [RECORD.r * Math.cos((k * TAU) / 40), RECORD.r * Math.sin((k * TAU) / 40)]
                return [e[12] + e[0] * x + e[8] * z, e[13] + e[1] * x + e[9] * z, e[14] + e[2] * x + e[10] * z]
              })
            }
            if (!rim) return
            pen.line(rim.map(pen.proj), 6, jade, { closed: true, keep: fade(i, 4) })
          },
        }
      }
      const ring = (at: number): Fx => ({
        at,
        steps: 5,
        run(i, pen) {
          const r = PLATTER.r * (1 + (0.6 * ((back ? 4 - i : i) + 1)) / 5)
          pen.line(circle(d.P(), r, 64).slice(1).map(pen.proj), 6, jade, { closed: true, keep: fade(i, 5) })
        },
      })
      const rnd = seeded(31)
      const list = Array.from({ length: back ? 24 : 48 }, () => ({ a: rnd() * TAU, v: 16 + rnd() * 34, s: 8 + rnd() * 4, r: rnd() * Math.PI }))
      const burst = (at: number): Fx => ({
        at,
        steps: 10,
        run(i, pen) {
          const p = d.P()
          const c = pen.proj(p)
          for (const m of list) {
            const o = pen.proj([p[0] + PLATTER.r * Math.cos(m.a), p[1], p[2] + PLATTER.r * Math.sin(m.a)])
            const far = fly(m.v, back ? 9 - i : i) / (dist(o, c) || 1)
            const s = m.s * fade(i, 10)
            pen.dot(o[0] + (o[0] - c[0]) * far, o[1] + (o[1] - c[1]) * far, s, s, m.r, paper)
          }
        },
      })
      if (back) return [ring(t0), burst(t0), ...[0, 1, 2, 3].map((j) => echo(t0 + mid + (j * 0.75 - 2.65) * STEP_MS))]
      // the ring and the specks leave as the disc lands
      return [...[0, 1, 2, 3, 4, 5, 6].map((j) => echo(t0 + mid + (j * 0.75 - 3.4) * STEP_MS)), ring(t0 + ms), burst(t0 + ms)]
    },

    /**
     * Crate open, the sleeve riffle: as each sleeve tips (one a step, front first) it throws two echoes of its
     * cover's outline (4u paper), let out 50u and 100u toward the lens, for three steps, and flecks off its top edge
     * (40 in all, 8-14u, 400 ms). Back: back sleeve first, every other sleeve throws its two echoes (six, not twelve), 20 flecks.
     */
    riffle(t0: number, back: boolean): Fx[] {
      const rnd = seeded(41)
      const half = SLEEVE.size / 2
      return d.crate.sleeves.flatMap((sleeve, k): Fx[] => {
        const at = t0 + (back ? d.crate.sleeves.length - 1 - k : k) * sleeveStagger(STEP_MS, d.crate.sleeves.length)
        /** the cover's corners as it stands: foot left, foot right, top right, top left */
        const cover = (pen: Pen) => {
          const f = face(sleeve.base, sleeve.pose)
          return ([[-half, 0], [half, 0], [half, SLEEVE.size], [-half, SLEEVE.size]] as const).map(([x, up]) => pen.proj([f.o[0] + x + f.up[0] * up, f.o[1] + f.up[1] * up, f.o[2] + f.up[2] * up]))
        }
        const n = back ? (k % 3 ? 3 : 4) : k < 4 ? 7 : 6
        const list = Array.from({ length: n }, () => ({ x: rnd(), a: -Math.PI / 2 + (rnd() - 0.5) * 1.5, v: 18 + rnd() * 40, s: 8 + rnd() * 6, r: rnd() * Math.PI }))
        return [
          {
            at,
            steps: 3,
            run(i, pen) {
              const p = cover(pen)
              const c = centre(p)
              for (const grow of back && k % 2 ? [] : [50, 100]) {
                pen.line(p.map((q): P2 => { const l = dist(q, c) || 1; return [q[0] + ((q[0] - c[0]) / l) * grow * Math.SQRT2, q[1] + ((q[1] - c[1]) / l) * grow * Math.SQRT2] }), 4, paper, { closed: true, keep: fade(i, 3) })
              }
            },
          },
          {
            at,
            steps: 10,
            run(i, pen) {
              const [, , tr, tl] = cover(pen)
              for (const m of list) {
                const far = fly(m.v, i)
                const s = m.s * fade(i, 10)
                // off the top edge and up, then falling a little
                pen.dot(tl[0] + (tr[0] - tl[0]) * m.x + Math.cos(m.a) * far, tl[1] + (tr[1] - tl[1]) * m.x + Math.sin(m.a) * far + 1.6 * i * i, s, s, m.r + i * 0.6, paper)
              }
            },
          },
        ]
      })
    },

    /**
     * Ask, the leaf pass: 22 leaf silhouettes (flat jade, 260, 200 and 140u long, a row to each size) cross the frame
     * left to right once, all of them in it on the middle step. Back: 11, right to left.
     */
    leaf(t0: number, ms: number, back: boolean): Fx[] {
      const steps = Math.round(ms / STEP_MS)
      const rnd = seeded(51)
      const rows: [number, number][] = back ? [[260, 3], [200, 4], [140, 4]] : [[260, 6], [200, 8], [140, 8]]
      const list = rows.flatMap(([len, n], row) => Array.from({ length: n }, (_, k) => ({ len, x: (k + 0.2 + rnd() * 0.6) / n, y: [0.25, 0.55, 0.8][row] + (rnd() - 0.5) * 0.18, tilt: -0.35 + (rnd() - 0.5) * 0.9, ph: rnd() * 6 })))
      return [
        {
          at: t0,
          steps,
          run(i, pen) {
            const { x0, x1, h } = pen.frame
            const w = x1 - x0
            for (const m of list) {
              // each is over its own place on the middle step, and a whole flock and a frame away at either end
              const travel = (1.84 * w + 2 * m.len) / steps
              const x = x0 + w * (0.08 + 0.84 * m.x) + (back ? -1 : 1) * travel * (i - (steps - 1) / 2)
              const long = m.len * fade(i, steps)
              pen.dot(x, h * m.y + Math.sin(m.ph + i * 1.7) * 14, long, long * 0.33, m.tilt + (i % 2 ? 0.14 : -0.14), jade, true)
            }
          },
        },
      ]
    },

    /**
     * Arm cursor, the band sweep: the band under the stylus lights jade from the stylus point round the ring, 60,
     * 180 and 360 degrees on the arm's three steps, 20 mm wide (the band is 16), then narrows into the lit band. It
     * leaves the headshell clear. `to`: where the stylus will stand.
     */
    sweep(t0: number, radius: number, to: V3): Fx[] {
      return [
        {
          at: t0,
          steps: 5,
          run(i, pen) {
            const c = d.P()
            const from = Math.atan2(to[2] - c[2], to[0] - c[0]) + 0.14
            const arc = [Math.PI / 3, Math.PI, TAU - 0.28][Math.min(i, 2)]
            const half = 10 * fade(i, 5)
            const n = Math.ceil((64 * arc) / TAU)
            pen.strip(circle(c, radius - half, n, from, arc).map(pen.proj), circle(c, radius + half, n, from, arc).map(pen.proj), jade)
          },
        },
      ]
    },

    /**
     * Arrive, the light up: 60 dust motes in the lantern's cone (6-10u paper squares, 900 ms, about the opening's
     * middle) and steam rising in three 4u paper ribbons, from where the standing steam strokes end (200 mm over
     * the spout and the cup) a further 340 mm. The wall's steps and the bar of light are the wall's own
     * (screen.ts `light`, `bar`).
     */
    arrive(t0: number): Fx[] {
      const rnd = seeded(61)
      const top = d.shade()
      const motes = Array.from({ length: 60 }, () => {
        const t = 0.1 + rnd() * 0.9
        const [r, a] = [(20 + 125 * t) * Math.sqrt(rnd()), rnd() * TAU]
        return { p: [top[0] + r * Math.cos(a), top[1] - 70 - 300 * t, top[2] + r * Math.sin(a)] as V3, s: 6 + rnd() * 4, dx: (rnd() - 0.5) * 3, dy: 1 + rnd() * 2.5, ph: rnd() * 6 }
      })
      return [
        {
          at: t0 + 550,
          steps: 22,
          run(i, pen) {
            for (const m of motes) {
              const o = pen.proj(m.p)
              const s = m.s * fade(i, 22)
              pen.dot(o[0] + m.dx * i + Math.sin(m.ph + i * 0.9) * 3, o[1] + m.dy * i, s, s, 0, paper)
            }
          },
        },
        {
          at: t0 + 450,
          steps: 36,
          run(i, pen) {
            d.steam.forEach((from, r) => {
              const tall = 340 * Math.min(1, (i + 1) / 12)
              const line = Array.from({ length: 15 }, (_, k) => {
                const t = k / 14
                return pen.proj([from[0] + (r - 1) * 26 * t + 26 * Math.sqrt(t) * Math.sin(TAU * (1.1 * t - i / 9) + r * 2.1), from[1] + 200 + tall * t, from[2]])
              })
              pen.line(line, 4, paper, { keep: fade(i, 36) })
            })
          },
        },
      ]
    },

    /** `n` paper specks thrown all round from a point of the frame (block points): the stage's 渝 stamp (§A3 Choose: 10). */
    burst(t0: number, at: P2, n: number): Fx[] {
      return [specks(t0, 10, n, 71, () => at, () => 0, TAU, [14, 56], [8, 12])]
    },
  }
}
export type Devices = ReturnType<typeof createDevices>
