// Redesign v4, direction 04 §1, §2, §4: the site's print pass. Tone inside one clean 1.5u line, lit per pixel.
// Same buffers as the earlier pass (shaders.ts `inkPrintFrag`, kept for the harness's `?ink=0|a|c|d`): normals, depth
// and part ids, each part's token, the lantern's shadow mask on the frame and on the floor, the four brushed strokes.
// The lantern is a point light that moves; the disc and the figure are small lights without shadow; the screen (the
// back wall and the bamboo's leaf shadow on it; amendment 01 §4: the two free panes are gone) is computed from the ray, lit from behind. No three.js here.
import { BAMBOO_GLSL, CROWN_AT } from './bamboo'
import { ROOF_INK_WEIGHT, ROOF_TIP_WEIGHT } from './roof'
import { PLATTER, RECORD } from './deck'
import { SLEDS, TABLE } from './desk'
import { glsl } from './inks'
import type { InkTheme, Palette } from './inks'
import { JADE_CANDIDATES } from './jade'
import type { JadeSwitch, JadeTones } from './jade'
import { LANTERN } from './lantern'
import { TOP_Y } from './path'
import { SS } from './shaders'
import { TRAY } from './tea'

/**
 * §2: the screen stands square to MAIN's lens (the table stands at MAIN's yaw to it), so the floor meets it in one level
 * line: `yawDeg` about the plumb line, `z` its place along its own normal, mm.
 */
export const SCREEN = { yawDeg: 15, z: -1200 }
/** §4: the lantern's reach, mm: where the light its mouth throws under it is half (`half`), and the glow of its paper all round (`far`). */
export const REACH = { half: 380, far: 700 }
/**
 * Amendment 17 rows 1 and 2: the lantern's level by night, in every view (ASK's 40% and CONTACT's 70% are fractions of it). What it shows of itself
 * falls with it: its halo, its path on the water, the highlights. `lamp()` is re-based on it, so the table, the disc and the sleeves take what they took at 1.0.
 */
export const LANTERN_NIGHT = 0.65
/**
 * Amendment 01 §2: the far lamps behind the back pane, in the wall's own axes, mm: x, height over the waterline (150 to 700,
 * unequal), radius (36 to 80u across on MAIN's frame), and how far `glow` is drawn from `bed` at its middle (a peak of 0.2
 * to 0.3 of the lantern's core). None behind the name block, none within 0.08 T of the lantern on MAIN's frame.
 * (Fallback, if L2 passes 2.8 or they read as busy at 320 px: three, at 0.2.)
 */
// (run 2: smaller, unequal, a bright point with a soft ramp from its middle; the first moved from under the name block)
// (amendment 07 §4, his "more, smaller": nine, each 3 to 5u across with a ramp to 9u, on one loose line 66 to 82u over the waterline in MAIN (it sags
// 16u), no two gaps alike, clear of every object's box, the name block and the lantern's halo: a far row of lights over water. The fourth number is
// how far the lamp's colour (warm 40% toward glow) is drawn from bed: 0.7 is 0.3 of the lantern's core, the farthest 0.46 is 0.15)
// (run 7, his "more, smaller lighting sources, also warm lighting like the lantern": nine equal points on one line read as red specks on a ruled line.
// Seven small lamps seen through the frosted wall: x, height over the waterline (a band, no line), the radius of its soft disc (unequal, 6 to 12 mm: 6 to
// 12u across in MAIN), and how far glow is drawn from bed in its disc (0.54 is 0.3 of the lantern's core; its very middle stands 0.08 over that: a lamp has a
// hot middle, a speck has none); round each a bloom about 4 radii wide)
export const FAR_LAMPS = [[-1867, 236, 8, 0.38], [-1578, 128, 13, 0.5], [-1332, 205, 7, 0.4], [-400, 118, 12.5, 0.54], [-26, 232, 8.5, 0.44], [767, 172, 11.5, 0.5], [2060, 196, 9.5, 0.4]] as const
/** §2 the screen, the fill: its peak, as `glass` drawn from `bed` (0.3 of the lantern's core) */
const WALL_PEAK = 0.66
/** §3 the pool: the height over which a reflection fades by day, mm (owner direction 17: the mirror's strength by the ray's angle is `poolK`'s own) */
export const POOL = { fade: 700 }
/** Amendment 09 §1, tone W by night: how far the water takes the wall's mirror along the far waterline and looking steeply down; how far the wall's fall by height is drawn out in it (owner direction 17: no gap takes it back: there is none) */
export const W_K = [0.8, 0.46, 0.25] as const // (run 18: 0.85 and 0.66 while the gaps took two fifths of the near water back; without them the foot stood at 0.57 of the wall)

/** amendment 07 §4: how far the real stems' cane is carried from `jadeDeep` toward `bed` by night (0.7 before): stems.ts lays it, the line finder knows it by it */
export const CANE_K = 0.76

const f1 = (n: number) => n.toFixed(1)
const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const lumOf = (c: number[]) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2])
const hexOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
const mixOf = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k)
/** §4: how far a spray 20 mm behind the glass moves the wall toward `bed` so that it stands `ratio`:1 on the wall at its peak */
const v3 = (c: number[]) => `vec3(${c.map((x) => x.toFixed(4)).join(', ')})`
/** amendment 07 §1: the stone's milk, the mat under it, and the two as they read together on grooved stone (milk 0.75). Day: the constants as they were (no tuning) */
const stoneOf = (pal: Palette, theme: InkTheme) => {
  const body = theme === 'dark' ? mixOf(mixOf(hexOf(pal.jade), hexOf(pal.glass), 0.4), hexOf(pal.rain), 0.32) : mixOf(hexOf(pal.jade), hexOf(pal.glass), 0.3)
  const under = theme === 'dark' ? mixOf(hexOf(pal.bed), hexOf(pal.jadeDeep), 0.56) : hexOf(pal.jadeDeep)
  return { body, under, tone: mixOf(under, body, 0.75) }
}
const bamK = (pal: Palette, ratio: number) => {
  const [bed, wall] = [hexOf(pal.bed), mixOf(hexOf(pal.bed), hexOf(pal.glass), WALL_PEAK)]
  let k = 0
  while (k < 1 && (lumOf(wall) + 0.05) / (lumOf(mixOf(wall, bed, k)) + 0.05) < ratio) k += 0.005
  return k
}

/** Run 8: the site's stone (the jade bake-off's `0`; a candidate in jade.ts replaces the whole function). Plain GLSL: no value is laid into it. */
const STONE_0 = /* glsl */ `vec3 stone(vec3 tok, vec3 P, vec3 N, vec3 Nv, float sh, float mmU, vec3 pl) {
  vec3 toL = normalize(uL - P);
  vec2 k = lamp(P);
  float lamped = uDark > 0.5 ? clamp(0.12 * uLk.w + 1.7 * k.x + k.y, 0.0, 1.0) : 1.0;
  // answer 8, a faint inner light: the unlit body holds 0.45 of itself
  float lvl = min(1.0, 0.45 + 0.65 * lamped);
  vec3 V = normalize(P - eye());
  vec2 q = P.xz - uDisc.xz;
  float r = length(q);
  if (uDisc.w > 0.0 && abs(P.y - uDisc.y) < DISC_H + 0.5 && r < uDisc.w + 2.0) {
    vec2 dq = q / max(r, 1.0);
    vec2 dl = normalize(uL.xz - uDisc.xz + vec2(1e-3));
    float toward = dot(dq, dl);
    if (N.y < 0.9) {
      // thickness at the rim: light that entered the stone leaves by its side, most at the near edge and on the edge away from the lantern
      float near = max(dot(normalize(N.xz + vec2(1e-4)), -normalize(V.xz + vec2(1e-4))), 0.0);
      return mix(DARK, RIMC, (0.6 + 0.4 * lamped) * mix(0.76, 1.0, max(near * near, 0.5 - 0.5 * toward)) * (1.0 - 0.15 * sh));
    }
    // light across it: 1.0 at the lantern's edge, 0.8 at the far edge
    vec3 body = mix(DARK, BODY, lvl * (0.9 + 0.1 * dot(q, dl) / uDisc.w));
    // where the lens's ray leaves the underside (bent at the top face, index 1.6)
    float sn = length(V.xz) / 1.6;
    vec2 qu = q + normalize(V.xz + vec2(1e-4)) * (DISC_H * sn / sqrt(1.0 - sn * sn));
    float over = smoothstep(MAT_R - 1.0, MAT_R + 1.0, length(qu));
    // clear stone: from the label to 1.30 label radii behind a 2 mm ramp, and the four gaps (1.5u, 1.12:1 at most); grooves scatter
    float kb = (146.0 - r) / 16.0;
    float clear = 1.0 - smoothstep(1.3 * LABEL_R - 1.0, 1.3 * LABEL_R + 1.0, r);
    float gw = max(0.75 * mmU, 0.6);
    if (kb > 0.5 && kb < 4.5) clear = max(clear, 0.4 * (1.0 - smoothstep(0.5 * gw, gw, abs(fract(kb + 0.5) - 0.5) * 16.0)));
    float lead = smoothstep(145.0, 147.0, r);
    // (the lead-in's thinner milk begins at the mat's edge as the lens sees it: one step there, not two)
    vec3 c = mix(UNDER * (0.55 + 0.45 * lamped), body, mix(mix(0.75, 0.45, clear), 0.55, over));
    if (over > 0.0) {
      // seen through the edge: the plinth's lit top under that point (the same lit the plinth takes), in the stone's own hue
      // (pl: handed in, read by sampleIn)
      float pk = smoothstep(PL_A, PL_B, dot(pl, vec3(0.2126, 0.7152, 0.0722)));
      vec3 th = mix(mix(DARK, body, 0.9), JADE, 0.9 * pk);
      c = mix(c, mix(th, GLOW, 0.04 * pk * uDark * uLk.x), over);
    }
    // the playing band stands 1.15:1 over the others
    if (distance(tok, JADE) < 0.02) c = mix(c, JADE, 0.46);
    // grooves: hair lines at 1.03:1, only where their pitch is 3u or more
    if (mmU < 1.0) c *= 1.0 - 0.03 * step(0.5, fract(r / 3.0)) * (1.0 - clear) * (1.0 - lead);
    // the cloud through the body turns with the record, at 1.04:1
    vec2 cs = vec2(cos(uSpin), sin(uSpin));
    c *= 1.0 + 0.02 * cloud(vec3(q.x * cs.x - q.y * cs.y, 0.0, q.x * cs.y + q.y * cs.x));
    // the sheen, fixed in the room: two opposite fans on the lantern's bearing, each 80 degrees wide on a squared cosine,
    // each holding five radial streaks 2 to 6 degrees wide; toward the pale token by a fifth at most; no glow, no edge
    float ang = atan(dq.x * dl.y - dq.y * dl.x, toward);
    float rel = abs(ang) < 1.5708 ? ang : ang - sign(ang) * 3.14159;
    float fan = abs(rel) < 0.698 ? pow(cos(rel * 2.25), 2.0) * (abs(ang) < 1.5708 ? 1.0 : 0.8) : 0.0;
    float st = exp(-pow((rel + 0.47) / 0.035, 2.0)) + exp(-pow((rel + 0.21) / 0.05, 2.0)) + exp(-pow((rel - 0.05) / 0.025, 2.0)) + exp(-pow((rel - 0.27) / 0.045, 2.0)) + exp(-pow((rel - 0.52) / 0.03, 2.0));
    c = mix(c, MILK, smoothstep(LABEL_R - 7.0, LABEL_R + 1.0, r) * (1.0 - 0.5 * sh) * (1.0 - 0.5 * clear) * (1.0 - over) * fan * (0.2 + 0.06 * min(st, 1.0)));
    // the lip: the last 2 mm of the top pales toward the rim's tone, most where the light leaves
    c = mix(c, RIMC, 0.3 * smoothstep(uDisc.w - 2.5, uDisc.w - 0.5, r) * (0.4 + 0.6 * (0.5 - 0.5 * toward)));
    // the arm's and the headshell's shadow: 0.85 of the body, jade
    return c * (1.0 - 0.15 * sh);
  }
  // the gourd (and a disc in the air): light travels through it from the lantern. Its lit side is the milky body on a wrap;
  // past the terminator a darker, greener band (0.55 of the lit side, never under); the far limb lights again with light that
  // crossed the stone; its thin parts (neck, waist, stalk: under 15 mm about its own axis) pass light all round. No pale rim.
  // (the amendment's one law, exp(-2 rho max(0, -n.L) / 40 mm), lights the terminator and leaves the far limb dark on the
  // bulbs: built as its Fallback's three washes by bearing, graded, at the ruled ratios)
  float nl = dot(N, toL);
  float rho = length(P.xz - uSpecB.xz);
  float wrap = clamp((nl + 0.4) / 1.4, 0.0, 1.0);
  vec3 c = mix(THRU * 0.36, BTONE * (0.62 + 0.5 * wrap) * (1.0 - 0.3 * sh), smoothstep(-0.45, 0.1, nl));
  c = mix(c, THRU * 0.6, max(smoothstep(0.45, 0.95, -nl), smoothstep(0.6, 0.98, length(Nv.xy)) * smoothstep(0.0, 0.4, -nl)));
  c = mix(c, mix(THRU, JADE, 0.9) * (0.96 + 0.04 * wrap), 1.0 - smoothstep(14.0, 34.0, rho));
  c *= lvl * (1.0 + 0.03 * cloud(1.7 * P));
  // one broad soft sheen toward the lantern, no edge
  vec3 H = normalize(toL + normalize(eye() - P));
  c = mix(c, MILK, 0.3 * (uDark > 0.5 ? uLk.x : 0.6) * (1.0 - sh) * pow(max(dot(N, H), 0.0), 5.0));
  // the lantern's light on it is jade carried toward glow, an eighth at most: never brown
  c = mix(c, GLOW, uDark * (1.0 - sh) * min(0.12, 0.3 * k.y + 0.06 * k.x * wrap));
  vec3 F = uFig.xyz - P;
  return mix(c, RAIN, uFig.w * 0.25 * clamp((dot(N, normalize(F)) + 0.3) / 1.3, 0.0, 1.0) / (1.0 + dot(F, F) / 160000.0));
}
`
/** the stone's seven tones: a candidate's where it gives one (jade.ts), or undefined */
const jt = (jade: JadeSwitch, pal: Palette, theme: InkTheme, k: keyof JadeTones) => { const v = JADE_CANDIDATES[jade].tones?.(pal, theme)[k]; return v ? v3(v) : undefined }

