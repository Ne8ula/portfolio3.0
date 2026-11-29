// R43 (briefs/r43-drawing.md): the change of theme is shown as the room's own drawing. The lines are not laid by hand: they are read from what the
// print pass has just drawn of this frame (tND: each pixel's normal, depth and part), so a line stands only where an edge of the room is seen through
// the lens as it is: a part's outline, one thing before another, a fold. Nothing is drawn through a solid face and nothing is a box. Under the lines the
// frame's shading is lifted off into one flat ground. One program, one triangle over the printed frame on the canvas; no pass of the print reads it.
import * as THREE from 'three'

import type { Rgb } from './inks'

/**
 * The change's clock (feed-scene.ts `stepChange`), ms: `lift`, the scene that stands goes into its drawing; `rise`, the other theme comes up out of it.
 * By how far it has gone (0 the scene alone, 1 the drawing alone): `whole`, where the ground has taken the shading entirely; `quick`, the lines' strength
 * a unit of it (whole at 1 / quick); `ground`, from where the ground's own tone leaves for the middle of the two themes'. `line`: a line's width, CSS px.
 * `jade`: how far that middle is taken from the two beds' own grey to the palette's jade of the same exposure (feed-scene.ts `MID`; 0 the grey, 1 the
 * night wall's `glass` itself).
 */
export const WIRE = { lift: 120, rise: 150, whole: 0.8, quick: 3.2, ground: 0.35, line: 1.5, jade: 0.6 }
/** the points the kettle's handle is drawn through (the shader's `uBail`) */
const BAIL = 37

