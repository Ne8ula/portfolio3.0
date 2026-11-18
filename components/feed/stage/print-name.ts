// What the machine has just printed on the hanging sheet (variant v1): the name,
// set as the DOM `.display` face (Archivo wdth 62 / wght 900, caps, -0.01em),
// ink on sheet, cropped to the letters. Canvas 2D only; the scene turns it into
// a texture. Call after `document.fonts.ready`.
const SHEET = '#FAF8F0'
const INK = '#13251E'
const SIZE = 420 // px; about 290 px of cap height, sharper than the plate ever shows it

export function paintPrinted(text: string): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const family = getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim() || 'sans-serif'
  const set = () => {
    ctx.font = `900 ${SIZE}px ${family}`
    ctx.fontStretch = 'extra-condensed' // 62.5%: the wdth 62 end of Archivo's axis
    ctx.letterSpacing = `${-0.01 * SIZE}px`
    ctx.textBaseline = 'alphabetic'
  }
  set()
  const line = text.toUpperCase()
  const m = ctx.measureText(line)
  const width = Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight)
  const height = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)
  if (!width || !height) return null
  canvas.width = width
  canvas.height = height
  set() // resizing a canvas resets its state
  ctx.fillStyle = SHEET
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = INK
  ctx.fillText(line, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent)
  return canvas
}
