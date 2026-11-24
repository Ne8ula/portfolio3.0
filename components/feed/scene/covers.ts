import { PROJECTS } from '@/lib/projects/catalog'

export type CoverMode = 'screen' | 'poster'
const BASE = { sheet: '#FAF8F0', ink: '#13251E', jade: '#0E9F6E', top: '#C3D8C8', shade: '#9DB8A5' }
/** `palette` replaces the five cover colours (the scene's ink look passes its theme's tokens); omitted, the print palette. */
export type CoverOptions = { lettering?: boolean; palette?: Partial<typeof BASE> }
const images = new Map<string, HTMLImageElement>()
let preparation: Promise<void> | undefined

export function prepareCovers(): Promise<void> {
  if (!preparation) preparation = Promise.all([
    document.fonts.ready,
    ...PROJECTS.map(project => {
      if (project.cover.kind !== 'image') return Promise.resolve()
      const src = project.cover.src
      return new Promise<void>((resolve, reject) => {
        const image = new Image()
        image.onload = () => { images.set(project.slug, image); resolve() }
        image.onerror = () => reject(new Error(`Cover artwork failed: ${src}`))
        image.src = src
      })
    }),
  ]).then(() => undefined)
  return preparation
}

function fontFamily(variable: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(variable).trim() || 'sans-serif'
}

function printedArtwork(slug: string, px: number, lettering: boolean, C: typeof BASE) {
  const image = images.get(slug)
  if (!image) return null
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = px
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  const dungeon = slug === 'procgendungeon', horror = slug === 'chuyuhong'
  const source = dungeon ? [3, 25, 334, 116] : [0, 0, image.width, image.height]
  const frame = dungeon ? [.035, lettering ? .17 : .345, .93, .45] : horror ? [.58, .14, .42, .86] : [0, 0, 1, 1]
  const [sx, sy, sw, sh] = source as [number, number, number, number]
  const [fx, fy, fw, fh] = frame as [number, number, number, number]
  const scale = Math.max(fw * px / sw, fh * px / sh)
  ctx.drawImage(image, sx, sy, sw, sh, fx * px + (fw * px - sw * scale) * (horror ? .22 : .5), fy * px + (fh * px - sh * scale) / 2, sw * scale, sh * scale)
  const data = ctx.getImageData(0, 0, px, px)
  const rgb = (hex: string) => [1, 3, 5].map(start => Number.parseInt(hex.slice(start, start + 2), 16))
  // (r27 run 3, speed: the three tones as whole RGBA words, written through a 32-bit view: an array a pixel cost 250 ms a cover at 2,048 px; the bytes are the same)
  const colors = [rgb(C.sheet), rgb(C.shade), rgb(C.ink)].map(([r, g, b]) => new Uint32Array(new Uint8Array([r!, g!, b!, 255]).buffer)[0]!)
  const words = new Uint32Array(data.data.buffer)
  const levels = new Uint8Array(px * px)
  for (let p = 0; p < levels.length; p++) {
    const i = p * 4
    const luminance = (data.data[i]! * .2126 + data.data[i + 1]! * .7152 + data.data[i + 2]! * .0722) / 255
    levels[p] = luminance > (horror ? .2 : .66) ? 0 : luminance > (horror ? .07 : .33) ? 1 : 2
  }
  for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
    const p = y * px + x
    let level = levels[p]!
    if (px < 128) {
      const counts = [0, 0, 0]
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy
        if (nx >= 0 && nx < px && ny >= 0 && ny < px) counts[levels[ny * px + nx]!]!++
      }
      for (let candidate = 0; candidate < 3; candidate++) if (counts[candidate]! > counts[level]!) level = candidate
    }
    words[p] = colors[level]!
  }
  ctx.putImageData(data, 0, 0)
  return canvas
}

