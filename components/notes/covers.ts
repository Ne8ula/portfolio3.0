import { PROJECTS } from '@/lib/projects/catalog'

export type CoverTheme = 'dark' | 'light'
export type CoverPalette = Record<'ink' | 'sheet' | 'row' | 'topShade', string>
export const COVER_COMPOSITIONS = [
  'songofmaka: circular tree scene; centred; middle mass; lettering in the source artwork',
  'chuyuhong: three upright horror strips; upright; right mass; lettering in the source artwork',
  'tencentgames: two typographic fields; level; upper and lower mass; title inset in both fields',
  'nyuwelcome: skyline band; level; middle row mass; lettering in the source artwork',
  'shanghainoir: alley cut on a diagonal; diagonal; upper-left mass; lettering in the source artwork',
  'procgendungeon: eight viewport cells; level; upper two rows mass; lettering in the source artwork',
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
  return Object.fromEntries(['ink', 'sheet', 'row', 'topShade'].map(key => [key, style.getPropertyValue(`--nd-${key}`).trim()])) as CoverPalette
}

/** Pure final quantisation. Resampling happens first; 3px cells cannot produce sub-3×3 islands. */
export function quantizeCover(pixels: Uint8ClampedArray, size: number, theme: CoverTheme, palette: CoverPalette): Uint8ClampedArray {
  const cells = Math.max(1, Math.floor(size / 3)), samples: { x0: number; x1: number; y0: number; y1: number; tone: number; area: number }[] = []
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
    const loss = Math.abs(t - (theme === 'dark' ? 66 : 190)) / 255 + (share < .3 || share > .75 ? 10 : 0)
    if (loss < best) { best = loss; threshold = t }
  }
  const hex = (value: string) => {
    if (!/^#[0-9a-f]{6}$/i.test(value)) throw new Error('Cover palette must contain six-digit token hexes')
    return [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16))
  }
  const colors = [hex(palette.ink), hex(theme === 'dark' ? palette.row : palette.topShade), hex(palette.sheet)]
  const output = new Uint8ClampedArray(pixels.length)
  for (const cell of samples) {
    const level = theme === 'dark' ? cell.tone <= threshold ? 0 : cell.tone > threshold + (255 - threshold) * .64 ? 2 : 1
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
  raw.fillStyle = slug === 'nyuwelcome' ? '#808080' : ['chuyuhong', 'shanghainoir', 'tencentgames'].includes(slug) ? '#000000' : '#ffffff'
  raw.fillRect(0, 0, px, px)
  const image = images.get(slug)
  const picture = (clip: () => void, frame: readonly number[] = [0, 0, 1, 1], crop?: readonly number[]) => {
    if (!image) throw new Error(`Cover is not prepared: ${slug}`)
    const [sx, sy, sw, sh] = crop ?? [0, 0, image.width, image.height]
    const [x, y, w, h] = frame
    const scale = Math.max(w! * px / sw!, h! * px / sh!)
    raw.save(); raw.beginPath(); clip(); raw.clip()
    raw.drawImage(image, sx!, sy!, sw!, sh!, x! * px + (w! * px - sw! * scale) * .5, y! * px + (h! * px - sh! * scale) * .5, sw! * scale, sh! * scale)
    raw.restore()
  }
  switch (slug) {
    case 'songofmaka': picture(() => raw.arc(px * .5, px * .5, px * .38, 0, 2 * Math.PI)); break
    case 'chuyuhong': picture(() => { for (const x of [.04, .37, .70]) raw.rect(px * x, px * .04, px * .26, px * .92) }, [.58, 0, .42, 1]); break
    case 'tencentgames': {
      raw.fillStyle = '#ffffff'; raw.fillRect(0, px * .55, px, px * .45)
      source.style.fontVariationSettings = 'normal'
      const words = String(project.visual?.artTitle ?? project.title).split('\n')
      raw.textBaseline = 'middle'; raw.textAlign = 'center'
      words.forEach((word, i) => {
        let height = px * (i ? .32 : .23)
        do { raw.font = `500 ${height}px autarchist-vf`; height -= .5 } while (raw.measureText(word).width > px * .86 && height > 1)
        raw.fillStyle = i ? '#000000' : '#ffffff'
        raw.fillText(word, px * .5, px * (i ? .77 : .29))
      })
      break
    }
    case 'nyuwelcome': picture(() => raw.rect(0, px * .27, px, px * .46)); break
    case 'shanghainoir': picture(() => { raw.moveTo(0, 0); raw.lineTo(px, 0); raw.lineTo(0, px); raw.closePath() }); break
    case 'procgendungeon': picture(() => { for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) raw.rect(px * (.035 + x * .24), px * (.10 + y * .24), px * .21, px * .21) }, [.035, .10, .93, .45], [3, 25, 334, 116]); break
  }
  const data = raw.getImageData(0, 0, px, px)
  // The skyline is a light pressing on a mid-tone field, not another white tile grid.
  if (slug === 'nyuwelcome' && theme === 'light') for (let p = 0; p < data.data.length; p += 4) for (let c = 0; c < 3; c++) data.data[p + c] = 255 - data.data[p + c]!
  data.data.set(quantizeCover(data.data, px, theme, palette))
  ctx.putImageData(data, 0, 0)
}
