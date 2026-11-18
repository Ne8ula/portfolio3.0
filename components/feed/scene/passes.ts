// Redesign v4 — render targets and the full-screen passes behind the print
// (structure moved from app/v4-spike/spike-scene.ts): lit (shadow mask), floor
// shadow bake, aux MRT, print. One frame per call, on demand. The shadow map and
// the two masks made from it are baked only when a caster or the camera moved.
import * as THREE from 'three'

import { PRINT_FRAG, PRINT_VERT, SS } from './shaders'

/** Toward the key light (§5): upper left front. Shadows fall to +X and -Z. */
export const KEY = new THREE.Vector3(-0.55, 0.75, 0.37).normalize()

export function createPasses(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
  const linear = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }
  const nearest = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }
  const rtLit = new THREE.WebGLRenderTarget(4, 4, { ...linear, depthBuffer: true })
  const rtAux = new THREE.WebGLRenderTarget(4, 4, { ...nearest, depthBuffer: true, count: 2, type: THREE.HalfFloatType })
  rtAux.textures[1].type = THREE.UnsignedByteType // flat colour stays byte-exact
  const rtGround = new THREE.WebGLRenderTarget(4, 4, { ...linear, depthBuffer: false })

  // every mesh prints only its cast-shadow mask (alpha) in the lit pass
  const litMat = new THREE.ShadowMaterial({ opacity: 1, transparent: false, blending: THREE.NoBlending, side: THREE.DoubleSide })

  // the floor: seen only by the ground bake (layer 1)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(40000, 40000).rotateX(-Math.PI / 2),
    new THREE.ShadowMaterial({ opacity: 1, transparent: false, blending: THREE.NoBlending }),
  )
  ground.receiveShadow = true
  ground.layers.set(1)
  scene.add(ground)

  const key = new THREE.DirectionalLight(0xffffff, 1)
  key.target.position.set(200, 300, -200)
  key.position.copy(key.target.position).addScaledVector(KEY, 6000)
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
  const printMat = fsMat(PRINT_FRAG, {
    tLit: { value: rtLit.texture },
    tND: { value: rtAux.textures[0] },
    tCol: { value: rtAux.textures[1] },
    tGround: { value: rtGround.texture },
    uRes: { value: new THREE.Vector2() },
    uPeriod: { value: 4 },
    uPx: { value: 1 },
    uLamp: { value: 1 },
    uHot: { value: new THREE.Vector4(-1, -1, -1, -1) },
  })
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

    // 3. aux: normals, depth, part ids, flat colour and ink family
    camera.layers.set(0)
    renderer.setRenderTarget(rtAux)
    renderer.clear()
    renderer.render(scene, camera)

    // 4. print
    const u = printMat.uniforms
    u.uRes.value.set(W, H)
    u.uPeriod.value = Math.max(2, Math.round(4 * dpr)) // ~4 CSS px in whole device rows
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

  const dispose = () => {
    for (const rt of [rtLit, rtAux, rtGround]) rt.dispose()
    for (const m of [litMat, printMat, ground.material]) m.dispose()
    tri.dispose()
    ground.geometry.dispose()
  }

  return { render, setLamp, setHot, dispose }
}