/** Synchronous after prepareCovers; px is the destination's exact backing-store size. */
export function paintCover(ctx: CanvasRenderingContext2D, slug: string, px: number, mode: CoverMode, { lettering = true, palette }: CoverOptions = {}): void {
  const C = palette ? { ...BASE, ...palette } : BASE
  const index = PROJECTS.findIndex(project => project.slug === slug)
  const project = PROJECTS[index]
  if (!project || !Number.isFinite(px) || px < 1) throw new Error('Invalid cover request')
  const size = Math.round(px)
  // Inherited body wdth=100 otherwise overrides Canvas2D's fontStretch on mounted canvases.
  ctx.canvas.style.fontVariationSettings = 'normal'
  const sans = fontFamily('--font-sans'), mono = fontFamily('--font-mono')
  const dark = [1, 2, 4].includes(index)
  const ground = dark ? C.ink : index === 3 ? C.top : C.sheet
  const foreground = dark ? C.sheet : C.ink
  void mode // 'screen' remains a compatibility alias; every destination is poster-level.
  const artwork = printedArtwork(slug, size, lettering, C)
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, size, size)
  ctx.fillStyle = ground
  ctx.fillRect(0, 0, size, size)
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color; ctx.fillRect(x * size, y * size, w * size, h * size)
  }
  const title = (text: string, x: number, y: number, height: number, width: number, color = foreground) => {
    if (!lettering) return
    ctx.font = `900 ${height * size}px ${sans}`
    ctx.fontStretch = 'ultra-condensed'
    ctx.textBaseline = 'top'
    const rightAligned = index === 4 || (index === 3 && text === artTitle[1])
    ctx.textAlign = rightAligned ? 'right' : 'left'
    if (rightAligned) x = .97
    ctx.fillStyle = color
    if (index === 0) {
      ctx.strokeStyle = C.sheet
      ctx.lineWidth = size * .024
      ctx.strokeText(text, x * size, y * size, width * size)
    }
    ctx.fillText(text, x * size, y * size, width * size)
  }
  const picture = (path: () => void) => {
    if (!artwork) return
    ctx.save(); ctx.beginPath(); path(); ctx.clip()
    ctx.drawImage(artwork, 0, 0)
    ctx.restore()
  }
  // Composition space excludes the shared spine.
  ctx.save(); ctx.beginPath(); ctx.rect(0, .14 * size, size, .86 * size); ctx.clip()
  const artTitle = String(project.visual?.artTitle ?? project.title.toUpperCase()).split('\n')
  switch (index) {
    case 0:
      picture(() => ctx.arc(.5 * size, (lettering ? .46 : .57) * size, .31 * size, 0, Math.PI * 2))
      title(artTitle[0]!, .035, .57, .22, .91)
      title(artTitle[1]!, .035, .78, .22, .93)
      break
    case 1:
      picture(() => {
        if (lettering) ctx.rect(.58 * size, .14 * size, .42 * size, .86 * size)
        else for (const x of [.04, .37, .70]) ctx.rect(x * size, .14 * size, .26 * size, .86 * size)
      })
      rect(lettering ? .575 : .70, .14, 1.5 / size, .86, C.jade)
      project.title.toUpperCase().split(' ').forEach((word, i) => title(word, .035, .18 + i * .25, .27, .51))
      break
    case 2:
      title(artTitle[0]!, .035, .2, .29, .93)
      rect(0, .55, 1, .45, C.sheet)
      title(artTitle[1]!, .035, .6, .4, .93, C.ink)
      break
    case 3:
      title(artTitle[0]!, .025, .13, .32, .9)
      picture(() => ctx.rect(0, .43 * size, size, .38 * size))
      title(artTitle[1]!, .045, .815, .18, .93)
      break
    case 4:
      picture(() => { ctx.moveTo(0, .14 * size); ctx.lineTo(size, .14 * size); ctx.lineTo(0, size); ctx.closePath() })
      ctx.beginPath(); ctx.moveTo(0, size); ctx.lineTo(size, .14 * size); ctx.strokeStyle = C.jade; ctx.lineWidth = 1.5; ctx.stroke()
      title(artTitle[0]!, .29, .66, .18, .69)
      title(artTitle[1]!, .48, .825, .18, .5)
      break
    case 5: {
      const tile = .21, gap = .03
      for (let row = 0; row < 2; row++) for (let column = 0; column < 4; column++) {
        const x = .035 + column * (tile + gap), y = (lettering ? .17 : .345) + row * (tile + gap)
        picture(() => ctx.rect(x * size, y * size, tile * size, tile * size))
      }
      title(artTitle[0]!, .035, .66, .17, .93)
      title(artTitle[1]!, .035, .825, .17, .93)
      break
    }
  }
  ctx.restore()
  rect(0, 0, 1, .14, C.sheet)
  rect(0, .14 - 1.5 / size, 1, 1.5 / size, C.ink)
  ctx.font = `600 ${size * .06}px ${mono}`; ctx.fontStretch = 'normal'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = C.ink
  const spine = project.title.toUpperCase()
  const cap = ctx.measureText(spine).actualBoundingBoxAscent
  ctx.fillText(spine, size * .035, size * .022 + cap)
  ctx.beginPath(); ctx.arc(size * .925, size * .07, size * .04, 0, Math.PI * 2); ctx.fillStyle = C.jade; ctx.fill()
  ctx.restore()
}
