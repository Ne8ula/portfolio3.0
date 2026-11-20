// Redesign v4 — render targets and the full-screen passes behind the print
// (structure moved from app/v4-spike/spike-scene.ts): lit (shadow mask), floor
// shadow bake, aux MRT, print. One frame per call, on demand. The shadow map and
// the two masks made from it are baked only when a caster or the camera moved.
import * as THREE from 'three'

import { FLOOR_Y } from './desk'
import type { InkTheme, Palette } from './inks'
import { rgb } from './inks'
import { GLOW_FRAG, PRINT_FRAG, PRINT_VERT, SS, inkPrintFrag } from './shaders'

/** Toward the key light (§5): upper left front. Shadows fall to +X and -Z. */
export const KEY = new THREE.Vector3(-0.55, 0.75, 0.37).normalize()
/** Ink look, dark (direction-02-spike.md §5): the shadow light stands on the lantern's side; shadows fall toward the viewer's left. */
const KEY_LANTERN = new THREE.Vector3(0.45, 0.8, -0.4).normalize()

/** What the ink look's glazes need from the camera and the lit parts (set at every layout). */
export type InkView = {
  /** device px per u */
  u: number
  cam: [number, number, number]
  ray0: [number, number, number]
  rayX: [number, number, number]
  rayY: [number, number, number]
}

