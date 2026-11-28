import type { AnchorBox, Anchors, FeedScene } from '../contract'
import { MAIN_LABELS } from './main-identification'

type Slot = 'han' | 'name' | 'label'
type Glyph = { text: string; x: number; baseline: number; ascent: number; descent: number }
type Run = { font: string; color: string; glyphs: Glyph[]; widthScale?: number }
const EMPTY: AnchorBox = { left: 0, top: 0, right: 0, bottom: 0 }

/** The projected wall/water intersection is a line, sampled independently at each inscription. */
export function shoreAt(objects: Anchors['objects'], x: number, fallback: number) {
  const a = objects.waterlineA ?? objects.waterline, b = objects.waterlineB
  if (!a || !Number.isFinite(a.y)) return fallback
  return b && Number.isFinite(b.y) && Math.abs(b.x - a.x) > 1 ? a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x) : a.y
}

const narrowShore = (width: number) => Math.max(0, Math.min(1, (1366 - width) / 342))
export function shoreInset(width: number, c: number) {
  const narrow = narrowShore(width), inset = 30 + 2 * Math.max(0, Math.min(1, (width - 768) / 256))
  return 48 * c * (1 - narrow) + inset * narrow
}
export function shoreLabelType(width: number, c: number) {
  return { main: Math.max(40 * c, 22 * narrowShore(width)), action: Math.max(20 * c, 12 * narrowShore(width)) }
}

/** Reserve every label's ink and its entire mask before choosing one shared optical edge. */
export function shoreLabelLayout(anchors: Pick<Anchors, 'objects' | 'solids'>, width: number, height: number, c: number, metrics: { width: number; ascent: number }) {
  const narrow = narrowShore(width), normal = width - shoreInset(width, c), outer = width - Math.max(4, 8 * c)
  const gap = Math.max(4, 8 * c), pad = 3 // mask's two transparent pixels plus raster rounding
  const minimum = Math.min(1, (16 + 4 * narrow) / shoreLabelType(width, c).main)
  const shore = [width / 2, outer].map(x => shoreAt(anchors.objects, x, height / 2))
  const outside = (scale: number, depth: number) => {
    const top = Math.min(...shore) - metrics.ascent * scale - 1, bottom = Math.max(...shore) + depth
    // The structural outer strip owns the edge, never a moving arm or lantern on the desk.
    const blocked = (anchors.solids ?? []).filter(box => !['awning', 'deck', 'cartridge', 'lantern'].includes(box.name) && box.top < bottom + gap && box.bottom > top - gap).map(box => {
      let { right } = box
      // MAIN's right post is its two projected ends, not a solid rectangle (roof.ts); the cap is right of the foot.
      if (box.name === 'roof-post' && box.left > width / 2 && box.top > 0 && box.bottom < height) {
        const at = (y: number) => box.right + (box.left - box.right) * Math.max(0, Math.min(1, (y - box.top) / (box.bottom - box.top)))
        right = Math.max(at(top - gap), at(bottom + gap))
      }
      return right + gap
    })
    return Math.max(width / 2, ...blocked) + pad
  }
  const reserve = (scale: number) => {
    const depth = Math.max(1, Math.floor(51 * c * scale))
    return { right: Math.max(normal, outside(scale, depth) + metrics.width * scale), scale, widthScale: 1, depth }
  }
  // In the expanded narrow lane, preserve the optical inset before spending margin on larger type.
  for (const limit of narrow ? [normal, outer - pad] : [outer - pad]) {
    let fit = reserve(1)
    if (fit.right <= limit) return fit
    fit = reserve(minimum)
    if (fit.right > limit) continue
    let high = 1
    // Ink and the reserved vertical span only grow with scale; retain the fitting side of the boundary.
    for (let i = 0; i < 32; i++) {
      const candidate = reserve((fit.scale + high) / 2)
      if (candidate.right <= limit) fit = candidate
      else high = candidate.scale
    }
    return fit
  }
  const right = outer - pad
  const depth = Math.max(1, Math.floor(51 * c * minimum))
  // In-flight obstructions must not hide an active label; settled portrait fits above this legibility floor.
  const widthScale = Math.max(.8 + .1 * narrow, Math.min(1, (right - outside(minimum, depth)) / (metrics.width * minimum)))
  return { right, scale: minimum, widthScale, depth }
}

