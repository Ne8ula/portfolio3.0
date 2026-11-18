// Redesign v4 treatment spike (throwaway). Imperative three.js, WebGL2.
//
// Three passes, all at SS x the drawing-buffer size, no MSAA, nearest sampling:
//   1. lit   - white Lambert + one key light + shadow map  -> lighting term (r), ground shadow (a)
//   2. aux   - MRT: world normal + view depth | albedo, object id, ink family
//   3. print - full-screen pass, SS x SS taps per pixel: line screen / flat tint / outline
//
// The app/** lint rule keeps three.js out of server-safe modules; this file is
// reached only through the 'use client' boundary in spike-client.tsx.
/* eslint-disable-next-line no-restricted-imports */
import * as THREE from 'three'

export type Treatment = 'screen' | 'line' | 'hybrid' | 'lit'

const SS = 2
const MODE: Record<Treatment, number> = { screen: 0, line: 1, hybrid: 2, lit: 3 }

// ink families the print pass switches on (0 = nothing drawn: bare sheet / ground shadow)
const STEEL = 1 // screened, jade-grey tints in line mode
const PAPERY = 2 // screened, paper tints in line mode
const DARK = 3 // slots, pulls, vinyl
const SPOT = 4 // solid jade spot ink
const TOP = 5 // flat desk-top tint, never screened
const GLOW = 6 // the lamp's printed light on the top
const HOLE = 7 // punched through: the sheet shows

const AUX_VERT = /* glsl */ `
out vec3 vN;
out float vD;
void main() {
  vN = mat3(modelMatrix) * normal; // spike: no non-uniform scale anywhere
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vD = -mv.z;
  gl_Position = projectionMatrix * mv;
}`

const AUX_FRAG = /* glsl */ `
precision highp float;
layout(location = 0) out highp vec4 oND;
layout(location = 1) out highp vec4 oAux;
uniform vec3 uAux; // albedo, id, family
uniform float uD0;
in vec3 vN;
in float vD;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  oND = vec4(n, vD - uD0);
  oAux = vec4(uAux, 1.0);
}`

const PRINT_VERT = /* glsl */ `
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`

