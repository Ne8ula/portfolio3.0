// Lip rows on the 3D tape (amendment §A3): the DOM lip, painted with fillText at
// its own DOM x and row, so the 3D print and the DOM text are one layout.
// Reads the laid-out elements (backgrounds, borders, text, canvases); nothing
// is written to the DOM. The context is in u, origin at the lip's top left.

const STRETCH: Record<string, CanvasFontStretch> = { '62%': 'extra-condensed', '62.5%': 'extra-condensed', '75%': 'condensed' }

/**
 * @param roots  elements whose boxes make up the lip rows, in paint order
 * @param origin viewport position of the lip's top left corner (it may be transformed away)
 * @param u      CSS px per u
 * @param limit  height of the painted region, in u
 * @returns the rows each painted word's glyphs cover, [top, bottom] in u (tape.ts `Ink`)
 */
export function paintDom(ctx: CanvasRenderingContext2D, roots: readonly Element[], origin: { left: number; top: number }, u: number, limit: number): [number, number][] {
  const ink: [number, number][] = []
  const X = (px: number) => (px - origin.left) / u
  const Y = (px: number) => (px - origin.top) / u
  const range = document.createRange()

  const box = (el: Element, style: CSSStyleDeclaration) => {
    const r = el.getBoundingClientRect()
    const [x, y, w, h] = [X(r.left), Y(r.top), r.width / u, r.height / u]
    if (style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundImage === 'none') {
      ctx.fillStyle = style.backgroundColor
      ctx.fillRect(x, y, w, h)
    }
    const sides = [
      ['Top', x, y, x + w, y],
      ['Right', x + w, y, x + w, y + h],
      ['Bottom', x, y + h, x + w, y + h],
      ['Left', x, y, x, y + h],
    ] as const
    for (const [side, x0, y0, x1, y1] of sides) {
      const width = parseFloat(style.getPropertyValue(`border-${side.toLowerCase()}-width`)) / u
      const kind = style.getPropertyValue(`border-${side.toLowerCase()}-style`)
      if (!width || kind === 'none') continue
      // strokes are centred on the box edge here and inside it in CSS: under a pixel apart
      ctx.strokeStyle = style.getPropertyValue(`border-${side.toLowerCase()}-color`)
      ctx.lineWidth = width
      ctx.setLineDash(kind === 'dashed' ? [width * 3, width * 3] : [])
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.lineTo(x1, y1)
      ctx.stroke()
    }
    ctx.setLineDash([])
    // The library's punched furniture is drawn with gradient layers (punched.css): a perforation
    // is a 1 px layer of dashes (6 px on, 4 off) along an edge, a row of punches a repeating
    // radial layer with one disc in the middle of each tile.
    const layers = style.backgroundImage.split(/, (?=(?:repeating-)?(?:linear|radial)-gradient)/)
    const layerValue = (value: string, i: number) => {
      const all = value.split(', ')
      return (all[i] ?? all[all.length - 1]).split(' ')
    }
    layers.forEach((layer, i) => {
      const color = layer.match(/rgba?\([^)]+\)/)?.[0]
      if (!color || !layer.includes('gradient')) return
      const [sw, sh = 'auto'] = layerValue(style.backgroundSize, i)
      const [px, py = '0%'] = layerValue(style.backgroundPosition, i)
      if (layer.startsWith('radial')) {
        const tile = sw.endsWith('px') ? parseFloat(sw) / u : 0
        ctx.fillStyle = color
        for (let cx = x + tile / 2; tile > 0 && cx < x + w; cx += tile) {
          ctx.beginPath()
          ctx.arc(cx, y + h / 2, h / 2, 0, Math.PI * 2)
          ctx.fill()
        }
        return
      }
      const across = sh === '1px' || (sw === 'auto' && r.height <= 1.5)
      if (!across && sw !== '1px') return
      ctx.strokeStyle = color
      ctx.lineWidth = 1 / u
      ctx.setLineDash([6 / u, 4 / u])
      ctx.beginPath()
      if (across) {
        const at = py === '100%' ? y + h - 0.5 / u : y + 0.5 / u
        ctx.moveTo(x, at)
        ctx.lineTo(x + w, at)
      } else {
        const at = px === '100%' ? x + w - 0.5 / u : x + 0.5 / u
        ctx.moveTo(at, y)
        ctx.lineTo(at, y + h)
      }
      ctx.stroke()
      ctx.setLineDash([])
    })
    if (el instanceof HTMLCanvasElement && el.width > 0 && style.visibility !== 'hidden') ctx.drawImage(el, x, y, w, h)
    // a stub's icon: stroked paths in the svg's own view box
    if (el instanceof SVGSVGElement && style.stroke !== 'none') {
      const view = el.viewBox.baseVal
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(w / (view.width || r.width), h / (view.height || r.height))
      ctx.strokeStyle = style.stroke
      ctx.lineWidth = parseFloat(style.strokeWidth) || 1
      for (const path of el.querySelectorAll('path')) ctx.stroke(new Path2D(path.getAttribute('d') ?? ''))
      ctx.restore()
    }
  }

  const text = (node: Text, style: CSSStyleDeclaration) => {
    const size = parseFloat(style.fontSize) / u
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${size}px ${style.fontFamily}`
    ctx.fontStretch = STRETCH[style.fontStretch] ?? 'normal'
    ctx.letterSpacing = `${(parseFloat(style.letterSpacing) || 0) / u}px`
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = style.color
    const ascent = ctx.measureText('H').fontBoundingBoxAscent
    const upper = style.textTransform === 'uppercase'
    for (const word of node.data.matchAll(/\S+/g)) {
      range.setStart(node, word.index)
      range.setEnd(node, word.index + word[0].length)
      const r = range.getBoundingClientRect()
      if (!r.width) continue
      const shown = upper ? word[0].toUpperCase() : word[0]
      const base = Y(r.top) + ascent
      ctx.fillText(shown, X(r.left), base)
      const m = ctx.measureText(shown)
      ink.push([base - m.actualBoundingBoxAscent, base + m.actualBoundingBoxDescent])
    }
  }

  for (const root of roots) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (node) => {
      if (!(node instanceof Element)) return NodeFilter.FILTER_ACCEPT
      const r = node.getBoundingClientRect()
      // nothing below the painted rows, nothing hidden
      if (Y(r.top) >= limit || (!r.width && !r.height)) return NodeFilter.FILTER_REJECT
      return NodeFilter.FILTER_ACCEPT
    })
    for (let node: Node | null = walker.currentNode; node; node = walker.nextNode()) {
      if (node instanceof Element) box(node, getComputedStyle(node))
      else if (node instanceof Text && node.parentElement) text(node, getComputedStyle(node.parentElement))
    }
  }
  return ink
}
