// Direction 04 amendment 03 §5: the bamboo's shadow on the frosted glass, grown. A culm, its nodes, two or three arching
// branches from a node, two to five twigs on a branch, three to seven leaves standing alternately along a twig, the end
// leaf the longest: never rays from one point. Every twig is grown from its own seed and none is drawn twice. In the
// wall's own axes, mm (x along it, height over the floor). No three.js here: the print pass (light.ts) draws it.

const rnd = (n: number) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x) }
/** the masses: each culm's foot (x). Six, 640 to 700 mm apart: each mass is 400 mm wide at most, so 250 mm or more of bare glass lies between two */
const MASSES = [-1560, -860, -200, 480, 1140, 1780]
/** a culm's shadow: its foot (x), its lean (mm a mm: 2 to 6 degrees, no two alike), its half width (20 to 45 mm wide) */
export const CULMS: [number, number, number][] = MASSES.map((x, m) => [x + (rnd(m + 0.3) - 0.5) * 60, (m % 2 ? -1 : 1) * (0.035 + 0.07 * rnd(m + 0.7)), 10 + 12 * rnd(m + 1.1)])
/**
 * A twig: its base (x, height), its bearing (rad), its length (80 to 200 mm); its depth behind the glass (20 to 400 mm:
 * the edge's ramp and the tone), its seed, its leaves (3 to 7); and where the branch comes from (the twig before it, or the node).
 */
export type Twig = { at: [number, number]; ang: number; len: number; depth: number; seed: number; leaves: number; from: [number, number]; short?: number }
const TALL_TWIGS: Twig[] = MASSES.flatMap((_, m) => {
  const [x0, lean] = CULMS[m]
  const out: Twig[] = []
  // two or three nodes of the culm bear branches, 180 to 300 mm apart, in the band the lens sees (to 1,150 mm)
  const nodes = 2 + (m % 2)
  let h = 1130 - 120 * rnd(m + 2.3)
  for (let n = 0; n < nodes; n++) {
    const node: [number, number] = [x0 + lean * h, h]
    const branches = 2 + Math.floor(1.99 * rnd(m * 7 + n + 0.5))
    for (let b = 0; b < branches; b++) {
      const k = m * 131 + n * 17 + b * 5 + 1
      const side = (b + n) % 2 ? -1 : 1
      // it leaves the node steeply and arches over: 300 to 520 mm long, never more than 200 mm from the culm
      const [len, a0] = [300 + 220 * rnd(k), ((52 + 22 * rnd(k + 1)) * Math.PI) / 180]
      const on = (t: number): [number, number] => [node[0] + side * len * Math.cos(a0) * t * (1 - 0.25 * t), node[1] + len * (Math.sin(a0) * t - 0.7 * t * t)] // (0.7: at 1.15 the branches hung like a willow's)
      const twigs = 2 + Math.floor(2.99 * rnd(k + 2)) // (two to four: five gave 22.6% of the wall in view; 14 to 22 asked)
      // a third of the masses near the glass, a third far
      const depth = [20 + 60 * rnd(k + 3), 150 + 110 * rnd(k + 3), 330 + 70 * rnd(k + 3)][(m + n + b) % 3]
      let from = node
      for (let i = 0; i < twigs; i++) {
        const t = (i + 0.7 + 0.3 * rnd(k + i * 3 + 4)) / twigs
        const at = on(t)
        const ahead = on(Math.min(1.05, t + 0.05))
        // along the branch's own run there, turned 10 to 35 degrees outward and down
        const ang = Math.atan2(ahead[1] - at[1], ahead[0] - at[0]) - side * (0.17 + 0.44 * rnd(k + i * 3 + 5)) * (i % 2 ? -0.6 : 1)
        out.push({ at, ang, len: 80 + 120 * rnd(k + i * 3 + 6), depth, seed: 1 + out.length * 7.31 + m * 101, leaves: 3 + Math.floor(4.99 * rnd(k + i * 3 + 7)), from })
        from = at
      }
    }
    h -= 180 + 120 * rnd(m * 3 + n + 5.1)
  }
  return out
})

