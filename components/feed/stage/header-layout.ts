import type { Box } from './silk'
import type { SpikeAnchors } from './han'

export const boxesMeet = (a: Box, b: Box, gap = 0) => a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap

/** Try the preferred position, then the nearest obstacle edge; never hide an unfittable label. */
export function clearPosition(box: Box, obstacles: Box[], bounds: Box, gap: number): Box | null {
  const w = box.right - box.left, h = box.bottom - box.top
  if (w > bounds.right - bounds.left || h > bounds.bottom - bounds.top) return null
  const clampX = (x: number) => Math.max(bounds.left, Math.min(bounds.right - w, x))
  const clampY = (y: number) => Math.max(bounds.top, Math.min(bounds.bottom - h, y))
  const xs = [...new Set([box.left, bounds.left, bounds.right - w, ...obstacles.flatMap(b => [b.left - gap - w, b.right + gap])].map(clampX))]
  const ys = [...new Set([box.top, bounds.top, bounds.bottom - h, ...obstacles.flatMap(b => [b.top - gap - h, b.bottom + gap])].map(clampY))]
  let best: Box | null = null, distance = Infinity
  for (const left of xs) for (const top of ys) {
    const next = { left, top, right: left + w, bottom: top + h }
    const d = (left - box.left) ** 2 + (top - box.top) ** 2
    if (d < distance && !obstacles.some(b => boxesMeet(next, b, gap - .01))) { best = next; distance = d }
  }
  return best
}

export function headerSolids(anchors: SpikeAnchors | null, fixed = false): Box[] {
  if (!anchors) return []
  if (anchors.solids) return anchors.solids.filter(s => !fixed || (!s.name.startsWith('roof') && s.name !== 'canopy'))
  // shortcut: older scenes expose only these three boxes; use solids for the canopy and tea bounds when available.
  return ['crate', 'deck', 'lamp'].flatMap(name => {
    const min = anchors.objects[`${name}Min`], max = anchors.objects[`${name}Max`]
    return min && max ? [{ left: min.x, top: min.y, right: max.x, bottom: max.y }] : []
  })
}

export function placeHeader(root: HTMLElement, anchors: SpikeAnchors | null, u: number) {
  root.style.removeProperty('--nd-level-one')
  const title = root.querySelector<HTMLElement>('.nd-deck-title h1')
  if (title && root.dataset.head === 'b' && root.dataset.face === '4') {
    title.style.fontSize = ''
    title.style.whiteSpace = 'nowrap'
    const size = parseFloat(getComputedStyle(title).fontSize)
    const cap = size * Number(getComputedStyle(root).getPropertyValue('--nd-cap-ratio')) / u
    const range = document.createRange()
    range.selectNodeContents(title)
    for (const scale of [1, .95, .9, .85]) {
      title.style.fontSize = `${size * scale}px`
      root.style.setProperty('--nd-level-one', String(cap * scale))
      title.dataset.scale = String(scale)
      if (range.getBoundingClientRect().width <= title.getBoundingClientRect().width) break
    }
    title.style.whiteSpace = ''
  }
  const fixed = root.dataset.head === 'b'
  const obstacles = headerSolids(anchors, fixed)
  if (anchors && !anchors.solids && root.dataset.shot === 'MAIN') {
    // shortcut: measured MAIN envelopes for pre-solids scenes; replace these only if the frozen MAIN shot changes.
    const left = root.querySelector('.nd-block')!.getBoundingClientRect().left
    const known = [[1020, 20, 1300, 448], [1220, 316, 1628, 620]]
    if (!fixed && /RAIN|CLEARING/.test(root.dataset.weather ?? '')) known.push([-32, 0, 1776, 260])
    for (const [x1, y1, x2, y2] of known) obstacles.push({ left: left + x1 * u, top: y1 * u, right: left + x2 * u, bottom: y2 * u })
  }
  const bounds = { left: 12 * u, top: 12 * u, right: innerWidth - 12 * u, bottom: innerHeight - 12 * u }
  const overhead = fixed && ['DECK', 'ASK', 'T3'].includes(root.dataset.shot ?? '')
  const blockLeft = root.querySelector('.nd-block')!.getBoundingClientRect().left
  // The CLEAR envelope is a layout rail, not a moving camera projection.
  const clearPlinth = { left: blockLeft + (root.dataset.shot === 'T3' ? 445 : 767) * u, top: 32 * u, right: blockLeft + 1720 * u, bottom: innerHeight + 100 * u }
  const plinth = anchors?.solids?.find(s => s.name === 'plinth') ?? clearPlinth
  root.dataset.plinth = overhead ? JSON.stringify(plinth) : ''
  const text = root.querySelector<HTMLElement>('.nd-rect')
  if (text) obstacles.push(text.getBoundingClientRect())
  const nodes = ['.nd-weather', '.nd-key-legend', '.nd-site-nav', '.nd-record-nav', '.nd-name-block', '.nd-cue', '.nd-back'].flatMap(selector => {
    const node = root.querySelector<HTMLElement>(selector)
    return node ? [node] : []
  })
  for (const node of nodes) { node.style.translate = 'none'; delete node.dataset.dock }
  if (fixed) {
    // Header b stays on its CLEAR rails; only the crate's cue follows live geometry.
    const weather = root.querySelector<HTMLElement>('.nd-weather')!
    const legend = root.querySelector<HTMLElement>('.nd-key-legend')
    if (overhead) {
      const box = weather.getBoundingClientRect(), right = Math.min(bounds.right, clearPlinth.left - 16 * u)
      const left = right - box.width
      const foot = root.querySelector<HTMLElement>('.nd-loop') ?? legend
      const top = legend && left < legend.getBoundingClientRect().right + 24 * u
        ? (foot?.getBoundingClientRect().top ?? box.top) - 16 * u - box.height : box.top
      weather.style.translate = `${left - box.left}px ${top - box.top}px`
    }
    const cue = root.querySelector<HTMLElement>('.nd-cue')
    if (cue) {
      const box = cue.getBoundingClientRect()
      const reserved = nodes.filter(node => node !== cue).map(node => node.getBoundingClientRect())
      const next = clearPosition(box, [...obstacles, ...reserved], bounds, 16 * u)
      if (next) cue.style.translate = `${next.left - box.left}px ${next.top - box.top}px`
    }
    for (const node of nodes) delete node.dataset.clear
    root.dataset.solids = String(anchors?.solids !== undefined)
    return
  }
  for (const node of nodes) {
    // A blocked glass identity moves to the floor, not into the table's transparent front edge.
    if (anchors && node.matches('.nd-name-block') && root.dataset.head !== 'a' && obstacles.some(b => boxesMeet(node.getBoundingClientRect(), b, 16 * u))) node.dataset.dock = 'floor'
    const limit = overhead && node.matches('.nd-weather,.nd-record-nav') ? { ...bounds, right: Math.min(bounds.right, plinth.left - 16 * u) } : bounds
    const box = node.getBoundingClientRect(), next = clearPosition(box, obstacles, limit, 16 * u)
    node.dataset.clear = String(!!next)
    if (next) node.style.translate = `${next.left - box.left}px ${next.top - box.top}px`
    const placed = next ?? box, reserve = node.matches('.nd-weather,.nd-key-legend') ? 8 * u : 0
    obstacles.push({ left: placed.left - reserve, top: placed.top - reserve, right: placed.right + reserve, bottom: placed.bottom + reserve })
  }
  root.dataset.solids = String(anchors?.solids !== undefined)
}
