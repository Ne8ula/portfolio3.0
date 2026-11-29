// Redesign v4 — render targets and the full-screen passes behind the print
// (structure moved from app/v4-spike/spike-scene.ts): lit (shadow mask), floor
// shadow bake, aux MRT, print. One frame per call, on demand. The shadow map and
// the two masks made from it are baked only when a caster or the camera moved.
import * as THREE from 'three'

import { TWIG_REACH } from './bamboo'
import { candidate } from './bakeoff'
import { PANE_VERT, fieldPassFrag, panePassFrag, tintPassFrag } from './cast'
import type { InkSwitch } from './bakeoff'
import { FLOOR_Y } from './desk'
import { INK_DARK, INK_LIGHT } from './inks'
import type { InkTheme, Palette } from './inks'
import type { JadeSwitch } from './jade'
import { LANTERN } from './lantern'
import { SCREEN, TWIG_VERT, bamPassFrag, lightMaskFrag, lightPrintFrag, waterPassFrag } from './light'
import { createLines } from './lines'
import { SHORE_REACH, shoreInkFrag } from './shore'
import { DRY, PRINT_FRAG, PRINT_VERT, SLITS, SS, STROKES, WALL_MEASURE_FRAG, inkPrintFrag } from './shaders'

/** Toward the key light (§5): upper left front. Shadows fall to +X and -Z. */
export const KEY = new THREE.Vector3(-0.55, 0.75, 0.37).normalize()
/** Ink look, light (direction 03 §2 one light): by day the light is the wall, its lit panel behind the deck: every cast shadow falls toward the camera and a little to the right. */
export const KEY_WALL = new THREE.Vector3(-0.4, 0.8, -0.6).normalize()

/** D03a G1: neutral floor ellipse, centre x/z and semiaxes in mm (1.1W, .7W). */
export const FLOOR_WASH = [470, 106, 825, 525] as const

/** What the ink look's glazes need from the camera and the lit parts (set at every layout). */
export type InkView = {
  /** device px per u */
  u: number
  cam: [number, number, number]
  /** the focal length, device px */
  focal: number
  ray0: [number, number, number]
  rayX: [number, number, number]
  rayY: [number, number, number]
  halo: [number, number, number, number]
  /** the lantern's depth before the lens, m (tND's unit) */
  haloD?: number
  /** amendment 04 §4: world to clip (16 numbers, column-major); the light on the frame, device px from the bottom-left; mm per device px at the subject and the sine of the lens's pitch */
  vp: number[]
  key: [number, number]
  mm: [number, number]
  /** amendment 11, candidate D: the aux depth's zero (kit.ts uD0), mm */
  d0: number
}