export function reflectedGlyph(glyph: Pick<Glyph, 'baseline' | 'ascent' | 'descent'>) {
  const foot = glyph.baseline + Math.max(0, glyph.descent)
  return { foot, baseline: 2 * foot - glyph.baseline, bottom: 2 * foot - glyph.baseline + glyph.ascent }
}

/** Fresh canvas identity means upload; the scene alone supplies wave displacement and time. */
export function paintShoreInk(runs: Run[], width: number, depth: number, still: number, strength: number, ratio = 1) {
  const natural = Math.max(still + 1, ...runs.flatMap(run => run.glyphs.map(g => reflectedGlyph(g).bottom)))
  const source = document.createElement('canvas'), ink = document.createElement('canvas')
  source.width = ink.width = Math.ceil(width * ratio)
  source.height = Math.ceil(natural * ratio); ink.height = Math.ceil(depth * ratio)
  const pen = source.getContext('2d'), out = ink.getContext('2d')
  if (!pen || !out) return ink
  pen.scale(ratio, ratio)
  for (const run of runs) {
    pen.font = run.font; pen.fillStyle = run.color
    for (const glyph of run.glyphs) {
      pen.save(); pen.translate(glyph.x, reflectedGlyph(glyph).baseline); pen.scale(run.widthScale ?? 1, -1)
      pen.fillText(glyph.text, 0, 0); pen.restore()
    }
  }
  for (let row = 0; row < ink.height; row++) {
    const y = row / ratio, k = Math.max(0, (y - still) / (depth - still))
    const from = y <= still ? y : still + k * (natural - still)
    out.globalAlpha = strength * (1 - k) ** .8 * (k > .15 && Math.floor(y / Math.max(1, still / 12)) % 9 === 0 ? .45 : 1)
    out.drawImage(source, 0, from * ratio, source.width, Math.max(1, (natural - still) / (depth - still)), 0, row, ink.width, 1)
  }
  return ink
}