/** Run 8: what the print pass and the bamboo's pass share: the uniforms, the palette, the lens's helpers. */
export const head = (pal: Palette, theme: InkTheme, floorY: number, jade: JadeSwitch = '0'): string => /* glsl */ `
precision highp float;
precision highp sampler2D;
uniform sampler2D tLit;
uniform sampler2D tND;
uniform sampler2D tCol;
uniform sampler2D tGround;
uniform sampler2D tFlag;
uniform sampler2D tLine;
uniform vec2 uRes;
uniform float uU;
const float uDark = ${theme === 'dark' ? '1.0' : '0.0'}; // (run 8: the theme is fixed when the program is built; as a uniform, each theme's program carried the other's branches)
uniform float uOnly;
uniform float uMeasureId;
uniform vec4 uHot;
uniform vec3 uCam;
uniform vec3 uRay0;
uniform vec3 uRayX;
uniform vec3 uRayY;
uniform vec4 uHalo;   // the lantern's shade on the frame: centre and radii, device px from the bottom-left
uniform float uRig;   // amendment 03 §1: what stands nearer the lens than this (m; 0: nothing) rides the lens (the sleeve, its insert): no halo and no brushed stroke lies on it
uniform float uHaloD; // amendment 01 §8: the lantern's depth before the lens, in tND's unit: its halo is tested against the awning's depth
uniform float uFocal;
uniform vec3 uAxis;   // the way the lantern's mouth points (down its cord, unit): it throws most of its light under itself, so the pool swings with it
uniform vec3 uL;      // the light, world mm: by night the lantern's body where it hangs now, by day a point far toward the wall's light
uniform vec4 uLk;     // the lantern's level (0..1), the clock (s), the bamboo's keep-out on (1), the screen's level (0 under DECK's overhead lens)
uniform vec4 uDisc;   // the record on the platter: its top's centre (world mm) and its radius (0: none)
uniform float uSpin;  // its turn about its own axis, rad: the stone's cloud turns with it
uniform vec4 uFig;    // the figure's light: its place (world mm) and its level
uniform vec4 uKeep;   // the name block on the frame, device px from the bottom-left: x0, y0, x1, y1
uniform vec3 uS;      // amendment 07 §4, run 7: crate and player on the frame, grown 48u, device px from the bottom-left: x0, x1, their top (x1 under x0: none)
uniform vec3 uValA;   // amendment 01 §2: the row of valves, its two ends (world mm)
uniform vec3 uValB;
uniform vec3 uWarmer; // the tea warmer's slot
uniform vec3 uPilot;  // the pilot lamp on the plinth
uniform vec4 uSpecA;  // the kettle's shoulder and the gourd's upper bulb (centre, radius): each takes one small highlight
uniform vec4 uSpecB;
uniform vec3 uLeafA;  // amendment 03 §5b: the two fallen leaves afloat: x, z (world mm) and bearing (rad)
uniform vec3 uLeafB;
uniform vec3 uLeafC;  // amendment 07 §2 (run 7): the tea view's two leaves afloat on the far water (x, z, bearing); they show with uTea.z
uniform vec3 uLeafD;
uniform vec4 uTea;    // amendment 07 §2 (run 7), the tea view's far water: the far end of the lantern's column on it (x, z, world mm), its level (0: none)
uniform vec4 uTeaC;   // and the crown's reflection: where its node lies on the water (x, z) and the way it reaches into the frame (unit, x z)
uniform vec3 uArmA;   // the deck arm's tube, its two ends
uniform vec3 uArmB;
uniform vec4 uFigHead;  // amendment 01 §9: the figure's halo round its head: centre and radius (device px from the bottom-left), level
uniform vec4 uFigWaist; // and the smaller one at its waist
uniform vec4 uEdge;     // run 8, the plates (the harness's edge call; the site never sets it): the ground returns to bed toward the frame's foot and sides, device px: the foot's hold and ramp, the sides' hold and ramp (a ramp of 0: none)

const int SS = ${SS};
const vec3 BED = ${glsl(pal.bed)};
const vec3 INK = ${glsl(pal.ink)};
const vec3 ROW = ${glsl(pal.row)};
const vec3 TOP = ${glsl(pal.top)};
const vec3 SHADE = ${glsl(pal.topShade)};
const vec3 JADE = ${glsl(pal.jade)};
const vec3 DEEP = ${glsl(pal.jadeDeep)};
const vec3 GLASS = ${glsl(pal.glass)};
const vec3 WARM = ${glsl(pal.warm)};
const vec3 GLOW = ${glsl(pal.glow)};
const vec3 RAIN = ${glsl(pal.rain)};
const vec3 SHEET = ${glsl(pal.sheet)};
// run 4: the table's top, the body's upper edge, the tray's edge toward the lantern, the two sleds (x, x, the lower bar's run along z)
const float TOP_Y = ${f1(TOP_Y)};
const float BODY_TOP = ${f1(TOP_Y - TABLE.thick - TABLE.gap)};
const float TRAY_X0 = ${f1(TRAY.x[0])};
const vec4 SLED = vec4(${f1(SLEDS.x[0])}, ${f1(SLEDS.x[1])}, ${f1(SLEDS.z[0])}, ${f1(SLEDS.z[1])});
const vec3 LINE = ${glsl(theme === 'dark' ? pal.row : pal.ink)};
// amendment 03 §4: what jade is milked toward, and what its thin parts pale to: by night rain, by day glass
const vec3 MILK = ${jt(jade, pal, theme, 'milk') ?? glsl(theme === 'dark' ? pal.rain : pal.glass)};
// amendment 07 §1, jade as two layers a pixel: what lies under the stone, and milk over it. BODY: the milk itself (jade carried
// toward glass, the greyer neighbour, and whitened a quarter: milk is pale); UNDER: the mat seen through it; BTONE: the body as
// it reads on grooved stone over the mat (the amendment's B); RIMC: the lightest stone, where light leaves an edge; THRU: light
// that has crossed the stone (full saturation, a quarter toward the darker jade); DARK: what the unlit stone falls toward
const vec3 BODY = ${jt(jade, pal, theme, 'body') ?? v3(stoneOf(pal, theme).body)};
const vec3 UNDER = ${jt(jade, pal, theme, 'under') ?? v3(stoneOf(pal, theme).under)};
const vec3 BTONE = ${jt(jade, pal, theme, 'tone') ?? v3(stoneOf(pal, theme).tone)};
// (the rim: 35% toward rain was ruled with full saturation; rain takes the saturation, and the 8% of bright green is the rim's to give: the token, a tenth toward rain)
// (run 7, the Fallback ladder's step, taken on JADE-beside-d09-2.png: the token a tenth toward rain stood along the near rim as a neon line, the brightest
// and most saturated thing in the frame. By night the rim is the token carried 35% toward the stone's own milk: the lightest stone still, not a lit sign)
const vec3 RIMC = ${jt(jade, pal, theme, 'rim') ?? v3(theme === 'dark' ? mixOf(hexOf(pal.jade), stoneOf(pal, theme).body, 0.35) : mixOf(hexOf(pal.jade), hexOf(pal.glass), 0.35))};
const vec3 THRU = ${jt(jade, pal, theme, 'thru') ?? v3(mixOf(hexOf(pal.jade), hexOf(pal.jadeDeep), 0.25))};
const vec3 DARK = ${jt(jade, pal, theme, 'dark') ?? glsl(theme === 'dark' ? pal.bed : pal.jadeDeep)};
// the plinth top's printed luma (0..1) where the overhang reads as unlit, and as lit by the lantern
const float PL_A = 0.14;
const float PL_B = 0.26;
const float DISC_H = ${f1(RECORD.h)};
const float MAT_R = ${f1(PLATTER.r)};
const float LABEL_R = ${f1(RECORD.label)};
const float MARK = -4000.0;
// how far a spray 20 mm behind the glass moves the wall toward bed (1.45:1 asked; set from a measured frame)
// (amendment 07 §4: 1.22:1 or less ruled, 1.16 laid; across the subject's width 1.10 ruled, about 1.08 laid)
// (run 7, the owner's words over that ceiling: at 1.16 the wall read as plain dark and "the bamboo screen just disappear[ed]" again. The near sprays
// stand as amendments 01 and 03 ruled them, quiet only where a shadow would cross the crate's, the player's or the lantern's outline and off the name block)
const float BAM_K = ${bamK(pal, 1.7).toFixed(3)};
const vec3 LAMPC = ${v3(mixOf(hexOf(pal.warm), hexOf(pal.glow), 0.85))}; // (run 7: 0.4 read as red; the lantern's own lit paper is glow)
const float WALL_PEAK = ${WALL_PEAK.toFixed(2)};
// §2 the small lamps' levels: valves, tea warmer, pilot lamp, far lamps (day constants: half, half, on, off)
const vec4 SMALL = ${theme === 'dark' ? 'vec4(1.0, 1.0, 1.0, 1.0)' : 'vec4(0.5, 0.5, 1.0, 0.0)'};
const vec4 FAR[${FAR_LAMPS.length}] = vec4[${FAR_LAMPS.length}](${FAR_LAMPS.map((l) => `vec4(${l[0].toFixed(1)}, ${l[1].toFixed(1)}, ${l[2].toFixed(1)}, ${l[3].toFixed(2)})`).join(', ')});
// how far the lantern's cone draws the top toward glow (set from L2: 2.4 to 2.8)
const float POOL_K = 4.2;
const float FLOOR_Y = ${f1(floorY)};
const float WALL_Z = ${f1(SCREEN.z)};
const vec2 WALL_CS = vec2(${Math.cos((SCREEN.yawDeg * Math.PI) / 180).toFixed(5)}, ${Math.sin((SCREEN.yawDeg * Math.PI) / 180).toFixed(5)});

float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
vec3 rayOf(vec2 fc) { return uRay0 + uRayX * fc.x + uRayY * fc.y; }
vec3 eye() { return uCam + vec3(0.0, FLOOR_Y, 0.0); }
// the world in the wall's own axes (the wall is z = WALL_Z there)
vec3 toWall(vec3 v) { return vec3(WALL_CS.x * v.x + WALL_CS.y * v.z, v.y, WALL_CS.x * v.z - WALL_CS.y * v.x); }
vec3 viewN(vec4 nd) { return vec3(nd.xy, sqrt(max(0.0, 1.0 - dot(nd.xy, nd.xy)))); }
vec3 worldN(vec4 nd) { vec3 n = viewN(nd); vec3 R = normalize(uRayX); vec3 U = normalize(uRayY); return n.x * R + n.y * U + n.z * cross(R, U); }
bool hot(float id) { float a = abs(id); return (a >= uHot.x && a <= uHot.y) || (a >= uHot.z && a <= uHot.w); }
// 0 the floor and the wall (ground), 1 an object, 2 a mark or a loose thing (steam, a decal's own id): flat, no line
int kindOf(vec4 nd, float fam) { return nd.w < -0.5 ? 2 : nd.w < 0.5 || (fam > 5.5 && fam < 6.5) ? 0 : 1; }
float famOf(vec4 cc) { return mod(floor(cc.a * 255.0 + 0.5), 8.0); }
`

/**
 * Run 8: the bamboo's own pass, one small program beside the print pass. Once a pixel, as the print pass read it until now: the wall's leaf shadow at the
 * pixel (r: after the name block's, the subject's, the figure's and the lantern's keep-outs; the pool mirrors it along the same ray), or, in the tea
 * view, the crown on the far water (g). passes.ts draws it into a float target the size of the frame before each print; the print pass reads its texel.
 */
/** r26: the twigs' pass: a quad for each twig, laid over the twig's own box on the frame (passes.ts `layTwigs`) */
export const TWIG_VERT = /* glsl */ `
attribute vec4 aRect;
attribute float aTwig;
varying float vTwig;
void main() { vTwig = aTwig; gl_Position = vec4(mix(aRect.xy, aRect.zw, position.xy), 0.0, 1.0); }`