const PRINT_FRAG = /* glsl */ `
precision highp float;
#define SS ${SS}
uniform sampler2D tLit;
uniform sampler2D tND;
uniform sampler2D tAux;
uniform vec2 uRes;     // drawing buffer, device px
uniform int uMode;     // 0 screen, 1 line, 2 hybrid, 3 lit debug
uniform float uPeriod; // line-screen period, device px
uniform float uPx;     // device px per CSS px

const vec3 PAPER = vec3(243.0, 240.0, 228.0) / 255.0;
const vec3 INK   = vec3(19.0, 37.0, 30.0) / 255.0;
const vec3 JADE  = vec3(14.0, 159.0, 110.0) / 255.0;
const vec3 TOPT  = vec3(207.0, 228.0, 213.0) / 255.0;
const vec3 GLOWT = vec3(225.0, 239.0, 227.0) / 255.0;
const vec3 STEELT = vec3(226.0, 238.0, 228.0) / 255.0;

float edgeAt(vec2 uv, float rad, vec4 a0, vec4 n0) {
  vec2 tx = 1.0 / (uRes * float(SS));
  float e = 0.0;
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.7853982;
    vec2 u = uv + vec2(cos(ang), sin(ang)) * rad * tx;
    vec4 a1 = textureLod(tAux, u, 0.0);
    vec4 n1 = textureLod(tND, u, 0.0);
    if (abs(a1.g - a0.g) > 0.5) e = 1.0;                                   // different part
    else if (a0.g > 0.5 && dot(n0.xyz, n1.xyz) < 0.75) e = 1.0;            // crease
    else if (a0.g > 0.5 && abs(n0.w - n1.w) > 0.04) e = 1.0;               // self-occlusion
  }
  return e;
}

// Ground shadow softened in the print pass (ground taps only, so the blur never
// pulls object pixels in): the screen then tapers its line weight at the edge.
float groundShadow(vec2 uv) {
  vec2 tx = 1.0 / uRes;
  float acc = 0.0;
  float n = 0.0;
  for (int j = -2; j <= 2; j++) {
    for (int i = -2; i <= 2; i++) {
      vec2 u = uv + vec2(float(i), float(j)) * 2.5 * uPx * tx;
      float g = textureLod(tAux, u, 0.0).g < 0.5 ? 1.0 : 0.0;
      acc += g * textureLod(tLit, u, 0.0).a;
      n += g;
    }
  }
  return n > 0.0 ? acc / n : 0.0;
}

// one tap; returns premultiplied colour
vec4 tap(vec2 uv, float row, float s) {
  vec4 lit = textureLod(tLit, uv, 0.0);
  vec4 a = textureLod(tAux, uv, 0.0);
  vec4 nd = textureLod(tND, uv, 0.0);
  int fam = int(a.b + 0.5);
  float tone = lit.r * a.r;

  if (uMode == 3) return fam == 0 ? vec4(0.0, 0.0, 0.0, lit.a * 0.5) : vec4(vec3(lit.r), 1.0);

  bool screened = uMode != 1;
  vec4 c;
  if (fam == 0) {
    if (screened) {
      float cov = clamp(2.6 * (uPeriod / 4.0) * s - row, 0.0, 1.0);
      c = vec4(INK * cov, cov);
    } else {
      float cov = 0.3 * step(0.5, lit.a); // flat tint, hard edge, antialiased by the SS taps
      c = vec4(INK * cov, cov);
    }
  } else if (fam == 4) {
    c = vec4(JADE, 1.0);
  } else if (fam == 5) {
    c = vec4(TOPT, 1.0);
  } else if (fam == 6) {
    c = vec4(GLOWT, 1.0);
  } else if (fam == 7) {
    c = vec4(0.0);
  } else if (screened) {
    // line weight carries tone: 0..period device px of ink, grown downward from
    // the top row of each period so a 1px line is one crisp row
    float w = a.r < 0.16 ? uPeriod : clamp(uPeriod * (1.0 - tone), 0.125 * uPeriod, 0.8125 * uPeriod);
    float cov = clamp(w - row, 0.0, 1.0);
    c = vec4(mix(PAPER, INK, cov), 1.0);
  } else {
    float lvl = lit.r > 0.62 ? 1.0 : (lit.r > 0.36 ? 0.72 : 0.46);
    vec3 base = fam == 1 ? STEELT : PAPER;
    c = vec4(mix(INK, base, a.r * lvl), 1.0);
  }

  float rad = uMode == 1 ? 0.75 : (uMode == 2 ? 0.5 : 0.0);
  if (rad > 0.0) c = mix(c, vec4(INK, 1.0), edgeAt(uv, rad * float(SS) * uPx, a, nd));
  return c;
}

void main() {
  vec2 p = floor(gl_FragCoord.xy);
  float row = mod(floor(uRes.y - gl_FragCoord.y), uPeriod);
  float s = groundShadow((p + 0.5) / uRes);
  vec4 acc = vec4(0.0);
  for (int j = 0; j < SS; j++) {
    for (int i = 0; i < SS; i++) {
      vec2 o = (vec2(float(i), float(j)) + 0.5) / float(SS);
      acc += tap((p + o) / uRes, row, s);
    }
  }
  gl_FragColor = acc / float(SS * SS);
}`

type Mat = THREE.Material | THREE.Material[]

function roundedRect(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  const P = Math.PI
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.absarc(x + w - r, y + r, r, -P / 2, 0, false)
  s.lineTo(x + w, y + h - r)
  s.absarc(x + w - r, y + h - r, r, 0, P / 2, false)
  s.lineTo(x + r, y + h)
  s.absarc(x + r, y + h - r, r, P / 2, P, false)
  s.lineTo(x, y + r)
  s.absarc(x + r, y + r, r, P, P * 1.5, false)
  return s
}

