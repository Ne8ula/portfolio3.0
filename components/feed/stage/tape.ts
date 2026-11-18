// The tape (amendment §A0, §A1, §A3): what the machine prints, as canvas 2D.
// One record's tape, top to bottom: [head H][perf][floor F][lip L][1 slack row].
// The stage paints the head panels and the stack here; the scene only uploads
// `printed`. Everything is drawn in u (the context is scaled by SCALE).
import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'

export type Rows = { H: number; F: number }

export const ROW_U = 24
export const SHEET_U = 760
export const LIP_ROWS = 10
/** Canvas pixels per u: the fall never shows the tape larger than about 1.4 px per u. */
export const SCALE = 2
export const DEFAULT_ROWS: Rows = { H: 14, F: 4 }
/** Feed length in rows (§A0): head, floor, lip and one slack row. */
export const feedLength = (rows: Rows) => rows.H + rows.F + LIP_ROWS + 1

// §A1 panel layout, in u inside the 760 x 336 box. The twin's CSS uses the same numbers.
export const PANEL = { inset: 44, nameWidth: 600, coverY: 36, cover: 264, columnX: 332, columnWidth: 384, numberSize: 20, titleY: 76, titleMax: 120, lineHeight: 0.86 }

const SHEET = '#FAF8F0'
const INK = '#13251E'

const family = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || 'sans-serif'

function setDisplay(ctx: CanvasRenderingContext2D, size: number) {
  ctx.font = `900 ${size}px ${family('--font-sans')}`
  ctx.fontStretch = 'extra-condensed' // 62.5%: the twin sets the same font-stretch
  ctx.letterSpacing = `${-0.01 * size}px`
  ctx.textBaseline = 'alphabetic'
}