export function createWire(renderer: THREE.WebGLRenderer) {
  const tri = new THREE.BufferGeometry()
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  // briefs/r43-tea-drawing.md: the kettle's handle is no part (tea.ts `bail`: a path; the print lays a brush stroke along it, lines.ts), so the print's
  // tND holds no edge of it and the drawing had none: the kettle stood without its handle. Its path as the brush stroke's own chain has it on this frame
  // (the same lens, the same thirteen points) is drawn here as one line of the drawing's width, hidden by what stands before it as its stroke is.
  const bail = new Float32Array(BAIL * 3)
  let laid: readonly number[] | null = null
  const uniforms = {
    uBail: { value: bail },
    uBailBox: { value: new THREE.Vector4(1, 1, 0, 0) },
    tND: { value: null as THREE.Texture | null },
    uRes: { value: new THREE.Vector2(1, 1) },
    uReach: { value: new THREE.Vector2(0.5, 1) },
    uGround: { value: new THREE.Vector4() },
    uInk: { value: new THREE.Vector4() },
    uJade: { value: new THREE.Vector4() },
    uFlat: { value: new THREE.Vector2(-1, -1) },
    uShade: { value: 0 },
  }
  const mesh = new THREE.Mesh(tri, new THREE.ShaderMaterial({
    uniforms,
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.NormalBlending,
    vertexShader: /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `precision highp float;
uniform sampler2D tND; // the print's own (shaders.ts): view normal xy, view depth (m; negative: a mirror image), part id (negative: a mark; 0: none)
uniform vec2 uRes;     // the canvas, device px
uniform vec2 uReach;   // how far a line reaches to either side of an edge, device px (whole texels of tND)
uniform vec4 uGround;  // the ground; a: how much of it lies on the frame
uniform vec4 uInk;     // the lines; a: their strength
uniform vec4 uJade;    // the figure's lines; a: the figure's part id as a part (0: none)
uniform vec2 uFlat;    // the glass wall's part id and the ribbed panel's (the print's own uFlat; -1: none)
uniform float uShade;  // the lantern's paper's part id as a part (0: none)
uniform vec3 uBail[${BAIL}]; // the kettle's handle along its path: device px from the bottom-left, view depth (m)
uniform vec4 uBailBox; // the box it stands in, device px: min, max (max under min: no handle on this frame)

vec4 ndAt(vec2 p) {
  vec4 s = textureLod(tND, p / uRes, 0.0);
  if (s.z < 0.0) return vec4(0.0); // what the water mirrors is not drawn twice
  if (uJade.a > 0.5 && abs(s.w + uJade.a) < 0.5) s.w = uJade.a; // the figure's marks are a part here: ASK's subject has an outline
  // briefs/r43-lantern.md: the lantern's paper is a mark in the print (shaders.ts SHADE_BODY: its own id, negative: flat, no contour) and a part here:
  // the globe has its outline between cap and foot ring. One id throughout, so its ink collars and its tones draw no line within it.
  if (uShade > 0.5 && abs(s.w + uShade) < 0.5) s.w = uShade;
  return s;
}
vec3 nrm(vec4 s) { return vec3(s.xy, sqrt(max(0.0, 1.0 - dot(s.xy, s.xy)))); }
// the room's grounds: the floor and the field (no part), the glass wall, the ribbed panel. As in the print (shaders.ts: "the wall and the panel end in a
// tide line, not a drawn one"), none of them has an outline of its own: where two of them meet (the wall's foot on the floor, the panel's side on the
// wall, either's end on the field) no line is drawn, and none within one. What stands before a ground keeps its whole silhouette against it.
bool bare(float id) { return id < 0.5 || (id > uFlat.x - 0.5 && id < uFlat.y + 0.5); }
// an edge of the room between two taps: two parts (a mark carries none; two grounds none), one thing before another within a part (4 cm), a fold of
// some 65 degrees or more (a square edge; not the facets of a turned body, six or more to its round)
bool differ(vec4 a, vec4 b) {
  float ia = abs(a.w);
  float ib = abs(b.w);
  if (abs(ia - ib) > 0.5) return a.w > -0.5 && b.w > -0.5 && !(bare(ia) && bare(ib));
  if (bare(ia)) return false;
  if (abs(a.z - b.z) > 0.04) return true;
  return a.w > 0.5 && dot(nrm(a), nrm(b)) < 0.42;
}
// x: 1 where an edge passes within reach of this point; y: 1 where it is the figure's
vec2 edgeAt(vec2 p) {
  vec4 c = ndAt(p);
  vec4 l = ndAt(p - vec2(uReach.x, 0.0));
  vec4 r = ndAt(p + vec2(uReach.y, 0.0));
  vec4 d = ndAt(p - vec2(0.0, uReach.x));
  vec4 u = ndAt(p + vec2(0.0, uReach.y));
  if (!(differ(c, l) || differ(c, r) || differ(c, d) || differ(c, u))) return vec2(0.0);
  float id = uJade.a;
  bool fig = id > 0.5 && (abs(c.w - id) < 0.5 || abs(l.w - id) < 0.5 || abs(r.w - id) < 0.5 || abs(d.w - id) < 0.5 || abs(u.w - id) < 0.5);
  return vec2(1.0, fig ? 1.0 : 0.0);
}
// how much of this pixel the handle's line covers (asked inside its box only)
float bailAt(vec2 p) {
  if (p.x < uBailBox.x || p.y < uBailBox.y || p.x > uBailBox.z || p.y > uBailBox.w) return 0.0;
  float wide = 0.5 * (uReach.x + uReach.y) + 0.5; // (half the line and half a pixel: its edge is smooth)
  float best = 1.0e9;
  float depth = 0.0;
  for (int i = 0; i < ${BAIL - 1}; i++) {
    vec3 a = uBail[i];
    vec3 b = uBail[i + 1];
    vec2 ab = b.xy - a.xy;
    float t = clamp(dot(p - a.xy, ab) / max(dot(ab, ab), 1.0e-6), 0.0, 1.0);
    float d = distance(p, a.xy + ab * t);
    if (d < best) { best = d; depth = mix(a.z, b.z, t); }
  }
  if (best >= wide) return 0.0;
  // what stands before the handle hides it, as it hides its brush stroke (lines.ts: 15 mm of slack; 0: the floor or a mark, which hide nothing)
  float before = ndAt(p).z;
  if (before > 0.0 && before < depth - 0.015) return 0.0;
  return clamp(wide - best, 0.0, 1.0);
}
void main() {
  vec2 p = gl_FragCoord.xy;
  // (the four texels of tND under this pixel, each asked: a line's edge is as smooth as the print's own)
  vec2 e = edgeAt(p + vec2(-0.25, -0.25)) + edgeAt(p + vec2(0.25, -0.25)) + edgeAt(p + vec2(-0.25, 0.25)) + edgeAt(p + vec2(0.25, 0.25));
  float la = max(0.25 * e.x, bailAt(p)) * uInk.a;
  float a = 1.0 - (1.0 - uGround.a) * (1.0 - la);
  if (a <= 0.0) discard;
  vec3 tint = mix(uInk.rgb, uJade.rgb, e.x > 0.0 ? e.y / e.x : 0.0);
  gl_FragColor = vec4((uGround.rgb * uGround.a * (1.0 - la) + tint * la) / a, a);
}`,
  }))
  mesh.frustumCulled = false
  const [scene, cam] = [new THREE.Scene(), new THREE.Camera()]
  scene.add(mesh)
  // to the compiler as the scene is made (three hands it over without waiting): the first change of theme links nothing
  renderer.compile(scene, cam)

  /** the handle's chain (lines.ts `Chain.pts`: CSS px from the top-left, view depth) into `uBail`: `BAIL` points of the curve through its own, device px from the bottom-left; `h`: the canvas, device px; `reach`: half the line and a pixel, device px */
  const lay = (pts: readonly number[] | null, h: number, dpr: number, reach: number) => {
    laid = pts
    const n = pts ? Math.floor(pts.length / 3) : 0
    const box = uniforms.uBailBox.value.set(1, 1, 0, 0)
    if (!pts || n < 2) return
    box.set(Infinity, Infinity, -Infinity, -Infinity)
    for (let j = 0; j < BAIL; j++) {
      const t = (j / (BAIL - 1)) * (n - 1)
      const i = Math.min(n - 2, Math.floor(t))
      const f = t - i
      for (let c = 0; c < 3; c++) {
        // (Catmull-Rom: the thirteen points are a round's, and twelve straight runs of them show as corners in a line this fine)
        const [a, b, d, e] = [pts[Math.max(0, i - 1) * 3 + c], pts[i * 3 + c], pts[(i + 1) * 3 + c], pts[Math.min(n - 1, i + 2) * 3 + c]]
        const at = 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f * f * f)
        bail[j * 3 + c] = c === 0 ? at * dpr : c === 1 ? h - at * dpr : at
      }
      box.set(Math.min(box.x, bail[j * 3]), Math.min(box.y, bail[j * 3 + 1]), Math.max(box.z, bail[j * 3]), Math.max(box.w, bail[j * 3 + 1]))
    }
    // (a first value that is no number would have three read the list as vectors and throw: no handle then, and the list is plain numbers again)
    if (!bail.every(Number.isFinite)) { bail.fill(0); return void box.set(1, 1, 0, 0) }
    box.set(box.x - reach, box.y - reach, box.z + reach, box.w + reach)
  }

  return {
    /**
     * Over the frame as printed. `nd`: the print's tND as this frame left it (`ss` texels of it a device px); `w`, `h`: the canvas, device px; `line`: a
     * line's width, device px; `cover` 0..1: how much of `ground` lies on the frame; `alpha` 0..1: the lines' strength; `figure`: the gourd's figure's part
     * id (its lines are `jade`; 0: none); `shade`: the lantern's paper's part id (lantern.ts `shadeId`; 0 or none: no outline of it); `flat`: the glass wall's part id and the ribbed panel's (screen.ts `ids`; none: no such part): with the floor,
     * the grounds no line is drawn between. All nought: nothing is drawn, the program and its buffer are only used once (the first change finds them warm).
     * `handle`: the kettle's handle as its brush stroke's chain has it on this frame (lines.ts `Chain.pts`; null: none stands), `dpr` device px a CSS px:
     * it is laid out again only when another chain is handed in (the strokes are laid anew when the lens or a part moved).
     */
    draw(v: { nd: THREE.Texture; ss: number; w: number; h: number; dpr: number; line: number; cover: number; alpha: number; ink: Rgb; jade: Rgb; ground: Rgb; figure: number; shade?: number; flat?: readonly [number, number]; handle: readonly number[] | null }) {
      // (a line of n texels: the lesser half before an edge, the greater after it)
      const n = Math.max(2, Math.round(v.line * v.ss))
      if (v.handle !== laid) lay(v.handle, v.h, v.dpr, n / v.ss / 2 + 1)
      uniforms.tND.value = v.nd
      uniforms.uRes.value.set(v.w, v.h)
      uniforms.uReach.value.set(Math.floor(n / 2) / v.ss, Math.ceil(n / 2) / v.ss)
      uniforms.uGround.value.set(v.ground[0], v.ground[1], v.ground[2], v.cover)
      uniforms.uInk.value.set(v.ink[0], v.ink[1], v.ink[2], v.alpha)
      uniforms.uJade.value.set(v.jade[0], v.jade[1], v.jade[2], Math.abs(v.figure))
      uniforms.uFlat.value.set(v.flat?.[0] ?? -1, v.flat?.[1] ?? -1)
      uniforms.uShade.value = Math.abs(v.shade ?? 0)
      const auto = renderer.autoClear
      renderer.setRenderTarget(null)
      renderer.autoClear = false
      renderer.render(scene, cam)
      renderer.autoClear = auto
    },
    dispose() {
      tri.dispose()
      ;(mesh.material as THREE.Material).dispose()
    },
  }
}