/** r26 (speed): two programs of this: the culms over the whole frame, then (`twigs`) one twig a quad, the brighter winning (bamboo.ts TWIG_REACH says why) */
export const bamPassFrag = (pal: Palette, theme: InkTheme, floorY: number, twigs = false): string => /* glsl */ `${head(pal, theme, floorY)}
// amendment 03 §5 (changes amendment 01 §4's sprays): the bamboo's shadow on the frosted glass, grown as culm, branch, twig and leaf (bamboo.ts)
${BAMBOO_GLSL}
${twigs ? 'varying float vTwig;' : ''}
void main() {
  vec2 p = gl_FragCoord.xy;
  // the bamboo once a pixel (it is soft), kept off the name block
  // (run 7: read at one place of the shader only: the wall's shadow, its mirror image in the pool, or, in the tea view, the crown on the water. Each
  // call is the whole grown bamboo laid in line, and a third one took the print pass past what the compiler links)
  float bam = 0.0;
  float crown = 0.0;
  vec3 dr = rayOf(p);
  vec3 d0 = toWall(dr);
  vec2 bw = vec2(0.0);
  // 0 nothing to read, 1 the wall, 2 its mirror image in the pool, 3 the tea view's crown
  int bk = 0;
  float tWall = d0.z < -1e-5 ? (WALL_Z - toWall(eye()).z) / d0.z : 1e9;
  bool pool = dr.y < -1e-5 && tWall >= -uCam.y / dr.y;
  vec2 wq = vec2(0.0);
  if (uTea.z > 0.0 && pool) {
    // amendment 07 §2 (run 7): the tea view's crown on the water: the grown bamboo's top sprays without their culm, laid on the water from the frame's
    // right edge (300 mm either side of its node: the masses beside it stay out)
    vec2 q = (eye() + dr * (-uCam.y / dr.y)).xz - uTeaC.xy;
    wq = 1.2 * vec2(dot(q, vec2(-uTeaC.w, uTeaC.z)), dot(q, uTeaC.zw));
    if (abs(wq.x) < 330.0 && wq.y > -150.0 && wq.y < 700.0) { bk = 3; bw = vec2(${f1(CROWN_AT[0])} + wq.x, FLOOR_Y + ${f1(CROWN_AT[1])} + wq.y); }
  } else if (d0.z < -1e-5) {
    vec3 e = toWall(eye());
    // the pool mirrors the bamboo with the wall: the same ray from the lens's mirror image
    if (pool) { bk = 2; bw = (vec3(e.x, 2.0 * FLOOR_Y - e.y, e.z) + tWall * vec3(d0.x, -d0.y, d0.z)).xy; }
    else { bk = 1; bw = (e + tWall * d0).xy; }
  }
  if (bk > 0) {
    gCulm = bk == 3 ? 0.0 : 1.0;
    float bv = ${twigs ? 'twig(int(vTwig + 0.5), bw)' : 'culms(bw)'};
    gCulm = 1.0;
    if (bk == 3) crown = bv * (1.0 - smoothstep(250.0, 330.0, abs(wq.x)));
    else bam = bv;
    if (bk == 1) {
      if (uLk.z > 0.5) {
        vec2 o = max(max(uKeep.xy - p, p - uKeep.zw), vec2(0.0));
        bam *= smoothstep(48.0 * uU, 130.0 * uU, length(o));
      }
      // amendment 07 §4: across the subject's width the leaf shadows stand 1.10:1 or less on the wall
      // (run 7: only where a shadow would cross the crate's or the player's outline, their boxes grown 48u with a 60u ramp; the lantern keeps its own clearing below)
      if (uS.y > uS.x) bam *= mix(1.0, 0.3, smoothstep(uS.x - 60.0 * uU, uS.x, p.x) * (1.0 - smoothstep(uS.y, uS.y + 60.0 * uU, p.x)) * (1.0 - smoothstep(uS.z, uS.z + 60.0 * uU, p.y)));
      // amendment 07 §3, by day: within 1.2 H of the figure's face the wall's leaf shadows thin to nothing
      if (uFigHead.w > 0.0 && uDark < 0.5) bam *= smoothstep(0.8, 1.2, 1.08 * length(p - uFigHead.xy) / uFigHead.z);
      // none within half the lantern's height of the lantern
      if (uHalo.w > 0.0) bam *= smoothstep(2.0, 3.0, length((p - uHalo.xy + vec2(0.0, 0.6 * uHalo.w)) / uHalo.zw));
    }
  }
  gl_FragColor = vec4(bam, crown, 0.0, 1.0);
}
`

