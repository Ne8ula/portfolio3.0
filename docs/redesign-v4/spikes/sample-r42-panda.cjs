// R42 scene, offline: the owner's painting (refs/owner/d13-2-ink-stroke-panda.png) sampled into particle seats for the ASK figure.
// Every particle is seated on real ink of the painting and lies the way the brush ran there; nothing of the bitmap ships.
// The generator of components/feed/scene/figure-ink.ts (R42 ambient: installed here from the local captures folder, so that the seats can be made again from
// the checkpoint). Run it from the repository root:
//   node docs/redesign-v4/spikes/sample-r42-panda.cjs          ->  writes figure-ink.ts, and two preview PNGs of the particles into captures/r42/scene/ (local only)
//   node docs/redesign-v4/spikes/sample-r42-panda.cjs --check  ->  writes nothing: exits 0 if figure-ink.ts is byte for byte what it would write, 1 if not
// It needs the owner's painting where he supplied it, docs/redesign-v4/refs/owner/d13-2-ink-stroke-panda.png (736 by 946 px; local only, never committed), and
// `sharp`, already in the project. It is deterministic: one seed, no clock. How the seats are stood and moved is gourd.ts; nothing here knows the scene.
const sharp = require('sharp')
const fs = require('fs')
const SRC = 'docs/redesign-v4/refs/owner/d13-2-ink-stroke-panda.png'
const OUT = (process.argv.find((a) => a.startsWith('--out=')) ?? '--out=components/feed/scene/figure-ink.ts').slice(6) // (--out=<file>: a scratch copy, to link gourd.ts against before both are installed)
const HERE = 'docs/redesign-v4/captures/r42/scene/'
const CHECK = process.argv.includes('--check')
if (!fs.existsSync(SRC)) { console.error(`the painting is not at ${SRC}: it is the owner's and stays local; put his file there and run this again`); process.exit(1) }

/** the four body gestures, painting px: where the brush lands to where it leaves (a cubic each) */
const G = {
  back: [[528, 250], [640, 300], [700, 470], [610, 610]],
  arm: [[435, 208], [600, 250], [400, 440], [245, 640]],
  haunch: [[285, 785], [350, 640], [500, 560], [560, 700]],
  tail: [[545, 330], [560, 520], [300, 640], [78, 826]],
}
const HAUNCH = [[262, 805], [258, 740], [330, 668], [420, 612], [500, 585], [578, 618], [590, 722], [520, 765], [300, 808]]
const BACK = [[520, 232], [560, 246], [640, 320], [690, 450], [690, 625], [588, 645], [572, 560], [588, 470], [574, 390], [546, 332], [527, 290]]
const inPoly = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i]; const [xj, yj] = poly[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c } return c }
const bez = (P, u) => { const v = 1 - u; return [v * v * v * P[0][0] + 3 * v * v * u * P[1][0] + 3 * v * u * u * P[2][0] + u * u * u * P[3][0], v * v * v * P[0][1] + 3 * v * v * u * P[1][1] + 3 * v * u * u * P[2][1] + u * u * u * P[3][1]] }
const nearest = (P, x, y) => { let [best, at] = [1e9, 0]; for (let i = 0; i <= 64; i++) { const q = bez(P, i / 64); const d = Math.hypot(q[0] - x, q[1] - y); if (d < best) { best = d; at = i / 64 } } return { d: best, u: at } }
const tangent = (P, u) => { const [a, b] = [bez(P, Math.max(0, u - 0.02)), bez(P, Math.min(1, u + 0.02))]; return Math.atan2(b[1] - a[1], b[0] - a[0]) }
let seed = 20261127
const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }

;(async () => {
  const { data, info } = await sharp(SRC).greyscale().raw().toBuffer({ resolveWithObject: true })
  const [W, H] = [info.width, info.height]
  const D = new Float32Array(W * H)
  for (let i = 0; i < W * H; i++) D[i] = Math.min(1, Math.max(0, (235 - data[i]) / 190))
  const at = (x, y) => { // bilinear
    if (x < 0 || y < 0 || x > W - 1.001 || y > H - 1.001) return 0
    const [x0, y0] = [Math.floor(x), Math.floor(y)]; const [fx, fy] = [x - x0, y - y0]; const i = y0 * W + x0
    return (D[i] * (1 - fx) + D[i + 1] * fx) * (1 - fy) + (D[i + W] * (1 - fx) + D[i + W + 1] * fx) * fy
  }
  const INK = 0.42
  const B = new Uint8Array(W * H)
  for (let i = 0; i < W * H; i++) B[i] = D[i] > INK ? 1 : 0
  // thickness: chamfer distance to the ground, px
  const dt = new Float32Array(W * H)
  for (let i = 0; i < W * H; i++) dt[i] = B[i] ? 1e6 : 0
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (dt[i]) dt[i] = Math.min(dt[i], dt[i - 1] + 1, dt[i - W] + 1, dt[i - W - 1] + 1.414, dt[i - W + 1] + 1.414) }
  for (let y = H - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; if (dt[i]) dt[i] = Math.min(dt[i], dt[i + 1] + 1, dt[i + W] + 1, dt[i + W + 1] + 1.414, dt[i + W - 1] + 1.414) }
  // the way the brush ran: the structure tensor's quiet direction
  const box = (src, r) => { const tmp = new Float32Array(W * H); const out = new Float32Array(W * H); for (let y = 0; y < H; y++) { let s = 0; for (let x = -r; x < W; x++) { if (x + r < W) s += src[y * W + x + r]; if (x - r - 1 >= 0) s -= src[y * W + x - r - 1]; if (x >= 0) tmp[y * W + x] = s / (2 * r + 1) } } for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y < H; y++) { if (y + r < H) s += tmp[(y + r) * W + x]; if (y - r - 1 >= 0) s -= tmp[(y - r - 1) * W + x]; if (y >= 0) out[y * W + x] = s / (2 * r + 1) } } return out }
  const S = box(D, 1)
  const [Jxx, Jyy, Jxy] = [new Float32Array(W * H), new Float32Array(W * H), new Float32Array(W * H)]
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; const gx = S[i + 1] - S[i - 1]; const gy = S[i + W] - S[i - W]; Jxx[i] = gx * gx; Jyy[i] = gy * gy; Jxy[i] = gx * gy }
  const [Axx, Ayy, Axy] = [box(box(Jxx, 3), 3), box(box(Jyy, 3), 3), box(box(Jxy, 3), 3)]
  // drops: small round islands of ink
  const label = new Int32Array(W * H).fill(-1)
  const comps = []
  for (let i0 = 0; i0 < W * H; i0++) {
    if (!B[i0] || label[i0] >= 0) continue
    const c = { n: 0, sx: 0, sy: 0, x0: 1e9, x1: -1, y0: 1e9, y1: -1 }
    const stack = [i0]; label[i0] = comps.length
    while (stack.length) { const i = stack.pop(); const [x, y] = [i % W, (i / W) | 0]; c.n++; c.sx += x; c.sy += y; c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const [nx, ny] = [x + dx, y + dy]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const j = ny * W + nx; if (B[j] && label[j] < 0) { label[j] = comps.length; stack.push(j) } } }
    comps.push(c)
  }
  const drop = comps.map((c) => { const span = Math.max(c.x1 - c.x0, c.y1 - c.y0) + 1; const round = c.n / (Math.PI * span * span * 0.25); return c.n >= 4 && (c.n <= 700 ? round > 0.5 : c.n <= 1300 && round > 0.8) }) // (the large drop by the mouth is 942 px and round; the mouth dab, 1,106 px, is not)
  // which mark a place of the painting belongs to (contract.ts FigureMark's order; 10: a drop)
  const armX = (y) => { let best = 1e9; let bx = 0; for (let i = 0; i <= 64; i++) { const q = bez(G.arm, i / 64); if (Math.abs(q[1] - y) < best) { best = Math.abs(q[1] - y); bx = q[0] } } return bx }
  const markOf = (x, y) => {
    if (y < 300 && x < 300) return x < 170 ? 1 : 0
    if (y < 438 && x < 118 && y >= 300) return 3
    if (y < 420 && x < 222 && y >= 300) return 2
    if (y >= 438 && y < 506 && x < 180) return x >= 124 && y >= 461 ? 5 : 4
    if (inPoly(HAUNCH, x, y)) return 8
    if (inPoly(BACK, x, y)) return 6
    const thin = dt[Math.round(y) * W + Math.round(x)] < 4.5
    if (thin && (x > armX(y) - 10 || y > 625)) return 9
    return 7
  }
  // each head dab's own way: the long axis of its ink
  const dab = Array.from({ length: 6 }, () => ({ n: 0, sx: 0, sy: 0, xx: 0, yy: 0, xy: 0 }))
  for (let y = 0; y < 510; y++) for (let x = 0; x < 300; x++) { if (!B[y * W + x] || drop[label[y * W + x]]) continue; const m = markOf(x, y); if (m > 5) continue; const d = dab[m]; d.n++; d.sx += x; d.sy += y; d.xx += x * x; d.yy += y * y; d.xy += x * y }
  const dabs = dab.map((d) => { const [cx, cy] = [d.sx / d.n, d.sy / d.n]; const [a, b, c] = [d.xx / d.n - cx * cx, d.yy / d.n - cy * cy, d.xy / d.n - cx * cy]; return { at: [cx, cy], ang: 0.5 * Math.atan2(2 * c, a - b), n: d.n } })
  const KEY = ['back', 'arm', 'haunch', 'tail']
  const wayAt = (x, y, m) => {
    const i = Math.round(y) * W + Math.round(x)
    const base = m < 6 ? dabs[m].ang : tangent(G[KEY[m - 6]], nearest(G[KEY[m - 6]], x, y).u)
    const [a, b, c] = [Axx[i], Ayy[i], Axy[i]]
    const coh = Math.hypot(a - b, 2 * c) / Math.max(1e-9, a + b)
    if (dt[i] > 6 || coh < 0.35 || a + b < 1e-4) return base
    let th = 0.5 * Math.atan2(2 * c, a - b) + Math.PI / 2
    // (one sense: the brush's own)
    while (th - base > Math.PI / 2) th -= Math.PI
    while (base - th > Math.PI / 2) th += Math.PI
    return th
  }
  const run = (x, y, dx, dy, max) => { let d = 0; while (d < max && at(x + dx * (d + 0.5), y + dy * (d + 0.5)) > 0.36) d += 0.5; return d }
  // R42 revision (the first reading: "the main diagonal/haunch are too chunky and uniformly chipped ... compared with the deliberate broad wet endpoint and continuous
  // tapered white bristle channels of the original"): two kinds of fleck. In a loaded land (4.5 px or more from open ground) a broad one, as wide as the land lets it
  // be, so the wet mass is one cover with no cut in it; everywhere else a bristle's own fleck: long, as thin as the hair it lies on (1.3 px at the least), and never
  // laid across a channel of open ground: a fleck whose lens would hold ground is drawn in until it does not. How wet is the ink's own darkness there, not its width:
  // a thin black hair is as dark as the land beside it
  const Dm = box(D, 2)
  const cover = new Uint8Array(W * H)
  const shuffled = (list) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]] } return list }
  const inked = []
  for (let i = 0; i < W * H; i++) if (B[i] && !drop[label[i]]) inked.push(i)
  /** the share of a fleck's lens that lies on open ground */
  const bare = (x, y, dx, dy, hl, hw) => { let [n, off] = [0, 0]; for (let t = -0.9; t <= 0.91; t += 0.15) for (let c = -0.8; c <= 0.81; c += 0.4) { const k = c * hw * (1 - Math.abs(t) ** 3); n++; if (at(x + dx * hl * t - dy * k, y + dy * hl * t + dx * k) < 0.3) off++ } return off / n }
  const out = []
  const lay = (i, land) => {
    let [x, y] = [i % W, (i / W) | 0]
    const m = markOf(x, y)
    const th = wayAt(x, y, m)
    const [dx, dy] = [Math.cos(th), Math.sin(th)]
    const reach = land ? 20 : 30
    const [a, b] = [run(x, y, dx, dy, reach), run(x, y, -dx, -dy, reach)]
    const pick = land ? 20 + 10 * rnd() : 16 + 15 * rnd()
    let long = Math.min(a + b, pick)
    if (a + b < pick) { x += (dx * (a - b)) / 2; y += (dy * (a - b)) / 2 }
    const across = land ? 8 : 3
    const [c, d] = [run(x, y, -dy, dx, across), run(x, y, dy, -dx, across)]
    const wpick = land ? 9 + 5 * rnd() : 2.6 + 1.6 * rnd()
    let wide = Math.min(c + d, wpick)
    if (c + d < wpick) { x += (-dy * (c - d)) / 2; y += (dx * (c - d)) / 2 }
    wide = Math.max(1.3, wide)
    for (let k = 0; k < 5 && bare(x, y, dx, dy, long / 2, wide / 2) > 0.06; k++) { wide = Math.max(1.3, wide * 0.8); if (k > 1) long *= 0.85 }
    long = Math.max(wide, long)
    const room = Math.max(0, Math.min(a, b) - (a + b < pick ? (a + b) / 2 : long / 2))
    const at3 = (f) => f(x, y) + f(x + dx * long * 0.25, y + dy * long * 0.25) + f(x - dx * long * 0.25, y - dy * long * 0.25)
    const dark = at3((u, v) => Dm[Math.min(H - 1, Math.max(0, Math.round(v))) * W + Math.min(W - 1, Math.max(0, Math.round(u)))]) / 3
    const wet = Math.min(1, (land ? 0.25 : 0) + smooth(0.34, 0.8, dark))
    out.push({ x, y, th, long, wide, room, wet, m })
    // what it covers: a little less than its own lens, so neighbours overlap and no ground shows in a wet land
    const [hl, hw] = [long / 2, wide / 2]
    const r = Math.ceil(hl + 1)
    for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) {
      const [px, py] = [Math.round(x) + u, Math.round(y) + v]
      if (px < 0 || py < 0 || px >= W || py >= H) continue
      const [al, ac] = [Math.abs(u * dx + v * dy) / hl, Math.abs(-u * dy + v * dx) / hw]
      if (al <= (land ? 0.8 : 0.92) && ac <= (land ? 0.7 : 0.86) * (1 - al * al * al)) cover[py * W + px] = 1
    }
  }
  for (const i of shuffled(inked.filter((i) => dt[i] >= 4.5))) if (!cover[i]) lay(i, true)
  for (const i of shuffled(inked.slice())) if (!cover[i]) lay(i, false)
  // the drops: one round particle each (its length is its diameter); the large one by the mouth is laid as the marks are
  comps.forEach((c, k) => {
    if (!drop[k]) return
    const [cx, cy] = [c.sx / c.n, c.sy / c.n]
    if (cy < 510 && cx < 300 && !(cx > 300 || cy < 150)) { if (markOf(cx, cy) < 6 && c.n < 12) return } // (a speck of a dab's own ragged edge)
    const dia = Math.max(2.4, 2 * Math.sqrt(c.n / Math.PI) * 1.06)
    out.push({ x: cx, y: cy, th: 0, long: dia, wide: Math.min(dia, 14), room: 0, wet: 1, m: 10, comp: k })
  })
  const n = out.length
  const buf = Buffer.alloc(n * 8)
  out.forEach((p, k) => {
    const o = k * 8
    buf.writeUInt16LE(Math.round(p.x * 64), o)
    buf.writeUInt16LE(Math.round(p.y * 64), o + 2)
    buf[o + 4] = Math.round((((p.th % Math.PI) + Math.PI) % Math.PI) / Math.PI * 256) & 255
    buf[o + 5] = Math.min(255, Math.round(p.long * 8))
    buf[o + 6] = (Math.min(15, Math.max(0, Math.round(Math.log(p.wide / 1.2) / Math.log(1.18)))) << 4) | Math.min(15, Math.round(p.room))
    buf[o + 7] = (Math.min(15, Math.round(p.wet * 15)) << 4) | p.m
  })
  const byMark = Array.from({ length: 11 }, (_, m) => out.filter((p) => p.m === m).length)
  const b64 = buf.toString('base64')
  const lines = b64.match(/.{1,160}/g).map((l) => `  '${l}',`).join('\n')
  // R42 ink pressure (the reading: the loaded strokes "more uniformly solid than the painting's pressure-varied ink"; "several isolated drops also read as clean
  // digital circles"). Two things more of the painting, beside the seats and after them: the seats above are written as they were, byte for byte.
  // 1. R42 matte ink (briefs/r42-matte-ink.md; the readings: one value a stroke was "flat", two greys a fleck showed "facets", a field of 8 px "clouds", that field
  // with its hairs kept along the brush "repeated, relief-like ridges"; the painting's load is "near-black and matte", its variation "irregular and low contrast").
  // Measured inside the forelimb's and the haunch's loaded land (captures/r42/matte-ink/audit.cjs: 0 full ink, 1 bare paper, in L*), the painting at a laptop's size
  // has its median at 0.014 and 0.07 and its 95th percentile at 0.14 and 0.17; two px apart it differs by 0.013 and 0.023, the same every way. So there is one field
  // and no rule: the painting's own value on that axis, on a grid of CELL px (a frame px or two: its grain is the painting's, with no direction of ours), for the arm
  // and the haunch, the same for every fleck that lies there. Each node is the ink about it and only the ink: a px counts by a bell 0.7 CELL px wide (wider, and the grain two px apart was half the painting's) and by how deep it lies
  // in the ink (hardly at its edge, wholly 2.5 px in), and a px at the edge by its darkest neighbour (a hair's own ink, not its soft edge): the painting's ink is as
  // dark at its edge as inside it, and a field that took the edge's grey stood a pale rim round every land (measured: the excess was all there). Robust ends: full ink
  // is the 1st percentile of the land well inside its edge (6 px), paper its median; a byte of 255 is TOP of the way to paper. A node with no ink in reach takes the
  // mean of its neighbours that have, RINGS nodes out (as far as a fleck slides); past that 0. gourd.ts reads it between the nodes and prints it as it is.
  const [CELL, TOP, RINGS] = [2, 0.5, 4]
  const lstar = (grey) => { const c = grey / 255; const y = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y }
  const nth = (list, share) => { const s = Float64Array.from(list).sort(); return s[Math.round(share * (s.length - 1))] }
  const share = (i) => Math.min(1, Math.max(0, (lstar(data[i]) - fullInk) / (paper - fullInk)))
  const [fullInk, paper] = [nth(Array.from(data).filter((_, i) => dt[i] >= 6).map(lstar), 0.01), nth(Array.from(data).filter((v) => v > 235).map(lstar), 0.5)]
  const body = out.filter((p) => p.m === 7 || p.m === 8)
  const ends = (f, snap) => [Math.floor(Math.min(...body.map((p) => f(p) - p.long / 2)) / CELL) - 1, Math.ceil(Math.max(...body.map((p) => f(p) + p.long / 2)) / CELL) + 1].map((v) => v * snap)
  const [[gx0, gx1], [gy0, gy1]] = [ends((p) => p.x, CELL), ends((p) => p.y, CELL)]
  const [gw, gh] = [(gx1 - gx0) / CELL + 1, (gy1 - gy0) / CELL + 1]
  const field = new Float32Array(gw * gh).fill(-1)
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const [cx, cy, r] = [gx0 + i * CELL, gy0 + j * CELL, 2 * CELL]
    let [k, s] = [0, 0]
    for (let y = Math.max(0, cy - r); y <= Math.min(H - 1, cy + r); y++) for (let x = Math.max(0, cx - r); x <= Math.min(W - 1, cx + r); x++) {
      if (!B[y * W + x] || drop[label[y * W + x]]) continue
      const [i, w] = [y * W + x, Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (0.25 * CELL * CELL)) * (0.02 + smooth(0.5, 2.5, dt[y * W + x]))]
      let least = 1
      if (dt[i] < 3) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (x + dx >= 0 && y + dy >= 0 && x + dx < W && y + dy < H) least = Math.min(least, share(i + dy * W + dx)) }
      const own = smooth(1, 3, dt[i])
      k += w; s += w * (own * share(i) + (1 - own) * least)
    }
    if (k > 0.02) field[j * gw + i] = Math.min(255, (255 * s) / (k * TOP))
  }
  for (let ring = 0; ring < RINGS; ring++) {
    const was = field.slice()
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      if (was[j * gw + i] >= 0) continue
      let [k, s] = [0, 0]
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const [x, y] = [i + dx, j + dy]; if (x >= 0 && y >= 0 && x < gw && y < gh && was[y * gw + x] >= 0) { k++; s += was[y * gw + x] } }
      if (k) field[j * gw + i] = s / k
    }
  }
  const pressLines = Buffer.from(Array.from(field, (v) => Math.max(0, Math.round(v)))).toString('base64').match(/.{1,160}/g).map((l) => `  '${l}',`).join('\n')
  // 2. The largest drops as they pooled (5 px across or more: R42 final brush took in the drop beside the mouth dab, 5.1 px): the ink's long axis, and how far the ink reaches from the drop's middle evenly round from that
  // axis (eight ways; sixteen for a drop 14 px across or more, whose edge is seen): the radius of a round sector of the same ink (the ink's own cover, its soft edge
  // counted by its share)
  const pools = []
  out.forEach((p, k) => {
    if (p.m !== 10 || p.long < 5) return
    const c = comps[p.comp]
    const mine = (x, y) => x >= 0 && y >= 0 && x < W && y < H && label[y * W + x] === p.comp
    const px = []
    for (let y = c.y0 - 1; y <= c.y1 + 1; y++) for (let x = c.x0 - 1; x <= c.x1 + 1; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue
      let near = false
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (mine(x + dx, y + dy)) near = true
      if (mine(x, y) || (near && !B[y * W + x])) px.push([x - p.x, y - p.y, D[y * W + x]])
    }
    let [a, b, d] = [0, 0, 0]
    for (const [dx, dy, q] of px) { a += q * dx * dx; b += q * dy * dy; d += q * dx * dy }
    const axis = 0.5 * Math.atan2(2 * d, a - b)
    const ways = p.long >= 24 ? 32 : p.long >= 14 ? 16 : 8 // (R42 final brush: 32 for the large drop at the foot, whose lobes sixteen sectors averaged away)
    const step = (2 * Math.PI) / ways
    const area = new Array(ways).fill(0)
    for (const [dx, dy, q] of px) area[((Math.round((Math.atan2(dy, dx) - axis) / step) % ways) + ways) % ways] += q
    pools.push([k, +axis.toFixed(3), ...area.map((q) => +Math.sqrt((2 * q) / step).toFixed(2))])
  })
  const v = (p) => `[${p.map((q) => `[${q[0]}, ${q[1]}]`).join(', ')}]`
  const text = `// Redesign v4, R42: the ASK figure's seats, sampled offline from the owner's painting (refs/owner/d13-2-ink-stroke-panda.png, ${W} by ${H} px).
// GENERATED by docs/redesign-v4/spikes/sample-r42-panda.cjs: never hand-edit. To make it again, from the repository root: node docs/redesign-v4/spikes/sample-r42-panda.cjs
// (--check compares and writes nothing; the painting is local only). No pixel of the painting is here: each particle is a place where the
// painting carries ink, the way the brush ran there, its size, how wet, how far it may travel along its own way before it meets open ground, and its mark.
// Eight bytes a particle: x, y (uint16, px * 64, little endian), its bearing (uint8, of pi, the painting's y down), its length (uint8, px * 8),
// its width over its room (4 bits each: the width 1.2 px times 1.18 a step; the room px), how wet over its mark (4 bits each; contract.ts FigureMark's order, 10: a drop).
// A drop (mark 10) is round: its length is its diameter.
// R42 ink pressure and matte ink, beside the seats (which stand as they were): \`pools\`, the largest drops as they pooled; and \`press\` with figurePress, the
// painting's own ink value under the arm and the haunch on a fine grid, ink only: one field for every fleck that lies there.
// No three.js here.

/** painting px: its size, the gourd's mouth in it (where the dry bristles run out), and mm a px as the figure stands */
export const FIGURE_INK = {
  size: [${W}, ${H}],
  mouth: [78, 826],
  scale: 0.82,
  count: ${n},
  /** how many particles each mark has: two ears, two patches, nose, mouth, back, arm, haunch, tail, drops */
  byMark: [${byMark.join(', ')}],
  /** each head dab's middle and its ink's long axis (rad, y down): far ear, near ear, far patch, near patch, nose, mouth */
  dabs: [${dabs.map((d) => `[${d.at[0].toFixed(1)}, ${d.at[1].toFixed(1)}, ${d.ang.toFixed(3)}]`).join(', ')}],
  /** the four body gestures as cubics, from where the brush lands to where it leaves: back, arm, haunch, tail */
  gestures: [${KEY.map((k) => v(G[k])).join(', ')}],
  /** the largest drops as they pooled, each: its seat, its ink's long axis (rad, y down), and how far its ink reaches from its middle (px) evenly round from that axis: eight ways, sixteen for a drop 14 px across or more, thirty-two for one of 24 */
  pools: [${pools.map((p) => `[${p.join(', ')}]`).join(', ')}],
  /** R42 matte ink: the ink's value under the arm and the haunch (figurePress): its first node's place (painting px), the px between nodes, how many nodes each way, and how far toward bare paper a byte of 255 is (0: the painting's full ink; in L*) */
  press: { at: [${gx0}, ${gy0}], cell: ${CELL}, size: [${gw}, ${gh}], top: ${TOP} },
} as const

const DATA = [
${lines}
].join('')

export type FigureSeat = { x: number; y: number; ang: number; long: number; wide: number; room: number; wet: number; mark: number }
/** the seats in the painting's own px (y down), in the generator's order */
export function figureSeats(): FigureSeat[] {
  const raw = atob(DATA)
  if (raw.length !== FIGURE_INK.count * 8) throw new Error('figure-ink: the seats are cut short: generate the file again')
  const at = (i: number) => raw.charCodeAt(i)
  return Array.from({ length: FIGURE_INK.count }, (_, k) => {
    const o = k * 8
    return { x: (at(o) | (at(o + 1) << 8)) / 64, y: (at(o + 2) | (at(o + 3) << 8)) / 64, ang: (at(o + 4) / 256) * Math.PI, long: at(o + 5) / 8, wide: 1.2 * 1.18 ** (at(o + 6) >> 4), room: at(o + 6) & 15, wet: (at(o + 7) >> 4) / 15, mark: at(o + 7) & 15 }
  })
}

const PRESS = [
${pressLines}
].join('')

/** R42 matte ink: the painting's own ink value (0 its full ink, 255 FIGURE_INK.press.top of the way to bare paper) at each node of FIGURE_INK.press, a row of nodes after a row, from the top: one field for every fleck of the arm and the haunch */
export function figurePress(): Uint8Array {
  const out = Uint8Array.from(atob(PRESS), (c) => c.charCodeAt(0))
  if (out.length !== FIGURE_INK.press.size[0] * FIGURE_INK.press.size[1]) throw new Error('figure-ink: the pressure field is cut short: generate the file again')
  return out
}
`
  if (CHECK) {
    const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === text
    console.log(same ? `${OUT} is byte for byte what this script writes (${n} particles)` : `${OUT} is NOT what this script writes: run it without --check, or find what edited the file`)
    process.exit(same ? 0 : 1)
  }
  fs.writeFileSync(OUT, text)
  fs.mkdirSync(HERE, { recursive: true })
  // preview: the particles alone, ink on paper, at the painting's size and at a laptop's (0.583)
  const P = new Float32Array(W * H)
  for (const p of out) {
    const [dx, dy, hl, hw] = [Math.cos(p.th), Math.sin(p.th), p.long / 2, p.wide / 2]
    const r = Math.ceil(hl + 1)
    for (let v2 = -r * 2; v2 <= r * 2; v2++) for (let u2 = -r * 2; u2 <= r * 2; u2++) {
      const [px, py] = [Math.floor(p.x + u2 / 2), Math.floor(p.y + v2 / 2)]
      if (px < 0 || py < 0 || px >= W || py >= H) continue
      const [al, ac] = [Math.abs((u2 / 2) * dx + (v2 / 2) * dy) / hl, Math.abs((-u2 / 2) * dy + (v2 / 2) * dx) / hw]
      if (al <= 1 && ac <= 1 - al * al * al) P[py * W + px] = Math.min(1, P[py * W + px] + 0.25 * (p.m === 10 ? 1 : 0.55 + 0.45 * p.wet))
    }
  }
  const img = Buffer.alloc(W * H)
  for (let i = 0; i < W * H; i++) img[i] = Math.round(255 * (1 - Math.min(1, P[i])))
  await sharp(img, { raw: { width: W, height: H, channels: 1 } }).png().toFile(HERE + 'preview-particles.png')
  await sharp(img, { raw: { width: W, height: H, channels: 1 } }).resize(Math.round(W * 0.583)).png().toFile(HERE + 'preview-particles-laptop.png')
  // how much of the painting's ink the seats cover, and how much of what they cover is ground
  let [ink, hit, spill, on] = [0, 0, 0, 0]
  for (let i = 0; i < W * H; i++) { if (B[i]) { ink++; if (P[i] > 0.2) hit++ } if (P[i] > 0.2) { on++; if (D[i] < 0.15) spill++ } }
  console.log(JSON.stringify({ particles: n, byMark, bytes: buf.length, inkPx: ink, covered: +(hit / ink).toFixed(3), spill: +(spill / on).toFixed(3), drops: drop.filter(Boolean).length }))
})().catch((e) => { console.error(e); process.exit(1) })
