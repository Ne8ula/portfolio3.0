// Redesign v4, the jade's bake-off (direction 04 amendment 08; brief r25, item 3). The disc and the gourd are jade stone, lit by `stone` in the print
// pass (light.ts). A candidate is a small set of constants or a replaced function, compiled as its own variant of the print program when the scene is
// made (`look.jade`; the harness's `/v4-scene?jade=0|a|b|c`): never a branch at run time, and the site's program (`0`) carries none of it.
import type { InkTheme, Palette } from './inks'

export type JadeSwitch = '0' | 'a' | 'b' | 'c'
export const jadeSwitch = (v: unknown): JadeSwitch => (v === 'a' || v === 'b' || v === 'c' ? v : '0')

/** The stone's tones, linear 0..1 rgb, as light.ts names them: BODY, UNDER, BTONE, RIMC, THRU, DARK, MILK. */
export type JadeTones = Partial<Record<'body' | 'under' | 'tone' | 'rim' | 'thru' | 'dark' | 'milk', [number, number, number]>>

/**
 * A candidate. Each field left out is the present build's.
 * - `tones`: the stone's constants, any of the seven, by theme (the mirror image and the foot's reflection in the top read them too).
 * - `head`: GLSL laid before `stone`: a candidate's own constants and helpers, under names of its own.
 * - `stone`: GLSL that replaces the whole function, same signature:
 *   `vec3 stone(vec3 tok, vec3 P, vec3 N, vec3 Nv, float sh, float mmU, vec3 pl)`: the part's token, the place (world mm), its normal in the world and
 *   as the lens sees it, the lantern's cast shadow there (0..1), mm a u, and the plinth's lit top under the disc's edge (`underDisc(P)`). It may read
 *   every uniform and helper above it in light.ts (`lamp`, `cloud`, `eye`, `uDisc`, `uSpin`, `uSpecB`, `uFig`, `uL`, `uLk`, `uDark`).
 */
export type JadeCandidate = { tones?: (pal: Palette, theme: InkTheme) => JadeTones; head?: string; stone?: string }

/** `0` is the site's stone. `a`, `b`, `c` are placeholders equal to it until amendment 08's three candidates are filled in here. */
export const JADE_CANDIDATES: Record<JadeSwitch, JadeCandidate> = { '0': {}, a: {}, b: {}, c: {} }