/**
 * Direction 04 amendment 09 §5 (the owner: "Add more short bamboos on the screen, keep the ones already here.", "7A"): young culms as shadows on the
 * glass, in groves that rise from the wall's foot; nearer the glass than the tall ones, so a step sharper and darker. A grove: where it stands (x of
 * its first culm, mm along the wall), whether it stands in the 16:9 frame (the others are the field a wider frame adds: one for each 480u), and its
 * culms' heights (mm; 120 to 240u at MAIN's pose, no two in a grove within 12%).
 * At MAIN's pose a mm of the wall is 0.455 px along it and 0.47 px up; the wall's foot is at y 540u and x 915u is the wall's 0.
 */
// (the tone is how far the wall falls toward its shade there, the tall ones' nearest leaf 1. By night the wall's own light runs from 0.052 beside the
// lantern to 0.019 at the right, and one tone printed 1.72:1, 1.36:1 and 1.22:1 in three groves: so by night it goes by the place along the wall)
export const SHORT_TONE = { day: 1.55, night: { lantern: 0.52, left: 1.05, right: 1.7 }, culm: 0.88 }
export const GROVES: { x: number; wide?: boolean; heights: number[] }[] = [
  { x: -1450, heights: [310, 480, 390, 260] }, // left of the crate
  { x: -430, heights: [430, 290, 360] }, // across the subject's width (07 §4: 1.10:1 there, by the pass's own rule)
  { x: 715, heights: [290, 430, 360] }, // between the lantern and the kettle
  { x: 1560, heights: [390, 260, 480, 310] }, // where the stems stood (its tops at y 314u: 250u or lower asked)
  { x: -2700, wide: true, heights: [360, 430, 290] },
  { x: -3800, wide: true, heights: [290, 430, 360] },
  { x: 2900, wide: true, heights: [430, 290, 360] },
  { x: 4000, wide: true, heights: [360, 290, 430] },
]
/** a short culm's shadow: its foot (x), its lean, its half width (0.5 to 0.7 of the tall canes': 12 to 18 mm wide), its height */
export const SHORT: [number, number, number, number][] = GROVES.flatMap((g, i) => g.heights.map((h, c): [number, number, number, number] => [g.x + c * (62 + 22 * rnd(i * 9 + c + 0.2)), (c % 2 ? -1 : 1) * (0.02 + 0.07 * rnd(i * 5 + c + 0.6)), 6 + 3 * rnd(i * 3 + c + 1.4), h]))
/** one or two sprays of three to five leaves in a short culm's top third (03 §5's leaf shapes, 0.65 of their length) */
const SHORT_TWIGS: Twig[] = SHORT.flatMap(([x, lean, , H], c) => Array.from({ length: 1 + (c % 2) }, (_, i): Twig => {
  const k = 4000 + c * 13 + i * 5
  const h = H * (0.72 + 0.22 * rnd(k) - 0.1 * i)
  const side = (c + i) % 2 ? -1 : 1
  const a = 0.6 + 0.45 * rnd(k + 1)
  return { at: [x + lean * h, h], ang: side > 0 ? a : Math.PI - a, len: 55 + 35 * rnd(k + 2), depth: 20, seed: 900 + k * 1.37, leaves: 3 + Math.floor(2.99 * rnd(k + 3)), from: [x + lean * (h - 14), h - 14], short: 1 }
}))
export const TWIGS: Twig[] = [...TALL_TWIGS, ...SHORT_TWIGS]

/**
 * Amendment 07 §2 (run 7): where the tea view's crown is read off the grown bamboo, in the wall's own axes: the top node of the fourth mass. Its sprays
 * alone (no culm) are laid on the far water as the crown's reflection.
 */
export const CROWN_AT: [number, number] = (() => { const h = 1130 - 120 * rnd(3 + 2.3); return [CULMS[3][0] + CULMS[3][1] * h, h] })()

/**
 * r26 (speed): the shadow was worked out for every twig and every leaf at every pixel of the frame: 16 ms of a 20 ms frame at 1920 x 1080 (a test inside the
 * loop saves nothing: the compiler works every twig out and then chooses). So each twig is drawn only over its own box on the frame (passes.ts lays the
 * boxes; the brightest wins, as `max` did). This is a twig's whole reach in the wall's axes: its foot (x, height over the floor), and a radius that holds
 * its branch, its leaves (175 mm past its tip), its ramp, its 6 mm of sway and 1 mm for the rounding of the shader's tables; and whether it stands in the
 * tea view's crown (which is laid on the water by another rule: such a twig is drawn over the whole frame there).
 */