/** `jade`: the bake-off's candidate (jade.ts): its own variant of this program, chosen when the scene is made. */
export const lightPrintFrag = (pal: Palette, theme: InkTheme, floorY: number, jade: JadeSwitch = '0'): string => /* glsl */ `${head(pal, theme, floorY, jade)}
uniform sampler2D tBam; // run 8: the bamboo as its own pass laid it: r the wall's leaf shadow at this pixel, g the tea view's crown
uniform float uBamX; // amendment 09 §5: the bamboo's sway: its target is printed once and read this far aside, device px
// §4 the lantern's light at a place (before the face's turn and the shadow). x: its paper glows all round, far and even;
// y: its mouth throws a soft cone under it, the pool, which swings with it
vec2 lamp(vec3 P) {
  vec3 L = P - uL;
  float dist = length(L);
  // amendment 01 §2: a smaller, brighter pool: nothing of it left 0.22 T from its middle
  // (amendment 17 row 2: re-based on the night's level, so that at that level it gives what it gave at 1.0: the level in place of each 1.0, each reach over the level's root)
  float cone = smoothstep(0.72, 0.97, dot(L / dist, uAxis)) / (${LANTERN_NIGHT.toFixed(2)} + pow(dist / ${f1(REACH.half / Math.sqrt(LANTERN_NIGHT))}, 2.0));
  return uLk.x * vec2(1.0 / (${LANTERN_NIGHT.toFixed(2)} + pow(dist / ${f1(REACH.far / Math.sqrt(LANTERN_NIGHT))}, 2.0)), cone);
}

// the screen at a place of itself (x along it, world y): lit from behind, brightest low behind the table; the far lamps; the bamboo's shadow
// (amendment 09 §1: hk: the mirror image on the water reads the wall's light with its fall by height drawn out toward the lens (0.3: the water takes the
// wall's light to the frame's foot); the lamps and the bamboo stand at their true mirror points)
vec3 wallAt(vec2 w, float bam, float hk) {
  float h = hk * max(w.y - FLOOR_Y, 0.0);
  if (uDark < 0.5) {
    float g = 0.35 + 0.65 * exp(-pow((w.x - 60.0) / 2600.0, 2.0)) * exp(-pow(h / 1500.0, 2.0));
    return mix(BED, mix(mix(BED, GLASS, g), SHADE, 0.3 * bam), uLk.w);
  }
  float g = uLk.w * exp(-pow((w.x - 60.0) / 1700.0, 2.0)) * exp(-pow(h / 760.0, 2.0));
  vec3 c = mix(BED, GLASS, clamp(WALL_PEAK * g, 0.0, 1.0));
  // the far lamps, seen through the frosted glass: soft discs, each edge a ramp of half its radius
  // (run 7: a soft disc with no edge and a bloom round it in the glass: a lamp behind frosted glass, not a point)
  for (int i = 0; i < ${FAR_LAMPS.length}; i++) {
    float dl = length(w - vec2(FAR[i].x, FLOOR_Y + FAR[i].y)) / FAR[i].z;
    c = mix(c, mix(BED, LAMPC, FAR[i].w + 0.08 * (1.0 - smoothstep(0.0, 0.6, dl))), SMALL.w * uLk.w * max(0.55 * exp(-dl * dl / 4.5), 1.0 - smoothstep(0.2, 1.2, dl)));
  }
  // one hue: the wall's own, moved toward bed
  return mix(c, BED, BAM_K * bam);
}
// amendment 01 §3: how strongly the water mirrors along a view ray, by the ray's angle to it (by day halved)
// (run 4, amendment 03 §5b (6): the far water, under the wall, mirrors it at 0.55: MAIN's shallowest ray meets the water at 20 degrees, so the
// 0.42 ruled for 10 degrees was never in frame and the wall's foot ended in a hard dark edge: a floor. From 21 to 26 degrees it falls to the 0.30 ruled)
// (amendment 09 §1, by night: tone W. The water is as light as what it mirrors: 0.8 of the wall along the far waterline, falling toward the lens)
float poolK(vec3 d) { float sp = -normalize(d).y; return ${theme === 'dark' ? `mix(${W_K[0].toFixed(2)}, ${W_K[1].toFixed(2)}, smoothstep(0.4, 0.8, sp))` : 'mix(0.92, 0.3, smoothstep(0.33, 0.62, sp))'}; } // (owner direction 17, by day: nearly all mirror along the far waterline, so no line stands there, falling toward the lens)

// -- the water: owner direction 17: the print pass prints it still and whole (the wall along the mirrored ray, tone W); its surface, the lights' paths, the
// leaves afloat and the rings are the water pass's (waterPassFrag, below): the swell's gaps, the dashes and the marks of amendments 03 and 09 are deleted
// the ground a ray meets: the pool (still water: it mirrors the screen along the reflected ray, mixed toward bed), or the screen behind it
vec3 ground(vec3 d, float bam) {
  vec3 e = eye();
  vec3 ew = toWall(e);
  vec3 dw = toWall(d);
  float tF = d.y < -1e-5 ? -uCam.y / d.y : 1e9;
  float tW = dw.z < -1e-5 ? (WALL_Z - ew.z) / dw.z : 1e9;
  // (run 8: the wall is read at one place, for the ray that meets it or for its mirror image: the compiler lays a function in line at every place it is written)
  bool wall = tF >= tW;
  bool mir = !wall && dw.z < -1e-5;
  vec2 wq = (ew + tW * dw).xy;
  // the reflected ray: the same ray from the lens's mirror image under the water
  if (mir) wq = (vec3(ew.x, 2.0 * FLOOR_Y - ew.y, ew.z) + ((WALL_Z - ew.z) / dw.z) * vec3(dw.x, -dw.y, dw.z)).xy;
  vec3 wl = wallAt(wq, bam, mir ? ${theme === 'dark' ? W_K[2].toFixed(2) : '1.0'} : 1.0);
  if (wall) return wl;
  vec3 P = e + tF * d;
  vec3 c = BED;
  // (R41: R40's join at the wall's foot is retired: it lifted the mirror to the wall's own tone and let it fall again over 180 mm, a second level edge
  // 20 rows under the true one. The meeting of screen and water is R39's one step again)
  if (mir) c = mix(BED, wl, ${theme === 'dark' ? 'poolK(d)' : `poolK(d) * exp(-max(wq.y - FLOOR_Y, 0.0) / ${f1(POOL.fade)})`});
  if (uDark > 0.5) {
    vec3 F = uFig.xyz - P;
    c = mix(c, RAIN, 0.22 * uFig.w * max(F.y, 0.0) / length(F) / (1.0 + dot(F, F) / 160000.0));
  }
  return c;
}

// an object's fill under the light: its token toward bed in the dark, toward glow under the lantern, toward glass by the disc
// amendment 07 §1 (it replaces three builds that painted the surface of an opaque solid): the stone is two layers a pixel,
// mix(under, body, milk). Under the disc: the mat (through grooved stone at milk 0.75, through clear stone at 0.45: the ring
// round the label and the four gaps, deeper and greener), and past the mat's edge the plinth's own lit top (the outer 7% hangs
// over it), found where the lens's ray, bent as it enters the stone, leaves its underside: so the mat's edge moves against
// the rim with the lens and the overhang follows the lantern. The rim's side is the lightest stone. No line parts top and rim.
// Amendment 03 §4, jade stone (the disc and the gourd, after the owner's photograph): a milky body whose colour hardly
// changes across a face, no mirror highlight; where it is thick it is darker and deeper, where it is thin (an edge, a
// silhouette) light comes through it, paler than the body; one broad sheen with no edge; a shadow cast on it is its own
// darker jade, never ink; and a faint light of its own, so it never falls to the dark. Nv: the normal as the lens sees it;
// mmU: mm a u where it stands.
// the stone's own cloud (run 2: flat mint read as plastic): a slow drift of tone through the body, two warped sines about
// 140 and 80 mm long: -1 its deeper veins .. 1 its milk. Never a pattern: nothing in it repeats inside a disc's width.
// (run 3: on the flying disc it read as camouflage: twice as long (290 and 170 mm), hardly warped, and half as deep in tone: a drift, not patches)
float cloud(vec3 p) { return 0.6 * sin(p.x / 46.0 + 0.9 * sin(p.z / 62.0 + p.y / 34.0)) + 0.4 * sin(p.z / 27.0 - 0.7 * sin(p.x / 38.0) + p.y / 22.0 + 2.0); }
// where the lens's ray, bent as it enters the disc's top (index 1.6), leaves its underside: the plinth's top at that place
vec3 underDisc(vec3 P) {
  vec3 V = normalize(P - eye());
  float sn = length(V.xz) / 1.6;
  vec2 qu = P.xz - uDisc.xz + normalize(V.xz + vec2(1e-4)) * (DISC_H * sn / sqrt(1.0 - sn * sn));
  return vec3(uDisc.x + qu.x, uDisc.y - DISC_H - ${f1(PLATTER.h)}, uDisc.z + qu.y);
}
// (run 8) pl: the plinth's lit top at underDisc(P), as the plinth itself takes the light (lit, with topShade, facing up, as frosted glass, unshadowed): sampleIn reads
// it at the one place the light is written and hands it in (the stone called the light itself until then: a second copy of the largest function)
${JADE_CANDIDATES[jade].head ?? ''}
${JADE_CANDIDATES[jade].stone ?? STONE_0}
// Amendment 03 §4, a named material for every object (kit.ts MATTER): four terms a material. Wrap: its shade side's floor.
// Shadow: a shadow cast on it is its own darker tone (frosted glass lets half of it through). Edge: what its thin parts
// and its silhouette do (glass pales where the lens grazes it; celadon's rim is lighter). Sheen: one shape, or none.
const float WRAP[8] = float[8](0.3, 0.4, 0.25, 0.15, 0.2, 0.15, 0.5, 0.2);
// run 4 (amendment 02 §4), set by sampleAt for the sample in hand: 1 on a sleeve's cover whose paper is set down to row; how far across it (0..1); mm a u there
float gCover = 0.0;
float gTv = 0.0;
float gMmU = 1.0;
vec3 lit(vec3 tok, vec3 P, vec3 N, float sh, float fam, float matter) {
  int mt = int(matter + 0.5);
  // (run 22, owner direction 18, answer 1C: "the gourd if the lantern is shining right on top, shouldnt have a drop shadow like that": the jade patch to one side of it is out and
  // the gourd is in no shadow map (gourd.ts). What it throws is its lower bulb's shade from a lantern over it: soft, round its foot, the top's own shadow tone, its middle 0.17 of
  // the lantern's bearing out (66 mm up under a lantern 455 mm up). By day the key is the wall's light: the lantern's own place is laid in)
  if (N.y > 0.5 && P.y < uSpecB.y - 80.0 && P.y > uSpecB.y - 200.0) sh = max(sh, 0.85 * (1.0 - smoothstep(48.0, 80.0, length(P.xz - uSpecB.xz - 0.17 * (uSpecB.xz - ${theme === 'dark' ? 'uL.xz' : `vec2(${f1(LANTERN.x)}, ${f1(LANTERN.z)})`})))));
  if (mt == 1 || mt == 6) sh *= 0.6;
  if (fam > 6.5) return mix(DARK, BTONE, 0.8); // (jade in the pool's mirror image: its body, flat)
  if (fam > 4.5) return tok; // a lit face (the stylus head, the lit band, the shards): its token flat
  // amendment 02 §4 (run 4): the sleds are blackened steel in two tones and take no light: the face toward the lens topShade
  // (1.26:1 over bed), every other face ink; they part from the water by tone, by their line and by the wall's rim
  if (mt == 3 && distance(tok, SHADE) < 0.02) { float f = step(0.6, dot(N, normalize(eye() - P))); return mix(INK, SHADE, f); }
  vec3 c;
  if (uDark > 0.5) {
    float ndl = clamp((dot(N, normalize(uL - P)) + 0.15) / 1.15, 0.0, 1.0);
    // amendment 01 §8: the awning's outer faces (its cloth turned away from the lantern) take none of the lantern's light
    if (abs(fam - 4.0) < 0.5 && dot(N, uL - P) < 0.0) ndl = 0.0;
    vec2 k = lamp(P) * ndl * (1.0 - sh);
    // unlit (a cast shadow, a face turned away, far from the lantern): well toward bed, so the light and its shadows read
    c = mix(mix(BED, tok, WRAP[mt]), tok, clamp(0.1 * uLk.w + 1.9 * k.x + k.y, 0.0, 1.0));
    // amendment 01 §2: warm light, never brown paint: toward glow under the cone, and a pale token is never darkened by it
    float pale = 1.0 - smoothstep(0.2, 0.45, dot(c, vec3(0.2126, 0.7152, 0.0722)));
    // (run 4, amendment 02 §3: the lit top is top carried 60% toward glow at its peak, pale and warm with the surface still in it; at 80% it was a rust field)
    // (its saturation at the peak is to be 0.6 of warm's or less, which glow alone does not give: the light is glow drawn 45% toward sheet, the palette's pale warm)
    c = mix(c, mix(GLOW, SHEET, 0.45), pale * 0.6 * (1.0 - exp(-(POOL_K * k.y + 0.03 * k.x) / 0.8))); // (run 3: a soft shoulder, not a cap: capped, the pool's whole middle was one flat field seen from above)
    // amendment 02 §4 (run 4): the front cover is the record's identity. A fill from the lens side and above, glass in hue,
    // no shadow and no highlight, on sleeve fronts and their strips only: its own print (the paper set back from row) at
    // 0.55, its lettering kept at ink; and its edge toward the lantern takes a warm ramp 6u wide
    if (gCover > 0.9) {
      float s = clamp(dot(tok - TOP, SHEET - TOP) / dot(ROW - TOP, SHEET - TOP), 0.0, 1.0);
      c = mix(INK, mix(BED, tok + s * (SHEET - ROW), 0.56), clamp(4.0 * s + 2.0 * dot(tok, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0)) * mix(vec3(1.0), GLASS / GLASS.g, 0.05);
      c = mix(c, WARM, 0.5 * uLk.x * smoothstep(1.0 - 6.0 * gMmU / 315.0, 1.0, gTv));
    }
    // the post's lantern side takes a 2u warm edge, strongest at the lantern's height
    if (mt == 3 && N.z > 0.5) c = mix(c, WARM, 0.75 * uLk.x * step(6.0 - 2.0 * gMmU, (P.x - uL.x) * sign(eye().x - uL.x)) * step(abs(P.x - uL.x), 7.0) / (1.0 + pow((P.y - uL.y) / 260.0, 2.0)));
    // one small highlight on the kettle's shoulder and on the gourd's upper bulb: it moves with the lantern
    vec3 H = normalize(normalize(uL - P) + normalize(eye() - P));
    float round2 = min(step(length(P - uSpecA.xyz), uSpecA.w) + step(length(P - uSpecB.xyz), uSpecB.w), 1.0);
    // (amendment 03 §4: cast iron takes no point: one broad dull patch on its shoulder, and a pebble 2 to 3 mm on its lit side only;
    // glazed celadon takes the scene's one hard highlight; satin lacquer one soft band where its upper curve turns to the lantern)
    if (mt == 5) {
      c = mix(c, GLASS, 0.3 * uLk.x * (1.0 - sh) * pow(max(dot(N, H), 0.0), 7.0));
      c *= 1.0 + 0.07 * ndl * (1.0 - sh) * (hash(dot(floor(P / 2.5), vec3(1.0, 57.0, 113.0))) - 0.5);
    } else if (mt == 6) c = mix(c, RAIN, uLk.x * (1.0 - sh) * step(0.992, dot(N, H)) * step(N.y, 0.9));
    else if (mt == 2) c = mix(c, GLASS, 0.22 * uLk.x * (1.0 - sh) * pow(max(dot(N, H), 0.0), 24.0));
    else c = mix(c, GLOW, round2 * 0.85 * uLk.x * (1.0 - sh) * pow(max(dot(N, H), 0.0), 140.0));
    // and on the deck arm's tube: where the lantern mirrors along it
    vec3 ab = uArmB - uArmA;
    float ta = clamp(dot(P - uArmA, ab) / dot(ab, ab), 0.0, 1.0);
    if (N.y > 0.7 && length(P - uArmA - ab * ta) < 9.0) {
      vec3 E = eye();
      vec2 M = (E.xz * (uL.y - P.y) + uL.xz * (E.y - P.y)) / (uL.y + E.y - 2.0 * P.y);
      float tm = clamp(dot(vec3(M.x, P.y, M.y) - uArmA, ab) / dot(ab, ab), 0.08, 0.92);
      c = mix(c, GLOW, 0.8 * uLk.x * exp(-pow((ta - tm) * length(ab) / 12.0, 2.0)));
    }
    vec3 F = uFig.xyz - P;
    float fd = length(F);
    c = mix(c, RAIN, 0.3 * uFig.w * clamp((dot(N, F / fd) + 0.3) / 1.3, 0.0, 1.0) / (1.0 + fd * fd / 160000.0));
  } else {
    float ndl = clamp((dot(N, normalize(uL - P)) + 0.15) / 1.15, 0.0, 1.0);
    c = mix(mix(tok, SHADE, 0.45), tok, clamp(0.45 + 0.75 * ndl * (1.0 - sh), 0.0, 1.0));
  }
  // frosted glass: light is held in it: it pales toward glass where the lens grazes a face
  if (mt == 1) {
    float graze = 1.0 - abs(dot(N, normalize(eye() - P)));
    c = mix(c, GLASS, (uDark > 0.5 ? 0.34 : 0.2) * graze * graze * (N.y > 0.9 ? 0.35 : 1.0));
    // (run 4) a block of it standing on the top (the plinth, the crate) is 15% darker toward its base
    if (N.y < 0.5 && P.y > TOP_Y) c = mix(c, uDark > 0.5 ? BED : SHADE, 0.15 * (1.0 - clamp((P.y - TOP_Y) / 60.0, 0.0, 1.0)));
  }
  // satin lacquer (run 4: it was hardly told from the top): darker than the frosted top over it, and one level band of
  // sheen 30 mm wide along its upper curve at 1.15:1 or more; nothing else on it
  if (mt == 2 && N.y < 0.5) {
    c = mix(c, INK, uDark > 0.5 ? 0.35 : 0.12);
    c = mix(c, GLASS, (uDark > 0.5 ? 0.3 : 0.5) * smoothstep(BODY_TOP - 42.0, BODY_TOP - 36.0, P.y) * (1.0 - smoothstep(BODY_TOP - 12.0, BODY_TOP - 6.0, P.y)));
  }
  // celadon: the glaze runs thin over its rim, lighter there
  if (mt == 6) c = mix(c, RAIN, (uDark > 0.5 ? 0.3 : 0.0) * smoothstep(0.55, 0.95, 1.0 - abs(dot(N, normalize(eye() - P)))));
  // amendment 01 §2: the small warm lamps, steady, no shadow. The valves: the shadow gap and the top's underside over them, within 160 mm
  vec3 vb = uValB - uValA;
  float dv = length(P - uValA - vb * clamp(dot(P - uValA, vb) / dot(vb, vb), 0.0, 1.0));
  if (P.y > uValA.y + 30.0 && N.y < 0.5) c = mix(c, mix(WARM, GLOW, 0.5), 0.5 * SMALL.x * (1.0 - smoothstep(40.0, 160.0, dv)));
  // the tea warmer: the tray's edge and the kettle's belly within 110 mm
  vec3 Wm = uWarmer - P;
  float dw = length(Wm);
  c = mix(c, mix(WARM, GLOW, 0.5), 0.32 * SMALL.y * clamp((dot(N, Wm / dw) + 0.5) / 1.5, 0.0, 1.0) * (1.0 - smoothstep(20.0, 110.0, dw)));
  // the pilot lamp: the plinth within 30 mm
  c = mix(c, GLOW, 0.5 * SMALL.z * step(0.5, N.y) * (1.0 - smoothstep(4.0, 30.0, length(uPilot - P))));
  // the disc's own small light on what lies round it (no shadow)
  if (uDisc.w > 0.0 && N.y > 0.5) {
    float r = length(P.xz - uDisc.xz);
    // (amendment 03 §4: a faint inner light: its glow on the plinth is jade, 30 mm wide at most)
    ${JADE_CANDIDATES[jade].glow ?? 'c = mix(c, JADE, 0.3 * pow(1.0 - smoothstep(uDisc.w, uDisc.w + 30.0, r), 2.0) * step(abs(P.y - uDisc.y + 20.0), 30.0) * step(uDisc.w, r));'}
  }
  return c;
}


// run 8: the ground is read at one place a sample. It was written at six, and each was laid in line four times a pixel: most of the program, and what
// took it to the edge of what the compiler links. sampleIn returns what stands over the ground at the sample and says how the ground is to be read under
// it: gNeed (it is), gRay (along which ray), gK (how far what is returned covers it; 0: the ground alone), gMir (a mirrored thing: by night its strength
// is held to 1.25:1 on the water it lies on, which needs the water's own tone)
bool gNeed = false;
bool gMir = false;
bool gWet = false; // a mark's mirror image (it goes with the water at a plate's edge, as a mirrored thing does)
vec3 gRay = vec3(0.0);
float gK = 0.0;
const float ROOF_INK = ${5 + 8 * ROOF_INK_WEIGHT}.0;
const float ROOF_TIP = ${5 + 8 * ROOF_TIP_WEIGHT}.0;
float roofTaps = 0.0;
int tipRows = 0;
vec3 brighterTips = vec3(0.0), darkerTips = vec3(0.0);
vec4 roofSample;
vec3 roofBytes(vec3 rgb) { return floor(clamp(rgb, 0.0, 1.0) * 255.0 + 0.5) / 255.0; }
float roofLuminance(vec3 s) {
  vec3 linear = mix(s / 12.92, pow((s + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), s));
  return dot(linear, vec3(0.2126, 0.7152, 0.0722)) + 0.05;
}
vec3 sampleIn(vec2 uv, out float isLine) {
  vec4 nd = textureLod(tND, uv, 0.0);
  vec4 cc = textureLod(tCol, uv, 0.0);
  float fam = famOf(cc);
  int kind = kindOf(nd, fam);
  isLine = 0.0;
  vec3 d = rayOf(uv * uRes);
  if (kind == 0) {
    // the one line where an object's silhouette stands on the ground; a mirrored object's line is in the water with it
    bool jade = false;
    bool st = false; // amendment 07 §1: the stone's outer contour is the darker jade, never the line's token
    float real = 0.0;
    float deep = 0.0;
    for (int i = 0; i < 8; i++) {
      float ang = float(i) * 0.7853982;
      vec2 at = uv + vec2(cos(ang), sin(ang)) * (0.75 * uU / uRes);
      vec4 s = textureLod(tND, at, 0.0);
      vec4 sc = textureLod(tCol, at, 0.0);
      float sf = famOf(sc);
      if (kindOf(s, sf) == 1) { isLine = 1.0; jade = jade || hot(s.w); st = st || sf > 6.5; if (s.z > 0.0) real = 1.0; else deep = -s.z; }
    }
    // (owner direction 17: on the water that line is the water pass's: what it reads for the mirror holds no line)
    if (isLine > 0.5 && real > 0.5 && !(d.y < -1e-5 && -uCam.y / d.y < (WALL_Z - toWall(eye()).z) / min(toWall(d).z, -1e-5))) {
      if (jade) return JADE;
      ${JADE_CANDIDATES[jade].line === false ? 'if (!st) return LINE;' : 'if (st) return mix(BED, DEEP, 0.5); return LINE;'}
    }
    // (amendment 07 §4: the mirror is tone only: no line of any token is drawn in a reflection)
    isLine = 0.0;
    gNeed = true;
    gRay = d;
    return BED;
  }
  // a mark: its colour flat; the figure's mirror image in the pool is mixed toward the water as any reflection
  if (kind == 2) {
    if (nd.z < 0.0) { gNeed = true; gWet = true; gRay = d; gK = poolK(d) * exp(-max(FLOOR_Y - (eye() + d * (-nd.z * 1000.0 / uFocal)).y, 0.0) / ${f1(POOL.fade)}); }
    return cc.rgb;
  }
  vec3 N0 = viewN(nd);
  bool jade = hot(nd.w);
  // amendment 07 §1: no line parts the stone's top from its rim (a crease inside one stone part is not drawn), and a line
  // between stone and another thing is the darker jade when the stone is the nearer of the two (its own contour)
  bool own7 = fam > 6.5;
  bool st = own7;
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.7853982;
    vec2 at = uv + vec2(cos(ang), sin(ang)) * (0.75 * uU / uRes);
    vec4 s = textureLod(tND, at, 0.0);
    float sf = famOf(textureLod(tCol, at, 0.0));
    int sk = kindOf(s, sf);
    if (sk == 2) continue;
    bool edge = sk == 0;
    if (!edge) {
      bool same = abs(nd.w - s.w) < 0.5;
      bool crease = dot(N0, viewN(s)) < 0.866 && !(same && own7 && sf > 6.5);
      edge = !same ? abs(nd.z - s.z) > 0.006 || crease : abs(nd.z - s.z) > 0.04 || crease;
      if (edge && hot(s.w)) jade = true;
      if (edge && s.z < nd.z) st = sf > 6.5;
    }
    if (edge) isLine = 1.0;
  }
  // run 8: a mirrored fragment and a real one are lit at one place (the light is the largest function after the ground, and it was written twice)
  bool mirrored = nd.z < 0.0;
  bool isStone = false;
  vec3 P = vec3(0.0);
  vec3 N = vec3(0.0, 1.0, 0.0);
  vec3 tok = cc.rgb;
  vec4 fl = textureLod(tFlag, uv, 0.0);
  float matter = floor(fl.b * 255.0 / 32.0 + 0.02);
  float sh = 0.0;
  float km = 0.0;
  if (mirrored) {
    // amendment 01 §3: a mirrored fragment (the scene drawn a second time under the water): lit at its true point with the
    // same lights (no cast shadow is looked up for it), its line included, then mixed toward the water by 1 - k x fade
    vec3 Pm = eye() + d * (-nd.z * 1000.0 / uFocal);
    vec3 Nm = worldN(nd);
    // (its line at three fifths: a reflection is tone before it is drawing)
    // (amendment 09 §1, by night: the table's whole mirror: every mirrored fragment prints at 0.70 of its own lit tone carried 25% toward W; the fade with
    // depth and the 1.25:1 hold are deleted: the image runs to its own end or to the frame's foot. By day as it was: 08 §2 stands)
    ${theme === 'dark' ? 'km = 0.75;' : `km = max(poolK(d) * exp(-max(FLOOR_Y - Pm.y, 0.0) / ${f1(POOL.fade)}), 0.25 * (1.0 - smoothstep(100.0, 150.0, FLOOR_Y - Pm.y)));`}
    gCover = 0.0;
    P = vec3(Pm.x, 2.0 * FLOOR_Y - Pm.y, Pm.z);
    N = vec3(Nm.x, -Nm.y, Nm.z);
  } else {
  // (a real fragment, to the brace before the light; amendment 03 §4, edge: frosted glass and blackened steel show their edges in glass, not in the line's token)
  P = eye() + d * (nd.z * 1000.0 / uFocal);
  N = worldN(nd);
  ${JADE_CANDIDATES[jade].line === false ? 'if (st && !jade) isLine = 0.0;' : ''}
  if (isLine > 0.5) {
    float me = floor(fl.b * 255.0 / 32.0 + 0.02);
    // (run 4, honed slate: the tray's edge toward the lantern is its one chamfer line, paler than every other line of it)
    if (me > 6.5 && P.x < TRAY_X0 + 4.0 && P.y > TOP_Y + 5.0 && !jade) return mix(GLASS, RAIN, uDark > 0.5 ? 0.4 : 0.0);
    // (the disc's contour is the darker jade; the gourd's is darker still: a line paler than its shade side was the pale rim again)
    if (st && !jade) return uDisc.w > 0.0 && abs(P.y - uDisc.y) < 20.0 && length(P.xz - uDisc.xz) < uDisc.w + 8.0 ? DEEP : mix(BED, DEEP, 0.5);
    return jade ? JADE : (me > 0.5 && me < 1.5) || (me > 2.5 && me < 3.5) ? mix(LINE, GLASS, uDark > 0.5 ? 0.85 : 0.0) : LINE;
  }
  // amendment 01 §3: the waterline: where a thing stands in the pool (a sled's lower bar, a post's or a pole's foot) its lowest 1u is the line's token
  // (amendment 03 §5b (4): 1.5u, in glass; run 4, the Fallback: 2.5u)
  if (P.y - FLOOR_Y < 2.5 * uU * length(uRayX) * (nd.z * 1000.0 / uFocal) && N.y < 0.5) { isLine = 1.0; return GLASS; }
  sh = textureLod(tLit, uv, 0.0).a;
  gMmU = uU * length(uRayX) * (nd.z * 1000.0 / uFocal);
  gCover = fam < 4.5 ? fl.g : 0.0;
  gTv = fl.a;
  // amendment 03 §4: jade stone (the disc, the gourd)
  // (run 8: laid after the light, below: the disc shows the plinth's lit top through its overhang)
  isStone = fam > 6.5;
  // (amendment 09 §4, r27 run 5: the lantern's paper is no longer lit here: it is a mark, shaded in its own fragment (shaders.ts SHADE_BODY): the core, the
  // limb, the gore bands and the glow line under the cap are out of this program. What is left is the tassel's block)
  if (!isStone && fam > 4.5 && distance(tok, WARM) < 0.02 && uHalo.w > 0.0) {
    float lvl = uDark > 0.5 ? uLk.x : 0.0;
    vec3 deep = uDark > 0.5 ? mix(BED, WARM, 0.5) : mix(INK, WARM, 0.62);
    // the tassel's block: its top fifth lit, the rest falling to the darker red
    if (lvl > 0.0) { float t = (uL.y - 118.0 - P.y) / 44.0; return mix(t < 0.2 ? mix(WARM, GLOW, 0.7 * lvl) : mix(WARM, deep, 0.6 * smoothstep(0.2, 1.0, t)), deep, 0.5 * (1.0 - lvl)); }
  }
  }
  // A nearer mark, contour or reflection has already taken its ordinary
  // return. For a visible tip, shade the very same sheet sample without
  // its yarn. The other three depth winners keep their actual colours.
  float code = floor(cc.a * 255.0 + 0.5);
  bool roofTip = code == ROOF_TIP;
  bool roofInk = roofTip || code == ROOF_INK;
  if (roofInk) { tok = SHADE; fam = 4.0; }
  vec3 c = lit(isStone ? SHADE : tok, isStone ? underDisc(P) : P, isStone ? vec3(0.0, 1.0, 0.0) : N, isStone ? 0.0 : sh, isStone ? 3.0 : fam, isStone ? 1.0 : matter);
  if (isStone) return stone(tok, P, N, N0, sh, gMmU, c);
  // (the mirror is tone only: its line is not drawn; the water under it is read by sampleAt)
  if (mirrored) { isLine = 0.0; gNeed = true; gMir = true; gRay = d; gK = km; return ${theme === 'dark' ? '0.7 * c' : 'c'}; }
  // amendment 03 §4 (run 4), the frosted top: each object's foot is mirrored 20 to 30 mm into it at 0.15, ramping out: up the
  // frame from a point of the top to the first thing that stands on it within 18u; what is found there is laid in at its token
  if (matter > 0.5 && matter < 1.5 && N.y > 0.9 && abs(P.y - TOP_Y) < 2.0) {
    for (int i = 1; i <= 6; i++) {
      vec2 at = uv + vec2(0.0, float(i) * 3.0 * uU / uRes.y);
      vec4 s = textureLod(tND, at, 0.0);
      if (s.z <= 0.0 || s.w < 0.5 || abs(s.w - nd.w) < 0.5) continue;
      vec3 Ps = eye() + rayOf(at * uRes) * (s.z * 1000.0 / uFocal);
      if (Ps.y < TOP_Y + 1.0 || Ps.y > TOP_Y + 80.0 || distance(Ps.xz, P.xz) > 70.0) break;
      vec4 c2 = textureLod(tCol, at, 0.0);
      c = mix(c, famOf(c2) > 6.5 ? mix(DEEP, JADE, 0.6) : uDark > 0.5 ? mix(BED, c2.rgb, 0.6) : c2.rgb, 0.15 * (1.0 - float(i - 1) / 6.0));
      break;
    }
  }
  // amendment 01 §2: a rim from the wall: an edge that stands against what is farther up the frame takes glass, 3u wide
  if (uDark > 0.5 && fam < 4.5) {
    vec2 up = uv + vec2(0.0, 3.0 * uU / uRes.y);
    vec4 s = textureLod(tND, up, 0.0);
    int sk = kindOf(s, famOf(textureLod(tCol, up, 0.0)));
    if (sk == 0 || (sk == 1 && (s.z < 0.0 || s.z > nd.z + 0.03))) c = mix(c, GLASS, 0.55 * uLk.w);
  }
  if (roofInk) {
    vec3 delta = cc.rgb - c;
    roofSample = vec4(delta, floor(fl.a * 255.0 + 0.5));
    roofTaps += 1.0;
    if (!roofTip) return cc.rgb;
    tipRows |= 1 << int(roofSample.a);
    // The same swatch can lighten plain cloth and darken its glass rim.
    // Keep their available ink ranges separate. An opposing tap retains
    // its swatch, and no tap can be pushed beyond its first gamut limit.
    float used = 0.0;
    for (int k = 0; k < 3; ++k) {
      if (delta[k] > 0.0) used = max(used, delta[k] / (1.0 - c[k]));
      if (delta[k] < 0.0) used = max(used, -delta[k] / c[k]);
    }
    if (used > 0.0) {
      vec3 room = delta * max(1.0 / used - 1.0, 0.0);
      if (roofLuminance(cc.rgb) > roofLuminance(c)) brighterTips += room;
      else darkerTips += room;
    }
    return cc.rgb;
  }
  return c;
}
vec3 sampleAt(vec2 uv, float bam, out float isLine) {
  gNeed = false;
  gMir = false;
  gWet = false;
  gK = 0.0;
  vec3 c = sampleIn(uv, isLine);
  if (!gNeed) return c;
  vec3 g = ground(gRay, bam);
  // run 8, the plates: the ground, and what the water mirrors, return to bed toward the frame's foot and sides, so that a still picture cut from the
  // frame ends in the page's own ground wherever its edge meets the page (rubric H2 tripped in rounds 8, 11 and 13 on such an edge)
  if (uEdge.y + uEdge.w > 0.0) {
    vec2 q = uv * uRes;
    float ek = (uEdge.y > 0.0 ? smoothstep(uEdge.x, uEdge.x + uEdge.y, q.y) : 1.0) * (uEdge.w > 0.0 ? smoothstep(uEdge.z, uEdge.z + uEdge.w, min(q.x, uRes.x - q.x)) : 1.0);
    g = mix(BED, g, ek);
    if (gMir || gWet) gK *= ek;
  }
  return mix(g, c, gK);
}

// The final canvas can choose either adjacent code for an unresolved
// fraction. Integer output colours have just one possible value.
vec2 roofLuminanceRange(vec3 rgb) {
  vec3 codes = clamp(rgb, 0.0, 1.0) * 255.0;
  return vec2(roofLuminance(floor(codes + 0.0001) / 255.0),
              roofLuminance(ceil(codes - 0.0001) / 255.0));
}
float leastRoofRatio(vec2 a, vec2 b) { return max(1.0, max(a.x / b.y, b.x / a.y)); }
float greatestRoofRatio(float value, vec2 range) { return max(value / range.x, range.y / value); }
vec3 resolveRoofTip(vec3 ink, vec3 bareRow, vec3 bareRoof, float rowTaps, float transmission) {
  vec2 backgroundRange = roofLuminanceRange(bareRow);
  float original = leastRoofRatio(roofLuminanceRange(ink), backgroundRange);
  float printed = roofLuminance(roofBytes(ink)), background = roofLuminance(roofBytes(bareRow));
  if (original >= 1.25 || printed == background) return ink;
  vec3 room = transmission * (printed > background ? brighterTips : darkerTips);
  if (all(equal(room, vec3(0.0)))) return ink;
  vec2 roofRange = roofLuminanceRange(bareRoof);
  // Retain the coverage ordering and leave headroom for 8-bit rounding.
  float target = 1.26 + 0.04 * (rowTaps - 1.0);
  float lo = 0.0, hi = 1.0;
  for (int i = 0; i < 10; ++i) {
    float share = 0.5 * (lo + hi);
    float value = roofLuminance(roofBytes(ink + share * room));
    if (leastRoofRatio(vec2(value), backgroundRange) < target && greatestRoofRatio(value, roofRange) < 1.48) lo = share;
    else hi = share;
  }
  vec3 corrected = roofBytes(ink + hi * room);
  if (greatestRoofRatio(roofLuminance(corrected), roofRange) > 1.49) corrected = roofBytes(ink + lo * room);
  float value = roofLuminance(corrected);
  return leastRoofRatio(vec2(value), backgroundRange) > original && greatestRoofRatio(value, roofRange) <= 1.49 ? corrected : ink;
}

void main() {
  vec2 p = gl_FragCoord.xy;
  // run 8: the bamboo is laid once a pixel by its own pass (bamPassFrag, above) into a target the size of the frame, and read here: the grown bamboo was a
  // fifth of this program, and a third reading of it took the print pass past what the compiler links
  vec4 bm = textureLod(tBam, (p + vec2(uBamX, 0.0)) / uRes, 0.0);
  float bam = bm.r;
  vec3 sum = vec3(0.0);
  vec4 roofSamples[SS * SS];
  float line = 0.0;
  for (int i = 0; i < SS * SS; i++) {
    float l;
    roofSample = vec4(0.0);
    sum += sampleAt((p - 0.5 + (vec2(float(i % SS), float(i / SS)) + 0.5) / float(SS)) / uRes, bam, l);
    roofSamples[i] = roofSample;
    line += l;
  }
  vec3 c = sum / float(SS * SS);
  float transmission = 1.0 / float(SS * SS), rowTaps = 0.0;
  vec3 rowDelta = vec3(0.0), allRoofDelta = vec3(0.0);
  bool partialTip = tipRows != 0 && roofTaps < float(SS * SS);
  if (partialTip) {
    // Interior and tip samples of the same row disappear together when
    // that yarn is removed. Other rows matter only to the upper bound.
    for (int i = 0; i < SS * SS; ++i) {
      vec4 tap = roofSamples[i];
      if ((tipRows & (1 << int(tap.a))) != 0) { rowDelta += tap.rgb; rowTaps += 1.0; }
      allRoofDelta += tap.rgb;
    }
    rowDelta /= float(SS * SS);
    allRoofDelta /= float(SS * SS);
  }
  // the lantern's halo: soft, 1.2 of its height at most
  if (uDark > 0.5 && uHalo.w > 0.0) {
    float r = length((p - uHalo.xy) / (2.4 * uHalo.w));
    // amendment 01 §8: where the awning's cloth (the dry family) is nearer the lens than the lantern, no halo shows on it
    vec4 hN = textureLod(tND, p / uRes, 0.0);
    vec4 hC = textureLod(tCol, p / uRes, 0.0);
    float open = (abs(famOf(hC) - 4.0) < 0.5 && hN.z > 0.0 && hN.z < uHaloD) || (hN.z > 0.0 && hN.z < uRig) ? 0.0 : 1.0;
    float halo = open * 0.34 * uLk.x * uLk.x * pow(1.0 - smoothstep(0.3, 1.0, r), 2.0) * (1.0 - line / float(SS * SS));
    // The bare sheet blocks the halo here. Include the difference when
    // measuring the background, while applying gain to the yarn alone.
    float centerCode = floor(hC.a * 255.0 + 0.5);
    bool closes = (centerCode == ROOF_TIP || centerCode == ROOF_INK) && hN.z > 0.0 && hN.z < uHaloD;
    bool closesRow = false;
    if (partialTip && closes) {
      int row = int(textureLod(tFlag, p / uRes, 0.0).a * 255.0 + 0.5);
      closesRow = (tipRows & (1 << row)) != 0;
    }
    rowDelta = closesRow ? rowDelta + halo * (GLOW - c) : rowDelta * (1.0 - halo);
    allRoofDelta = closes ? allRoofDelta + halo * (GLOW - c) : allRoofDelta * (1.0 - halo);
    transmission *= 1.0 - halo;
    c = mix(c, GLOW, halo);
  }
  // amendment 01 §9: the figure's halo: 0.9 H round its head, 0.3 H at its waist, none on the tail
  // (amendment 07 §3: a bloom behind it, never over its pieces: jade 30% toward rain; about the face level to 0.75 H and falling on a
  // cosine to nothing at 1.9 H; about the belly weaker, level to 0.6 H and gone at 1.4 H. By night only: by day nothing glows)
  if (uFigHead.w > 0.0 && uDark > 0.5) {
    // (on the wall and the water only: over the lantern it took the dimmed lantern's limb up, and over the pieces it washed the markings)
    float open = kindOf(textureLod(tND, p / uRes, 0.0), famOf(textureLod(tCol, p / uRes, 0.0))) == 0 ? 1.0 : 0.0;
    float rh = 1.08 * length(p - uFigHead.xy) / uFigHead.z;
    float rw = 1.1 * length(p - uFigWaist.xy) / uFigWaist.z;
    vec3 HALO = mix(JADE, RAIN, 0.3);
    // (run 7: level to 0.75 H and then the plain cosine, it stood as a broad even disc: a green fog. Same ends, the cosine squared: bright against the
    // head and gone by half way out, a glow; 0.5 and 0.34 at the level part: the 0.30 of the pale core ruled would put more behind an ear than half its tone)
    float fh = rh < 0.75 ? 1.0 : rh < 1.9 ? 0.5 + 0.5 * cos(3.14159 * (rh - 0.75) / 1.15) : 0.0;
    float fw = rw < 0.6 ? 1.0 : rw < 1.4 ? 0.5 + 0.5 * cos(3.14159 * (rw - 0.6) / 0.8) : 0.0;
    c = mix(c, HALO, open * 0.5 * uFigHead.w * fh * fh);
    c = mix(c, HALO, open * 0.34 * uFigHead.w * fw * fw);
    float throughHalo = (1.0 - open * 0.5 * uFigHead.w * fh * fh) * (1.0 - open * 0.34 * uFigHead.w * fw * fw);
    transmission *= throughHalo;
    rowDelta *= throughHalo;
    allRoofDelta *= throughHalo;
  }
  // the brushed strokes: ink, over everything, answering to no light
  float ln = textureLod(tLine, p / uRes, 0.0).r;
  float zr = textureLod(tND, p / uRes, 0.0).z;
  if (ln > 0.0 && !(zr > 0.0 && zr < uRig)) {
    c = mix(c, INK, ln);
    transmission *= 1.0 - ln;
    rowDelta *= 1.0 - ln;
    allRoofDelta *= 1.0 - ln;
  }
  if (partialTip && transmission > 0.0) c = resolveRoofTip(c, c - rowDelta, c - allRoofDelta, rowTaps, transmission);
  gl_FragColor = vec4(c, 1.0);
}
`

