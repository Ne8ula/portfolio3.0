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

export function cartridgeBox(anchors: SpikeAnchors | null, u: number): Box | null {
  const solid = anchors?.solids?.find(s => s.name === 'cartridge')
  if (solid) return solid
  const tip = anchors?.objects.stylus
  return tip ? { left: tip.x - 60 * u, top: tip.y - 60 * u, right: tip.x + 60 * u, bottom: tip.y + 60 * u } : null
}

export function headerSolids(anchors: SpikeAnchors | null): Box[] {
  if (!anchors) return []
  if (anchors.solids) return anchors.solids.filter(s => !s.name.startsWith('roof') && s.name !== 'canopy')
  // shortcut: older scenes expose only these three boxes; use projected solids when available.
  return ['crate', 'deck', 'lamp'].flatMap(name => {
    const min = anchors.objects[`${name}Min`], max = anchors.objects[`${name}Max`]
    return min && max ? [{ left: min.x, top: min.y, right: max.x, bottom: max.y }] : []
  })
}

/** Native line fragments, trimmed to font ink rather than em-box leading. */
export function letteringLines(root: HTMLElement): Box[] {
  const boxes: Box[] = [], walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const context = document.createElement('canvas').getContext('2d')
  let text: Node | null
  while ((text = walker.nextNode())) {
    const node = text.parentElement
    if (!node || !text.textContent?.trim() || node.closest('.nd-han-copy,svg')) continue
    const css = getComputedStyle(node)
    if (css.visibility !== 'visible' || !node.getClientRects().length) continue
    const range = document.createRange()
    range.selectNodeContents(text)
    const clip = node.closest('.nd-bars,.nd-outgoing')?.getBoundingClientRect()
    if (context) context.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
    const metrics = context?.measureText(css.textTransform === 'uppercase' ? text.textContent.toUpperCase() : text.textContent)
    for (const r of range.getClientRects()) {
      const scale = metrics ? r.height / (metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent) : 1
      const top = metrics ? r.top + (metrics.fontBoundingBoxAscent - metrics.actualBoundingBoxAscent) * scale : r.top
      const bottom = metrics ? r.bottom - (metrics.fontBoundingBoxDescent - metrics.actualBoundingBoxDescent) * scale : r.bottom
      const box = { left: Math.max(0, r.left, clip?.left ?? 0), top: Math.max(0, top, clip?.top ?? 0), right: Math.min(innerWidth, r.right, clip?.right ?? innerWidth), bottom: Math.min(innerHeight, bottom, clip?.bottom ?? innerHeight) }
      if (box.right > box.left && box.bottom > box.top) boxes.push(box)
    }
  }
  return boxes
}

export const titleScale = (available: number, natural: number) => Math.max(.7, Math.min(1, (available - .5) / Math.max(1, natural)))

export function placeHeader(root: HTMLElement, anchors: SpikeAnchors | null, u: number) {
  root.style.removeProperty('--nd-level-one')
  const title = root.querySelector<HTMLElement>('.nd-deck-title h1')
  if (title) {
    title.style.fontSize = ''
    title.style.whiteSpace = 'nowrap'
    const size = parseFloat(getComputedStyle(title).fontSize)
    const cap = size * Number(getComputedStyle(root).getPropertyValue('--nd-cap-ratio')) / u
    const range = document.createRange()
    range.selectNodeContents(title)
    const scale = titleScale(title.getBoundingClientRect().width, range.getBoundingClientRect().width)
    title.style.fontSize = `${size * scale}px`
    root.style.setProperty('--nd-level-one', String(cap * scale))
    title.dataset.scale = String(scale)
    const balanced = range.getBoundingClientRect().width > title.getBoundingClientRect().width
    title.style.whiteSpace = balanced ? 'normal' : 'nowrap'
    title.dataset.setting = balanced ? 'balanced' : 'single'
  }
  const obstacles = headerSolids(anchors)
  const bounds = { left: 12 * u, top: 12 * u, right: innerWidth - 12 * u, bottom: innerHeight - 12 * u }
  const overhead = ['DECK', 'ASK', 'T3'].includes(root.dataset.shot ?? '')
  const blockLeft = root.querySelector('.nd-block')!.getBoundingClientRect().left
  // The CLEAR envelope is a layout rail, not a moving camera projection.
  const clearPlinth = { left: blockLeft + (root.dataset.shot === 'T3' ? 445 : 767) * u, top: 32 * u, right: blockLeft + 1720 * u, bottom: innerHeight + 100 * u }
  const plinth = anchors?.solids?.find(s => s.name === 'plinth') ?? clearPlinth
  root.dataset.plinth = overhead ? JSON.stringify(plinth) : ''
  const text = root.querySelector<HTMLElement>('.nd-rect')
  if (text) obstacles.push(text.getBoundingClientRect())
  const nodes = ['.nd-weather', '.nd-key-legend', '.nd-site-nav', '.nd-record-nav', '.nd-name-block', '.nd-cue', '.nd-back', '.nd-stage > .nd-loop'].flatMap(selector => {
    const node = root.querySelector<HTMLElement>(selector)
    return node ? [node] : []
  })
  for (const node of nodes) { node.style.translate = 'none'; delete node.dataset.clear }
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
  const cartridge = /^T[1-5]$/.test(root.dataset.shot ?? '') ? cartridgeBox(anchors, u) : null
  if (cartridge) for (const node of nodes) {
    const box = node.getBoundingClientRect()
    if (!boxesMeet(box, cartridge, 16 * u)) continue
    const reserved = nodes.filter(other => other !== node).map(other => other.getBoundingClientRect())
    const next = clearPosition(box, [cartridge, ...reserved, ...(text ? [text.getBoundingClientRect()] : [])], bounds, 16 * u)
    node.dataset.clear = String(!!next)
    if (next) {
      const shift = getComputedStyle(node).translate.split(' ').map(parseFloat)
      node.style.translate = `${(shift[0] || 0) + next.left - box.left}px ${(shift[1] || 0) + next.top - box.top}px`
    }
  }
  root.dataset.solids = String(anchors?.solids !== undefined)
}
