import { PROJECTS } from '@/lib/projects/catalog'

export type CoverTheme = 'dark' | 'light'
export type CoverPalette = Record<'ink' | 'sheet' | 'row' | 'topShade', string> & { jade?: string }
export const COVER_COMPOSITIONS = [
  'songofmaka: circular tree scene; centred; middle mass; catalogue title across the lower circle',
  'chuyuhong: right-hand horror strip; upright; right mass; three catalogue words at left',
  'tencentgames: two typographic fields; level; upper and lower mass; title inset in both fields',
  'nyuwelcome: skyline band; level; middle row mass; catalogue title above and below',
  'shanghainoir: alley cut on a diagonal; diagonal; upper-left mass; catalogue title at lower right',
  'procgendungeon: eight viewport cells; level; middle two rows mass; catalogue title below',
] as const
const images = new Map<string, HTMLImageElement>()
let preparation: Promise<void> | undefined

export function prepareCovers(): Promise<void> {
  return preparation ??= Promise.all([document.fonts.ready, ...PROJECTS.map(project => {
    const cover = project.cover
    return cover.kind !== 'image' ? Promise.resolve() : new Promise<void>((resolve, reject) => {
      const image = new Image()
      image.onload = () => { images.set(project.slug, image); resolve() }
      image.onerror = () => reject(new Error(`Cover artwork failed: ${project.slug}`))
      image.src = cover.src
    })
  })]).then(() => undefined).catch(error => { preparation = undefined; throw error })
}
export function coverPalette(): CoverPalette {
  const style = getComputedStyle(document.documentElement)
  return Object.fromEntries(['ink', 'sheet', 'row', 'topShade', 'jade'].map(key => [key, style.getPropertyValue(`--nd-${key}`).trim()])) as CoverPalette
}

/** Resample first; the 3px island floor applies only below 160 device pixels. */
export function quantizeCover(pixels: Uint8ClampedArray, size: number, theme: CoverTheme, palette: CoverPalette, preferredThreshold = theme === 'dark' ? 66 : 190, brightThreshold?: number): Uint8ClampedArray {
  const cells = size < 160 ? Math.max(1, Math.floor(size / 3)) : size, samples: { x0: number; x1: number; y0: number; y1: number; tone: number; area: number }[] = []
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
    const x0 = Math.floor(x * size / cells), x1 = Math.floor((x + 1) * size / cells), y0 = Math.floor(y * size / cells), y1 = Math.floor((y + 1) * size / cells)
    let sum = 0
    for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
      const p = (yy * size + xx) * 4
      sum += .2126 * pixels[p]! + .7152 * pixels[p + 1]! + .0722 * pixels[p + 2]!
    }
    samples.push({ x0, x1, y0, y1, tone: Math.round(sum / ((x1 - x0) * (y1 - y0))), area: (x1 - x0) * (y1 - y0) })
  }
  const histogram = new Uint32Array(256)
  samples.forEach(cell => { histogram[cell.tone]! += cell.area })
  let threshold = 128, best = Infinity, below = 0
  for (let t = 0; t < 256; t++) {
    below += histogram[t]!
    const share = theme === 'dark' ? 1 - below / (size * size) : below / (size * size)
    const loss = Math.abs(t - preferredThreshold) / 255 + (share < .3 || share > .75 ? 10 : 0)
    if (loss < best) { best = loss; threshold = t }
  }
  const hex = (value: string) => {
    if (!/^#[0-9a-f]{6}$/i.test(value)) throw new Error('Cover palette must contain six-digit token hexes')
    return [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16))
  }
  const colors = [hex(palette.ink), hex(theme === 'dark' ? palette.row : palette.topShade), hex(palette.sheet)]
  const output = new Uint8ClampedArray(pixels.length)
  for (const cell of samples) {
    const level = theme === 'dark' ? cell.tone <= threshold ? 0 : cell.tone > (brightThreshold ?? threshold + (255 - threshold) * .64) ? 2 : 1
      : cell.tone > threshold ? 2 : cell.tone < threshold * .58 ? 0 : 1
    for (let y = cell.y0; y < cell.y1; y++) for (let x = cell.x0; x < cell.x1; x++) output.set([...colors[level]!, 255], (y * size + x) * 4)
  }
  return output
}