function buildScene(uD0: { value: number }) {
  const scene = new THREE.Scene()
  const litMat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  let nextId = 1

  const auxMat = (albedo: number, id: number, fam: number) =>
    new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: AUX_VERT,
      fragmentShader: AUX_FRAG,
      side: THREE.DoubleSide,
      uniforms: { uAux: { value: new THREE.Vector3(albedo, id, fam) }, uD0 },
    })

  // every part is its own id so the edge pass outlines it
  const add = (
    geo: THREE.BufferGeometry,
    fam: number,
    albedo: number,
    pos: [number, number, number],
    parent: THREE.Object3D = scene,
    id = nextId++,
  ) => {
    const m = new THREE.Mesh(geo, litMat)
    m.position.set(...pos)
    m.castShadow = fam !== GLOW && fam !== HOLE
    m.receiveShadow = true
    m.userData.lit = litMat
    m.userData.aux = auxMat(albedo, id, fam)
    parent.add(m)
    return m
  }
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d)
  const cyl = (r: number, h: number, seg = 32) => new THREE.CylinderGeometry(r, r, h, seg)

  // ── desk (x right, y up, z toward the viewer) ───────────────────────────
  const TOP_Y = 0.74
  const SLAB = 0.035
  const slabGeo = new THREE.ExtrudeGeometry(roundedRect(1.6, 0.78, 0.06), {
    depth: SLAB,
    bevelEnabled: false,
    curveSegments: 10,
  })
  slabGeo.rotateX(-Math.PI / 2)
  const slab = add(slabGeo, STEEL, 0.8, [0, TOP_Y - SLAB, 0])
  const slabId = (slab.userData.aux as THREE.ShaderMaterial).uniforms.uAux.value.y
  // group 0 = lids (linoleum, flat tint), group 1 = edge band (steel)
  slab.userData.aux = [auxMat(1, slabId, TOP), slab.userData.aux]
  add(box(1.4, 0.025, 0.03), STEEL, 0.7, [-0.05, TOP_Y - SLAB - 0.0125, 0.22]) // stiffening ribs
  add(box(1.4, 0.025, 0.03), STEEL, 0.7, [-0.05, TOP_Y - SLAB - 0.0125, -0.22])

  // right pedestal on a recessed plinth, three drawers with recessed slot pulls
  const PX = 0.55
  const PED_H = TOP_Y - SLAB - 0.09
  add(box(0.42, PED_H, 0.74), STEEL, 0.92, [PX, 0.09 + PED_H / 2, 0])
  add(box(0.37, 0.09, 0.67), STEEL, 0.55, [PX, 0.045, 0])
  let dy = 0.09 + PED_H - 0.014
  for (const h of [0.14, 0.14, 0.283]) {
    add(box(0.42, h, 0.012), STEEL, 1, [PX, dy - h / 2, 0.376]) // flush: no face narrower than two screen periods
    add(box(0.13, 0.022, 0.004), DARK, 0.12, [PX, dy - 0.04, 0.383])
    dy -= h + 0.012
  }

  // left inverted-U tube sled leg: one closed tube loop
  const loop = roundedRect(0.66, TOP_Y - SLAB - 0.038, 0.08).getSpacedPoints(200)
  if (loop[0].distanceTo(loop[loop.length - 1]) < 1e-4) loop.pop()
  const legCurve = new THREE.CatmullRomCurve3(
    loop.map((p) => new THREE.Vector3(-0.71, p.y + (TOP_Y - SLAB) / 2, p.x)),
    true,
  )
  add(new THREE.TubeGeometry(legCurve, 240, 0.019, 12, true), STEEL, 0.95, [0, 0, 0])

  // modesty panel with twelve vent slots and a cable port
  add(box(1.05, 0.4, 0.014), STEEL, 0.85, [-0.185, TOP_Y - SLAB - 0.2, -0.33])
  for (let i = 0; i < 12; i++) add(box(0.012, 0.085, 0.003), HOLE, 1, [-0.415 + i * 0.039, 0.6, -0.322])
  const port = add(new THREE.CircleGeometry(0.028, 24), HOLE, 1, [0.2, 0.42, -0.3225])
  port.castShadow = false

  // ── lamp: half-cylinder shade on one offset stem, lathed base, bead chain ─
  const LX = -0.5
  const LZ = -0.2
  const profile = [
    [0, 0],
    [0.085, 0],
    [0.085, 0.012],
    [0.062, 0.02],
    [0.03, 0.028],
    [0.016, 0.05],
    [0.011, 0.062],
  ].map(([r, y]) => new THREE.Vector2(r, y))
  add(new THREE.LatheGeometry(profile, 40), STEEL, 0.75, [LX, TOP_Y, LZ])
  add(cyl(0.01, 0.2, 16), DARK, 0, [LX, TOP_Y + 0.062 + 0.1, LZ])
  const arm = add(cyl(0.008, 0.08, 12), DARK, 0, [LX, TOP_Y + 0.268, LZ + 0.04])
  arm.rotation.x = Math.PI / 2
  const shadeGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.36, 32, 1, false, 0, Math.PI)
  shadeGeo.rotateZ(Math.PI / 2)
  add(shadeGeo, SPOT, 1, [LX, TOP_Y + 0.265, LZ + 0.08])
  add(cyl(0.0025, 0.09, 8), DARK, 0, [LX + 0.15, TOP_Y + 0.22, LZ + 0.13]) // pull chain: thin-part test
  add(new THREE.SphereGeometry(0.008, 12, 8), DARK, 0, [LX + 0.15, TOP_Y + 0.17, LZ + 0.13])

  // the lamp's light, printed on the top as a paler trapezoid (same id as the lid: no outline)
  const glow = new THREE.Shape()
  glow.moveTo(-0.68, 0.2)
  glow.lineTo(-0.32, 0.2)
  glow.lineTo(-0.1, -0.36)
  glow.lineTo(-0.76, -0.36)
  glow.closePath()
  const glowGeo = new THREE.ShapeGeometry(glow)
  glowGeo.rotateX(-Math.PI / 2)
  add(glowGeo, GLOW, 1, [0, TOP_Y + 0.0006, 0], scene, slabId)

  // ── turntable ────────────────────────────────────────────────────────────
  const TX = 0.0
  const TZ = 0.06
  const DECK_Y = TOP_Y + 0.06
  add(box(0.44, 0.06, 0.35), STEEL, 0.6, [TX, TOP_Y + 0.03, TZ])
  add(cyl(0.15, 0.018, 48), STEEL, 0.9, [TX - 0.04, DECK_Y + 0.009, TZ])
  add(cyl(0.146, 0.004, 48), DARK, 0.1, [TX - 0.04, DECK_Y + 0.02, TZ])
  add(cyl(0.05, 0.002, 32), SPOT, 1, [TX - 0.04, DECK_Y + 0.023, TZ])
  add(cyl(0.0035, 0.012, 8), DARK, 0, [TX - 0.04, DECK_Y + 0.03, TZ])
  add(cyl(0.026, 0.034, 24), STEEL, 0.8, [TX + 0.17, DECK_Y + 0.017, TZ - 0.12])
  const tone = new THREE.Group()
  tone.position.set(TX + 0.17, DECK_Y + 0.046, TZ - 0.12)
  tone.rotation.y = Math.atan2(-0.09, 0.17)
  scene.add(tone)
  const tube = add(cyl(0.0045, 0.25, 10), DARK, 0, [0, 0, 0.065], tone)
  tube.rotation.x = Math.PI / 2
  add(box(0.02, 0.008, 0.042), DARK, 0, [0, -0.003, 0.2], tone)
  const weight = add(cyl(0.014, 0.04, 16), STEEL, 0.5, [0, 0, -0.07], tone)
  weight.rotation.x = Math.PI / 2

  // ── crate with six upright sleeves ───────────────────────────────────────
  const CX = 0.55
  const CZ = -0.03
  const CW = 0.36
  const CD = 0.3
  const CH = 0.19
  const T = 0.012
  add(box(CW, T, CD), STEEL, 0.7, [CX, TOP_Y + T / 2, CZ])
  add(box(CW, CH, T), STEEL, 0.88, [CX, TOP_Y + CH / 2, CZ + CD / 2 - T / 2])
  add(box(CW, CH, T), STEEL, 0.88, [CX, TOP_Y + CH / 2, CZ - CD / 2 + T / 2])
  add(box(T, CH, CD - 2 * T), STEEL, 0.88, [CX - CW / 2 + T / 2, TOP_Y + CH / 2, CZ])
  add(box(T, CH, CD - 2 * T), STEEL, 0.88, [CX + CW / 2 - T / 2, TOP_Y + CH / 2, CZ])
  add(box(0.1, 0.028, 0.003), DARK, 0.1, [CX, TOP_Y + 0.135, CZ + CD / 2 + 0.001])
  const SLEEVE = 0.315
  const sleeveTone = [0.55, 0.9, 0.7, 0.98, 0.62, 0.96]
  const jitter = [0.004, -0.005, 0.002, -0.002, 0.006, 0]
  for (let i = 0; i < 6; i++) {
    const s = add(box(SLEEVE, SLEEVE, 0.005), PAPERY, sleeveTone[i], [
      CX + jitter[i],
      TOP_Y + T + SLEEVE / 2 + Math.abs(jitter[i]),
      CZ - 0.085 + i * 0.036,
    ])
    s.rotation.x = -0.1
    s.castShadow = false // the stack casts as one block (below): six thin plates cast a comb
    if (i === 5) {
      const art = add(new THREE.CircleGeometry(0.095, 40), DARK, 0.25, [0, 0.01, 0.0032], s)
      art.castShadow = false
    }
  }

  const stack = new THREE.Mesh(
    box(SLEEVE, SLEEVE, 0.185),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  )
  stack.position.set(CX, TOP_Y + T + SLEEVE / 2, CZ + 0.005)
  stack.rotation.x = -0.1
  stack.castShadow = true
  scene.add(stack)

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 1 }))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  // one key from upper left (slightly in front so the front face keeps a mid tone)
  // Lambert divides by pi, so intensities are pi-scaled lighting terms.
  scene.add(new THREE.AmbientLight(0xffffff, Math.PI * 0.3))
  const key = new THREE.DirectionalLight(0xffffff, Math.PI * 0.82)
  key.position.set(-0.45, 0.85, 0.28).multiplyScalar(6).add(new THREE.Vector3(0, 0.4, 0))
  key.target.position.set(0, 0.4, 0)
  key.castShadow = true
  key.shadow.mapSize.set(4096, 4096)
  const sc = key.shadow.camera
  sc.left = -1.8
  sc.right = 1.8
  sc.top = 1.8
  sc.bottom = -1.8
  sc.near = 1
  sc.far = 12
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.004
  scene.add(key, key.target)

  return { scene, ground }
}