/**
 * Run 8: the capture tooling's masks (passes.ts `setOnly`: the strokes, the awning's outer faces, the marks, the mirror, the bamboo, wall and floor, one
 * part), which stood as seven early returns at the head of the print pass. Their own program, built when a mask is first asked for: a visitor's print
 * pass does not carry them. Anything it does not know prints black.
 */
export const lightMaskFrag = (pal: Palette, theme: InkTheme, floorY: number): string => /* glsl */ `${head(pal, theme, floorY)}
uniform sampler2D tBam;
void main() {
  vec2 p = gl_FragCoord.xy;
  float bam = texelFetch(tBam, ivec2(p), 0).r;
  if (uOnly > 11.5 && uOnly < 13.5) {
    // measurement: the brushed strokes alone, white
    gl_FragColor = vec4(vec3(step(0.5, textureLod(tLine, p / uRes, 0.0).r)), 1.0);
    return;
  }
  if (uOnly > 17.5) {
    // measurement (amendment 01 §8): the awning's outer faces, white: its cloth (the dry family) where the face the lens sees is turned away from the lantern
    vec4 nd = textureLod(tND, p / uRes, 0.0);
    vec3 P = eye() + rayOf(p) * (nd.z * 1000.0 / uFocal);
    gl_FragColor = vec4(vec3(nd.z > 0.0 && nd.w > 0.5 && abs(famOf(textureLod(tCol, p / uRes, 0.0)) - 4.0) < 0.5 && dot(worldN(nd), uL - P) < 0.0 ? 1.0 : 0.0), 1.0);
    return;
  }
  if (uOnly > 16.5) {
    // measurement: the marks alone (the figure's fragments, steam), not their mirror image, white
    vec4 nd = textureLod(tND, p / uRes, 0.0);
    gl_FragColor = vec4(vec3(nd.w < -0.5 && nd.z > 0.0 ? 1.0 : 0.0), 1.0);
    return;
  }
  if (uOnly > 15.5) {
    // measurement: where a mirrored fragment shows (the scene's second draw under the water), white
    vec4 nd = textureLod(tND, p / uRes, 0.0);
    gl_FragColor = vec4(vec3(nd.z < 0.0 && kindOf(nd, famOf(textureLod(tCol, p / uRes, 0.0))) == 1 ? 1.0 : 0.0), 1.0);
    return;
  }
  if (uOnly > 14.5 && uOnly < 15.5) {
    // measurement: where the bamboo's shadow lies on the wall in view (the ground alone), white
    vec3 d0 = toWall(rayOf(p));
    gl_FragColor = vec4(vec3(kindOf(textureLod(tND, p / uRes, 0.0), famOf(textureLod(tCol, p / uRes, 0.0))) == 0 && bam > 0.06 && (d0.y >= -1e-5 || (WALL_Z - toWall(eye()).z) / d0.z < -uCam.y / d0.y) ? 1.0 : 0.0), 1.0);
    return;
  }
  if (uOnly > 1.5 && uOnly < 3.5) {
    // measurement: the screen (2) or the floor (3) where the ground shows, white (make-plate.cjs F-1: the screen meets both frame edges)
    float m = 0.0;
    if (kindOf(textureLod(tND, p / uRes, 0.0), famOf(textureLod(tCol, p / uRes, 0.0))) == 0) {
      vec3 d = rayOf(p);
      vec3 dw = toWall(d);
      float tF = d.y < -1e-5 ? -uCam.y / d.y : 1e9;
      float tW = dw.z < -1e-5 ? (WALL_Z - toWall(eye()).z) / dw.z : 1e9;
      m = (tW < tF) == (uOnly < 2.5) ? 1.0 : 0.0;
    }
    gl_FragColor = vec4(vec3(m), 1.0);
    return;
  }
  if (uOnly > 0.5) {
    // measurement: the part named by uMeasureId alone, white (the desk top mask); slab-lit (5): outside the lantern's cast shadows
    vec4 at = textureLod(tND, p / uRes, 0.0);
    float hit = abs(at.w - uMeasureId) < 0.5 && at.z > 0.0 ? 1.0 : 0.0; // (its mirror image in the pool is not the part)
    if (uOnly > 4.5) hit *= step(textureLod(tLit, p / uRes, 0.0).a, 0.5);
    gl_FragColor = vec4(vec3(uOnly > 3.5 && uOnly < 5.5 ? hit : 0.0), 1.0);
    return;
  }
  gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
}
`