/** Baseline of a CSS line box (top `y`, height `lineHeight`) in the context's current font. */
function baseline(ctx: CanvasRenderingContext2D, y: number, lineHeight: number): number {
  const m = ctx.measureText('H')
  return y + (lineHeight - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent
}

let ruler: CanvasRenderingContext2D | null = null
function displayWidth(text: string): number {
  ruler ??= document.createElement('canvas').getContext('2d')!
  setDisplay(ruler, 100)
  return ruler.measureText(text.toUpperCase()).width
}

/** Font size in u at which `PROFILE.name` sets 600u wide. */
export const fitName = () => (PANEL.nameWidth / displayWidth(PROFILE.name)) * 100

/** At most two lines, broken at the space nearest the middle. Pure: the twin renders it on the server. */
export function titleLines(title: string): string[] {
  let best = -1
  for (let i = title.indexOf(' '); i >= 0; i = title.indexOf(' ', i + 1)) {
    if (best < 0 || Math.abs(i - title.length / 2) < Math.abs(best - title.length / 2)) best = i
  }
  return best < 0 ? [title] : [title.slice(0, best), title.slice(best + 1)]
}

/** Font size in u at which the title's longer line sets 384u wide, capped at 120u. */
export function fitTitle(title: string): number {
  const widest = Math.max(...titleLines(title).map(displayWidth))
  return Math.min(PANEL.titleMax, (PANEL.columnWidth / widest) * 100)
}

/** One head panel; the context's origin is the panel's top left, in u. */
function paintHead(ctx: CanvasRenderingContext2D, record: number | null, rows: Rows) {
  const height = rows.H * ROW_U
  ctx.fillStyle = INK
  if (record === null) {
    const size = fitName()
    setDisplay(ctx, size)
    const line = size * PANEL.lineHeight
    ctx.fillText(PROFILE.name.toUpperCase(), PANEL.inset, baseline(ctx, (height - line) / 2, line))
  } else {
    const project = PROJECTS[record]
    const cover = coverCanvas(project.slug)
    if (cover) ctx.drawImage(cover, PANEL.inset, PANEL.coverY, PANEL.cover, PANEL.cover)
    ctx.strokeStyle = INK
    ctx.lineWidth = 1.5
    const [x0, y0, x1, y1] = [PANEL.inset, PANEL.coverY, PANEL.inset + PANEL.cover, PANEL.coverY + PANEL.cover]
    ctx.strokeRect(x0 - 0.75, y0 - 0.75, PANEL.cover + 1.5, PANEL.cover + 1.5)
    // the keyline's four corner ticks: 10u outward from each corner (print.css .tick)
    ctx.beginPath()
    for (const [x, y, dx, dy] of [[x0, y0, -1, -1], [x1, y0, 1, -1], [x0, y1, -1, 1], [x1, y1, 1, 1]] as const) {
      ctx.moveTo(x + dx * 0.75, y + dy * 11.5)
      ctx.lineTo(x + dx * 0.75, y + dy * 1.5)
      ctx.moveTo(x + dx * 11.5, y + dy * 0.75)
      ctx.lineTo(x + dx * 1.5, y + dy * 0.75)
    }
    ctx.stroke()

    ctx.fillStyle = INK
    ctx.font = `500 ${PANEL.numberSize}px ${family('--font-mono')}`
    ctx.fontStretch = 'normal'
    ctx.letterSpacing = `${0.08 * PANEL.numberSize}px`
    ctx.fillText(`${String(record + 1).padStart(2, '0')} / 06`, PANEL.columnX, baseline(ctx, PANEL.coverY, PANEL.numberSize))
    const size = fitTitle(project.title)
    setDisplay(ctx, size)
    titleLines(project.title).forEach((text, i) => {
      const line = size * PANEL.lineHeight
      ctx.fillText(text.toUpperCase(), PANEL.columnX, baseline(ctx, PANEL.titleY + i * line, line))
    })
  }
  // No perforation is painted under the head: the scene draws the landing perforation where
  // the paper bends, and like the sprocket holes it does not travel (only print moves, §A0).
}

type PaintCover = (ctx: CanvasRenderingContext2D, slug: string, px: number, mode: 'screen' | 'poster') => void
let paintCoverRef: PaintCover | null = null
/** The print library's cover painter, handed over once it is prepared (artwork and fonts loaded). */
export function setCoverPainter(paint: PaintCover) {
  paintCoverRef = paint
}

// The painter owns its whole canvas (it resets the transform and clears), so each cover is
// painted once at the panel's size and then placed.
const covers = new Map<string, HTMLCanvasElement>()
function coverCanvas(slug: string): HTMLCanvasElement | null {
  if (!paintCoverRef) return null
  let canvas = covers.get(slug)
  if (!canvas) {
    canvas = document.createElement('canvas')
    canvas.width = canvas.height = PANEL.cover * SCALE
    paintCoverRef(canvas.getContext('2d')!, slug, canvas.width, 'poster')
    covers.set(slug, canvas)
  }
  return canvas
}

function sheetCanvas(rowCount: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas')
  canvas.width = SHEET_U * SCALE
  canvas.height = rowCount * ROW_U * SCALE
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = SHEET
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.scale(SCALE, SCALE)
  return { canvas, ctx }
}

function headAt(ctx: CanvasRenderingContext2D, row: number, record: number | null, rows: Rows) {
  ctx.save()
  ctx.translate(0, row * ROW_U)
  paintHead(ctx, record, rows)
  ctx.restore()
}

/** The canvas handed to the scene as `options.printed`: 760u x (H + F) rows. */
export function createPrinted(rows: Rows): HTMLCanvasElement {
  return sheetCanvas(rows.H + rows.F).canvas
}

/**
 * A stack for one feed of `steps` rows: the tape that arrives (`to`, its lip rows painted by
 * `paintLip` in a context whose origin is the lip's top left, in u) above what is on the
 * sheet now (`from`). `to === undefined` leaves the arriving head blank; `from === undefined`
 * leaves the present sheet blank (the entry: the name feeds onto blank paper).
 */
export function buildStack(rows: Rows, steps: number, to: number | null | undefined, from: number | null | undefined, paintLip?: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const { canvas, ctx } = sheetCanvas(steps + rows.H + rows.F)
  if (to !== undefined) headAt(ctx, 0, to, rows)
  if (paintLip) {
    ctx.save()
    ctx.translate(0, (rows.H + rows.F) * ROW_U)
    ctx.beginPath()
    ctx.rect(0, 0, SHEET_U, LIP_ROWS * ROW_U)
    ctx.clip()
    paintLip(ctx)
    ctx.restore()
  }
  if (from !== undefined) headAt(ctx, steps, from, rows)
  return canvas
}

/** Copy the `H + F` rows of `stack` that start at `row` into `printed` (a plain blit, no scaling). */
export function blit(printed: HTMLCanvasElement, stack: HTMLCanvasElement, row: number) {
  const ctx = printed.getContext('2d')!
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(stack, 0, row * ROW_U * SCALE, printed.width, printed.height, 0, 0, printed.width, printed.height)
}

/** Paint the rest state of one record's tape (its head and blank floor) into `printed`. */
export function paintRest(printed: HTMLCanvasElement, rows: Rows, record: number | null | undefined) {
  blit(printed, buildStack(rows, 0, record, undefined), 0)
}
