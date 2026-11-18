// Redesign v4 — the print pass's ink families and the palette (direction.md §3, §5).
// The nine hexes are written once here and reach the shader unmanaged (raw sRGB bytes).

export const HEX = {
  bed: '#E9E5D6',
  sheet: '#FAF8F0',
  row: '#EEF2E6',
  rule: '#B9C2B4',
  ink: '#13251E',
  top: '#C3D8C8',
  topShade: '#9DB8A5',
  jade: '#0E9F6E',
  jadeDeep: '#0A6B4B',
} as const

export type Rgb = readonly [number, number, number]

export const rgb = (hex: string): Rgb => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
]

/** GLSL `vec3` literal for a palette hex (byte-exact). */
export const glsl = (hex: string): string =>
  `(vec3(${parseInt(hex.slice(1, 3), 16)}.0, ${parseInt(hex.slice(3, 5), 16)}.0, ${parseInt(hex.slice(5, 7), 16)}.0) / 255.0)`

// Families the print pass switches on. 0 = nothing drawn (bare bed / ground shadow).
export const FAM_SCR = 1 // line screen over opaque --sheet; weight 0..3 px of 4 (0 = bare paper)
export const FAM_FLAT = 2 // flat colour, ignores cast shadows
export const FAM_TOP = 3 // desk top: --top, prints --top-shade in a cast shadow
export const FAM_LIGHT = 4 // lamp knock-out: --sheet, prints --top in a cast shadow

export type Ink = { fam: number; weight: number; col: Rgb }

const flat = (hex: string): Ink => ({ fam: FAM_FLAT, weight: 0, col: rgb(hex) })

export const INK = flat(HEX.ink)
export const JADE = flat(HEX.jade)
export const JADE_DEEP = flat(HEX.jadeDeep)
export const SHEET = flat(HEX.sheet)
export const TOP_SHADE = flat(HEX.topShade)
export const TOP_FLAT = flat(HEX.top)
export const ROW = flat(HEX.row)
export const RULE = flat(HEX.rule)
export const TOP: Ink = { fam: FAM_TOP, weight: 0, col: rgb(HEX.top) }
export const LIGHT: Ink = { fam: FAM_LIGHT, weight: 0, col: rgb(HEX.sheet) }

/** §5: nominal tones snap to three line weights (.18/.30 -> 1 px, .45/.55 -> 2 px, .72 -> 3 px). */
export const scr = (tone: number): Ink => ({
  fam: FAM_SCR,
  weight: tone < 0.38 ? 1 : tone < 0.64 ? 2 : 3,
  col: rgb(HEX.sheet),
})

/**
 * Stage 1b: the screen describes form. One tone per direction a face looks, from
 * the key light (upper left front): the end faces turned to it stay bare paper,
 * fronts carry the lightest line, faces turned away the middle one, undersides
 * the heaviest. Cast shadows print only on the flat-tinted tops and on the floor.
 */
const line = (weight: number): Ink => ({ fam: FAM_SCR, weight, col: rgb(HEX.sheet) })
export const FACE = { nx: line(0), pz: line(1), px: line(2), nz: line(2), ny: line(3) } as const
