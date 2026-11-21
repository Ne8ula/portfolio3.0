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
export const FAM_DRY = 4 // ink look (which has no knock-out): a flat wash that pools beside its lines and takes no glaze (the awning)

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

// -- direction 02 spike (direction-02-spike.md §1): the ink look, off by default --------------------

/**
 * A palette under the print look's key names, plus the warm accent and (amendment 01 §A5) `rain`: jade's hue and
 * saturation at another lightness (dark 0.855, light 0.20). It colours rain lines, ripples and drips, nothing else.
 */
export type Palette = { readonly [K in keyof typeof HEX]: string } & { readonly warm: string; readonly rain: string }

/** §1, dark (the look's default). Keys keep the old roles: bed field, sheet paper, row wash1, top wash2, topShade and rule wash3. */
export const INK_DARK: Palette = {
  bed: '#0A1310',
  sheet: '#CFCBB8',
  row: '#435A4D',
  rule: '#1B2A24',
  ink: '#040807',
  top: '#2F4439',
  topShade: '#1B2A24',
  jade: '#58D9A0',
  jadeDeep: '#0F7F5A',
  warm: '#BE2A1F', // amendment 02 §B5 (round 4a): was #F0622E
  rain: '#C3F1DD',
}
/** §1, light. */
export const INK_LIGHT: Palette = {
  bed: '#EAE5D6',
  sheet: '#FAF7EE',
  row: '#DDE5D9',
  rule: '#9DB6A5',
  ink: '#13251E',
  top: '#C3D6C7',
  topShade: '#9DB6A5',
  jade: '#0E9F6E',
  jadeDeep: '#0A6B4B',
  warm: '#BE2A1F', // amendment 02 §B5 (round 4a): was #D4502A
  rain: '#085E41',
}

/** Amendment 02 §B5: the lantern's body under `?lantern=lit`: the red-orange `warm` was until round 4a. No other part prints it. */
export const LANTERN_LIT = '#F0622E'
/**
 * Round 5 (owner, final direction: "Lantern: dark red, with a reddish-orange glow. The glow is light, not a second
 * accent"): the colour the lantern's light glazes the field, the washes and the floor under the desk toward. Never
 * printed flat: nothing takes more than a third of it (shaders.ts GLAZE, passes.ts uFloorCol).
 */
export const LANTERN_GLOW = '#F0622E'

export type InkTheme = 'dark' | 'light'
export const FAM_LIT = 5 // ink look: a lit glass face, its token flat, never glazed

/** Rim-line colour of a part in the dark ink look (§4): wash1, warm (under the lantern), jade (the slab); `line`: every line of the part is jade, in both themes (the glass blade). */
export const RIM = { wash: 0, warm: 1, jade: 2, line: 3 } as const

/**
 * The inks the builders use, by role. Without a theme: the print look's own constants, unchanged.
 * `END` is a lit end face, `GROUND` a contact shadow on the floor, `JADE_LIT` and `WARM` glass with light in it.
 */
export function inkSet(theme?: InkTheme) {
  if (!theme) return { INK, JADE, JADE_DEEP, SHEET, TOP_SHADE, TOP_FLAT, ROW, RULE, TOP, TOP3: TOP, LIGHT, END: SHEET, GROUND: TOP_SHADE, JADE_LIT: JADE, WARM: RULE }
  const pal = theme === 'dark' ? INK_DARK : INK_LIGHT
  const lit = (hex: string): Ink => ({ fam: FAM_LIT, weight: 0, col: rgb(hex) })
  const ink = flat(pal.ink)
  const wash3 = flat(pal.topShade)
  return {
    INK: ink,
    JADE: flat(pal.jade),
    JADE_DEEP: flat(pal.jadeDeep),
    SHEET: flat(pal.sheet),
    TOP_SHADE: wash3,
    TOP_FLAT: flat(pal.top),
    ROW: flat(pal.row),
    RULE: wash3,
    TOP: { fam: FAM_TOP, weight: 0, col: rgb(pal.top) } as Ink,
    /** direction 02 §2: a wash3 top that takes cast shadows (the slab, the crate shelf) */
    TOP3: { fam: FAM_TOP, weight: 0, col: rgb(pal.topShade) } as Ink,
    LIGHT: flat(pal.top), // no knock-out in this look
    END: flat(pal.row),
    GROUND: theme === 'dark' ? ink : wash3,
    JADE_LIT: lit(pal.jade),
    WARM: lit(pal.warm),
  }
}
export type InkSet = ReturnType<typeof inkSet>

/**
 * Stage 1b: the screen describes form. One tone per direction a face looks, from
 * the key light (upper left front): the end faces turned to it stay bare paper,
 * fronts carry the lightest line, faces turned away the middle one, undersides
 * the heaviest. Cast shadows print only on the flat-tinted tops and on the floor.
 */
const line = (weight: number): Ink => ({ fam: FAM_SCR, weight, col: rgb(HEX.sheet) })
export const FACE = { nx: line(0), pz: line(1), px: line(2), nz: line(2), ny: line(3) } as const

// -- direction 02, amendment 01 §A1: the glass wall ---------------------------------------------------

export const FAM_WALL = 6 // ink look: the glass wall and its ribbed panel; its own tone, never glazed, not in the glow mask

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const srgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
/** Relative luminance of an sRGB colour (0..1 per channel). */
export const lumOf = (c: Rgb) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2])
/**
 * §A1, §A6: the wall's one hue at luminance `k`, a fraction of the jade token's. From jadeDeep (0.30 in dark) up it
 * is a mix of the two tokens in linear light; under it, jadeDeep itself dimmed. No second hue.
 */
export function wallTone(pal: Palette, k: number): Rgb {
  const [deep, jade] = [rgb(pal.jadeDeep).map(lin), rgb(pal.jade).map(lin)]
  const [ld, lj] = [lumOf(rgb(pal.jadeDeep)), lumOf(rgb(pal.jade))]
  const [lo, hi] = [Math.min(ld, lj), Math.max(ld, lj)]
  const want = Math.min(hi, Math.max(0, k * lj))
  const t = (want - ld) / (lj - ld)
  // inside the tokens' span: on the line between them; outside it (the dark flank): the darker token, dimmed
  const out = want >= lo ? deep.map((d, i) => d + (jade[i] - d) * t) : (ld < lj ? deep : jade).map((d) => (d * want) / lo)
  return [srgb(out[0]), srgb(out[1]), srgb(out[2])]
}
