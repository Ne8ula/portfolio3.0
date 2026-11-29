// Redesign v4, the jade's bake-off (direction 04 amendment 08; brief r25, item 3). The disc and the gourd are jade stone, lit by `stone` in the print
// pass (light.ts). A candidate is a small set of constants or a replaced function, compiled as its own variant of the print program when the scene is
// made (`look.jade`; the harness's `/v4-scene?jade=0|a|b|c`): never a branch at run time. Since run 19 the site builds `b` (review 28); `0` is the stone before it.
import type { InkTheme, Palette } from './inks'

export type JadeSwitch = '0' | 'a' | 'b' | 'c'
// (run 19, review 28: the bake-off's winner `b` is the build; `?jade=0` keeps the stone it replaced, for comparison)
export const jadeSwitch = (v: unknown): JadeSwitch => (v === '0' || v === 'a' || v === 'c' ? v : 'b')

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
 * - `glow`: one GLSL statement in place of the disc's own light on the plinth round it (in `lit`: it reads and writes `c`, reads `r` from the disc's axis, `P`, `sh`).
 * - `line: false`: no contour of any token is drawn round the stone (a hovered one keeps its jade outline); tone parts it from the ground.
 */
export type JadeCandidate = { tones?: (pal: Palette, theme: InkTheme) => JadeTones; head?: string; stone?: string; glow?: string; line?: false }

// Amendment 08 section 1, the three candidates (run 16). Each commits to one physical idea and deletes the others; `0` carries none of this text.
const hx = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number]
const mx = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k) as [number, number, number]
const lum = (c: number[]) => { const l = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] }
const sat = (c: number[]) => (Math.max(...c) - Math.min(...c)) / Math.max(...c)
/** amendment 07's B: the present build's grooved tone (light.ts stoneOf) */
const toneB = (pal: Palette, theme: InkTheme) => (theme === 'dark' ? mx(mx(hx(pal.bed), hx(pal.jadeDeep), 0.56), mx(mx(hx(pal.jade), hx(pal.glass), 0.4), hx(pal.rain), 0.32), 0.75) : mx(hx(pal.jadeDeep), mx(hx(pal.jade), hx(pal.glass), 0.3), 0.75))
/** A: the felt under the film: rain carried toward the darker jade until the film over it (0.38) reads at B */
const felt = (pal: Palette, theme: InkTheme) => { let t = 0; while (t < 1 && lum(mx(mx(hx(pal.rain), hx(pal.jadeDeep), t), hx(pal.jade), 0.38)) > lum(toneB(pal, theme))) t += 0.01; return mx(hx(pal.rain), hx(pal.jadeDeep), t) }
/** C: the frost: jade carried toward rain until its saturation is 0.68 of the token's, at 0.9 of the token's value */
const frost = (pal: Palette) => { const j = hx(pal.jade); let t = 0; while (t < 1 && sat(mx(j, hx(pal.rain), t)) > 0.68 * sat(j)) t += 0.01; const c = mx(j, hx(pal.rain), t); const k = (0.9 * Math.max(...j)) / Math.max(...c); return c.map((v) => v * k) as [number, number, number] }

// what every candidate's function opens with: the lantern's level on the stone (answer 8: unlit it holds 0.45 of itself), the place on the disc
const OPEN = /* glsl */ `vec3 stone(vec3 tok, vec3 P, vec3 N, vec3 Nv, float sh, float mmU, vec3 pl) {
  vec2 k = lamp(P);
  float lamped = uDark > 0.5 ? clamp(0.12 * uLk.w + 1.7 * k.x + k.y, 0.0, 1.0) : 1.0;
  float lvl = min(1.0, 0.45 + 0.65 * lamped);
  vec3 V = normalize(P - eye());
  vec2 q = P.xz - uDisc.xz;
  float r = length(q);
  float tw = dot(q / max(r, 1.0), normalize(uL.xz - uDisc.xz + vec2(1e-3)));
  bool top = uDisc.w > 0.0 && abs(P.y - uDisc.y) < DISC_H + 0.5 && r < uDisc.w + 2.0;
  // a disc in the air or in its sleeve: the body's tone, flat
  if (!top && distance(P.xz, uSpecB.xz) > 150.0) return BTONE * lvl;
  // the four gaps between the bands (1.5u) and the ring round the label, as built
  float kb = (146.0 - r) / 16.0;
  float gw = max(0.75 * mmU, 0.6);
  float gap = kb > 0.5 && kb < 4.5 ? 1.0 - smoothstep(0.5 * gw, gw, abs(fract(kb + 0.5) - 0.5) * 16.0) : 0.0;
  float ring = 1.0 - smoothstep(1.3 * LABEL_R - 1.0, 1.3 * LABEL_R + 1.0, r);
  // where the lens's ray leaves the underside (bent at the top face, index 1.6)
  float sn = length(V.xz) / 1.6;
  float ru = length(q + normalize(V.xz + vec2(1e-4)) * (DISC_H * sn / sqrt(1.0 - sn * sn)));
  float nl = dot(N, normalize(uL - P));
  float f = length(Nv.xy);
  vec3 F = uFig.xyz - P;
  float fig = uFig.w * 0.25 * clamp((dot(N, normalize(F)) + 0.3) / 1.3, 0.0, 1.0) / (1.0 + dot(F, F) / 160000.0);
`