/**
 * Owner direction 17 ("The water reflection feels too cartoonish, just make it realistic please."): the water's own pass, one program beside the print pass.
 * The print pass prints the water as a still, whole mirror (the scene's second draw under the water, the wall along the mirrored ray, tone W); passes.ts
 * copies that frame off the canvas and this program draws the water's pixels again from it: read where the surface's slope sends the mirrored ray (a sum
 * of slow waves, calm under the wall, more toward the lens; a thing far from the water moves more than one that stands in it), softened down the frame
 * by the same measure, weaker on a facet turned toward the lens, with the lantern's light where a facet mirrors the lantern, and rings round what stands
 * or floats in it as waves of the same surface. Nothing is drawn on the water: no gap, no dash, no line.
 */
const water1 = (pal: Palette, theme: InkTheme, floorY: number, jade: JadeSwitch): string => /* glsl */ `${head(pal, theme, floorY)}
uniform sampler2D tPrint; // WATER_PASS: the printed frame, copied off the canvas
// W1[
// the surface's waves: bearing (x along the wall, y toward the lens: unit), length mm, slope; and how fast each travels toward the lens, mm a second
const vec4 WAVE[7] = vec4[7](vec4(0.174, 0.985, 520.0, 0.010), vec4(-0.292, 0.956, 290.0, 0.012), vec4(0.259, 0.966, 170.0, 0.013), vec4(-0.139, 0.990, 105.0, 0.012), vec4(0.208, 0.978, 64.0, 0.010), vec4(-0.070, 0.998, 37.0, 0.016), vec4(0.052, 0.999, 23.0, 0.014));
const float SPEED[7] = float[7](34.0, 27.0, 22.0, 18.0, 15.0, 13.0, 11.0);
// W1]
bool floorFirst(vec3 d) { vec3 dw = toWall(d); return d.y < -1e-5 && (dw.z > -1e-5 || -uCam.y / d.y < (WALL_Z - toWall(eye()).z) / dw.z); }
// 1 where a sample of the frame shows water: a mirror image, or the ground where the ray meets the floor before the wall
float wetAt(vec2 fc) {
  vec2 uv = fc / uRes;
  vec4 nd = textureLod(tND, uv, 0.0);
  if (nd.z < 0.0) return 1.0;
  if (nd.w < -0.5) return 0.0;
  if (nd.w > 0.5 && abs(famOf(textureLod(tCol, uv, 0.0)) - 6.0) > 0.5) return 0.0;
  return floorFirst(rayOf(fc)) ? 1.0 : 0.0;
}
bool tapWet(vec2 fc) { vec4 nd = textureLod(tND, fc / uRes, 0.0); return nd.z < 0.0 || (abs(nd.w) < 0.5 && floorFirst(rayOf(fc))); }
// the one line where a real thing's silhouette stands on the water, at a sample that shows open water: the print pass leaves it to this pass, so that
// what is read for the mirror holds no line (rgb its token, a: 1 where it is drawn)
vec4 lineAt(vec2 fc) {
  bool real = false;
  bool jade = false;
  bool st = false;
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.7853982;
    vec2 at = (fc + vec2(cos(ang), sin(ang)) * 0.75 * uU) / uRes;
    vec4 s = textureLod(tND, at, 0.0);
    if (s.z <= 0.0 || s.w < 0.5) continue;
    float sf = famOf(textureLod(tCol, at, 0.0));
    if (sf > 5.5 && sf < 6.5) continue;
    real = true;
    jade = jade || hot(s.w);
    st = st || sf > 6.5;
  }
  if (!real) return vec4(0.0);
  if (jade) return vec4(JADE, 1.0);
  ${JADE_CANDIDATES[jade].line === false ? 'return st ? vec4(0.0) : vec4(LINE, 1.0);' : 'return vec4(st ? mix(BED, DEEP, 0.5) : LINE, 1.0);'}
}
// W1[
// a light's path on the water. l: the way to the light from the place (unit, the wall's axes); a: its half width as seen from there, rad; r1: the mirrored
// ray off the surface as it lies; dy: how far the fine ripples lift that ray. Across the view it lies where the surface mirrors the light; along the
// view it reaches as far as a facet is steep enough to turn the ray up to the light or beyond it: thick at the light's mirror point, thinning with distance
float glint(vec3 l, float a, vec3 dw, vec3 r1, float dy) {
  float mx = abs(dot(l - r1, normalize(vec3(dw.z, 0.0, -dw.x))));
  float my = l.y + dw.y;
  float over = sign(my) * dy - abs(my) + a;
  float streak = (1.0 - smoothstep(0.6 * a, 1.2 * a + 0.4 * max(over, 0.0), mx)) * smoothstep(-0.13, 0.13, over); // (a ramp some rows deep: a streak of light has no hard level edge)
  // (and under the streaks a faint sheen along the same column: the ripples too small for a pixel to hold)
  float sheen = 0.3 * (1.0 - smoothstep(0.4 * a, 2.4 * a, mx)) * exp(-my * my / 0.16);
  return max(streak, sheen) / (1.0 + my * my / 0.16);
}
// W1]
// a ring's slope at x mm out from what makes it: a train of waves 30 mm long that leaves it and dies over 110 mm
float ringK(float x, float t) { return 0.06 * cos(6.2832 * (x - 28.0 * t) / 30.0) * exp(-max(x, 0.0) / 110.0) * smoothstep(0.0, 10.0, x); }
// a fallen bamboo leaf afloat (a lance blade 120 mm long, widest a third from its base), 0..1; its drift
vec2 leafAt(vec3 leaf) { return leaf.xy + 14.0 * vec2(sin(0.21 * uLk.y + leaf.z), cos(0.17 * uLk.y)); }
float leafOn(vec2 at, vec3 leaf, float mm) {
  vec2 q = at - leafAt(leaf);
  if (dot(q, q) > 6400.0) return 0.0;
  vec2 ax = vec2(cos(leaf.z), sin(leaf.z));
  float s = clamp(dot(q, ax) / 120.0 + 0.5, 0.0, 1.0);
  float side = q.x * ax.y - q.y * ax.x - 9.0 * sin(3.14159 * s);
  float wide = 26.0 * sqrt(s) * pow(1.0 - s, 0.8);
  return 1.0 - smoothstep(wide - mm, wide + mm, abs(side));
}
void main() {
  vec2 p = gl_FragCoord.xy;
  vec3 d = rayOf(p);
  float f = 0.25 * (wetAt(p + vec2(-0.25, -0.25)) + wetAt(p + vec2(0.25, -0.25)) + wetAt(p + vec2(-0.25, 0.25)) + wetAt(p + vec2(0.25, 0.25)));
  if (f <= 0.0 || d.y > -1e-5) discard;
  vec2 uv = p / uRes;
  vec3 M0 = textureLod(tPrint, uv, 0.0).rgb;
  float dl = length(d);
  vec3 dn = d / dl;
  vec3 e = eye();
  float far = -uCam.y / dn.y;
  vec3 P = e + far * dn;
  vec3 pw = toWall(P);
  vec3 dw = toWall(dn);
  // how far the mirrored thing stands from the water along the mirrored ray: nothing where it meets the water
  vec4 nd = textureLod(tND, uv, 0.0);
  float L0 = max(nd.z < 0.0 ? -nd.z * 1000.0 / uFocal * dl - far : dw.z < -1e-5 ? (WALL_Z - toWall(e).z) / dw.z - far : 6000.0, 0.0);
  float ratio = L0 / (far + L0);
  // px a radian; one px down the frame as mm along the water
  float pxr = dl / length(uRayX);
  float mm = far / pxr / max(-dn.y, 0.08);
  float t = uLk.y;
  // calm under the wall, more toward the lens
  float env = smoothstep(0.0, 900.0, pw.z - WALL_Z) * (0.55 + 0.45 * smoothstep(-300.0, 900.0, pw.z));
  vec2 s = vec2(0.0);
  vec2 mid = vec2(0.0);
  vec2 fine = vec2(0.0);
  for (int i = 0; i < 7; i++) {
    vec4 w = WAVE[i];
    float ph = 6.2832 * (dot(pw.xz, w.xy) - SPEED[i] * t) / w.z + 1.7 * sin(dot(pw.xz, vec2(w.y, -w.x)) / (2.3 * w.z) + 2.1 * float(i));
    vec2 v = w.w * smoothstep(2.5, 6.0, w.z / mm) * cos(ph) * w.xy;
    if (i < 2) s += v; else if (i < 5) mid += v; else fine += v;
  }
  mid *= env;
  fine *= env;
  // (for the light's path: the middle waves most, so that it breaks into level streaks of unequal length, not into a grain)
  vec2 sg = 4.2 * env * s + 6.0 * mid + 13.0 * fine;
  s = env * s + mid;
  // rings round what stands in the water (each sled's lower bar) and round each leaf afloat: waves of the same surface
  vec2 rs = vec2(0.0);
  for (int i = 0; i < 2; i++) {
    vec2 o = P.xz - vec2(i == 0 ? SLED.x : SLED.y, clamp(P.z, SLED.z, SLED.w));
    float ds = length(o);
    rs += ringK(ds - ${f1(SLEDS.wide / 2)}, t) * o / max(ds, 1.0);
  }
  for (int i = 0; i < 2; i++) {
    vec2 o = P.xz - leafAt(i == 0 ? uLeafA : uLeafB);
    float ds = length(o);
    rs += 0.7 * ringK(ds - 45.0, t) * o / max(ds, 1.0);
  }
  s += smoothstep(2.5, 6.0, 30.0 / mm) * vec2(WALL_CS.x * rs.x + WALL_CS.y * rs.y, WALL_CS.x * rs.y - WALL_CS.y * rs.x);
  // where the bent surface sends the mirrored ray, as a step on the frame: the mirrored draw is read there
  vec3 n0 = normalize(vec3(-s.x - 0.25 * fine.x, 1.0, -s.y - 0.25 * fine.y));
  vec3 dr = reflect(dw, n0) - vec3(dw.x, -dw.y, dw.z);
  vec3 a = vec3(dr.x, -dr.y, dr.z);
  vec2 off = ratio * pxr * vec2(dot(a, toWall(normalize(uRayX))), dot(a, toWall(normalize(uRayY))));
  // (sideways twice what the slope gives: the crests lie level to the lens, and an upright still has to waver)
  off.x *= 2.0;
  off *= min(1.0, 48.0 * uU / max(length(off), 1e-3));
  // softer with distance from the thing mirrored: five taps down the frame
  float b = clamp((0.006 + 0.012 * env) * ratio * pxr, 0.75, 6.0 * uU);
  vec3 acc = vec3(0.0);
  for (int j = -2; j <= 2; j++) {
    vec2 at = p + off + vec2(0.0, float(j) * b);
    acc += (3.0 - abs(float(j))) * (tapWet(at + 0.25) && tapWet(at - 0.25) ? textureLod(tPrint, at / uRes, 0.0).rgb : M0);
  }
  vec3 R = acc / 9.0;
  // a facet turned toward the lens mirrors less and shows the water's own depth; one turned away mirrors more
  vec3 n1 = normalize(vec3(-s.x - fine.x, 1.0, -s.y - fine.y));
  float q = clamp(pow(max(1.0 - dot(-dw, n1), 0.0) / (1.0 + dw.y), 3.0), 0.55, 1.5);
  vec3 c = BED + (R - BED) * q;
  // the lantern's light: where a facet mirrors the lantern toward the lens (in the tea view: a light whose mirror point is the place the view was laid for)
  // (the fine ripples carry it: steep and small, they hardly move the image and break a light into a long path)
  vec3 r1 = reflect(dw, normalize(vec3(-1.5 * s.x - 2.0 * fine.x, 1.0, -1.5 * s.y - 2.0 * fine.y)));
  float dy = reflect(dw, normalize(vec3(-sg.x, 1.0, -sg.y))).y + dw.y;
  float lv = uDark * uLk.x * (uTea.z > 0.0 ? 0.5 * uTea.z : 1.0);
  if (lv > 0.0) {
    vec3 Mt = vec3(uTea.x, FLOOR_Y, uTea.y);
    vec3 vt = normalize(Mt - e);
    vec3 toL = toWall((uTea.z > 0.0 ? Mt + 1200.0 * vec3(vt.x, -vt.y, vt.z) : uL) - P);
    float ld = length(toL);
    float g = glint(toL / ld, 60.0 / ld, dw, r1, dy);
    c = mix(c, mix(WARM, GLOW, 0.45 + 0.45 * g), 0.85 * lv * g);
  }
  // the far lamps behind the wall, each a short path under its own mirror image
  for (int i = 0; i < ${FAR_LAMPS.length}; i++) {
    vec3 toL = vec3(FAR[i].x, FLOOR_Y + FAR[i].y, WALL_Z) - vec3(pw.x, FLOOR_Y, pw.z);
    float ld = length(toL);
    c = mix(c, mix(BED, LAMPC, FAR[i].w), 0.7 * SMALL.w * uLk.w * glint(toL / ld, 1.6 * FAR[i].z / ld, dw, r1, 0.35 * dy));
  }
  // the leaves afloat: the darker jade, no mirror image
  float lf = max(max(leafOn(P.xz, uLeafA, mm), leafOn(P.xz, uLeafB, mm)), uTea.z * max(leafOn(P.xz, uLeafC, mm), leafOn(P.xz, uLeafD, mm)));
  c = mix(c, mix(BED, DEEP, ${theme === 'dark' ? '0.28' : '0.7'}), lf);
  // the plates: the water returns to bed toward the frame's foot and sides, as the print's ground does
  // (to the print's own pixel, not to what the surface reads from farther up the frame: the foot's hold is the page's ground exactly)
  if (uEdge.y + uEdge.w > 0.0) c = mix(M0, c, (uEdge.y > 0.0 ? smoothstep(uEdge.x, uEdge.x + uEdge.y, p.y) : 1.0) * (uEdge.w > 0.0 ? smoothstep(uEdge.z, uEdge.z + uEdge.w, min(p.x, uRes.x - p.x)) : 1.0));
  // the silhouette's line over the water: looked for only where a real thing stands within its reach
  bool nearby = false;
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.7853982;
    vec4 sn = textureLod(tND, (p + vec2(cos(ang), sin(ang)) * (0.75 * uU + 0.4)) / uRes, 0.0);
    nearby = nearby || (sn.z > 0.0 && sn.w > 0.5);
  }
  if (nearby) {
    vec4 ln = vec4(0.0);
    for (int i = 0; i < 4; i++) {
      vec2 at = p + (vec2(float(i % 2), float(i / 2)) - 0.5) * 0.5;
      vec4 sn = textureLod(tND, at / uRes, 0.0);
      if (sn.z == 0.0 || (sn.z > 0.0 && sn.w > -0.5 && sn.w < 0.5)) ln += lineAt(at);
    }
    if (ln.a > 0.0) c = mix(c, ln.rgb / ln.a, ln.a / max(4.0 * f, 1.0));
  }
  gl_FragColor = vec4(mix(M0, c, f * (1.0 - textureLod(tLine, uv, 0.0).r)), 1.0);
}
`