const DESK_CORNERS: [number, number, number][] = []
for (const x of [-0.8, 0.8]) for (const y of [0, 0.74]) for (const z of [-0.39, 0.39]) DESK_CORNERS.push([x, y, z])
// lamp, crate and deck: what the 100% crop is centred on
const ITEM_CORNERS: [number, number, number][] = []
for (const x of [-0.7, 0.75]) for (const y of [0.74, 1.09]) for (const z of [-0.22, 0.26]) ITEM_CORNERS.push([x, y, z])

export function mountSpike(host: HTMLElement, treatment: Treatment): () => void {
  const canvas = document.createElement('canvas')
  host.appendChild(canvas)
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true, // rendered once, on demand; keep it for screenshots
  })
  renderer.setClearColor(0x000000, 0)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap

  const gl = renderer.getContext()
  const dbg = gl.getExtension('WEBGL_debug_renderer_info')
  const rendererString: string = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'no debug ext'

  const uD0 = { value: 0 }
  const { scene, ground } = buildScene(uD0)
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 10)

  const rtOpts = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true }
  const rtLit = new THREE.WebGLRenderTarget(4, 4, rtOpts)
  const rtAux = new THREE.WebGLRenderTarget(4, 4, { ...rtOpts, count: 2, type: THREE.HalfFloatType })

  const printMat = new THREE.ShaderMaterial({
    vertexShader: PRINT_VERT,
    fragmentShader: PRINT_FRAG,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
    uniforms: {
      tLit: { value: rtLit.texture },
      tND: { value: rtAux.textures[0] },
      tAux: { value: rtAux.textures[1] },
      uRes: { value: new THREE.Vector2() },
      uMode: { value: MODE[treatment] },
      uPeriod: { value: 4 },
      uPx: { value: 1 },
    },
  })
  const tri = new THREE.BufferGeometry()
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const quad = new THREE.Mesh(tri, printMat)
  quad.frustumCulled = false
  const printScene = new THREE.Scene()
  printScene.add(quad)
  const printCam = new THREE.Camera()

  const YAW = (24 * Math.PI) / 180
  const PITCH = (12 * Math.PI) / 180
  const target = new THREE.Vector3(0, 0.4, 0)
  const dir = new THREE.Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH))
  const v = new THREE.Vector3()

  const projectBox = (corners: [number, number, number][], w: number, h: number) => {
    let x0 = Infinity
    let x1 = -Infinity
    let y0 = Infinity
    let y1 = -Infinity
    for (const c of corners) {
      v.set(...c).project(camera)
      const x = ((v.x + 1) / 2) * w
      const y = ((1 - v.y) / 2) * h
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
      y0 = Math.min(y0, y)
      y1 = Math.max(y1, y)
    }
    return { x0, x1, y0, y1 }
  }

  const setPass = (aux: boolean) => {
    ground.visible = !aux
    scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (m.isMesh && m.userData.aux) m.material = (aux ? m.userData.aux : m.userData.lit) as Mat
    })
  }

  const render = () => {
    const w = host.clientWidth
    const h = host.clientHeight
    if (!w || !h) return
    // backing store = device pixels exactly (also at 125%/150% OS scaling), so
    // the screen period is a whole number of device rows and is never resampled
    const dpr = window.devicePixelRatio || 1
    const W = Math.round(w * dpr)
    const H = Math.round(h * dpr)
    renderer.setPixelRatio(1)
    renderer.setSize(W, H, false)
    canvas.style.width = `${w}px`
    canvas.style.height = `${h}px`
    rtLit.setSize(W * SS, H * SS)
    rtAux.setSize(W * SS, H * SS)

    // fit: desk 900px wide at 1080 tall (scales with height), centred 50% x / 56% y
    const want = Math.min(900 * (h / 1080), w * 0.7)
    let dist = 4.7
    camera.aspect = w / h
    camera.clearViewOffset()
    for (let i = 0; i < 5; i++) {
      camera.position.copy(target).addScaledVector(dir, dist)
      camera.near = Math.max(0.5, dist - 2.5)
      camera.far = dist + 2.5
      camera.lookAt(target)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)
      const b = projectBox(DESK_CORNERS, w, h)
      dist *= (b.x1 - b.x0) / want
    }
    const b = projectBox(DESK_CORNERS, w, h)
    camera.setViewOffset(w, h, (b.x0 + b.x1) / 2 - 0.5 * w, (b.y0 + b.y1) / 2 - 0.56 * h, w, h)
    camera.updateProjectionMatrix()
    uD0.value = dist - 2

    setPass(false)
    renderer.setRenderTarget(rtLit)
    renderer.clear()
    renderer.render(scene, camera)
    setPass(true)
    renderer.setRenderTarget(rtAux)
    renderer.clear()
    renderer.render(scene, camera)
    setPass(false)

    printMat.uniforms.uRes.value.set(W, H)
    printMat.uniforms.uPeriod.value = Math.max(2, Math.round(4 * dpr)) // ~4 CSS px, whole device rows
    printMat.uniforms.uPx.value = dpr
    renderer.setRenderTarget(null)
    renderer.clear()
    renderer.render(printScene, printCam)

    const desk = projectBox(DESK_CORNERS, w, h)
    const items = projectBox(ITEM_CORNERS, w, h)
    ;(window as unknown as { __v4spike?: unknown }).__v4spike = {
      ready: true,
      treatment,
      renderer: rendererString,
      desk: { width: desk.x1 - desk.x0, cx: (desk.x0 + desk.x1) / 2 / w, cy: (desk.y0 + desk.y1) / 2 / h },
      items: { cx: (items.x0 + items.x1) / 2, cy: (items.y0 + items.y1) / 2 },
    }
  }

  window.addEventListener('resize', render)
  render()

  return () => {
    window.removeEventListener('resize', render)
    delete (window as unknown as { __v4spike?: unknown }).__v4spike
    rtLit.dispose()
    rtAux.dispose()
    renderer.dispose()
    canvas.remove()
  }
}
