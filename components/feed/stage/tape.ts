// The tape (amendment §A0, §A1, §A3): what the machine prints, as canvas 2D.
// One record's tape, top to bottom: [head H][perf][floor F][lip L][1 slack row].
// The stage paints the head panels and the stack here; the scene only uploads
// `printed`. Everything is drawn in u (the context is scaled by SCALE).
import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'

export type Rows = { H: number; F: number }
/** The rows a glyph covers, in u from the top of what was painted: [top, bottom]. A block that must arrive whole is one box. */
export type Ink = [top: number, bottom: number]
/** A stack and its clean row boundaries (amendment 02 §B9), as row indexes from the stack's top. */
export type Stack = { canvas: HTMLCanvasElement; clean: number[] }

export const ROW_U = 24
export const SHEET_U = 760
export const LIP_ROWS = 10
/** Canvas pixels per u: the fall never shows the tape larger than about 1.4 px per u. */
export const SCALE = 2
export const DEFAULT_ROWS: Rows = { H: 14, F: 4 }
/** Feed length in rows (§A0): head, floor, lip and one slack row. */
export const feedLength = (rows: Rows) => rows.H + rows.F + LIP_ROWS + 1

// §A1 panel layout, in u inside the 760 x 336 box. The twin's CSS uses the same numbers.
export const PANEL = { inset: 44, nameWidth: 600, roleSize: 20, roleGap: 16, coverY: 36, cover: 264, columnX: 332, columnWidth: 384, numberSize: 20, titleY: 76, titleMax: 120, lineHeight: 0.86 }

const SHEET = '#FAF8F0'
const INK = '#13251E'

const family = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || 'sans-serif'

function setDisplay(ctx: CanvasRenderingContext2D, size: number) {
  ctx.font = `900 ${size}px ${family('--font-sans')}`
  ctx.fontStretch = 'extra-condensed' // 62.5%: the twin sets the same font-stretch
  ctx.letterSpacing = `${-0.01 * size}px`
  ctx.textBaseline = 'alphabetic'
}