/**
 * Run 20 (review 28d, a cold reader on run 18's water: "drawn water rather than realistic water"): the water's second surface. The same pass and the same
 * read of the printed frame; what changed is the surface. Its waves run every way over the water, not only toward the lens (the lens's own angle lays the
 * far ones level and leaves the near ones round); a slow field of calm and ruffled patches drifts over it, so the mirror stands nearly whole in one place
 * and breaks in the next; a light on it is the light's own image in that surface, wide and soft (a facet's slope against the way to the light, no
 * threshold): one wavering column, pinched where a slope turns away; a rain drop and an awning pole make rings of the same surface; and where there is
 * little to mirror (by day) a facet turned to the lens shows the water's depth and one turned away the wall's light.
 */
const WATER2 = true
// R42 (briefs/r42-ring-origin.md, a source refactor: the generated pass is the same text, byte for byte): the pass is written in three named sections, joined
// in `waterPassFrag`. WATER2_DECL: what stands before `main`. `water2Surface`: `main` from its first line to the COMPOSITION POINT, where the surface as it
// lies and the bent ray are known and nothing has been read through them yet; in scope there: p, uv, f, M0, e, far, P, pw, dw, nd, ratio, pxr, mm, amp, s and
// `a`, the bent ray's turn. `water2Mirror`: what the water's pass draws from that point. shore.ts goes on from the same point with its own end
// (`waterSurfaceFrag`): it shares the first two sections whole, and searches this text for nothing.
const WATER2_DECL = /* glsl */ `
uniform vec4 uDrop[8]; // rain: a drop's ring: where it fell (x, z, world mm), its age in seconds (under 0: none), its strength
uniform vec3 uPole[4]; // the awning's poles: each foot (x, z, world mm) and 1 while it stands in the water
// the surface's waves: bearing (x along the wall, y toward the lens: unit), length mm, slope; and how fast each travels, mm a second
const vec4 WAVES[9] = vec4[9](vec4(0.208, 0.978, 640.0, 0.012), vec4(-0.616, 0.788, 430.0, 0.012), vec4(0.927, 0.375, 300.0, 0.011), vec4(-0.309, 0.951, 210.0, 0.014), vec4(0.695, 0.719, 150.0, 0.014), vec4(-0.951, 0.309, 108.0, 0.012), vec4(0.454, 0.891, 76.0, 0.014), vec4(-0.766, 0.643, 52.0, 0.013), vec4(0.139, 0.990, 36.0, 0.012));
const float SPEEDS[9] = float[9](36.0, 30.0, 25.0, 21.0, 18.0, 15.0, 13.0, 11.0, 9.0);
float hash2(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
// a smooth field, 0..1, one cell a unit
float vnoise(vec2 x) {
  vec2 i = floor(x);
  vec2 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y);
}
// a drop's ring at x mm from where it fell, age seconds on: two or three ripples that leave the place at 110 mm a second and are gone in 1.3 s
float dropK(float x, float age) {
  float k = clamp(1.0 - age / 1.3, 0.0, 1.0);
  float e = x - 110.0 * age;
  return 0.16 * k * k * cos(6.2832 * e / 24.0) * exp(-e * e / 420.0) * smoothstep(0.0, 8.0, x);
}
// a light on the water: the light's own image in the surface as it lies. l: the way to the light (unit, the wall's axes); a: its half width seen from
// the place, rad; G: the surface's slope along the lens's way (over 0: a facet turned to the lens) and across it; kap: how far along the lens's way the
// light's mirror point is drawn in (1: where it is); whole: 1 for an image that stands whole where it is strongest. Wide and soft: nothing in it has an edge
float lightOn(vec3 l, float a, vec3 dw, vec2 G, vec2 vdir, float kap, float whole) {
  float m0 = dot(vec3(dw.x, -dw.y, dw.z) - l, vec3(vdir.y, 0.0, -vdir.x));
  float y0 = kap * (l.y + dw.y);
  float mx = m0 - 1.6 * dw.y * G.y;
  float my = y0 - 2.0 * G.x;
  float sx = 0.8 * a + 0.004;
  float lit = exp(-mx * mx / (sx * sx) - my * my / 0.0081);
  lit = mix(lit, smoothstep(0.08, 0.9, lit), whole);
  // (under it the sheen of ripples too small for a pixel, along the same column: it joins the pieces)
  float sheen = 0.25 * exp(-m0 * m0 / (2.0 * sx * sx) - y0 * y0 / 0.0144);
  return lit + sheen * (1.0 - lit);
}
`
const water2Surface = (): string => /* glsl */ `void main() {
  vec2 p = gl_FragCoord.xy;
  vec3 d = rayOf(p);
  float f = 0.25 * (wetAt(p + vec2(-0.25, -0.25)) + wetAt(p + vec2(0.25, -0.25)) + wetAt(p + vec2(-0.25, 0.25)) + wetAt(p + vec2(0.25, 0.25)));
  if (f <= 0.0 || d.y > -1e-5) discard;
  vec2 uv = p / uRes;
  vec3 M0 = textureLod(tPrint, uv, 0.0).rgb;
  float dl = length(d);
  vec3 dn = d / dl;
  vec3 e = eye();
  float far = -uCam.y / dn.y;
  vec3 P = e + far * dn;
  vec3 pw = toWall(P);
  vec3 dw = toWall(dn);
  // how far the mirrored thing stands from the water along the mirrored ray: nothing where it meets the water
  vec4 nd = textureLod(tND, uv, 0.0);
  float L0 = max(nd.z < 0.0 ? -nd.z * 1000.0 / uFocal * dl - far : dw.z < -1e-5 ? (WALL_Z - toWall(e).z) / dw.z - far : 6000.0, 0.0);
  float ratio = L0 / (far + L0);
  // px a radian; one px down the frame and one px across it as mm on the water; the lens's way along the water
  float pxr = dl / length(uRayX);
  float mm = far / pxr / max(-dn.y, 0.08);
  float mmx = far / pxr;
  vec2 vdir = normalize(dw.xz);
  float t = uLk.y;
  // calm under the wall, more toward the lens; and over that, patches of calm and of ruffled water that drift
  float env = smoothstep(0.0, 900.0, pw.z - WALL_Z) * (0.55 + 0.45 * smoothstep(-300.0, 900.0, pw.z));
  float n1 = vnoise(pw.xz / 640.0 + vec2(0.021, 0.013) * t);
  float n2 = vnoise(pw.xz / 230.0 - vec2(0.017, 0.031) * t + 7.3);
  float ruf = smoothstep(0.34, 0.7, 0.62 * n1 + 0.38 * n2);
  float amp = env * mix(0.14, 1.4, ruf);
  vec2 sw = vec2(0.0);
  vec2 mid = vec2(0.0);
  vec2 fine = vec2(0.0);
  for (int i = 0; i < 9; i++) {
    vec4 w = WAVES[i];
    float fi = float(i);
    // (a wave a pixel cannot hold fades out: its length against the pixel's own reach along its bearing)
    float foot = abs(dot(w.xy, vdir)) * mm + abs(w.x * vdir.y - w.y * vdir.x) * mmx;
    float ph = 6.2832 * (dot(pw.xz, w.xy) - SPEEDS[i] * t) / w.z + 1.7 * sin(dot(pw.xz, vec2(w.y, -w.x)) / (2.3 * w.z) + 2.1 * fi) + 5.0 * (n1 - 0.5) * cos(1.9 * fi) + 3.0 * (n2 - 0.5) * sin(2.7 * fi);
    vec2 v = w.w * smoothstep(2.5, 6.0, w.z / foot) * cos(ph) * w.xy;
    if (i < 2) sw += v; else if (i < 5) mid += v; else fine += v;
  }
  sw *= env;
  mid *= amp;
  fine *= amp;
  // rings round what stands in the water (each sled's lower bar, each pole of the awning), round each leaf afloat and round each drop of rain
  vec2 rs = vec2(0.0);
  for (int i = 0; i < 2; i++) {
    vec2 o = P.xz - vec2(i == 0 ? SLED.x : SLED.y, clamp(P.z, SLED.z, SLED.w));
    float ds = length(o);
    rs += ringK(ds - ${f1(SLEDS.wide / 2)}, t) * o / max(ds, 1.0);
  }
  for (int i = 0; i < 2; i++) {
    vec2 o = P.xz - leafAt(i == 0 ? uLeafA : uLeafB);
    float ds = length(o);
    rs += 0.7 * ringK(ds - 45.0, t) * o / max(ds, 1.0);
  }
  for (int i = 0; i < 4; i++) {
    vec2 o = P.xz - uPole[i].xy;
    float ds = length(o);
    rs += uPole[i].z * ringK(ds - 12.0, t) * o / max(ds, 1.0);
  }
  rs *= smoothstep(2.5, 6.0, 30.0 / mm);
  vec2 rd = vec2(0.0);
  for (int i = 0; i < 8; i++) {
    vec2 o = P.xz - uDrop[i].xy;
    float ds = length(o);
    if (uDrop[i].z >= 0.0) rd += uDrop[i].w * dropK(ds, uDrop[i].z) * o / max(ds, 1.0);
  }
  rs += rd * smoothstep(2.0, 5.0, 24.0 / mm);
  vec2 ring = vec2(WALL_CS.x * rs.x + WALL_CS.y * rs.y, WALL_CS.x * rs.y - WALL_CS.y * rs.x);
  vec2 s = sw + mid + ring;
  // where the bent surface sends the mirrored ray, as a step on the frame: the mirrored draw is read there
  vec3 n0 = normalize(vec3(-s.x, 1.0, -s.y));
  vec3 dr = reflect(dw, n0) - vec3(dw.x, -dw.y, dw.z);
  vec3 a = vec3(dr.x, -dr.y, dr.z);
`
const water2Mirror = (theme: InkTheme): string => /* glsl */ `  vec2 off = ratio * pxr * vec2(dot(a, toWall(normalize(uRayX))), dot(a, toWall(normalize(uRayY))));
  off.x *= 1.4;
  off *= min(1.0, 48.0 * uU / max(length(off), 1e-3));
  // softer with distance from the thing mirrored, least in a calm patch: five taps down the frame, each a little aside
  float b = clamp((0.004 + 0.014 * amp) * ratio * pxr, 0.75, 6.0 * uU);
  vec3 acc = vec3(0.0);
  for (int j = -2; j <= 2; j++) {
    float fj = float(j);
    vec2 at = p + off + b * vec2(abs(fj) > 1.5 ? -0.25 * fj : 0.5 * fj, fj);
    acc += (3.0 - abs(fj)) * (tapWet(at + 0.25) && tapWet(at - 0.25) ? textureLod(tPrint, at / uRes, 0.0).rgb : M0);
  }
  vec3 R = acc / 9.0;
  // a facet turned toward the lens mirrors less and shows the water's own depth; one turned away mirrors more
  vec2 sf = s + fine;
  vec3 n1f = normalize(vec3(-sf.x, 1.0, -sf.y));
  float q = clamp(pow(max(1.0 - dot(-dw, n1f), 0.0) / (1.0 + dw.y), 3.0), 0.55, 1.5);
  vec3 c = BED + (R - BED) * q;
  // the surface itself, where there is little to mirror: a facet turned to the lens is the water's depth, one turned away the light of the wall
  float tilt = dot(sf, vdir);
  c = mix(c, tilt > 0.0 ? ${theme === 'dark' ? 'BED' : 'mix(GLASS, DEEP, 0.16)'} : ${theme === 'dark' ? 'mix(BED, GLASS, 0.55)' : 'SHEET'}, ${theme === 'dark' ? '0.15' : '0.30'} * smoothstep(0.0, 0.05, abs(tilt)));
  // the lights: the same surface, steeper (a ripple too small to move the image still turns a facet to a light), along the lens's way and across it
  vec2 sg = 2.2 * (sw + mid) + 1.0 * fine + 2.5 * ring;
  vec2 G = vec2(dot(sg, vdir), sg.x * vdir.y - sg.y * vdir.x);
  // the lantern (in the tea view: a light whose mirror point is the place the view was laid for)
  float lv = uDark * uLk.x * (uTea.z > 0.0 ? 0.5 * uTea.z : 1.0);
  if (lv > 0.0) {
    vec3 Mt = vec3(uTea.x, FLOOR_Y, uTea.y);
    vec3 vt = normalize(Mt - e);
    vec3 toL = toWall((uTea.z > 0.0 ? Mt + 1200.0 * vec3(vt.x, -vt.y, vt.z) : uL) - P);
    float ld = length(toL);
    // (its image stands whole where it is strongest and thins softly; less of it under the table's front and none under its middle: the top stands between the lantern and that water)
    float g = lightOn(toL / ld, 60.0 / ld, dw, G, vdir, uTea.z > 0.0 ? 1.0 : 0.12, 1.0) * (uTea.z > 0.0 ? 1.0 : smoothstep(${f1(TABLE.z[1] - 260)}, ${f1(TABLE.z[1] + 60)}, P.z));
    c = mix(c, mix(WARM, GLOW, 0.45 + 0.45 * g), 0.85 * lv * g);
  }
  // the far lamps behind the wall, each a short path under its own mirror image
  for (int i = 0; i < ${FAR_LAMPS.length}; i++) {
    vec3 toL = vec3(FAR[i].x, FLOOR_Y + FAR[i].y, WALL_Z) - vec3(pw.x, FLOOR_Y, pw.z);
    float ld = length(toL);
    c = mix(c, mix(BED, LAMPC, FAR[i].w), 0.5 * SMALL.w * uLk.w * lightOn(toL / ld, 3.0 * FAR[i].z / ld, dw, 0.3 * G, vdir, 1.0, 0.0));
  }
  // the leaves afloat: the darker jade, no mirror image
  float lf = max(max(leafOn(P.xz, uLeafA, mm), leafOn(P.xz, uLeafB, mm)), uTea.z * max(leafOn(P.xz, uLeafC, mm), leafOn(P.xz, uLeafD, mm)));
  c = mix(c, mix(BED, DEEP, ${theme === 'dark' ? '0.28' : '0.7'}), lf);
  // the plates: the water returns to bed toward the frame's foot and sides, as the print's ground does (to the print's own pixel)
  if (uEdge.y + uEdge.w > 0.0) c = mix(M0, c, (uEdge.y > 0.0 ? smoothstep(uEdge.x, uEdge.x + uEdge.y, p.y) : 1.0) * (uEdge.w > 0.0 ? smoothstep(uEdge.z, uEdge.z + uEdge.w, min(p.x, uRes.x - p.x)) : 1.0));
  // the silhouette's line over the water: looked for only where a real thing stands within its reach
  bool nearby = false;
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.7853982;
    vec4 sn = textureLod(tND, (p + vec2(cos(ang), sin(ang)) * (0.75 * uU + 0.4)) / uRes, 0.0);
    nearby = nearby || (sn.z > 0.0 && sn.w > 0.5);
  }
  if (nearby) {
    vec4 ln = vec4(0.0);
    for (int i = 0; i < 4; i++) {
      vec2 at = p + (vec2(float(i % 2), float(i / 2)) - 0.5) * 0.5;
      vec4 sn = textureLod(tND, at / uRes, 0.0);
      if (sn.z == 0.0 || (sn.z > 0.0 && sn.w > -0.5 && sn.w < 0.5)) ln += lineAt(at);
    }
    if (ln.a > 0.0) c = mix(c, ln.rgb / ln.a, ln.a / max(4.0 * f, 1.0));
  }
  gl_FragColor = vec4(mix(M0, c, f * (1.0 - textureLod(tLine, uv, 0.0).r)), 1.0);
}
`
/** The water's pass: run 20's surface, or (WATER2 false) run 18's beside it: the marked parts of that one are its own, the rest is shared. */
export const waterPassFrag = (pal: Palette, theme: InkTheme, floorY: number, jade: JadeSwitch = '0'): string => {
  if (!WATER2) return water1(pal, theme, floorY, jade)
  const { head, surface } = waterSurfaceFrag(pal, theme, floorY, jade)
  return head + surface + water2Mirror(theme)
}
/** R42: the water's pass up to its composition point (above): `head`, all that stands before `main`; `surface`, `main` from its first line to that point, left open for the caller's own end. */
export const waterSurfaceFrag = (pal: Palette, theme: InkTheme, floorY: number, jade: JadeSwitch = '0'): { head: string; surface: string } => {
  const shared = water1(pal, theme, floorY, jade).replace(/\/\/ W1\[[\s\S]*?\/\/ W1\]\n/g, '')
  return { head: shared.slice(0, shared.indexOf('void main() {')) + WATER2_DECL, surface: water2Surface() }
}