export function createPasses(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  look?: { theme: InkTheme; pal: Palette; grain?: boolean; ink?: InkSwitch | '4'; jade?: JadeSwitch },
  /** direction 04 amendment 01 §3: the aux materials' shared mirror flag (kit.ts `uMir`): with it the scene is drawn a second time under the water */
  uMir?: { value: number },
) {
  // R43: the theme is read where it is used: `retone` changes it under a scene that stands
  let dark = look?.theme === 'dark'
  /** direction 04: the site's picture (light.ts); the harness's `ink=0|a|c|d` keep the earlier pass */
  const d04 = look?.ink === '4'
  const linear = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }
  const nearest = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }
  const rtLit = new THREE.WebGLRenderTarget(4, 4, { ...linear, depthBuffer: true })
  const rtAux = new THREE.WebGLRenderTarget(4, 4, { ...nearest, depthBuffer: true, count: 3, type: THREE.HalfFloatType })
  rtAux.textures[1].type = THREE.UnsignedByteType // flat colour stays byte-exact
  rtAux.textures[2].type = THREE.UnsignedByteType // amendment 07: the parts' brush flags
  // amendment 07 §1(a): the brush line's ribbons, supersampled like the plate (the print pass box-filters them in one tap)
  const rtLine = new THREE.WebGLRenderTarget(4, 4, { ...linear, depthBuffer: false })
  const rtGround = new THREE.WebGLRenderTarget(4, 4, { ...linear, depthBuffer: false })
  // run 8: the bamboo's own pass (light.ts bamPassFrag), the size of the frame: r the wall's leaf shadow at each pixel, g the tea view's crown. Whole
  // floats where the context draws to them (the print pass took these numbers straight from the function until now), half floats elsewhere
  // (amendment 09 §5: read with an offset under a px a frame, so filtered where the context filters its type; else the sway goes by whole px)
  const bamFloat = renderer.extensions.has('EXT_color_buffer_float') && renderer.extensions.has('EXT_float_blend')
  const rtBam = d04 ? new THREE.WebGLRenderTarget(4, 4, { ...(!bamFloat || renderer.extensions.has('OES_texture_float_linear') ? linear : nearest), depthBuffer: false, format: THREE.RGFormat, type: bamFloat ? THREE.FloatType : THREE.HalfFloatType }) : null // (r26: the twigs are blended into it, the brighter winning: whole floats only where they blend)
  // the measure target's size (r26: the glow mask of this size is gone: nothing had read it since direction 04, and its 289 taps a pixel were most of a baked frame)
  const GLOW = { w: 480, h: 270 }
  // amendment 01 §A7 `info().wall`: the wall's zones, read on demand into a target of the glow mask's size
  const rtMeasure = look ? new THREE.WebGLRenderTarget(GLOW.w, GLOW.h, { ...nearest, depthBuffer: false }) : null

  // every mesh prints only its cast-shadow mask (alpha) in the lit pass
  const litMat = new THREE.ShadowMaterial({ opacity: 1, transparent: false, blending: THREE.NoBlending, side: THREE.DoubleSide })

  // the floor: seen only by the ground bake (layer 1)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(40000, 40000).rotateX(-Math.PI / 2),
    new THREE.ShadowMaterial({ opacity: 1, transparent: false, blending: THREE.NoBlending }),
  )
  ground.receiveShadow = true
  if (look) ground.position.y = FLOOR_Y // direction 02 §2: the tea table's floor
  ground.layers.set(1)
  scene.add(ground)

  // R43: the theme's one light: the lantern's spot by night, the wall's by day. Each is made when its theme is first wanted and kept; one stands in the scene
  const keyOf = () => {
    const key = dark ? new THREE.SpotLight(0xffffff, 1, 0, 1.45, 0, 0) : new THREE.DirectionalLight(0xffffff, 1)
    key.target.position.set(dark ? 470 : 200, dark ? FLOOR_Y : 300, dark ? 106 : -200)
    if (dark) key.position.set(LANTERN.x, LANTERN.y, LANTERN.z)
    else key.position.copy(key.target.position).addScaledVector(look ? KEY_WALL : KEY, 6000)
    key.castShadow = true
    key.shadow.mapSize.set(d04 ? 2048 : 4096, d04 ? 2048 : 4096)
    if (d04) key.shadow.radius = 2.5 // direction 04 §4: a shadow's edge is soft over 4 to 12u
    Object.assign(key.shadow.camera, dark ? { near: 1, far: 6000 } : { left: -2600, right: 2600, top: 2600, bottom: -2600, near: 1000, far: 12000 })
    key.shadow.bias = -0.00005
    key.shadow.normalBias = look ? 0 : 3
    key.layers.enableAll() // the ground bake's camera sees layer 1 only and still needs the light
    return key
  }
  let key = keyOf()
  const keys = new Map<boolean, typeof key>([[dark, key]])
  scene.add(key, key.target)

  const tri = new THREE.BufferGeometry()
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  // R43 (briefs/r43-cold-switch.md): the lit pass's material is worn by no mesh (it is the scene's override in that pass), and its program is the light's
  // kind: the spot's by night, the wall's by day. It was compiled and linked inside a theme's first frame, the page held for it. Two stand-ins wear it (one
  // that takes a shadow, one that does not: the two programs the pass draws with), so `compileAll` sends each theme's to the compiler ahead. Never drawn.
  const litProbe = new THREE.Scene()
  for (const takes of [true, false]) { const m = new THREE.Mesh(tri, litMat); m.receiveShadow = takes; litProbe.add(m) }
  const fsMat = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
    new THREE.ShaderMaterial({ vertexShader: PRINT_VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending })
  const shared = {
    tLit: { value: rtLit.texture },
    tND: { value: rtAux.textures[0] },
    tCol: { value: rtAux.textures[1] },
    tGround: { value: rtGround.texture },
    uRes: { value: new THREE.Vector2() },
    uPx: { value: 1 },
    uLamp: { value: 1 },
    uHot: { value: new THREE.Vector4(-1, -1, -1, -1) },
  }
  const lines = createLines({ tND: shared.tND, uRes: shared.uRes })
  const vec4s = (n: number) => Array.from({ length: n }, () => new THREE.Vector4())
  let printMat = look
    ? fsMat(d04 ? lightPrintFrag(look.pal, look.theme, FLOOR_Y, look.jade) : inkPrintFrag(look.pal, look.theme, FLOOR_Y, candidate(look.ink === 'a' || look.ink === 'c' || look.ink === 'd' ? look.ink : '0', look.pal, look.theme)), {
        ...shared,
        uU: { value: 1 },
        uDark: { value: dark ? 1 : 0 },
        uOnly: { value: 0 },
        uMeasureId: { value: 0 },
        uCam: { value: new THREE.Vector3() },
        uRay0: { value: new THREE.Vector3() },
        uRayX: { value: new THREE.Vector3() },
        uRayY: { value: new THREE.Vector3() },
        uFloor: { value: new THREE.Vector4(...FLOOR_WASH) },
        uFlat: { value: new THREE.Vector2(-1, -1) },
        uWall: { value: 1 },
        uPool: { value: new THREE.Vector4(0, 0, 0, 0) },
        uFocal: { value: 1 },
        uHalo: { value: new THREE.Vector4() },
        uHaloD: { value: 0 },
        uRig: { value: 0 },
        uVP: { value: new THREE.Matrix4() },
        uKey: { value: new THREE.Vector2() },
        uMm: { value: new THREE.Vector2(1, 1) },
        uKD0: { value: 0 },
        uL: { value: new THREE.Vector3().copy(key.position) },
        uAxis: { value: new THREE.Vector3(0, -1, 0) },
        uLk: { value: new THREE.Vector4(dark ? 1 : 0, 0, 0, 1) },
        uDisc: { value: new THREE.Vector4() },
        uSpin: { value: 0 },
        uFig: { value: new THREE.Vector4() },
        uKeep: { value: new THREE.Vector4() },
        uS: { value: new THREE.Vector3(0, -1, 0) },
        uValA: { value: new THREE.Vector3(0, -1e6, 0) },
        uValB: { value: new THREE.Vector3(1, -1e6, 0) },
        uWarmer: { value: new THREE.Vector3(0, -1e6, 0) },
        uPilot: { value: new THREE.Vector3(0, -1e6, 0) },
        uSpecA: { value: new THREE.Vector4() },
        uLeafA: { value: new THREE.Vector3(0, 1e6, 0) },
        uLeafB: { value: new THREE.Vector3(0, 1e6, 0) },
        uLeafC: { value: new THREE.Vector3(0, 1e6, 0) },
        uLeafD: { value: new THREE.Vector3(0, 1e6, 0) },
        uTea: { value: new THREE.Vector4() },
        uTeaC: { value: new THREE.Vector4(0, 0, 1, 0) },
        uSpecB: { value: new THREE.Vector4() },
        uArmA: { value: new THREE.Vector3(0, -1e6, 0) },
        uArmB: { value: new THREE.Vector3(1, -1e6, 0) },
        uFigHead: { value: new THREE.Vector4() },
        uFigWaist: { value: new THREE.Vector4() },
        uSlitA: { value: Array.from({ length: SLITS }, () => new THREE.Vector4()) },
        uSlitB: { value: Array.from({ length: SLITS }, () => new THREE.Vector4()) },
        uBandA: { value: vec4s(4) },
        uBandB: { value: vec4s(4) },
        tFlag: { value: rtAux.textures[2] },
        tLine: { value: rtLine.texture },
        tBam: { value: rtBam?.texture ?? null },
        uBamX: { value: 0 },
        uEdge: { value: new THREE.Vector4(0, 0, 0, 0) }, // (a Vector4's own w is 1: a ramp one px wide down both sides)
        uStage: { value: [2, 2, 2, 2] },
        uHaloStep: { value: 2 },
        uStrokeA: { value: vec4s(STROKES) },
        uStrokeB: { value: vec4s(STROKES) },
        uDryA: { value: vec4s(DRY) },
        uDryB: { value: vec4s(DRY) },
        uDryP: { value: vec4s(4) },
      })
    : fsMat(PRINT_FRAG, { ...shared, uPeriod: { value: 4 } })
  // the bamboo's pass reads the print pass's own uniform objects: the lens, the clock, the keep-outs, the tea view's crown
  let bamMat = rtBam && look ? fsMat(bamPassFrag(look.pal, look.theme, FLOOR_Y), Object.fromEntries(['uU', 'uCam', 'uRay0', 'uRayX', 'uRayY', 'uLk', 'uKeep', 'uS', 'uFigHead', 'uHalo', 'uTea', 'uTeaC'].map((k) => [k, printMat.uniforms[k]]))) : null
  // r26 (speed): the twigs, each a quad over its own box on the frame and over its mirror image's (bamboo.ts TWIG_REACH): 2 ms where the one pass took 16
  const twigRect = new THREE.InstancedBufferAttribute(new Float32Array(TWIG_REACH.length * 8), 4)
  const twigGeo = new THREE.InstancedBufferGeometry()
  twigGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], 3))
  twigGeo.setIndex([0, 1, 2, 2, 1, 3])
  twigGeo.setAttribute('aRect', twigRect)
  twigGeo.setAttribute('aTwig', new THREE.InstancedBufferAttribute(Float32Array.from({ length: TWIG_REACH.length * 2 }, (_, k) => k % TWIG_REACH.length), 1))
  twigGeo.instanceCount = TWIG_REACH.length * 2
  let twigMat = bamMat && look
    ? new THREE.ShaderMaterial({ vertexShader: TWIG_VERT, fragmentShader: bamPassFrag(look.pal, look.theme, FLOOR_Y, true), uniforms: bamMat.uniforms, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })
    : null
  const twigs = new THREE.Mesh(twigGeo, twigMat ?? undefined)
  twigs.frustumCulled = false
  const twigScene = new THREE.Scene()
  twigScene.add(twigs)
  const [wallCs, wallSn] = [Math.cos((SCREEN.yawDeg * Math.PI) / 180), Math.sin((SCREEN.yawDeg * Math.PI) / 180)]
  const twigAt = new THREE.Vector4()
  const lensNow = new THREE.Matrix4()
  /** how many times the bamboo's target was printed (amendment 09 §5's test: 1 over 10 s at rest), and what it was last printed for */
  let bamPrints = 0
  const BAM_KEYS = ['uU', 'uCam', 'uRay0', 'uRayX', 'uRayY', 'uKeep', 'uS', 'uFigHead', 'uHalo', 'uTea', 'uTeaC'] as const
  let bamFor: number[] = []
  const bamChanged = (W: number, H: number) => {
    const u = printMat.uniforms
    const now = [W, H, (u.uLk.value as THREE.Vector4).z, ...BAM_KEYS.flatMap((k) => { const v = u[k]?.value as number | { toArray(): number[] } | undefined; return v === undefined ? [] : typeof v === 'number' ? [v] : v.toArray() })]
    if (now.length === bamFor.length && now.every((n, i) => n === bamFor[i])) return false
    bamFor = now
    return true
  }
  /** each twig's box on the frame as the lens stands (clip space, 2 px let out), and its mirror image's in the water; the whole frame where the lens cuts the box, and in the tea view for a twig of the crown */
  const layTwigs = (W: number, H: number) => {
    lensNow.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const tea = (printMat.uniforms.uTea.value as THREE.Vector4).z > 0
    TWIG_REACH.forEach(([x, h, r, crown], i) => {
      for (const mirror of [0, 1]) {
        let box = [1, 1, -1, -1]
        let whole = !mirror && tea && crown
        for (const dx of [-r, r]) for (const dh of [-r, r]) {
          twigAt.set(wallCs * (x + dx) - wallSn * SCREEN.z, FLOOR_Y + (mirror ? -1 : 1) * (h + dh), wallSn * (x + dx) + wallCs * SCREEN.z, 1).applyMatrix4(lensNow)
          if (twigAt.w <= camera.near) whole = true
          else box = [Math.min(box[0], twigAt.x / twigAt.w), Math.min(box[1], twigAt.y / twigAt.w), Math.max(box[2], twigAt.x / twigAt.w), Math.max(box[3], twigAt.y / twigAt.w)]
        }
        twigRect.array.set(whole ? [-1, -1, 1, 1] : [Math.max(-1, box[0] - 4 / W), Math.max(-1, box[1] - 4 / H), Math.min(1, box[2] + 4 / W), Math.min(1, box[3] + 4 / H)], (mirror * TWIG_REACH.length + i) * 4)
      }
    })
    twigRect.needsUpdate = true
  }
  // run 8: the capture tooling's masks (`setOnly`) are a program of their own (light.ts lightMaskFrag), built when the first is asked for
  let maskMat: THREE.ShaderMaterial | null = null
  const measureMat = look
    ? fsMat(WALL_MEASURE_FRAG, { tCol: shared.tCol, uRes: { value: new THREE.Vector2(GLOW.w, GLOW.h) } })
    : null
  /**
   * Direction 04 amendment 09 §6 (the owner: "The Fog behind it feels cheap and fake.", "9A (Like blurred out of focus)"): the focus pass, three small
   * programs of their own (nothing of it is in the print fragment). The printed frame is taken to a quarter size, each tap weighed by how far out of
   * focus it stands (so what is sharp does not bleed into the soft room: no halo round the gourd), blurred once each way with nine taps, and mixed
   * back by depth: sharp within `near` m of the depth in focus, wholly soft from `far` m, one smoothstep between; what no mesh covers (the wall, the
   * water) and every mirror image is soft; the part `uKeep` (the card in flight) is sharp. Only run while `focus.k` is over 0.
   * The print itself is drawn to the canvas as ever and copied from there: drawn into a target of its own it is another variant of the print program
   * to three (the output's colour space is in its key), and that variant took 1.9 s to link on contact's first frame.
   */
  // (`step`: the taps stand 1.5 texels of the quarter frame apart, 6 px: a far lamp, a point, comes out a disc about 28 px across: 24 to 32u asked)
  const FOCUS = { near: 0.12, far: 0.6, step: 1.5, edge: 1.35 }
  const focus = { k: 0, depth: 0, keep: -1 }
  const FOCUS_K = /* glsl */ `
uniform sampler2D tND;
uniform vec3 uFocus; // the depth in focus (m), the pass's strength, the part kept sharp
uniform vec4 uFocusAt; // r27 run 5: the subject on the frame (its middle and radii, uv): outside it everything is soft, whatever its depth
uniform vec4 uFocusB; // amendment 11 section 1: a second patch kept sharp at any depth (the surface at the cartridge's heel): its middle and radii, uv
float softAt(vec2 uv) {
  vec4 nd = textureLod(tND, uv, 0.0);
  if (abs(abs(nd.a) - uFocus.z) < 0.5) return 0.0;
  if (abs(nd.a) < 0.5 || nd.b < 0.0) return 1.0;
  return min(max(smoothstep(${FOCUS.near.toFixed(2)}, ${FOCUS.far.toFixed(2)}, abs(nd.b - uFocus.x)), smoothstep(1.0, ${FOCUS.edge.toFixed(2)}, length((uv - uFocusAt.xy) / uFocusAt.zw))), smoothstep(1.0, ${FOCUS.edge.toFixed(2)}, length((uv - uFocusB.xy) / uFocusB.zw)));
}`
  let printed: THREE.FramebufferTexture | null = null
  const tPrint = { value: null as THREE.Texture | null }
  const rtSoft = look ? [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { ...linear, depthBuffer: false, type: THREE.HalfFloatType })) : null
  const uFocus = { value: new THREE.Vector3() }
  const uFocusAt = { value: new THREE.Vector4(0.5, 0.5, 1e6, 1e6) }
  const uFocusB = { value: new THREE.Vector4(-9, -9, 1e-6, 1e-6) }
  const focusDown = rtSoft && fsMat(/* glsl */ `precision highp float;
uniform sampler2D tPrint;
uniform vec2 uRes;${FOCUS_K}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 at = uv + (vec2(float(i % 2), float(i / 2)) - 0.5) * 2.0 / (4.0 * uRes);
    float k = softAt(at);
    sum += vec4(textureLod(tPrint, at, 0.0).rgb * k, k);
  }
  gl_FragColor = sum * 0.25;
}`, { tPrint, tND: shared.tND, uFocus, uFocusAt, uFocusB, uRes: { value: new THREE.Vector2() } })
  const focusBlur = rtSoft && fsMat(/* glsl */ `precision highp float;
uniform sampler2D tSoft;
uniform vec2 uStep;
uniform vec2 uRes;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec4 sum = textureLod(tSoft, uv, 0.0) * 0.2042;
  sum += (textureLod(tSoft, uv + uStep, 0.0) + textureLod(tSoft, uv - uStep, 0.0)) * 0.1802;
  sum += (textureLod(tSoft, uv + 2.0 * uStep, 0.0) + textureLod(tSoft, uv - 2.0 * uStep, 0.0)) * 0.1238;
  sum += (textureLod(tSoft, uv + 3.0 * uStep, 0.0) + textureLod(tSoft, uv - 3.0 * uStep, 0.0)) * 0.0663;
  sum += (textureLod(tSoft, uv + 4.0 * uStep, 0.0) + textureLod(tSoft, uv - 4.0 * uStep, 0.0)) * 0.0276;
  gl_FragColor = sum;
}`, { tSoft: { value: rtSoft[0].texture }, uStep: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2() } })
  const focusMix = rtSoft && fsMat(/* glsl */ `precision highp float;
uniform sampler2D tPrint;
uniform sampler2D tSoft;
uniform vec2 uRes;${FOCUS_K}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec4 sharp = textureLod(tPrint, uv, 0.0);
  vec4 soft = textureLod(tSoft, uv, 0.0);
  gl_FragColor = vec4(mix(sharp.rgb, soft.rgb / max(soft.a, 0.001), softAt(uv) * uFocus.y * step(0.004, soft.a)), sharp.a);
}`, { tPrint, tSoft: { value: rtSoft[0].texture }, tND: shared.tND, uFocus, uFocusAt, uFocusB, uRes: shared.uRes })
  // owner direction 17: the water's pass. The printed frame is copied off the canvas (as the focus pass takes it: never printed into a target) and the
  // water's pixels are drawn again from that copy; every other pixel is left as printed. It reads the print pass's own uniform objects.
  let mirrored: THREE.FramebufferTexture | null = null
  const tMirror = { value: null as THREE.Texture | null }
  // run 20: the rain's rings as waves of the water's surface: each drop (x, z, world mm, its age s; under 0: none; its strength) and each pole's foot (x, z, 1)
  const uDrop = { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -1, 0)) }
  const uPole = { value: Array.from({ length: 4 }, () => new THREE.Vector3()) }
  let waterMat = d04 && look ? fsMat(waterPassFrag(look.pal, look.theme, FLOOR_Y, look.jade), { ...Object.fromEntries(['tND', 'tCol', 'tLine', 'uRes', 'uHot', 'uU', 'uCam', 'uRay0', 'uRayX', 'uRayY', 'uFocal', 'uL', 'uLk', 'uLeafA', 'uLeafB', 'uLeafC', 'uLeafD', 'uTea', 'uEdge'].map((k) => [k, printMat.uniforms[k]])), tPrint: tMirror, uDrop, uPole }) : null
  // R41 (cast.ts): three small programs blended onto the canvas after the print and the water: by day the water's light blue, the awning's panes, and
  // in ASK the field of light on the screen. They read the print pass's own uniform objects; the print fragment and the water's pass take nothing of them.
  const castMat = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
    new THREE.ShaderMaterial({ vertexShader: PRINT_VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, transparent: true, blending: THREE.NormalBlending })
  const uTint = { value: 1 }
  let tintMat = d04 && look && !dark ? castMat(tintPassFrag(look.pal, look.theme, FLOOR_Y), { ...printMat.uniforms, uTint }) : null
  const field = { uFA: { value: new THREE.Vector3() }, uFB: { value: new THREE.Vector3() }, uFld: { value: new THREE.Vector4() }, uSlot: { value: new THREE.Vector4() }, tFig: { value: null as THREE.Texture | null }, uFigBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uFigAt: { value: new THREE.Vector2() } }
  let fieldMat = d04 && look ? castMat(fieldPassFrag(look.pal, look.theme, FLOOR_Y), { ...printMat.uniforms, ...field }) : null
  // R42 (shore.ts): the stage's inscriptions mirrored in the water: the water pass's own surface, reading the ink's masks; blended over the water after it
  const shore = { tex: [null, null, null] as (THREE.CanvasTexture | null)[], src: [null, null, null] as (HTMLCanvasElement | null)[], uInkBox: { value: Array.from({ length: 3 }, () => new THREE.Vector4()) }, tInk: [0, 1, 2].map(() => ({ value: null as THREE.Texture | null })) }
  let shoreMat = waterMat && look ? castMat(shoreInkFrag(look.pal, look.theme, FLOOR_Y, look.jade), { ...waterMat.uniforms, uInkBox: shore.uInkBox, tInk0: shore.tInk[0], tInk1: shore.tInk[1], tInk2: shore.tInk[2] }) : null
  const uTau = { value: 0 }
  let paneMat = d04 && look
    ? new THREE.ShaderMaterial({ vertexShader: PANE_VERT, fragmentShader: panePassFrag(look.pal, look.theme), uniforms: { tND: shared.tND, uRes: shared.uRes, uTau }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.NormalBlending, side: THREE.DoubleSide })
    : null
  const paneScene = new THREE.Scene()
  let panes: THREE.Mesh | null = null
  const quad = new THREE.Mesh(tri, printMat)
  quad.frustumCulled = false
  const fsScene = new THREE.Scene()
  fsScene.add(quad)
  const fsCam = new THREE.Camera()
  // run 8: the two programs go to the compiler as the passes are made and link side by side while the scene is built (three hands them over without
  // waiting); `linked` says when both are done, so the first frame need not hold the page for them
  // (R43: and for the other theme's programs, as the scene's own preparation begins: `ahead`. The awning's panes go with them: they linked in the first frame of rain)
  const compileSuite = (s: Suite = { printMat, bamMat, twigMat, waterMat, tintMat, fieldMat, shoreMat, paneMat }) => {
    if (!s.bamMat || !rtBam) return
    const worn = twigs.material
    quad.material = s.bamMat
    if (s.twigMat) twigs.material = s.twigMat
    renderer.setRenderTarget(rtBam)
    renderer.compile(fsScene, fsCam)
    renderer.compile(twigScene, fsCam)
    renderer.setRenderTarget(null)
    twigs.material = worn
    for (const m of [s.printMat, s.waterMat, s.tintMat, s.fieldMat, s.shoreMat, s.paneMat]) if (m) { quad.material = m; renderer.compile(fsScene, fsCam) }
    quad.material = printMat
  }
  compileSuite()
  // (the focus pass's three, each a few lines: with the others, so contact's dolly links nothing)
  if (focusDown && focusBlur && focusMix && rtSoft) {
    for (const [m, target] of [[focusDown, rtSoft[0]], [focusBlur, rtSoft[1]], [focusMix, null]] as const) { quad.material = m; renderer.setRenderTarget(target); renderer.compile(fsScene, fsCam) }
    renderer.setRenderTarget(null)
    quad.material = printMat
  }
  /** Both programs are linked (true as well where the context cannot say without waiting, and for the harness's earlier pass) */
  const linked = () =>
    !bamMat || !renderer.extensions.has('KHR_parallel_shader_compile') || [printMat, bamMat, twigMat!, ...(waterMat ? [waterMat] : [])].every((m) => (renderer.properties.get(m) as { currentProgram?: { isReady(): boolean } }).currentProgram?.isReady() ?? true)

  /**
   * R43 (briefs/r43-scene.md): the passes per theme. One set of uniform objects (what is set through them stands in both themes); the sources are the
   * theme's own, so each theme has its own programs, made when it is first wanted (`retone`) and kept: a later change of theme links nothing.
   */
  type Suite = { printMat: THREE.ShaderMaterial; bamMat: THREE.ShaderMaterial | null; twigMat: THREE.ShaderMaterial | null; waterMat: THREE.ShaderMaterial | null; tintMat: THREE.ShaderMaterial | null; fieldMat: THREE.ShaderMaterial | null; shoreMat: THREE.ShaderMaterial | null; paneMat: THREE.ShaderMaterial | null }
  const suites = new Map<boolean, Suite>([[dark, { printMat, bamMat, twigMat, waterMat, tintMat, fieldMat, shoreMat, paneMat }]])
  /** a theme's passes, in that theme's own tokens (the scene's `look.pal` is a copy of these, written over at a change of theme) */
  const suiteOf = (night: boolean): Suite => {
    const L = look!
    const [pal, theme]: [Palette, InkTheme] = night ? [INK_DARK, 'dark'] : [INK_LIGHT, 'light']
    const bam = bamMat && fsMat(bamPassFrag(pal, theme, FLOOR_Y), bamMat.uniforms)
    return {
      printMat: fsMat(d04 ? lightPrintFrag(pal, theme, FLOOR_Y, L.jade) : inkPrintFrag(pal, theme, FLOOR_Y, candidate(L.ink === 'a' || L.ink === 'c' || L.ink === 'd' ? L.ink : '0', pal, theme)), printMat.uniforms),
      bamMat: bam,
      twigMat: bam && new THREE.ShaderMaterial({ vertexShader: TWIG_VERT, fragmentShader: bamPassFrag(pal, theme, FLOOR_Y, true), uniforms: bam.uniforms, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }),
      waterMat: waterMat && fsMat(waterPassFrag(pal, theme, FLOOR_Y, L.jade), waterMat.uniforms),
      tintMat: d04 && !night ? castMat(tintPassFrag(pal, theme, FLOOR_Y), { ...printMat.uniforms, uTint }) : null,
      fieldMat: fieldMat && castMat(fieldPassFrag(pal, theme, FLOOR_Y), fieldMat.uniforms),
      shoreMat: shoreMat && castMat(shoreInkFrag(pal, theme, FLOOR_Y, L.jade), shoreMat.uniforms),
      paneMat: paneMat && new THREE.ShaderMaterial({ vertexShader: PANE_VERT, fragmentShader: panePassFrag(pal, theme), uniforms: paneMat.uniforms, depthTest: false, depthWrite: false, transparent: true, blending: THREE.NormalBlending, side: THREE.DoubleSide }),
    }
  }
  /**
   * R43 (briefs/r43-cold-switch.md): the other theme's passes are made and sent to the compiler as the scene's preparation begins, beside this theme's own:
   * the print fragment is the long link of a theme (over a second in a new browser), and a first change of theme at `ready` waited for all of it.
   * Nothing waits here, and `linked` (the first frame's wait) asks after this theme's programs alone.
   */
  const ahead = () => {
    if (!look || !bamMat || suites.has(!dark)) return
    compileSuite(suites.set(!dark, suiteOf(!dark)).get(!dark)!)
  }
  /** The passes as `look` stands now (its theme changed under them): the theme's light in the scene, its programs on the passes, the few values a theme sets once. Nothing is drawn. */
  const retone = () => {
    if (!look || (look.theme === 'dark') === dark) return
    dark = look.theme === 'dark'
    scene.remove(key, key.target)
    key = keys.get(dark) ?? keys.set(dark, keyOf()).get(dark)!
    scene.add(key, key.target)
    const made = suites.get(dark)
    ;({ printMat, bamMat, twigMat, waterMat, tintMat, fieldMat, shoreMat, paneMat } = made ?? suites.set(dark, suiteOf(dark)).get(dark)!)
    if (twigMat) twigs.material = twigMat
    if (panes && paneMat) panes.material = paneMat
    quad.material = printMat
    if (!made) compileSuite()
    const u = printMat.uniforms
    u.uDark.value = dark ? 1 : 0
    // by day the light is the wall's and stands; no pool is laid (by night the frame's own `setLight` and `setPool` say both again)
    if (!dark) { u.uL.value.copy(key.position); u.uAxis.value.set(0, -1, 0); u.uLk.value.x = 0; u.uPool.value.set(0, 0, 0, 0); u.uFloor.value.set(...FLOOR_WASH) }
    maskMat?.dispose()
    maskMat = null
    bamFor = [] // the bamboo's target holds the other theme's print
  }

  /**
   * r27 run 3, speed (the owner: "the website currently runs laggy"). `compileAll`: every material of the scene goes to the compiler as the build ends
   * (three hands them over without waiting), so they link beside the print pass and the first frame does not link them one after another (225 ms of a
   * first visit). `warm`: one mesh that the scene has not drawn yet (it is hidden: the sleeve's rig, the lifted cup, the card, the figure) is drawn
   * once into a target of the aux pass's own make, so its program's first use and its textures' upload are not paid in the first frame of its view's
   * move (35 to 100 ms each). True while one is left. Nothing of it reaches a pass the print reads.
   */
  // (R43, `hidden`: what is not drawn now goes too: the other theme is made ready before it is ever shown, and a hidden rig with it; and the passes' own
  // programs again, which is nothing where they stand and makes them again after a lost context)
  const compileAll = (hidden = false) => {
    const off: THREE.Object3D[] = []
    if (hidden) scene.traverse((o) => { if (!o.visible) { off.push(o); o.visible = true } })
    renderer.setRenderTarget(rtAux)
    renderer.compile(scene, camera)
    // the lit pass's material, under the light that stands (`litProbe`)
    renderer.setRenderTarget(rtLit)
    renderer.compile(litProbe, camera, scene)
    renderer.setRenderTarget(null)
    for (const o of off) o.visible = false
    if (hidden) compileSuite()
  }
  const rtWarm = rtAux.clone()
  rtWarm.setSize(4, 4)
  // (briefs/r43-first-use.md: a theme's programs are its own: what was drawn once by night has not been drawn by day, so the list is kept per theme)
  const warmed = new Map<boolean, WeakSet<THREE.Object3D>>()
  const WARM_LAYER = 5
  /** `all`: every mesh that is left, in the one draw (the other theme's first use, before the desk is first shown: feed-scene.ts `prep.first`) */
  const warm = (all = false) => {
    const done = warmed.get(dark) ?? warmed.set(dark, new WeakSet()).get(dark)!
    const next: THREE.Object3D[] = []
    scene.traverse((o) => {
      if ((next.length && !all) || done.has(o) || !(o as THREE.Mesh).material) return
      let shown = true
      for (let a: THREE.Object3D | null = o; a; a = a.parent) shown &&= a.visible
      if (shown) done.add(o) // (drawn by the print as it stands)
      else next.push(o)
    })
    if (!next.length) return false
    const chain: THREE.Object3D[] = []
    const kept = next.map((o) => [o, o.frustumCulled, o.layers.mask] as const)
    for (const o of next) {
      done.add(o)
      for (let a: THREE.Object3D | null = o; a; a = a.parent) if (!a.visible) { chain.push(a); a.visible = true }
      o.frustumCulled = false
      o.layers.enable(WARM_LAYER)
    }
    const mask = camera.layers.mask
    camera.layers.set(WARM_LAYER)
    renderer.setRenderTarget(rtWarm)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    camera.layers.mask = mask
    for (const [o, culled, layers] of kept) { o.frustumCulled = culled; o.layers.mask = layers }
    for (const a of chain) a.visible = false
    return true
  }

  const fullscreen = (material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) => {
    quad.material = material
    renderer.setRenderTarget(target)
    renderer.clear()
    renderer.render(fsScene, fsCam)
  }

  /**
   * W, H: drawing buffer in device px; dpr: device px per CSS px. `bake` redoes the shadow map, the cast-shadow
   * mask and the floor shadow; pass false when only non-casting, unshadowed things changed (the sheet's marks).
   * `rect` (device px, origin bottom-left) limits an unbaked frame to that part of the plate: the turning
   * platter re-prints its own box, not the whole edge search.
   */
  const render = (W: number, H: number, dpr: number, bake: boolean, rect?: { x: number; y: number; w: number; h: number } | null) => {
    // (amendment 09 §6: while the focus pass runs the whole frame is printed: the canvas outside a part's box holds the frame as mixed, not as printed)
    // (R41: nor while a pane or the field is drawn: they are blended over the frame, and a pixel outside the part's box would take them twice)
    const cast = (field.uFld.value.w > 0 && !!fieldMat) || (!!panes && panes.visible)
    const part = !bake && rect && focus.k <= 0 && !cast ? rect : null
    if (bake) {
      rtLit.setSize(W, H)
      rtGround.setSize(W * SS, H * SS)

      // 1. shadow map + lit: cast-shadow mask of every visible surface
      renderer.shadowMap.needsUpdate = true
      camera.layers.set(0)
      scene.overrideMaterial = litMat
      renderer.setRenderTarget(rtLit)
      renderer.clear()
      renderer.render(scene, camera)
      scene.overrideMaterial = null

      // 2. floor shadow, unoccluded and unblurred: one clean-edged shape (the print pass box-filters it)
      // (direction 04 amendment 01 §3: no cast shadow lies on the water: the site's picture does not bake it)
      if (!d04) {
        camera.layers.set(1)
        renderer.setRenderTarget(rtGround)
        renderer.clear()
        renderer.render(scene, camera)
      }
    }
    rtAux.setSize(W * SS, H * SS)
    rtAux.scissorTest = !!part
    if (part) rtAux.scissor.set(part.x * SS, part.y * SS, part.w * SS, part.h * SS)
    renderer.setScissorTest(!!part)
    if (part) renderer.setScissor(part.x, part.y, part.w, part.h)

    // 3. aux: normals, depth, part ids, flat colour and ink family (layer 2: drawn, but in no shadow pass: the steam)
    camera.layers.set(0)
    camera.layers.enable(2)
    renderer.setRenderTarget(rtAux)
    renderer.clear()
    renderer.render(scene, camera)
    if (d04 && uMir && mirror) {
      // 3a. amendment 01 §3: the same meshes a second time, mirrored about the water plane (three.js flips the winding for the
      // negative determinant); each fragment flags itself by its depth's sign. No second target, no second print.
      scene.scale.y = -1
      scene.position.y = 2 * FLOOR_Y
      scene.updateMatrixWorld(true)
      uMir.value = 1
      camera.layers.set(0)
      camera.layers.enable(2) // the figure's fragments have a mirror image; every other mark discards itself
      renderer.autoClear = false
      renderer.render(scene, camera)
      renderer.autoClear = true
      uMir.value = 0
      scene.scale.y = 1
      scene.position.y = 0
      scene.updateMatrixWorld(true)
    }

    const u = printMat.uniforms
    // 3c. ink look: the brush line's ribbons over the whole plate (they read the depth just drawn); the turning platter's own box re-prints over the ones laid
    u.uRes.value.set(W, H)
    if (look && !part) {
      rtLine.setSize(W * SS, H * SS)
      renderer.setRenderTarget(rtLine)
      renderer.clear()
      renderer.render(lines.scene, fsCam)
    }

    // 3d. run 8: the bamboo, once a pixel, for the print pass to read (the print's own box when only a part is printed)
    // (amendment 09 §5, r27 run 5: printed once for a size, a lens and its keep-outs and not again: it holds no clock (the sway is the print pass's read of
    // it, offset), so at rest more culms cost nothing in a frame; always the whole frame, so a part's print reads what stands)
    if (bamMat && rtBam && bamChanged(W, H)) {
      rtBam.setSize(W, H)
      fullscreen(bamMat, rtBam)
      layTwigs(W, H)
      renderer.autoClear = false
      renderer.render(twigScene, fsCam)
      renderer.autoClear = true
      bamPrints++
    }

    // 4. print
    if (u.uPeriod) u.uPeriod.value = Math.max(2, Math.round(4 * dpr)) // ~4 CSS px in whole device rows
    u.uPx.value = dpr
    const masked = bamMat && look && (u.uOnly.value as number) > 0.5
    if (masked) maskMat ??= fsMat(lightMaskFrag(look.pal, look.theme, FLOOR_Y), printMat.uniforms)
    fullscreen((masked && maskMat) || printMat, null)
    renderer.setScissorTest(false)
    let watered = false
    if (waterMat && !masked) {
      // 4a. owner direction 17: the water, from the frame as printed. A part's print (the turning platter's box) leaves the copy as it stands: the
      // water is drawn whole from it again, so it moves with the platter's turns and no print is spent on it
      const fits = !!mirrored && mirrored.image.width === W && mirrored.image.height === H
      if (!part) {
        if (!mirrored || !fits) {
          mirrored?.dispose()
          mirrored = new THREE.FramebufferTexture(W, H)
          mirrored.minFilter = mirrored.magFilter = THREE.LinearFilter
          tMirror.value = mirrored
        }
        renderer.copyFramebufferToTexture(mirrored)
      }
      if (!part || fits) {
        watered = true
        quad.material = waterMat
        renderer.setRenderTarget(null)
        renderer.autoClear = false
        renderer.render(fsScene, fsCam)
        renderer.autoClear = true
      }
    }
    if (!masked) {
      // 4b. R41, what is cast over the frame (cast.ts), each blended in place. The water is drawn whole again with every frame, a part's included, so
      // its tint is laid with every frame too; the panes and the field hold the print to whole frames (`cast`, above)
      renderer.setRenderTarget(null)
      renderer.autoClear = false
      if (tintMat && uTint.value > 0 && waterMat) { quad.material = tintMat; renderer.render(fsScene, fsCam) }
      // R42: the shore's ink, wherever the water was just drawn (the water is drawn whole with every frame, a part's included, so the ink is laid on it once);
      // only over the inscriptions' rectangles let out by the surface's reach
      if (shoreMat && watered && shore.tex.some(Boolean)) {
        const live = shore.uInkBox.value.filter((b) => b.z > b.x)
        const reach = (SHORE_REACH + 8) * (u.uU.value as number)
        const [x0, y0, x1, y1] = [Math.max(0, Math.floor(Math.min(...live.map((b) => b.x)) - reach)), Math.max(0, Math.floor(Math.min(...live.map((b) => b.y)) - reach)), Math.min(W, Math.ceil(Math.max(...live.map((b) => b.z)) + reach)), Math.min(H, Math.ceil(Math.max(...live.map((b) => b.w)) + reach))]
        if (live.length && x1 > x0 && y1 > y0) {
          const px = renderer.getPixelRatio()
          renderer.setScissorTest(true)
          renderer.setScissor(x0 / px, y0 / px, (x1 - x0) / px, (y1 - y0) / px)
          quad.material = shoreMat
          renderer.render(fsScene, fsCam)
          renderer.setScissorTest(false)
        }
      }
      if (panes?.visible && paneMat) renderer.render(paneScene, camera)
      if (fieldMat && field.uFld.value.w > 0) { quad.material = fieldMat; renderer.render(fsScene, fsCam) }
      renderer.autoClear = true
      quad.material = printMat
    }
    if (focus.k > 0 && rtSoft && focusDown && focusBlur && focusMix) {
      // 5. amendment 09 §6: the room out of focus: the printed frame copied off the canvas, a quarter size, nine taps each way, mixed back by depth
      if (!printed || printed.image.width !== W || printed.image.height !== H) {
        printed?.dispose()
        printed = new THREE.FramebufferTexture(W, H)
        printed.minFilter = printed.magFilter = THREE.LinearFilter
        tPrint.value = printed
      }
      renderer.copyFramebufferToTexture(printed)
      const [w, h] = [Math.ceil(W / 4), Math.ceil(H / 4)]
      for (const t of rtSoft) t.setSize(w, h)
      uFocus.value.set(focus.depth, focus.k, focus.keep)
      focusDown.uniforms.uRes.value.set(w, h)
      fullscreen(focusDown, rtSoft[0])
      focusBlur.uniforms.uRes.value.set(w, h)
      focusBlur.uniforms.tSoft.value = rtSoft[0].texture
      focusBlur.uniforms.uStep.value.set(FOCUS.step / w, 0)
      fullscreen(focusBlur, rtSoft[1])
      focusBlur.uniforms.tSoft.value = rtSoft[1].texture
      focusBlur.uniforms.uStep.value.set(0, FOCUS.step / h)
      fullscreen(focusBlur, rtSoft[0])
      fullscreen(focusMix, null)
    }
  }
  /**
   * amendment 09 §6: the focus pass: its strength (0: not run), the depth in focus before the lens (m), the part kept sharp at any depth; `at`
   * (r27 run 5) the subject's ellipse on the frame, uv from the bottom left: its middle and radii (none: the depth alone decides, as before); `also`
   * (amendment 11 section 1): a second ellipse, sharp at any depth (none: no such patch)
   */
  const setFocus = (k: number, depth: number, keep = -1, at?: [number, number, number, number], also?: [number, number, number, number] | null) => {
    Object.assign(focus, { k: Math.min(1, Math.max(0, k)), depth, keep })
    uFocusAt.value.set(...(at ?? [0.5, 0.5, 1e6, 1e6]))
    uFocusB.value.set(...(also ?? [-9, -9, 1e-6, 1e-6]))
  }

  /**
   * Direction 04 §4: the light as it stands this frame. `at`: the lantern's body (by night the shadow's light stands there too);
   * `level` 0..1; `clock` s (the bamboo's sway); `disc`: the record's top centre and radius (0: none); `fig`: the figure's light and level;
   * `keep`: the name block on the frame, device px from the bottom-left (null: none).
   */
  const setLight = (v: { at: [number, number, number]; axis?: [number, number, number]; arm?: [number[], number[]]; halo?: [number[], number[]]; screen?: number; level: number; clock: number; disc: [number, number, number, number]; spin?: number; fig: [number, number, number, number]; keep: [number, number, number, number] | null; rig?: number; subject?: [number, number, number] }) => {
    const u = printMat.uniforms
    if (!u.uL) return
    if (dark) { key.position.set(...v.at); u.uL.value.set(...v.at); if (v.axis) u.uAxis.value.set(...v.axis) }
    u.uLk.value.set(dark ? v.level : 0, v.clock, v.keep ? 1 : 0, v.screen ?? 1)
    // amendment 09 §5: the bamboo sways 2u at most over 7.5 s: the read of its target, offset (the clock is 0 under reduced motion and held in the still views)
    if (u.uBamX) u.uBamX.value = 2 * (u.uU.value as number) * Math.sin((2 * Math.PI * v.clock) / 7.5)
    u.uDisc.value.set(...v.disc)
    if (u.uSpin) u.uSpin.value = v.spin ?? 0
    if (u.uRig) u.uRig.value = v.rig ?? 0
    u.uFig.value.set(...v.fig)
    if (v.keep) u.uKeep.value.set(...v.keep)
    if (u.uS && v.subject) u.uS.value.set(...v.subject)
    if (v.arm) { u.uArmA.value.fromArray(v.arm[0]); u.uArmB.value.fromArray(v.arm[1]) }
    if (v.halo) { u.uFigHead.value.fromArray(v.halo[0]); u.uFigWaist.value.fromArray(v.halo[1]) }
  }
  /** Amendment 01 §2: where the small warm lamps stand (world mm), and the two round things that take a highlight (centre, radius). Set once. */
  const setSmall = (v: { valves: [number[], number[]]; warmer: number[]; pilot: number[]; spec: [number[], number[]]; leaves?: number[][] }) => {
    const u = printMat.uniforms
    if (!u.uValA) return
    u.uValA.value.fromArray(v.valves[0])
    u.uValB.value.fromArray(v.valves[1])
    u.uWarmer.value.fromArray(v.warmer)
    u.uPilot.value.fromArray(v.pilot)
    u.uSpecA.value.fromArray(v.spec[0])
    u.uSpecB.value.fromArray(v.spec[1])
    if (v.leaves && u.uLeafA) { u.uLeafA.value.fromArray(v.leaves[0]); u.uLeafB.value.fromArray(v.leaves[1]); if (v.leaves[2]) u.uLeafC.value.fromArray(v.leaves[2]) }
  }
  /** Amendment 07 §2 (run 7), the tea view's far water: the far end of the lantern's column, the crown's node and reach (x, z, unit x, unit z), two leaves (x, z, bearing); `level` 0: none of it. */
  const setTea = (v: { level: number; path?: [number, number]; crown?: [number, number, number, number]; leaves?: [number[], number[]] }) => {
    const u = printMat.uniforms
    if (!u.uTea) return
    if (v.path) u.uTea.value.set(v.path[0], v.path[1], v.level, 0)
    else u.uTea.value.z = v.level
    if (v.crown) u.uTeaC.value.set(...v.crown)
    if (v.leaves) { u.uLeafC.value.fromArray(v.leaves[0]); u.uLeafD.value.fromArray(v.leaves[1]) }
  }
  /** R41: the day water's tint, 0..1 (0: none: the plates' shots lay their own ground) */
  const setTint = (k: number) => { uTint.value = k }
  /**
   * R41, the field of light in ASK (cast.ts fieldPassFrag). `a`, `b`: a place of the wall (x along it, world y, 1) to the field's plane; `open`, `answer`
   * 0..1 (`open` is the light: a switch); `clock` s; `level`: how much of the pass is laid, 0..1 (0: not drawn; with `open` at 0 it is the two unlit sources alone); `slot`: the active row's top and foot in the field's plane and how far the slot stands open.
   */
  const setField = (v: { a?: [number, number, number]; b?: [number, number, number]; open: number; answer: number; clock: number; level: number; slot: [number, number, number]; fig?: { texture: THREE.Texture; box: [number, number, number, number]; z: number; level: number } }) => {
    // (R42: the seated figure's shade: its mask, its room in the world, the plane it stands in and how much of it is laid)
    if (v.fig) { field.tFig.value = v.fig.texture; field.uFigBox.value.set(...v.fig.box); field.uFigAt.value.set(v.fig.z, v.fig.level) }
    if (v.a) field.uFA.value.set(...v.a)
    if (v.b) field.uFB.value.set(...v.b)
    field.uFld.value.set(v.open, v.answer, v.clock, fieldMat ? v.level : 0)
    field.uSlot.value.set(v.slot[0], v.slot[1], v.slot[2], 0)
  }
  /**
   * R42 (contract.ts setShoreInk): inscription `slot` (0 the han, 1 the name, 2 the label) as the stage painted it, and its rectangle on the frame, device px from
   * the bottom left (left, foot, right, top). The canvas is uploaded once: the same canvas again moves the rectangle only. Another canvas replaces the upload (the
   * one before is disposed); null removes it at once.
   */
  const setShoreInk = (slot: number, canvas: HTMLCanvasElement | null, box?: [number, number, number, number]) => {
    if (slot < 0 || slot > 2 || !shoreMat) return
    if (!canvas || !box) {
      shore.tex[slot]?.dispose()
      shore.tex[slot] = shore.src[slot] = shore.tInk[slot].value = null
      shore.uInkBox.value[slot].set(0, 0, 0, 0)
      return
    }
    if (shore.src[slot] !== canvas) {
      shore.tex[slot]?.dispose()
      const t = new THREE.CanvasTexture(canvas)
      // (its colour times its cover: a glyph's edge filters to its own colour and never toward the clear canvas's black; the tokens' own numbers, as the passes print them)
      t.premultiplyAlpha = true
      t.colorSpace = THREE.NoColorSpace
      t.generateMipmaps = false
      t.minFilter = t.magFilter = THREE.LinearFilter
      shore.tex[slot] = shore.tInk[slot].value = t
      shore.src[slot] = canvas
    }
    shore.uInkBox.value[slot].set(...box)
  }
  /** R41, the awning's panes: a geometry of quads in the world (position, uv, `aPane`: 0 ring or 1 inner, the ms it comes on); `tau`: ms into the build; null: none */
  const setPanes = (geometry: THREE.BufferGeometry | null, tau = 0) => {
    if (geometry && paneMat && !panes) { panes = new THREE.Mesh(geometry, paneMat); panes.frustumCulled = false; paneScene.add(panes) }
    if (panes) panes.visible = !!geometry && tau > 0
    uTau.value = tau
  }
  /** owner direction 17: the water's clock alone, s (a part's print moves the water without the light being laid again: the print pass itself reads no clock but the bamboo's own) */
  const setClock = (t: number) => { if (waterMat) printMat.uniforms.uLk.value.y = t }
  /** run 20: the rings the rain makes on the water, as weather.ts lays them out: eight drops at most (x, z, age s; R42: and its strength, 1 unless given), the poles' feet that stand in it (x, z) */
  const setRings = (drops: number[][], poles: number[][]) => {
    uDrop.value.forEach((v, i) => (drops[i] ? v.set(drops[i][0], drops[i][1], drops[i][2], drops[i][3] ?? 1) : v.set(0, 0, -1, 0)))
    uPole.value.forEach((v, i) => (poles[i] ? v.set(poles[i][0], poles[i][1], 1) : v.set(0, 0, 0)))
  }
  /** Amendment 01 §3: draw the mirror image under the water (false: the Fallback's switch, and the harness's `?mirror=0`). */
  let mirror = true
  const setMirror = (on: boolean) => { mirror = on }
  /** §A7: the light plate. Off: no cast-shadow tint anywhere and the light patch prints the top. */
  /** Run 8, the plates (make-plate.cjs): the ground returns to bed toward the frame's foot and sides: the foot's hold and ramp, the sides' hold and ramp, device px; null: none. */
  const setEdge = (v: [number, number, number, number] | null) => {
    printMat.uniforms.uEdge?.value.set(...(v ?? [0, 0, 0, 0]))
  }
  const setLamp = (on: boolean) => {
    printMat.uniforms.uLamp.value = on ? 1 : 0
  }
  /** Part-id ranges whose outline prints jade; [-1, -1] for none. */
  const setHot = (hover: [number, number], highlight: [number, number]) => {
    printMat.uniforms.uHot.value.set(hover[0], hover[1], highlight[0], highlight[1])
  }

  /** Ink look only. */
  const setInk = (view: InkView) => {
    const u = printMat.uniforms
    if (!u.uU) return
    u.uU.value = view.u
    u.uCam.value.set(...view.cam)
    u.uFocal.value = view.focal
    u.uRay0.value.set(...view.ray0)
    u.uRayX.value.set(...view.rayX)
    u.uRayY.value.set(...view.rayY)
    u.uHalo.value.set(...view.halo)
    u.uHaloD.value = view.haloD ?? 0
    u.uVP.value.fromArray(view.vp)
    u.uKey.value.set(...view.key)
    u.uMm.value.set(...view.mm)
    u.uKD0.value = view.d0
  }
  /**
   * Ink look, amendment 06 §1: the dry breaks on the floor (two at most), mm. A slit: its middle, its direction (unit),
   * its half length and half width, and the half width under which it is not printed. A band (measurement): a corner
   * and the two rows that take a floor point from it to the band's own 0..1 square.
   */
  const setBreaks = (breaks: { stroke: number; slits: { at: [number, number]; dir: [number, number]; half: [number, number]; thin: number }[]; corner: [number, number]; rows: [number, number, number, number] }[]) => {
    const u = printMat.uniforms
    if (!u.uSlitA) return
    const slits = breaks.slice(0, 4).flatMap((b) => b.slits.slice(0, SLITS / 4).map((s) => ({ ...s, stroke: b.stroke })))
    for (let i = 0; i < SLITS; i++) {
      const s = slits[i]
      ;(u.uSlitA.value as THREE.Vector4[])[i].set(s?.at[0] ?? 0, s?.at[1] ?? 0, s?.dir[0] ?? 1, s?.dir[1] ?? 0)
      ;(u.uSlitB.value as THREE.Vector4[])[i].set(s?.half[0] ?? 0, s?.half[1] ?? 0, s?.thin ?? 0, s?.stroke ?? 0)
    }
    for (let i = 0; i < 4; i++) {
      const b = breaks[i]
      ;(u.uBandA.value as THREE.Vector4[])[i].set(b?.corner[0] ?? 0, b?.corner[1] ?? 0, b ? 1 : 0, 0)
      ;(u.uBandB.value as THREE.Vector4[])[i].set(...(b?.rows ?? [0, 0, 0, 0]))
    }
  }
  /** Amendment 07 §1(c): the floor's strokes, mm: middle, bearing (unit), half length and half width, wash (0: the pool, about the lantern's axis; 1: a cast shadow), group. */
  const setStrokes = (strokes: { at: [number, number]; dir: [number, number]; half: [number, number]; wash: number; group: number }[]) => {
    const u = printMat.uniforms
    if (!u.uStrokeA) return
    for (let i = 0; i < STROKES; i++) {
      const s = strokes[i]
      ;(u.uStrokeA.value as THREE.Vector4[])[i].set(s?.at[0] ?? 0, s?.at[1] ?? 0, s?.dir[0] ?? 1, s?.dir[1] ?? 0)
      ;(u.uStrokeB.value as THREE.Vector4[])[i].set(s?.half[0] ?? 0, s?.half[1] ?? 0, s?.wash ?? 0, s?.group ?? 0)
    }
  }
  /** Amendment 07 §1(d): the dry passes on objects (four at most, six slits each), u on the frame from its top centre, y up; a pass: its part ids and its face's view normal (x 9: any). */
  const setDry = (list: { ids: [number, number]; normal: [number, number]; slits: { at: [number, number]; dir: [number, number]; half: [number, number]; thin: number }[] }[]) => {
    const u = printMat.uniforms
    if (!u.uDryA) return
    const slits = list.slice(0, 4).flatMap((p, k) => p.slits.slice(0, DRY / 4).map((s) => ({ ...s, pass: k })))
    for (let i = 0; i < DRY; i++) {
      const s = slits[i]
      ;(u.uDryA.value as THREE.Vector4[])[i].set(s?.at[0] ?? 0, s?.at[1] ?? 0, s?.dir[0] ?? 1, s?.dir[1] ?? 0)
      ;(u.uDryB.value as THREE.Vector4[])[i].set(s?.half[0] ?? 0, s?.half[1] ?? 0, s?.thin ?? 0, s?.pass ?? 0)
    }
    for (let i = 0; i < 4; i++) (u.uDryP.value as THREE.Vector4[])[i].set(list[i]?.ids[0] ?? -9, list[i]?.ids[1] ?? -9, list[i]?.normal[0] ?? 0, list[i]?.normal[1] ?? 0)
  }
  /** §4 Arrive: each group's stage (0 not painted, 1 its light tones, 2 whole) and the halo's (0, 1, 2). */
  const setStage = (stages: [number, number, number, number], halo: number) => {
    if (!printMat.uniforms.uStage) return
    printMat.uniforms.uStage.value = stages
    printMat.uniforms.uHaloStep.value = halo
  }
  /**
   * Ink look, round 5: the lantern's light on what stands under it: the shade's axis (x, z, mm), the pool's radius
   * (mm), and the shade's foot over the floor (mm). Two flat steps of the glaze, at 0.6 of the radius and at it.
   */
  const setPool = (x: number, z: number, radius: number, foot: number) => {
    printMat.uniforms.uPool?.value.set(x, z, radius, foot)
    if (printMat.uniforms.uFloor) { printMat.uniforms.uFloor.value.x = x; printMat.uniforms.uFloor.value.y = z }
  }
  /** Ink look only, measurement: print the desk-top mask, the glass wall's or the bare field's instead of the picture; amendment 04 §4: 'runout', where a floor wash runs dry; 'line', where the brush line prints. */
  const setOnly = (on: boolean | 'wall' | 'field' | 'slab' | 'slab-lit' | 'pool' | 'shadow' | 'room' | 'parts' | 'runout' | 'line' | 'strokes' | 'bone' | 'wash' | 'fibre' | 'bamboo' | 'mirror' | 'marks' | 'awning-out', slabId = 0) => {
    if (printMat.uniforms.uOnly) {
      printMat.uniforms.uOnly.value = on === 'awning-out' ? 18 : on === 'marks' ? 17 : on === 'mirror' ? 16 : on === 'bamboo' ? 15 : on === 'fibre' ? -1 : on === 'wash' ? 14 : on === 'bone' ? 13 : on === 'strokes' ? 12 : on === 'line' ? 11 : on === 'runout' ? 10 : on === 'parts' ? 9 : on === 'room' ? 8 : on === 'shadow' ? 7 : on === 'pool' ? 6 : on === 'slab-lit' ? 5 : on === 'slab' ? 4 : on === 'field' ? 3 : on === 'wall' ? 2 : on ? 1 : 0
      printMat.uniforms.uMeasureId.value = slabId
    }
  }
  /** The print program's uniform names (the capture script checks that the line screen is gone from the ink look). */
  const uniformNames = () => Object.keys(printMat.uniforms)

  /** Ink look: the part ids (a range) that never outline themselves: the glass wall and its ribbed panel. */
  const setFlat = (from: number, to: number) => {
    printMat.uniforms.uFlat?.value.set(from, to)
  }
  /** Ink look: the glass wall is on (false only before it comes on in the opening): a line against it is ink, never a rim. */
  const setWall = (on: boolean) => {
    if (printMat.uniforms.uWall) printMat.uniforms.uWall.value = on ? 1 : 0
  }
  /**
   * Amendment 01 §A7, ink look, on demand: the wall's zones in the frame last drawn. Shares are of the frame's
   * pixels (what stands before the wall is not counted); `coreLum` is the core's median relative luminance.
   */
  const measureWall = () => {
    if (!measureMat || !rtMeasure) return null
    fullscreen(measureMat, rtMeasure)
    const px = new Uint8Array(GLOW.w * GLOW.h * 4)
    renderer.readRenderTargetPixels(rtMeasure, 0, 0, GLOW.w, GLOW.h, px)
    renderer.setRenderTarget(null)
    const hist = new Uint32Array(256)
    let [core, mid] = [0, 0]
    for (let i = 0; i < px.length; i += 4) {
      if (px[i] > 127) {
        hist[px[i + 2]]++
        core++
      } else if (px[i + 1] > 127) mid++
    }
    let [seen, median] = [0, 0]
    while (median < 255 && (seen += hist[median]) < core / 2) median++
    const n = GLOW.w * GLOW.h
    return { core: core / n, coreLum: core ? median / 255 : 0, mid: mid / n }
  }

  const dispose = () => {
    for (const rt of [rtLit, rtAux, rtGround, rtLine]) rt.dispose()
    lines.dispose()
    rtMeasure?.dispose()
    rtBam?.dispose()
    for (const s of suites.values()) for (const m of Object.values(s)) m?.dispose()
    for (const k of keys.values()) k.shadow.dispose()
    twigGeo.dispose()
    maskMat?.dispose()
    measureMat?.dispose()
    for (const m of [litMat, ground.material]) m.dispose()
    tri.dispose()
    printed?.dispose()
    mirrored?.dispose()
    shore.tex.forEach((t) => t?.dispose())
    rtSoft?.forEach((t) => t.dispose())
    rtWarm.dispose()
    ground.geometry.dispose()
  }

  /**
   * Capture tooling (direction 04 amendment 05 §4): one byte a pixel of the frame (the first sample of each), 1 where the
   * part drawn there is one of `ids`. A mirror image in the pool is not counted.
   */
  /**
   * Run 4: `any` (the default now): a pixel is the part's when any of its SS x SS samples is, as the print pass draws it (it
   * averages them). With one sample of the four (`any` false, how it was read until run 4) a part thinner than a pixel, the
   * tip of the disc's crescent at a sleeve's mouth, was hit in one row and missed in the next: "a second piece".
   */
  // (run 21, the cartridge's plates: `share`: how much of the pixel is the part's, 0 to 255, the count of its samples: a plate's alpha)
  const idMask = (ids: number[], any = true, share = false) => {
    const [W, H] = [rtAux.width, rtAux.height]
    const raw = new Uint16Array(W * H * 4)
    renderer.readRenderTargetPixels(rtAux, 0, 0, W, H, raw, undefined, 0)
    const want = new Set(ids)
    const [w, h] = [Math.floor(W / SS), Math.floor(H / SS)]
    const data = new Uint8Array(w * h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let n = 0
      for (let k = 0; k < (any ? SS * SS : 1) && (share || !n); k++) {
        const i = ((H - 1 - y * SS - Math.floor(k / SS)) * W + x * SS + (k % SS)) * 4
        if (THREE.DataUtils.fromHalfFloat(raw[i + 2]) > 0 && want.has(Math.round(THREE.DataUtils.fromHalfFloat(raw[i + 3])))) n++
      }
      data[y * w + x] = share ? Math.round((255 * n) / (SS * SS)) : n
    }
    return { w, h, data }
  }
  /** R43 (wire.ts): this frame's normals, depths and parts as the print just read them (`SS` texels a device px): the change of theme draws its lines from it */
  const nd = rtAux.textures[0]
  return { nd, idMask, render, linked, warm, compileAll, ahead, retone, setFocus, setClock, setRings, setTint, setField, setShoreInk, setPanes, bamPrints: () => bamPrints, setEdge, lines, setLight, setSmall, setTea, setMirror, d04, setStrokes, setDry, setStage, setLamp, setHot, setInk, setBreaks, setOnly, setFlat, setWall, setPool, measureWall, uniformNames, dispose }
}