/** The label face (`.label`): Plex Mono 500, tracking 0.08em; the caller sets caps. */
function setMono(ctx: CanvasRenderingContext2D, size: number) {
  ctx.font = `500 ${size}px ${family('--font-mono')}`
  ctx.fontStretch = 'normal'
  ctx.letterSpacing = `${0.08 * size}px`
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

/**
 * Amendment 02 §B8: the name and the role under it are one group, centred in the panel: the
 * role's cap top stands `roleGap` under the name's baseline. Baselines for the painter and
 * line-box tops for the twin's CSS (`--name-y`, `--role-y`), in u from the panel's top.
 */
export function nameLayout(height = DEFAULT_ROWS.H * ROW_U) {
  const size = fitName()
  ruler ??= document.createElement('canvas').getContext('2d')!
  setDisplay(ruler, size)
  const name = ruler.measureText('H')
  setMono(ruler, PANEL.roleSize)
  const role = ruler.measureText('H')
  const nameBase = (height - (name.actualBoundingBoxAscent + PANEL.roleGap + role.actualBoundingBoxAscent)) / 2 + name.actualBoundingBoxAscent
  const roleBase = nameBase + PANEL.roleGap + role.actualBoundingBoxAscent
  // the inverse of `baseline`: where a CSS line box of this face starts for that baseline
  const top = (base: number, m: TextMetrics, line: number) => base - (line - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 - m.fontBoundingBoxAscent
  return { size, nameBase, roleBase, nameCap: name.actualBoundingBoxAscent, nameTop: top(nameBase, name, size * PANEL.lineHeight), roleTop: top(roleBase, role, PANEL.roleSize) }
}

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

/**
 * Amendment 03 C4: the title is set once, beside an unlettered cover. Tencent Games' cover is
 * type only, so its head carries the cover on instead: the cover's ink block (covers.ts case 2:
 * from the spine rule at 0.14 to 0.55 of the cover) runs as an ink band from the cover to the
 * right tear perforation. In u from the panel's top left; null for every other record. Pure.
 */
export function titleBand(record: number): { x: number; y: number; width: number; height: number } | null {
  if (PROJECTS[record].slug !== 'tencentgames') return null
  return { x: PANEL.inset + PANEL.cover, y: PANEL.coverY + 0.14 * PANEL.cover, width: SHEET_U - 28 - PANEL.inset - PANEL.cover, height: 0.41 * PANEL.cover }
}

/**
 * The title's line boxes: the first one's top and their height, in u. On a band the first line
 * box is the band itself (line 1 reversed in it) and the second stands under it. Pure given `size`.
 */
export function titleBox(record: number, size: number): { y: number; line: number } {
  const band = titleBand(record)
  return band ? { y: band.y, line: band.height } : { y: PANEL.titleY, line: size * PANEL.lineHeight }
}

const titleInks = new Map<number, { x0: number; x1: number; top: number; bottom: number }[]>()
/** Each printed title line's ink box (cap top to baseline) in u from the panel's top left, as `paintHead` sets it. */
export function titleInk(record: number) {
  let lines = titleInks.get(record)
  if (!lines) {
    const title = PROJECTS[record].title
    const size = fitTitle(title)
    ruler ??= document.createElement('canvas').getContext('2d')!
    setDisplay(ruler, size)
    const cap = ruler.measureText('H').actualBoundingBoxAscent
    const { y, line } = titleBox(record, size)
    lines = titleLines(title).map((text, i) => {
      const bottom = baseline(ruler!, y + i * line, line)
      return { x0: PANEL.columnX, x1: PANEL.columnX + ruler!.measureText(text.toUpperCase()).width, top: bottom - cap, bottom }
    })
    titleInks.set(record, lines)
  }
  return lines
}

const inkOf = (m: TextMetrics, base: number): Ink => [base - m.actualBoundingBoxAscent, base + m.actualBoundingBoxDescent]

/** One head panel; the context's origin is the panel's top left, in u. Returns its glyphs' line boxes. */
function paintHead(ctx: CanvasRenderingContext2D, record: number | null, rows: Rows): Ink[] {
  const ink: Ink[] = []
  const height = rows.H * ROW_U
  ctx.fillStyle = INK
  if (record === null) {
    const layout = nameLayout(height)
    setDisplay(ctx, layout.size)
    ctx.fillText(PROFILE.name.toUpperCase(), PANEL.inset, layout.nameBase)
    setMono(ctx, PANEL.roleSize)
    ctx.fillText(PROFILE.targetRole.toUpperCase(), PANEL.inset, layout.roleBase)
    // one box: the name and its role arrive in one jump
    ink.push([layout.nameBase - layout.nameCap, layout.roleBase])
  } else {
    const project = PROJECTS[record]
    const cover = coverCanvas(project.slug)
    if (cover) ctx.drawImage(cover, PANEL.inset, PANEL.coverY, PANEL.cover, PANEL.cover)
    // the band starts flush with the cover's spine rule: 1.5 px of the cover's canvas above 0.14
    const band = titleBand(record)
    if (band) ctx.fillRect(band.x, band.y - 1.5 / SCALE, band.width, band.height + 1.5 / SCALE)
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
    setMono(ctx, PANEL.numberSize)
    const number = `${String(record + 1).padStart(2, '0')} / 06`
    const numberBase = baseline(ctx, PANEL.coverY, PANEL.numberSize)
    ctx.fillText(number, PANEL.columnX, numberBase)
    ink.push(inkOf(ctx.measureText(number), numberBase))
    const size = fitTitle(project.title)
    const { y, line } = titleBox(record, size)
    setDisplay(ctx, size)
    titleLines(project.title).forEach((text, i) => {
      const base = baseline(ctx, y + i * line, line)
      ctx.fillStyle = band && i === 0 ? SHEET : INK
      ctx.fillText(text.toUpperCase(), PANEL.columnX, base)
      ink.push(inkOf(ctx.measureText(text.toUpperCase()), base))
    })
  }
  // No perforation is painted under the head: the scene draws the landing perforation where
  // the paper bends, and like the sprocket holes it does not travel (only print moves, §A0).
  return ink
}

type PaintCover = (ctx: CanvasRenderingContext2D, slug: string, px: number, mode: 'screen' | 'poster', options?: { lettering?: boolean }) => void
let paintCoverRef: PaintCover | null = null
/** The print library's cover painter, handed over once it is prepared (artwork and fonts loaded). */
export function setCoverPainter(paint: PaintCover) {
  paintCoverRef = paint
}

// The painter owns its whole canvas (it resets the transform and clears), so each cover is
// painted once at the panel's size and then placed. Unlettered (amendment 03 C4): the title
// is set once, beside it.
const covers = new Map<string, HTMLCanvasElement>()
function coverCanvas(slug: string): HTMLCanvasElement | null {
  if (!paintCoverRef) return null
  let canvas = covers.get(slug)
  if (!canvas) {
    canvas = document.createElement('canvas')
    canvas.width = canvas.height = PANEL.cover * SCALE
    paintCoverRef(canvas.getContext('2d')!, slug, canvas.width, 'poster', { lettering: false })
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

function headAt(ctx: CanvasRenderingContext2D, row: number, record: number | null, rows: Rows): Ink[] {
  ctx.save()
  ctx.translate(0, row * ROW_U)
  const ink = paintHead(ctx, record, rows)
  ctx.restore()
  return ink.map(([top, bottom]) => [top + row * ROW_U, bottom + row * ROW_U])
}

/** A glyph whose top is nearer than this under a cut reads as touching it, in u. */
const CLEAR_U = 2

/** The canvas handed to the scene as `options.printed`: 760u x (H + F) rows. */
export function createPrinted(rows: Rows): HTMLCanvasElement {
  return sheetCanvas(rows.H + rows.F).canvas
}

/**
 * A stack for one feed of `steps` rows: the tape that arrives (`to`, its lip rows painted by
 * `paintLip` in a context whose origin is the lip's top left, in u) above what is on the
 * sheet now (`from`). `to === undefined` leaves the arriving head blank; `from === undefined`
 * leaves the present sheet blank (the entry: the name feeds onto blank paper).
 *
 * With the stack come its clean row boundaries (amendment 02 §B9), from the painters' own
 * line boxes: a boundary is clean when the arriving tape has no glyph across it and none
 * starting within `CLEAR_U` under it, so the paper cut there at the bridge lip shows whole
 * type only. Cover artwork, keylines and rules may be cut. Row 0 and row `steps` always are.
 */
export function buildStack(rows: Rows, steps: number, to: number | null | undefined, from: number | null | undefined, paintLip?: (ctx: CanvasRenderingContext2D) => Ink[]): Stack {
  const { canvas, ctx } = sheetCanvas(steps + rows.H + rows.F)
  const ink = to !== undefined ? headAt(ctx, 0, to, rows) : []
  if (paintLip) {
    const [top, limit] = [(rows.H + rows.F) * ROW_U, LIP_ROWS * ROW_U]
    ctx.save()
    ctx.translate(0, top)
    ctx.beginPath()
    ctx.rect(0, 0, SHEET_U, limit)
    ctx.clip()
    // what the clip cut off is not on the tape
    for (const [a, b] of paintLip(ctx)) if (a < limit) ink.push([top + a, top + Math.min(b, limit)])
    ctx.restore()
  }
  if (from !== undefined) headAt(ctx, steps, from, rows)
  const clean: number[] = []
  for (let row = 0; row <= steps; row++) {
    const y = row * ROW_U
    if (row === 0 || row === steps || !ink.some(([a, b]) => a < y + CLEAR_U && b > y + 0.5)) clean.push(row)
  }
  return { canvas, clean }
}

/** Copy the `H + F` rows of `stack` that start at `row` into `printed` (a plain blit, no scaling). */
export function blit(printed: HTMLCanvasElement, stack: HTMLCanvasElement, row: number) {
  const ctx = printed.getContext('2d')!
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(stack, 0, row * ROW_U * SCALE, printed.width, printed.height, 0, 0, printed.width, printed.height)
}

/** Paint the rest state of one record's tape (its head and blank floor) into `printed`. */
export function paintRest(printed: HTMLCanvasElement, rows: Rows, record: number | null | undefined) {
  blit(printed, buildStack(rows, 0, record, undefined).canvas, 0)
}
