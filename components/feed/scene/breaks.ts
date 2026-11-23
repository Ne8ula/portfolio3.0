// Redesign v4, direction 03 amendment 06 §1: the dry break. A wash runs dry once, in the part of it farthest from the
// light: ground showing through, never ink added. 4 to 9 slits along the wash's bearing (within 8 degrees), each
// tapering to nothing over the last two fifths of each end; lengths 30 to 240u, widths 2 to 16u, the ink between them
// 6 to 90u, each varying by CV 0.45 or more; their ends staggered over 60u. Static: a break is its seed. Pure numbers
// (no three.js): breaks.test.ts.

/** A slit, u on the frame: `x` its middle across the break, `y` its middle back from the wash's far edge; `turn` off the bearing, degrees. */
export type Slit = { x: number; y: number; len: number; wide: number; turn: number }

/** MAIN has two breaks at most: by day under the table and under the crate, by night the pool's (the wash under the table). */
export const BREAK_SEEDS = { table: 11, crate: 23, pool: 37 } as const
/** How wide a break may lie across its wash and how long its longest slit may be, u: the crate's shadow shows a third of the table's. */
export const BREAK_SPAN = { table: [320, 232], crate: [190, 110], pool: [320, 232] } as const
/** A slit holds its width over its middle and tapers to nothing over this share of each half. */
export const TAPER = 0.4
/** Where the capture script lays its three lines across a break, as shares of the band's depth. */
export const LINES = [0.35, 0.5, 0.65]

export const cv = (a: number[]) => {
  const m = a.reduce((s, v) => s + v, 0) / a.length
  return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length) / m
}
/** A slit's width where a line `y` back from the far edge crosses it (0: it does not). */
export const widthAt = (s: Slit, y: number) => s.wide * Math.min(1, Math.max(0, 1 - Math.abs(y - s.y) / (s.len / 2)) / TAPER)
/** The band the slits lie in, u: across, and back from the far edge (negative: past it). */
export const bandOf = (slits: Slit[]) => ({
  x: [Math.min(...slits.map((s) => s.x - s.wide / 2)), Math.max(...slits.map((s) => s.x + s.wide / 2))] as [number, number],
  y: [Math.min(...slits.map((s) => s.y - s.len / 2)), Math.max(...slits.map((s) => s.y + s.len / 2))] as [number, number],
})
/**
 * How far a line across the band repeats itself: the capture script's measure (ink 1, ground 0 at every u between the
 * outermost slits; the largest autocorrelation past the first zero), on the slits as designed.
 */
export const repeatAt = (slits: Slit[], k: number) => {
  const { x, y } = bandOf(slits)
  const at = y[0] + (y[1] - y[0]) * k
  const met = slits.filter((s) => widthAt(s, at) >= 2)
  const bits: number[] = []
  for (let u = Math.ceil(Math.min(...met.map((s) => s.x - widthAt(s, at) / 2))); u <= Math.max(...met.map((s) => s.x + widthAt(s, at) / 2)) && u <= x[1]; u++) bits.push(met.some((s) => Math.abs(u - s.x) < widthAt(s, at) / 2) ? 0 : 1)
  const m = bits.reduce((t, v) => t + v, 0) / bits.length
  const e = bits.map((v) => v - m)
  const d = e.reduce((t, v) => t + v * v, 0) || 1
  const r = (lag: number) => e.slice(lag).reduce((t, v, i) => t + v * e[i], 0) / d
  let zero = 1
  while (zero < e.length / 2 && r(zero) > 0) zero++
  let peak = 0
  for (let lag = zero; lag < e.length / 2; lag++) peak = Math.max(peak, r(lag))
  return peak
}
/** The slits a line across the band meets at `k` of its depth, left to right: each one's width there, and the ink between them. */
export const crossing = (slits: Slit[], k: number) => {
  const { y } = bandOf(slits)
  const met = slits.map((s) => ({ s, w: widthAt(s, y[0] + (y[1] - y[0]) * k) })).filter((m) => m.w >= 2)
  return { widths: met.map((m) => m.w), inks: met.slice(1).map((m, i) => m.s.x - m.w / 2 - (met[i].s.x + met[i].w / 2)) }
}

/**
 * The slits of one break: drawn again (same seed, same answer) until lengths, widths and gaps each vary by CV 0.5, the
 * far ends are staggered over 60u, and each of the three lines the capture script lays across the band (`LINES`) meets
 * four slits or more whose widths and whose gaps vary by more (0.54 and 0.6, 0.7 in a narrow band: the frame's perspective and the tooth take
 * some of it back) and that does not repeat itself (0.22 at most, of the
 * 0.35 allowed), in a band `span` u across at most, no slit longer than `reach` u. The longest pokes 8u past the edge.
 */