/** Synchronous after prepareCovers. px is the exact destination backing-store size. */
export function paintCover(ctx: CanvasRenderingContext2D, slug: string, px: number, theme: CoverTheme, palette: CoverPalette = coverPalette()): void {
  const project = PROJECTS.find(item => item.slug === slug)
  if (!project || !Number.isInteger(px) || px < 3 || px > 4096) throw new Error('Invalid cover request')
  const source = document.createElement('canvas'); source.width = source.height = px
  const raw = source.getContext('2d', { willReadFrequently: true })
  if (!raw) throw new Error('Cover canvas is unavailable')
  const dark = ['chuyuhong', 'shanghainoir', 'tencentgames'].includes(slug)
  raw.fillStyle = slug === 'nyuwelcome' ? '#808080' : dark ? '#000000' : '#ffffff'
  raw.fillRect(0, 0, px, px)
  source.style.fontVariationSettings = 'normal'
  const image = images.get(slug)
  const picture = (clip: () => void, frame: readonly number[] = [0, 0, 1, 1], crop?: readonly number[]) => {
    if (!image) throw new Error(`Cover is not prepared: ${slug}`)
    const [sx, sy, sw, sh] = crop ?? [0, 0, image.width, image.height]
    const [x, y, w, h] = frame
    const scale = Math.max(w! * px / sw!, h! * px / sh!)
    raw.save(); raw.beginPath(); clip(); raw.clip()
    raw.drawImage(image, sx!, sy!, sw!, sh!, x! * px + (w! * px - sw! * scale) * (slug === 'chuyuhong' ? .22 : .5), y! * px + (h! * px - sh! * scale) * .5, sw! * scale, sh! * scale)
    raw.restore()
  }
  const words = String(project.visual?.artTitle ?? project.title.toUpperCase()).split('\n')
  const title = (text: string, x: number, y: number, height: number, width: number, color = dark ? '#ffffff' : '#000000') => {
    raw.font = `900 ${height * px}px ${getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim() || 'autarchist-vf'}`
    raw.fontStretch = 'ultra-condensed'; raw.textBaseline = 'top'
    const right = slug === 'shanghainoir' || slug === 'nyuwelcome' && text === words[1]
    raw.textAlign = right ? 'right' : 'left'
    if (right) x = .97
    if (px < 160) {
      const inset = slug === 'songofmaka' ? .072 : .06, bounds = raw.measureText(text)
      x = right ? 1 - inset : Math.max(inset, x); width = Math.min(width, right ? x - inset : 1 - inset - x)
      y = Math.max(inset + bounds.actualBoundingBoxAscent / px, Math.min(y, 1 - inset - bounds.actualBoundingBoxDescent / px))
    }
    raw.fillStyle = color
    if (slug === 'songofmaka') { raw.strokeStyle = '#ffffff'; raw.lineWidth = px * .024; raw.strokeText(text, x * px, y * px, width * px) }
    raw.fillText(text, x * px, y * px, width * px)
  }
  // Keep the earlier artwork frames and catalogue lettering; the external tab replaces its shared spine.
  switch (slug) {
    case 'songofmaka':
      picture(() => raw.arc(px * .5, px * .46, px * .31, 0, 2 * Math.PI))
      title(words[0]!, .035, .57, .22, .91); title(words[1]!, .035, .78, .22, .93)
      break
    case 'chuyuhong':
      picture(() => raw.rect(px * .58, px * .14, px * .42, px * .86), [.58, .14, .42, .86])
      project.title.toUpperCase().split(' ').forEach((word, i) => title(word, .035, .18 + i * .25, .27, .51))
      break
    case 'tencentgames':
      title(words[0]!, .06, .2, .29, .88)
      raw.fillStyle = '#ffffff'; raw.fillRect(0, px * .55, px, px * .45)
      title(words[1]!, .06, .6, .4, .88, '#000000')
      break
    case 'nyuwelcome':
      title(words[0]!, .025, .13, .32, .9)
      picture(() => raw.rect(0, px * .43, px, px * .38))
      title(words[1]!, .045, .815, .18, .93)
      break
    case 'shanghainoir':
      picture(() => { raw.moveTo(0, px * .14); raw.lineTo(px, px * .14); raw.lineTo(0, px); raw.closePath() })
      title(words[0]!, .29, .66, .18, .69); title(words[1]!, .48, .825, .18, .5)
      break
    case 'procgendungeon':
      picture(() => { for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) raw.rect(px * (.035 + x * .24), px * (.17 + y * .24), px * .21, px * .21) }, [.035, .17, .93, .45], [3, 25, 334, 116])
      title(words[0]!, .035, .66, .17, .93); title(words[1]!, .035, .825, .17, .93)
      break
  }
  const data = raw.getImageData(0, 0, px, px)
  // Keep NYU's light pressing distinct from the dungeon's eight-cell signature (D).
  if (slug === 'nyuwelcome' && theme === 'light') for (let p = 0; p < data.data.length; p += 4) for (let c = 0; c < 3; c++) data.data[p + c] = 255 - data.data[p + c]!
  // D's signature separation needs a lighter horror/alley wash and a high-contrast dungeon pressing.
  const tones = slug === 'procgendungeon' && theme === 'light' ? { ...palette, topShade: palette.ink } : palette
  const thresholds = slug === 'chuyuhong' ? [12, 51] : slug === 'shanghainoir' ? [40, 168] : slug === 'procgendungeon' ? [168, 190] : undefined
  data.data.set(quantizeCover(data.data, px, theme, tones, thresholds?.[0], thresholds?.[1]))
  ctx.putImageData(data, 0, 0)
  if (slug === 'chuyuhong' || slug === 'shanghainoir') {
    raw.clearRect(0, 0, px, px); raw.strokeStyle = '#ffffff'; raw.lineWidth = px < 160 ? 3 : 1.5
    raw.beginPath()
    if (slug === 'chuyuhong') { raw.moveTo(px * .575, px * .14); raw.lineTo(px * .575, px) }
    else { raw.moveTo(0, px); raw.lineTo(px, px * .14) }
    raw.stroke()
    const mask = raw.getImageData(0, 0, px, px).data, cells = px < 160 ? Math.floor(px / 3) : px
    const jade = (palette.jade ?? palette.row).match(/[\da-f]{2}/gi)!.map(value => parseInt(value, 16))
    for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
      const x0 = Math.floor(x * px / cells), x1 = Math.floor((x + 1) * px / cells), y0 = Math.floor(y * px / cells), y1 = Math.floor((y + 1) * px / cells)
      let alpha = 0
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) alpha += mask[(yy * px + xx) * 4 + 3]!
      if (alpha / ((x1 - x0) * (y1 - y0)) < 128) continue
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) data.data.set([...jade, 255], (yy * px + xx) * 4)
    }
    ctx.putImageData(data, 0, 0)
  }
}
