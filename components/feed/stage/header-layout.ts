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

export function headerSolids(anchors: SpikeAnchors | null): Box[] {
  if (!anchors) return []
  if (anchors.solids) return [...(anchors.solids ?? [])]
  // shortcut: older scenes expose only these three boxes; use solids for the canopy and tea bounds when available.
  return ['crate', 'deck', 'lamp'].flatMap(name => {
    const min = anchors.objects[`${name}Min`], max = anchors.objects[`${name}Max`]
    return min && max ? [{ left: min.x, top: min.y, right: max.x, bottom: max.y }] : []
  })
}

export function placeHeader(root: HTMLElement, anchors: SpikeAnchors | null, u: number) {
  const obstacles = headerSolids(anchors)
  if (anchors && !anchors.solids && root.dataset.shot === 'MAIN') {
    // shortcut: measured MAIN envelopes for pre-solids scenes; replace these only if the frozen MAIN shot changes.
    const left = root.querySelector('.nd-block')!.getBoundingClientRect().left
    const known = [[1020, 20, 1300, 448], [1220, 316, 1628, 620]]
    if (/RAIN|CLEARING/.test(root.dataset.weather ?? '')) known.push([-32, 0, 1776, 260])
    for (const [x1, y1, x2, y2] of known) obstacles.push({ left: left + x1 * u, top: y1 * u, right: left + x2 * u, bottom: y2 * u })
  }
  const bounds = { left: 12 * u, top: 12 * u, right: innerWidth - 12 * u, bottom: innerHeight - 12 * u }
  const text = root.querySelector<HTMLElement>('.nd-rect')
  if (text) obstacles.push(text.getBoundingClientRect())
  const nodes = ['.nd-weather', '.nd-key-legend', '.nd-site-nav', '.nd-record-nav', '.nd-name-block', '.nd-cue', '.nd-back'].flatMap(selector => {
    const node = root.querySelector<HTMLElement>(selector)
    return node ? [node] : []
  })
  for (const node of nodes) { node.style.translate = 'none'; delete node.dataset.dock }
  for (const node of nodes) {
    // A blocked glass identity moves to the floor, not into the table's transparent front edge.
    if (anchors && node.matches('.nd-name-block') && root.dataset.head !== 'a' && obstacles.some(b => boxesMeet(node.getBoundingClientRect(), b, 16 * u))) node.dataset.dock = 'floor'
    const box = node.getBoundingClientRect(), next = clearPosition(box, obstacles, bounds, 16 * u)
    node.dataset.clear = String(!!next)
    if (next) node.style.translate = `${next.left - box.left}px ${next.top - box.top}px`
    const placed = next ?? box, reserve = node.matches('.nd-weather,.nd-key-legend') ? 8 * u : 0
    obstacles.push({ left: placed.left - reserve, top: placed.top - reserve, right: placed.right + reserve, bottom: placed.bottom + reserve })
  }
  root.dataset.solids = String(anchors?.solids !== undefined)
}