export function createPasses(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  look?: { theme: InkTheme; pal: Palette; grain?: boolean },
) {
  const dark = look?.theme === 'dark'
  const linear = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }
  const nearest = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }
  const rtLit = new THREE.WebGLRenderTarget(4, 4, { ...linear, depthBuffer: true })
  const rtAux = new THREE.WebGLRenderTarget(4, 4, { ...nearest, depthBuffer: true, count: 2, type: THREE.HalfFloatType })
  rtAux.textures[1].type = THREE.UnsignedByteType // flat colour stays byte-exact
  const rtGround = new THREE.WebGLRenderTarget(4, 4, { ...linear, depthBuffer: false })
  // ink look, direction-02.md §1 glow: the one small mask the glazes are read from
  const GLOW = { w: 480, h: 270 }
  const rtGlow = look ? new THREE.WebGLRenderTarget(GLOW.w, GLOW.h, { ...linear, depthBuffer: false }) : null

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

  const key = new THREE.DirectionalLight(0xffffff, 1)
  key.target.position.set(200, 300, -200)
  key.position.copy(key.target.position).addScaledVector(dark ? KEY_LANTERN : KEY, 6000)
  key.castShadow = true
  key.shadow.mapSize.set(4096, 4096)
  Object.assign(key.shadow.camera, { left: -2600, right: 2600, top: 2600, bottom: -2600, near: 1000, far: 12000 })
  key.shadow.bias = -0.0003
  key.shadow.normalBias = 3
  key.layers.enableAll() // the ground bake's camera sees layer 1 only and still needs the light
  scene.add(key, key.target)

  const tri = new THREE.BufferGeometry()
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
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
  // light theme: glaze x 0.4 and no floor glazes (§4, §5)
  const strength = dark ? 1 : 0.4
  const printMat = look
    ? fsMat(inkPrintFrag(look.pal), {
        ...shared,
        uU: { value: 1 },
        uDark: { value: dark ? 1 : 0 },
        uGrain: { value: look.grain === false ? 0 : 1 },
        uOnly: { value: 0 },
        tGlow: { value: rtGlow!.texture },
        uGlowK: { value: strength },
        uCam: { value: new THREE.Vector3() },
        uRay0: { value: new THREE.Vector3() },
        uRayX: { value: new THREE.Vector3() },
        uRayY: { value: new THREE.Vector3() },
        // direction 02 §2: the warm wash on the floor under the desk: centre xz and radii, mm, then its axes (across and
        // along MAIN's line of sight). On MAIN it prints 1500u x 420u, block x 80..1606, y 637..1064: inside the block.
        uFloor: { value: [new THREE.Vector4(-25, -130, 786, 433), new THREE.Vector4(0.866, 0.5, 0.5, -0.866)] },
        uFloorCol: { value: [new THREE.Vector4(...rgb(look.pal.warm), dark ? 0.14 : 0), new THREE.Vector4()] },
        // direction-02.md §4: the iris, its held frame, the wash
        tHold: { value: null as THREE.Texture | null },
        uIris: { value: new THREE.Vector4(0, 0, 0, 0) }, // a default Vector4's w is 1: that is mode "opening"
        uWash: { value: new THREE.Vector4(0, 0, 0, 0) },
      })
    : fsMat(PRINT_FRAG, { ...shared, uPeriod: { value: 4 } })
  const glowMat = look ? fsMat(GLOW_FRAG, { tCol: shared.tCol, uRes: { value: new THREE.Vector2(GLOW.w, GLOW.h) }, uTap: { value: new THREE.Vector2() } }) : null
  const quad = new THREE.Mesh(tri, printMat)
  quad.frustumCulled = false
  const fsScene = new THREE.Scene()
  fsScene.add(quad)
  const fsCam = new THREE.Camera()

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
    const part = !bake && rect ? rect : null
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
      camera.layers.set(1)
      renderer.setRenderTarget(rtGround)
      renderer.clear()
      renderer.render(scene, camera)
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

    const u = printMat.uniforms
    // 3b. ink look: the glow mask, with the shadows (a shot cut to, a caster moved), from the whole plate
    if (bake && glowMat && rtGlow) {
      const tap = 10 * (u.uU.value as number)
      glowMat.uniforms.uTap.value.set(tap / W, tap / H)
      fullscreen(glowMat, rtGlow)
    }

    // 4. print
    u.uRes.value.set(W, H)
    if (u.uPeriod) u.uPeriod.value = Math.max(2, Math.round(4 * dpr)) // ~4 CSS px in whole device rows
    u.uPx.value = dpr
    fullscreen(printMat, null)
    renderer.setScissorTest(false)
  }

  /** §A7: the light plate. Off: no cast-shadow tint anywhere and the light patch prints the top. */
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
    u.uRay0.value.set(...view.ray0)
    u.uRayX.value.set(...view.rayX)
    u.uRayY.value.set(...view.rayY)
  }
  /** Ink look only, measurement: print the desk-top mask instead of the picture. */
  const setOnly = (on: boolean) => {
    if (printMat.uniforms.uOnly) printMat.uniforms.uOnly.value = on ? 1 : 0
  }
  /** The print program's uniform names (the capture script checks that the line screen is gone from the ink look). */
  const uniformNames = () => Object.keys(printMat.uniforms)

  // Ink look, direction-02.md §4 iris: the one full-size target, alive for the length of a cut only. The frame that
  // leaves is printed into it once more from the buffers of the last frame (no scene pass), so it is that frame
  // whatever the scene has been told since.
  let held: THREE.WebGLRenderTarget | null = null
  const release = () => {
    held?.dispose()
    held = null
    if (printMat.uniforms.tHold) printMat.uniforms.tHold.value = null
  }
  const hold = (W: number, H: number) => {
    release()
    held = new THREE.WebGLRenderTarget(W, H, { ...nearest, depthBuffer: false })
    fullscreen(printMat, held)
    renderer.setRenderTarget(null)
    printMat.uniforms.tHold.value = held.texture
  }
  /** Centre and radius in device px from the bottom-left; mode 0 off, 1 opening, 2 closing, 3 the contact dot alone. */
  const setIris = (x: number, y: number, r: number, mode: 0 | 1 | 2 | 3) => {
    printMat.uniforms.uIris?.value.set(x, y, r, mode)
  }
  /** §4 wash: the rect's right and bottom edges let out (block u), and how far it is brushed in, 0..1. */
  const setWash = (x: number, y: number, k: number) => {
    printMat.uniforms.uWash?.value.set(x, y, k, 0)
  }

  const dispose = () => {
    release()
    for (const rt of [rtLit, rtAux, rtGround]) rt.dispose()
    rtGlow?.dispose()
    glowMat?.dispose()
    for (const m of [litMat, printMat, ground.material]) m.dispose()
    tri.dispose()
    ground.geometry.dispose()
  }

  return { render, setLamp, setHot, setInk, setOnly, hold, release, setIris, setWash, uniformNames, dispose }
}
