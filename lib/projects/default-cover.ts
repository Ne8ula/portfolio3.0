import type { Project } from './catalog'

type Layout = {
  field: number; inset: number; smallInset: number; width: number; fit: number
  radius: number; label: number; grooves: readonly (readonly [number, number])[]
  rungs: readonly {height: number; tops: readonly number[]}[]
}

type Tones = { ink: string; mid: string; sheet: string; jade: string }
type Options = { image?: HTMLImageElement; lettering?: boolean; gatefold?: boolean; pictureOnly?: boolean }

/** Break at spaces, minimizing the widest line at this size, with at most four lines. */
function balance(ctx: CanvasRenderingContext2D, words: string[], count: number) {
  let previous = new Map<number, { width: number; lines: string[] }>([[0, { width: 0, lines: [] }]])
  for (let row = 0; row < Math.min(count, words.length); row++) {
    const next = new Map<number, { width: number; lines: string[] }>()
    for (const [start, state] of previous) for (let end = start + 1; end <= words.length; end++) {
      const line = words.slice(start, end).join(' ')
      const width = Math.max(state.width, ctx.measureText(line).width)
      if (width < (next.get(end)?.width ?? Infinity)) next.set(end, { width, lines: [...state.lines, line] })
    }
    previous = next
  }
  return previous.get(words.length)?.lines ?? ['']
}

function printTitle(ctx: CanvasRenderingContext2D, project: Project, px: number, layout: Layout) {
  const art = project.visual?.artTitle ? String(project.visual.artTitle).split('\n') : undefined
  const words = project.title.toUpperCase().trim().split(/\s+/)
  const face = getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim() || 'autarchist-vf'
  const inset = px < 160 ? layout.smallInset : layout.inset
  for (const [i,rung] of layout.rungs.entries()) {
    if (art && i !== Math.min(art.length, 4) - 1) continue
    ctx.font = `900 ${rung.height * px}px ${face}`
    ctx.fontStretch = 'ultra-condensed'; ctx.textBaseline = 'top'; ctx.textAlign = 'left'
    const lines = art ?? balance(ctx, words, i + 1)
    if (!art && i < 3 && lines.some(line => ctx.measureText(line).width > (i ? layout.fit : layout.width) * px)) continue
    lines.forEach((line, n) => ctx.fillText(line, inset * px, (rung.tops[n] ?? .445) * px, (1 - 2 * inset) * px))
    break
  }
}

export function paintDefaultCover(ctx: CanvasRenderingContext2D, project: Project, px: number, tones: Tones, options: Options, layout: Layout) {
  const { image, gatefold, pictureOnly } = options
  const start = Math.round((gatefold ? .28 : layout.field) * px), height = Math.round(.44 * px)
  // A mounted canvas inherits the body's wdth axis, which overrides fontStretch.
  ctx.canvas.style.fontVariationSettings = 'normal'
  ctx.save()
  ctx.clearRect(0, 0, px, px)
  ctx.fillStyle = tones.ink
  if (gatefold) ctx.fillRect(0, start, px, height)
  else ctx.fillRect(0, 0, px, px)
  if (!gatefold && !pictureOnly && options.lettering !== false) {
    ctx.fillStyle = tones.sheet
    printTitle(ctx, project, px, layout)
  }
  ctx.save()
  ctx.beginPath(); ctx.rect(0, start, px, height); ctx.clip()
  // The photograph retains its luminance order when the sleeve ground reverses.
  const inks = image ? [tones.ink, tones.mid, tones.sheet] : [tones.sheet, tones.mid, tones.ink]
  const colors = inks.map(tone => [1,3,5].map(i => parseInt(tone.slice(i, i + 2), 16)))
  if (image) {
    const scale = Math.max(px / image.width, height / image.height)
    ctx.drawImage(image, (px - image.width * scale) / 2, start + (height - image.height * scale) / 2, image.width * scale, image.height * scale)
    const frame = ctx.getImageData(0, start, px, height)
    const levels = new Uint8Array(px * height), bins = new Uint32Array(256)
    for (let i = 0; i < levels.length; i++) {
      const p = i * 4
      const level = Math.round(frame.data[p]! * .2126 + frame.data[p + 1]! * .7152 + frame.data[p + 2]! * .0722)
      levels[i] = level; bins[level]!++
    }
    const dark = tones.ink.toLowerCase() === '#040807'
    const preferred = dark ? 66 : 190
    let cut = preferred, below = 0, best = Infinity
    for (let t = 0; t < 256; t++) {
      below += bins[t]!
      const lit = dark ? 1 - below / levels.length : below / levels.length
      const loss = Math.abs(preferred - t) + (lit < .3 || lit > .75 ? 256 : 0)
      if (loss < best) { cut = t; best = loss }
    }
    levels.forEach((v,i) => {
      const level = dark ? (v <= cut ? 0 : v > cut + (255 - cut) * .64 ? 2 : 1) : (v > cut ? 2 : v < cut * .58 ? 0 : 1)
      frame.data.set(colors[level]!, i * 4)
    })
    ctx.putImageData(frame, 0, start)
  } else {
    const circle = (radius: number, tone: string) => {
      ctx.fillStyle = tone; ctx.beginPath(); ctx.arc(px, start + height, radius * px, 0, Math.PI * 2); ctx.fill()
    }
    circle(layout.radius, tones.sheet)
    if (px >= 160) for (const [inner,outer] of layout.grooves) { circle(outer, tones.mid); circle(inner, tones.sheet) }
    circle(layout.label, tones.mid)
    // Curves cover fractional pixels. Keep every pixel centre left of the
    // record's mathematical edge on paper before resolving its press inks.
    ctx.fillStyle = tones.ink
    ctx.fillRect(0, start, Math.ceil((1 - layout.radius) * px - .5), height)
  }
  ctx.restore()
  // The title is sheet lettering on ink paper. Only the picture uses the middle tone.
  const titleColors = [colors[0]!, colors[2]!]
  const fieldOffset = start * px * 4
  const result = ctx.getImageData(0, 0, px, px)
  for (let p = 0; p < result.data.length; p += 4) {
    if (!result.data[p + 3]) continue
    let best = Infinity, nearest = colors[0]!
    for (const rgb of p < fieldOffset ? titleColors : colors) {
      const distance = (result.data[p]! - rgb[0]!) ** 2 + (result.data[p + 1]! - rgb[1]!) ** 2 + (result.data[p + 2]! - rgb[2]!) ** 2
      if (distance < best) { nearest = rgb; best = distance }
      if (!distance) break
    }
    if (best) result.data.set(nearest,p)
  }
  ctx.putImageData(result,0,0)
  if (!gatefold && !pictureOnly) { ctx.fillStyle = tones.jade; ctx.fillRect(0, start, px, px < 160 ? 3 : 2) }
  ctx.restore()
}