const drawn = new Map<string, Slit[]>()
export function drySlits(seed: number, span = 320, reach = 232): Slit[] {
  const key = `${seed}|${span}|${reach}`
  const hit = drawn.get(key)
  if (hit) return hit
  let a = seed >>> 0
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const pick = (lo: number, hi: number) => lo * (hi / lo) ** rnd() // even on a log scale
  // two kinds of each (a brush skips in long thin threads and in short broad ones): one even range varies too little
  const either = (a: [number, number], b: [number, number], share = 0.5) => pick(...(rnd() < share ? a : b))
  for (let tries = 0; tries < 400000; tries++) {
    const n = (span < 200 ? 5 : 6) + Math.floor(rnd() * 3)
    const len = Array.from({ length: n }, () => either([0.72 * reach, reach], [Math.max(30, 0.15 * reach), 0.39 * reach], 0.58))
    const wide = Array.from({ length: n }, () => either([2.8, 4.6], [9.5, 12.5]))
    const gap = Array.from({ length: n - 1 }, () => either([8, 30], [40, 84]))
    let x = 0
    const slits = len.map((l, i): Slit => {
      if (i) x += wide[i - 1] / 2 + gap[i - 1] + wide[i] / 2
      return { x, y: ((rnd() - 0.5) * 28 * reach) / 232, len: l, wide: wide[i], turn: (rnd() - 0.5) * 12 }
    })
    const far = slits.map((s) => s.y - s.len / 2)
    const lines = LINES.map((k) => crossing(slits, k))
    if (x + wide[0] / 2 + wide[n - 1] / 2 > span || cv(len) < 0.5 || cv(wide) < 0.5 || cv(gap) < 0.5 || Math.max(...far) - Math.min(...far) < Math.min(60, 0.3 * reach)) continue
    if (lines.some((l) => l.widths.length < 4 || cv(l.widths) < 0.54 || cv(l.inks) < (span < 200 ? 0.7 : 0.6) || Math.min(...l.inks) < 8)) continue
    if (LINES.some((k) => repeatAt(slits, k) > 0.22)) continue
    const shift = -8 - Math.min(...far)
    const out = slits.map((s) => ({ ...s, x: s.x - x / 2, y: s.y + shift }))
    drawn.set(key, out)
    return out
  }
  throw new Error(`no dry break for seed ${seed}`)
}

/**
 * Amendment 07 §1(d): the slits of one dry pass, the last third of a stroke: `span` u across the stroke, `reach` u back
 * from its end edge (y 0). Half of them or more open through the end edge (they run on past it, so the end is notched,
 * not tapered): the widest first, until they cover 32 to 58% of the band there; the others end short of it. At the
 * pass's start one slit's tip at most. A band of 100u or more holds five or six slits and meets amendment 06 §1's
 * comb law on the capture script's three lines; a narrower face holds two or three (too few for that law's count).
 */
export function passSlits(seed: number, span: number, reach: number): Slit[] {
  const key = `pass|${seed}|${Math.round(span)}|${Math.round(reach)}`
  const hit = drawn.get(key)
  if (hit) return hit
  let a = seed >>> 0
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const pick = (lo: number, hi: number) => lo * (hi / lo) ** rnd()
  // amendment 08 §1(b): five to nine slits; three to five under 80u wide (a board's edge of 20u: three hair slits)
  const n = span >= 150 ? 6 : span >= 80 ? 5 : 3
  const slim = span < 44
  let out: Slit[] = []
  for (let tries = 0; tries < 60000; tries++) {
    const wide = Array.from({ length: n }, () => (slim ? pick(2, 3.4) : rnd() < 0.5 ? pick(2.8, 4.6) : pick(9, 14)))
    const gap = Array.from({ length: n - 1 }, () => (slim ? pick(3.5, 7) : rnd() < 0.55 ? pick(7, 12) : pick(16, 34)))
    const total = wide.reduce((s, w) => s + w, 0) + gap.reduce((s, g) => s + g, 0)
    if (total > span) continue
    // the widest open through the end, until half the slits do and they cover a third of the band
    const order = wide.map((_, i) => i).sort((i, j) => wide[j] - wide[i])
    const open = new Set<number>()
    let cover = 0
    for (const i of order) if (open.size < Math.ceil(n / 2) || cover / total < 0.32) { open.add(i); cover += wide[i] }
    if (cover / total > 0.58) continue
    let x = -total / 2
    out = wide.map((w, i): Slit => {
      if (i) x += wide[i - 1] / 2 + gap[i - 1] + w / 2
      else x += w / 2
      const len = reach * (open.has(i) ? 0.55 + 0.4 * rnd() : 0.3 + 0.4 * rnd())
      // an open slit runs two thirds of its length past the edge: at the edge it is as wide as it gets
      const [near, far] = open.has(i) ? [len, -0.67 * len] : [6 + rnd() * 0.2 * reach + len, 6 + rnd() * 0.2 * reach]
      return { x, y: (near + far) / 2, len: near - far, wide: w, turn: (rnd() - 0.5) * 10 }
    })
    if (out.reduce((s, sl) => s + widthAt(sl, 0.94 * reach), 0) / total >= 0.08) continue
    if (n < 5) break
    const lines = LINES.map((k) => {
      const met = out.map((s) => ({ s, w: widthAt(s, k * reach) })).filter((m) => m.w >= 2)
      return { widths: met.map((m) => m.w), inks: met.slice(1).map((m, i) => m.s.x - m.w / 2 - (met[i].s.x + met[i].w / 2)) }
    })
    if (lines.some((l) => l.widths.length < 4 || cv(l.widths) < 0.5 || cv(l.inks) < 0.5 || Math.min(...l.inks) < 6)) continue
    break
  }
  drawn.set(key, out)
  return out
}
