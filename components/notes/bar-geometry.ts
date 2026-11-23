export type BarBand = { id: string; post: number; y: number; end: number }
const WORD_WIDTH = { projects: 94.3313, about: 70.0248, contact: 91.9058, ask: 37.1118, weather: 15.9088, night: 58.8886, day: 40.2936 }
export const barRadius = (x: number, y = 64) => Math.hypot(x + 320, y + 260)

/** Font advances measured at cap 18c; the pixel floors grow the bands, never squeeze the type. */
export function barLayout(c: number, width: number, index = true) {
  const wordScale = Math.max(1, 16 / (18 * c)), han = Math.max(20, 18 / c)
  const make = (gap: number) => {
    const bands: BarBand[] = [{ id: 'place', post: 48, y: 72, end: 288 }]
    for (const id of ['projects', 'about', 'contact', 'ask', 'weather', 'night', 'day'] as const) {
      const prior = bands.at(-1)!
      const post = prior.end + gap
      const glyph = ['projects', 'contact'].includes(id) ? 8 + 2 * han : ['ask', 'weather'].includes(id) ? 8 + han : 0
      bands.push({ id, post, y: 72, end: post + 26 + WORD_WIDTH[id] * wordScale + glyph })
    }
    bands.push({ id: 'records', post: bands.at(-1)!.end + gap, y: 72, end: bands.at(-1)!.end + gap + 26 + 9 * Math.max(44, 44 / c) })
    return bands
  }
  const gap = 48
  let bands = make(gap)
  // Move whole bands in the ruled order, keeping the room controls together on row two.
  const dropped = new Set<string>()
  for (const group of [['records'], ['night', 'day'], ['weather']]) {
    const first = bands.filter(b => !dropped.has(b.id))
    if (first.at(-1)!.end + 36 <= width / c - 40) break
    group.forEach(id => { if (bands.some(b => b.id === id)) dropped.add(id) })
  }
  let next = 48
  bands = bands.map(b => {
    if (!dropped.has(b.id)) return b
    const length = b.end - b.post, moved = { ...b, post: next, end: next + length, y: 144 }
    next = moved.end + gap
    return moved
  })
  const rings: { radius: number; weight: number; row: number; kind: string }[] = []
  for (const y of [72, 144]) {
    const row = bands.filter(b => b.y === y && (index || b.id !== 'records'))
    if (!row.length) continue
    rings.push({ radius: barRadius(row[0].post - 30, y - 8), weight: 1.5, row: y, kind: 'first' })
    row.slice(1).forEach((b, i) => {
      if (b.id === 'day') return
      const radius = barRadius((row[i].end + b.post) / 2, y - 8)
      rings.push({ radius, weight: 1.5, row: y, kind: b.id === 'weather' ? 'double' : 'separator' })
      // Amendment 09 §4: night exceeded 20%; the second ring goes after the tube, before glyphs to 20c.
    })
    // The index ends at a centred glyph, not its 44px target's right edge.
    const last = row.at(-1)!, end = last.end - (last.id === 'records' ? Math.max(44, 44 / c) / 2 - 10 : 0)
    // The rim reaches furthest right at the viewport's top, not at the baseline.
    const radius = barRadius(end + 28, 0) - 1.5 - 6
    rings.push({ radius, weight: 1.5, row: y, kind: 'rim' }, { radius: radius + 6, weight: 3, row: y, kind: 'rim' })
  }
  return { bands, rings, gap, height: [...dropped].some(id => id !== 'records' || index) ? 200 : 128 }
}

/** One fixed wash edge shared by every place and theme. */
export function barFoot(width = 7680, height = 128) {
  const base = height - 6
  let d = `M0 0H${width}V${base}`
  for (let x = width; x > 0; x -= 40) {
    const y = base + 4 * Math.sin(x * .047) + 2 * Math.sin(x * .093)
    d += `Q${x - 20} ${y.toFixed(3)} ${Math.max(0, x - 40)} ${(base + 4 * Math.sin((x - 40) * .047)).toFixed(3)}`
  }
  return d + 'Z'
}