/** `0` is the site's stone. `a` Film, `b` Stone, `c` Frost: amendment 08 section 1. */
export const JADE_CANDIDATES: Record<JadeSwitch, JadeCandidate> = {
  '0': {},
  // A, Film: transmission. Its colour is what lies under it: mix(under, jade, k) and nothing else.
  a: {
    line: false,
    tones: (pal, theme) => ({ under: felt(pal, theme), tone: mx(felt(pal, theme), hx(pal.jade), 0.38) }),
    stone: /* glsl */ `${OPEN}
  if (top) {
    // edge-on the path through the sheet is long: the rim is the deepest stone
    if (N.y < 0.9) return mix(DARK, DEEP, 0.8) * lvl;
    // under it: pale felt to 0.80 of its radius, then the plinth's own lit top (warmer on the lantern's side); the arm's shadow lies on what is under
    float over = smoothstep(0.8 * uDisc.w - 1.0, 0.8 * uDisc.w + 1.0, ru);
    vec3 under = mix(UNDER * (0.55 + 0.45 * lamped), mix(pl, GLOW, 0.2 * uDark * uLk.x * max(tw, 0.0)), over) * (1.0 - 0.3 * sh);
    vec3 c = mix(under, JADE * lvl, mix(0.38, 0.2, max(ring, gap)));
    if (distance(tok, JADE) < 0.02) c = mix(c, JADE, 0.2);
    // a lip 1u wide on the lantern's arc only
    return mix(c, JADE, 0.5 * smoothstep(uDisc.w - mmU, uDisc.w, r) * smoothstep(0.2, 0.7, tw));
  }
  // the gourd, a hollow thin shell: clear where its wall faces the lens, deep green at the limb. Behind it two flat tones meet on one level line,
  // where the table's far edge passes behind it, drawn 3u higher inside (the Fallback: bed above the line, the top's token under it)
  vec3 Vq = normalize(P - vec3(0.0, 3.0 * mmU, 0.0) - eye());
  vec3 behind = (eye() + Vq * ((TOP_Y - eye().y) / min(Vq.y, -1e-4))).z < -180.0 ? BED : TOP;
  float limb = smoothstep(0.75, 1.0, f);
  vec3 c = mix(behind, mix(JADE, DEEP, limb) * lvl, mix(0.3, 0.9, limb));
  // the inside of the wall away from the lantern: a crescent at 1.2:1
  c *= 1.0 + 0.1 * smoothstep(0.1, 0.6, -nl) * smoothstep(0.45, 0.65, f) * (1.0 - smoothstep(0.68, 0.82, f));
  return mix(c, RAIN, fig);
}
`,
    // a transparent thing casts coloured light: jade on the plinth for 30 mm, in place of the even glow
    glow: 'c = mix(c, JADE, 0.2 * (1.0 - smoothstep(uDisc.w, uDisc.w + 30.0, r)) * step(abs(P.y - uDisc.y + 20.0), 30.0) * step(uDisc.w, r));',
  },
  // B, Stone: scattering. Its colour is light held inside it; the skin is matte; nothing is seen through it.
  b: {
    line: false,
    head: /* glsl */ `// Dense stone at the well opens into a broader scattering shoulder on the far arc.
vec3 bTop(vec2 q, float r, float ru, float tw, vec3 pl, float lvl) {
  float arc = smoothstep(-0.55, 0.95, -tw);
  float shoulder = smoothstep(mix(0.77, 0.48, arc), 0.99, r / uDisc.w);
  float well = smoothstep(1.27 * LABEL_R, 1.52 * LABEL_R, r);
  vec3 core = mix(mix(DEEP, BTONE, 0.50), BTONE, well) * lvl;
  float figure = cos(2.0 * (atan(q.y, q.x) + uSpin));
  core *= 1.0 + 0.06 * figure * well * (1.0 - shoulder);
  float path = mix(3.4, mix(1.55, 0.45, arc), shoulder);
  float scatter = exp(-path);
  vec3 litStone = mix(JADE, MILK, mix(0.58, 0.82, arc)) * lvl;
  vec3 stoneColor = mix(core, litStone, scatter);
  // Only the overhang admits light from the plinth beyond the mat.
  float overhang = smoothstep(MAT_R - 1.0, MAT_R + 1.0, ru);
  return mix(stoneColor, pl * mix(vec3(1.0), JADE, 0.28), 0.34 * scatter * overhang);
}
`,
    stone: /* glsl */ `${OPEN}
  if (top) {
    // the rim's side is the top's outermost tone: no line or step parts them
    vec3 c = bTop(q, min(r, uDisc.w), ru, tw, pl, lvl);
    if (N.y < 0.9) return c;
    // the gaps are incised; the well round the label
    c *= (1.0 - 0.15 * gap) * (1.0 - 0.1 * (1.0 - smoothstep(1.3 * LABEL_R - 2.0, 1.3 * LABEL_R + 2.0, r)));
    if (distance(tok, JADE) < 0.02) c = mix(c, JADE, 0.3);
    return c * (1.0 - 0.15 * sh);
  }
  // the gourd, one law: the lit side on a wrap; the shade side 0.6 of it and deeper in colour; the far limb rising to 0.8
  vec3 deep = mix(BTONE, JADE, 0.45);
  float w = clamp((nl + 0.5) / 1.5, 0.0, 1.0);
  // (R44, by night only: the lit side from 0.85 + 0.15 w to 0.70 + 0.12 w and the milk under half of itself, so the gourd reads second to the disc; uDark is fixed when the program is built, so each mix is one constant)
  vec3 c = mix(deep * 0.6, BTONE * (mix(0.85, 0.70, uDark) + mix(0.15, 0.12, uDark) * w), smoothstep(0.1, 0.6, w));
  c = mix(c, deep * 0.8, smoothstep(0.8, 1.0, f) * smoothstep(0.0, 0.4, -nl));
  if (uLk.z > 0.5) {
    // Approximate the view chord at this latitude of the lathed body.
    float radius = length(P.xz - uSpecB.xz);
    float chord = 2.0 * radius * sqrt(max(0.0, 1.0 - f * f));
    float scatter = exp(-chord / 36.0) * (1.0 - smoothstep(-0.65, 0.6, nl));
    c = mix(c, mix(JADE, MILK, 0.78), 0.64 * scatter);
  }
  // neck, waist and stalk are thin: the token all round
  c = mix(c, JADE, 0.8 * (1.0 - smoothstep(14.0, 34.0, length(P.xz - uSpecB.xz))));
  // Look through the skin at two depths in a cloudy layer on the shaded flank.
  vec3 bulb = vec3(P.x - uSpecB.x, P.y - TOP_Y, P.z - uSpecB.z);
  vec3 inward = refract(V, N, 1.0 / 1.6);
  float milk = 0.0;
  for (int i = 0; i < 2; ++i) {
    vec3 p = bulb + inward * (14.0 + 22.0 * float(i));
    float height = (p.y - 67.0) / 44.0;
    float fold = cloud(2.8 * p);
    vec3 grain = vec3(6.5 * p.x, 5.0 * p.y + 18.0 * fold, 3.5 * p.z);
    float density = mix(0.38, 0.17, uDark) + mix(0.14, 0.06, uDark) * cloud(grain);
    float across = p.x - (18.0 - 12.0 * height * height + 10.0 * fold);
    vec3 offset = vec3(across / mix(37.0, 22.0, smoothstep(-12.0, 12.0, across)), height, (p.z - 24.0) / 42.0);
    milk += exp(-dot(offset, offset)) * density;
  }
  float skin = smoothstep(18.0, 40.0, bulb.y) * (1.0 - smoothstep(105.0, 129.0, bulb.y));
  skin *= 1.0 - smoothstep(0.88, 0.99, f);
  // The slot's jade grip lies within the collar, 26 degrees off the front meridian.
  vec2 grip = abs(vec2(dot(bulb.xz, vec2(0.899, 0.438)) / 21.0, (bulb.y - 54.65) / 4.3));
  skin *= 1.0 - step(38.0, bulb.z) * (1.0 - smoothstep(1.0, 1.16, max(grip.x, grip.y)));
  c = mix(c, mix(JADE, MILK, 0.82), min(0.88, milk) * skin);
  return mix(c * lvl, RAIN, fig);
}
`,
    // the dark contact shadow as built, lifted in jade within 20 mm
    glow: 'c = mix(c, JADE, 0.12 * (1.0 - smoothstep(uDisc.w, uDisc.w + 20.0, r)) * step(abs(P.y - uDisc.y + 20.0), 30.0) * step(uDisc.w, r));',
  },
  // C, Frost: diffusion at the surface. A frosted face with a polished, clear rim.
  c: {
    line: false,
    tones: (pal) => ({ body: frost(pal), tone: frost(pal) }),
    stone: /* glsl */ `${OPEN}
  if (top) {
    if (N.y < 0.9) {
      // the rim, the only clear glass, in stripes across its height: a rain lip, a deep core, and in its lowest third (4u of rim or more) the plinth seen through
      float h = (uDisc.y - P.y) / DISC_H;
      vec3 e = h < 0.25 ? mix(BODY, RAIN, 0.75) : h > 0.67 && DISC_H > 4.0 * mmU ? mix(pl, DEEP, 0.35) : mix(DARK, DEEP, 0.75);
      // one glint on the lip, 8 degrees of arc on the lantern's bearing
      return mix(e * lvl, RAIN, step(h, 0.25) * smoothstep(0.9976, 0.9994, tw));
    }
    // frost blurs what is under it: the mat's edge a 14 mm ramp, the gaps faint, the arm's shadow soft; the ring round the label is the one polished window
    vec3 c = BODY * (1.0 - 0.042 * smoothstep(MAT_R - 7.0, MAT_R + 7.0, ru)) * (1.0 - 0.026 * gap) * (1.0 - 0.12 * ring);
    if (distance(tok, JADE) < 0.02) c = mix(c, MILK, 0.25);
    return c * lvl * (1.0 - 0.05 * sh);
  }
  // the gourd, a frosted bottle: pale, lit to shade on a wrap
  vec3 c = BODY * (0.92 + 0.08 * clamp((nl + 0.6) / 1.6, 0.0, 1.0));
  // round the limb a clear band 3u wide (the wall's thickness): the darker jade, a rain hair inside it on the lantern's side
  c = mix(c, RAIN, 0.7 * smoothstep(0.86, 0.88, f) * (1.0 - smoothstep(0.9, 0.92, f)) * step(0.0, nl));
  c = mix(c, DEEP, smoothstep(0.92, 0.94, f));
  // the neck under the stopper is polished: deep green, one upright rain glint
  float neck = 1.0 - smoothstep(14.0, 22.0, length(P.xz - uSpecB.xz));
  c = mix(c, mix(DEEP, JADE, 0.3), neck);
  c = mix(c, RAIN, neck * (1.0 - smoothstep(0.03, 0.06, abs(Nv.x + 0.35))));
  return mix(c * lvl, RAIN, fig);
}
`,
    // the caustic: a crescent beyond the disc away from the lantern, over 100 degrees of bearing: a 2 mm dark gap, a sharp inner edge, a 12 mm ramp out
    glow: '{ float d = r - uDisc.w; c = mix(c, mix(JADE, RAIN, 0.3), 0.32 * smoothstep(0.64, 0.8, -dot(normalize(P.xz - uDisc.xz), normalize(uL.xz - uDisc.xz + vec2(1e-3)))) * step(2.0, d) * (1.0 - smoothstep(8.0, 20.0, d)) * step(abs(P.y - uDisc.y + 20.0), 30.0)); }',  },
}