export const TWIG_REACH: [number, number, number, boolean][] = TWIGS.map((t) => {
  const r = Math.max(t.len + 175, Math.hypot(t.from[0] - t.at[0], t.from[1] - t.at[1])) + 6 + 0.12 * t.depth + 7
  return [t.at[0], t.at[1], r, Math.abs(t.at[0] - CROWN_AT[0]) <= 330 + r && t.at[1] >= CROWN_AT[1] - 150 - r && t.at[1] <= CROWN_AT[1] + 700 + r]
})

const f1 = (n: number) => n.toFixed(1)
/** the GLSL of the shadow: `culms(w)` and `twig(i, w)`: how far the wall at a place of itself (mm) falls toward bed (1: a leaf 20 mm behind the glass); the shadow is the larger of the culms' and every twig's. Needs `hash`, `FLOOR_Y`, `uLk`. */
export const BAMBOO_GLSL = /* glsl */ `
const vec3 CULM[${CULMS.length}] = vec3[${CULMS.length}](${CULMS.map((c) => `vec3(${f1(c[0])}, ${c[1].toFixed(3)}, ${f1(c[2])})`).join(', ')});
const vec4 TWA[${TWIGS.length}] = vec4[${TWIGS.length}](${TWIGS.map((t) => `vec4(${f1(t.at[0])}, ${f1(t.at[1])}, ${t.ang.toFixed(3)}, ${f1(t.len)})`).join(', ')});
const vec4 SHORT[${SHORT.length}] = vec4[${SHORT.length}](${SHORT.map((c) => `vec4(${f1(c[0])}, ${c[1].toFixed(3)}, ${f1(c[2])}, ${f1(c[3])})`).join(', ')});
// (w: 0 a tall culm's twig; 1 a short culm's spray: its tone shortK, its ramp half, its leaves 0.65 as long)
const vec4 TWB[${TWIGS.length}] = vec4[${TWIGS.length}](${TWIGS.map((t) => `vec4(${f1(t.depth)}, ${t.seed.toFixed(2)}, ${f1(t.leaves)}, ${(t.short ?? 0).toFixed(2)})`).join(', ')});
const vec2 TWC[${TWIGS.length}] = vec2[${TWIGS.length}](${TWIGS.map((t) => `vec2(${f1(t.from[0] - t.at[0])}, ${f1(t.from[1] - t.at[1])})`).join(', ')});
// a short culm's tone at a place along the wall (1.18 to 1.25:1 against the wall asked)
float shortK(float x) { return uDark > 0.5 ? mix(${SHORT_TONE.night.lantern.toFixed(2)}, ${SHORT_TONE.night.right.toFixed(2)}, smoothstep(800.0, 1700.0, x)) + ${(SHORT_TONE.night.left - SHORT_TONE.night.lantern).toFixed(2)} * smoothstep(-400.0, -1350.0, x) : ${SHORT_TONE.day.toFixed(2)}; }
// 0: the culms are left out (the tea view's crown on the water is sprays alone)
float gCulm = 1.0;
float culms(vec2 w) {
  float b = 0.0;
  float h = w.y - FLOOR_Y;
  for (int i = 0; i < ${CULMS.length}; i++) {
    vec3 c = CULM[i];
    // a node: two close lines every 180 to 300 mm
    float m = mod(h + 97.0 * float(i), 210.0 + 23.0 * float(i)) - 100.0;
    float node = smoothstep(0.0, 2.0, abs(abs(m) - 5.0) - 1.2);
    b = max(b, 0.3 * gCulm * node * (1.0 - smoothstep(c.z - 6.0, c.z + 6.0, abs(w.x - c.x - c.y * h))));
  }
  // amendment 09 §5: the short culms: half the tall ones' ramp, a node every 96 to 123 mm, tapering to the tip over the last fifth
  for (int i = 0; i < ${SHORT.length}; i++) {
    vec4 c = SHORT[i];
    float m = mod(h + 31.0 * float(i), 96.0 + 9.0 * float(i % 4)) - 48.0;
    float node = smoothstep(0.0, 1.5, abs(abs(m) - 3.0) - 0.8);
    float hw = c.z * min(1.0, (c.w - h) / (0.2 * c.w));
    b = max(b, ${SHORT_TONE.culm.toFixed(2)} * shortK(w.x) * gCulm * node * step(0.0, h) * (1.0 - smoothstep(hw - 3.0, hw + 3.0, abs(w.x - c.x - c.y * h))));
  }
  return b;
}
float twig(int i, vec2 w) {
  float b = 0.0;
  {
    vec4 A = TWA[i];
    vec4 B = TWB[i];
    vec2 e = TWC[i];
    float ramp = (6.0 + 0.12 * B.x) * (B.w > 0.0 ? 0.5 : 1.0);
    // (amendment 09 §5: no sway in here: the target is printed once and the print pass's read of it is offset)
    vec2 q0 = w - vec2(A.x, FLOOR_Y + A.y);
    float reach = max(A.w + 175.0, length(e)) + ramp;
    if (dot(q0, q0) > reach * reach) return b;
    // 1.45:1 on the wall at 20 mm behind the glass, 1.1:1 at 400
    float tone = B.w > 0.0 ? shortK(w.x) : mix(1.0, 0.22, clamp((B.x - 20.0) / 380.0, 0.0, 1.0));
    // the branch's run from the twig before it (5 mm), and the twig (3 mm)
    vec2 dT = vec2(cos(A.z), sin(A.z));
    float sdB = length(q0 - e * clamp(dot(q0, e) / dot(e, e), 0.0, 1.0)) - 2.5;
    float sdT = length(q0 - dT * clamp(dot(q0, dT), 0.0, A.w)) - 1.5;
    b = max(b, 0.85 * tone * (1.0 - smoothstep(-0.5 * ramp, 0.5 * ramp, min(sdB, sdT))));
    for (int j = 0; j < 7; j++) {
      if (float(j) >= B.z) break;
      float k = B.y + float(j) * 3.7;
      bool last = float(j) > B.z - 1.5;
      // alternately along the twig; the end leaf at its tip, the longest, along the twig
      float sgn = mod(float(j), 2.0) < 0.5 ? 1.0 : -1.0;
      float ang = last ? A.z + (hash(k + 2.0) - 0.5) * 0.3 : A.z + sgn * (0.35 + 0.52 * hash(k + 2.0));
      // drooping 10 to 30 degrees toward the ground
      float dd = atan(sin(-1.5708 - ang), cos(-1.5708 - ang));
      ang += sign(dd) * min(abs(dd), 0.17 + 0.35 * hash(k + 4.0));
      // 70 to 160 mm; one in four is turned toward the lens (40 to 70% of its length)
      float len = (last ? 125.0 + 35.0 * hash(k + 5.0) : 70.0 + 70.0 * hash(k + 5.0)) * (hash(k + 9.0) < 0.25 ? 0.4 + 0.3 * hash(k + 10.0) : 1.0) * (B.w > 0.0 ? 0.65 : 1.0);
      vec2 d = vec2(cos(ang), sin(ang));
      // (its stalk, 6 mm, stands between the twig and the blade)
      vec2 o = q0 - dT * A.w * (last ? 1.0 : (float(j) + 0.35 + 0.3 * hash(k)) / B.z) - d * 6.0;
      float s = dot(o, d) / len;
      float sc = clamp(s, 0.0, 1.0);
      // bent 5 to 15 degrees along its midrib
      float side = o.x * d.y - o.y * d.x - (hash(k + 8.0) < 0.5 ? -1.0 : 1.0) * (0.045 + 0.085 * hash(k + 11.0)) * len * sc * sc;
      // lance-shaped and lopsided: widest 32% from its rounded base, the last two thirds a long point; 7:1 to 11:1
      float prof = sc < 0.32 ? sqrt(1.0 - (1.0 - sc / 0.32) * (1.0 - sc / 0.32)) : pow(1.0 - (sc - 0.32) / 0.68, 1.25);
      float sd = max(abs(side) - 0.5 * len / (7.0 + 4.0 * hash(k + 6.0)) * prof * (side > 0.0 ? 1.18 : 0.82), max(-s, s - 1.0) * len);
      if (s < 0.0 && s > -6.0 / len) sd = min(sd, abs(side) - 0.8);
      b = max(b, tone * (1.0 - smoothstep(-0.5 * ramp, 0.5 * ramp, sd)));
    }
  }
  return b;
}
`