/** Called by the existing layout wake, not an animation loop. Canvases change only with ink or type metrics. */
export function createShoreInk(root: HTMLElement, canvas: HTMLCanvasElement, scene: FeedScene) {
  const pen = document.createElement('canvas').getContext('2d')
  const cache = new Map<Slot, { key: string; canvas: HTMLCanvasElement; box: AnchorBox }>()
  let labelMetrics: { key: string; width: number; ascent: number } | undefined
  const clear = (slot?: Slot) => {
    for (const key of slot ? [slot] : cache.keys()) {
      if (cache.has(key)) scene.setShoreInk?.(key, null, EMPTY)
      cache.delete(key)
    }
  }
  return {
    clear,
    update(anchors: Anchors, c: number) {
      if (!pen || root.dataset.shot !== 'MAIN' || root.hasAttribute('data-contact-open') || matchMedia('(forced-colors: active)').matches) { clear(); return }
      const origin = canvas.getBoundingClientRect(), label = root.querySelector<HTMLElement>('[data-shore-label]')
      const signature = root.querySelector<HTMLElement>('.needle-name:has(.landscape-signature)'), han = signature?.querySelector<HTMLElement>('.signature-han')
      if (signature && han) {
        const css = getComputedStyle(han)
        pen.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
        const bearing = pen.measureText(han.textContent ?? '').actualBoundingBoxLeft
        const x = shoreInset(origin.width, c) + bearing * narrowShore(origin.width)
        signature.style.left = `${x}px`
        const y = shoreAt(anchors.objects, x, origin.height / 2)
        root.style.setProperty('--signature-waterline', `${y}px`)
        const name = signature.querySelector('.signature-heading')?.getBoundingClientRect()
        root.style.setProperty('--signature-name-shore', `${shoreAt(anchors.objects, (name?.left ?? x + origin.left) - origin.left, y) - y}px`)
      }
      let labelScale = 1, labelWidthScale = 1, labelDepth = 51 * c
      if (label) {
        if (label.hidden) label.hidden = false
        const family = getComputedStyle(label).fontFamily, type = shoreLabelType(origin.width, c)
        const fonts = [`500 ${type.main}px ${family}`, `400 ${type.action}px ${family}`]
        const key = JSON.stringify([fonts, fonts.map(font => document.fonts.check(font))])
        if (labelMetrics?.key !== key) {
          let width = 0, ascent = 0
          for (const text of new Set(Object.values(MAIN_LABELS))) {
            const [word, action] = text.split(' · ')
            pen.font = fonts[0]
            const main = pen.measureText(word)
            pen.font = fonts[1]
            const small = pen.measureText(action ? ` · ${action}` : '')
            width = Math.max(width, (action ? main.width + small.actualBoundingBoxRight : main.actualBoundingBoxRight) + Math.max(0, main.actualBoundingBoxLeft))
            ascent = Math.max(ascent, main.actualBoundingBoxAscent, small.actualBoundingBoxAscent)
          }
          labelMetrics = { key, width, ascent }
        }
        const layout = shoreLabelLayout(anchors, origin.width, origin.height, c, labelMetrics)
        labelScale = layout.scale; labelWidthScale = layout.widthScale; labelDepth = layout.depth
        label.style.setProperty('--shore-size', `${type.main * labelScale}px`)
        label.style.setProperty('--shore-action-size', `${type.action * labelScale}px`)
        label.style.setProperty('--shore-width', String(labelWidthScale))
        const last = label.querySelector<HTMLElement>('[data-shore-run]:last-child')!
        const css = getComputedStyle(last)
        pen.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
        const metrics = pen.measureText(last.textContent ?? '')
        const box = label.getBoundingClientRect(), end = last.getBoundingClientRect()
        const optical = end.left - box.left + metrics.actualBoundingBoxRight * labelWidthScale
        const baseline = label.querySelector('[data-baseline]')!.getBoundingClientRect().top - box.top
        label.style.left = `${layout.right - optical}px`
        label.style.top = `${shoreAt(anchors.objects, layout.right - optical / 2, origin.height / 2) - baseline}px`
      }
      for (const slot of ['han', 'name', 'label'] as const) {
        const nodes = [...root.querySelectorAll<HTMLElement>(slot === 'han' ? '.signature-han' : slot === 'name' ? '.signature-heading h1' : '[data-shore-run]')]
        if (!nodes.length || !nodes[0].checkVisibility()) { clear(slot); continue }
        const rect = nodes[0].getBoundingClientRect()
        const baseline = nodes[0].querySelector('[data-baseline]')!.getBoundingClientRect().top
        const top = slot === 'han' ? shoreAt(anchors.objects, rect.left - origin.left, origin.height / 2) : baseline - origin.top
        let left = rect.left - origin.left - 2, right = left + 1
        const widthScale = slot === 'label' ? labelWidthScale : 1
        const runs: Run[] = nodes.map(node => {
          const css = getComputedStyle(node), text = node.textContent ?? '', box = node.getBoundingClientRect()
          const font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
          pen.font = font
          const metrics = pen.measureText(text)
          left = Math.min(left, box.left - origin.left - metrics.actualBoundingBoxLeft * widthScale - 2)
          right = Math.max(right, box.left - origin.left + metrics.actualBoundingBoxRight * widthScale + 2)
          const baseline = slot === 'han' ? -metrics.actualBoundingBoxDescent : 0
          let prefix = ''
          const glyphs = Array.from(text, text => {
            const m = pen.measureText(text); prefix += text
            return { text, x: box.left - origin.left + (pen.measureText(prefix).width - m.width) * widthScale, baseline, ascent: m.actualBoundingBoxAscent, descent: m.actualBoundingBoxDescent }
          })
          return { font, color: css.color, glyphs, widthScale }
        })
        for (const run of runs) for (const glyph of run.glyphs) glyph.x = Math.round((glyph.x - left) * 1000) / 1000
        const width = Math.ceil(Math.round((right - left) * 1000) / 1000), depth = slot === 'label' ? labelDepth : (slot === 'han' ? 160 : 51) * c
        const still = slot === 'label' ? Math.min(12 * c * labelScale, depth / 4) : 12 * c
        const strength = slot === 'han' ? .86 : document.documentElement.dataset.theme === 'light' ? .52 : .62
        const ratio = Math.min(devicePixelRatio, 2)
        const loaded = runs.map(run => document.fonts.check(run.font, run.glyphs.map(glyph => glyph.text).join('')))
        const key = JSON.stringify([loaded, runs, width, depth, still, strength, ratio])
        const old = cache.get(slot), ink = old?.key === key ? old.canvas : paintShoreInk(runs, width, depth, still, strength, ratio)
        const box = { left, top, right: left + ink.width / ratio, bottom: top + ink.height / ratio }
        if (ink !== old?.canvas || JSON.stringify(box) !== JSON.stringify(old.box)) scene.setShoreInk?.(slot, ink, box)
        cache.set(slot, { key, canvas: ink, box })
      }
    },
  }
}
