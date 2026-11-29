import * as THREE from 'three'
import { PROFILE } from '@/lib/portfolio/profile'
import { TOP_Y } from './path'
import { CUP, POT, TRAY } from './tea'
import type { V3 } from './shots'

export type ReadingLayer = 0 | 1 | 2 | 3
const base = TOP_Y + TRAY.h
const cupSection = [[27.9, 0], [29.45, 4.65], [40.3, 34.1], [46.5, 56.1875]]
const potSection = [[62, 0], [86.8, 15.5], [96.875, 46.5], [93, 77.5], [77.5, 105.4], [52.7, 124]]
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t) }
const mix = THREE.MathUtils.lerp
const radius = (stations: number[][], height: number) => {
  for (let i = 1; i < stations.length; i++) {
    const [r, h] = stations[i], [pr, ph] = stations[i - 1]
    if (height <= h) return mix(pr, r, clamp((height - ph) / (h - ph)))
  }
  return stations[stations.length - 1][0]
}

/** Height and distance are measured in the same desk millimetres as the lathed vessels. */
export function readingPose(layer: ReadingLayer | 'pile'): { c: V3; t: V3; fov: number } {
  const views = [
    { at: [688, base + 30, 224], pitch: 16, span: 110 },
    { at: [808, base + 12, 194], pitch: 68, span: 165 },
    { at: [753, base + 91, 174], pitch: 13, span: 228 },
    { at: [679, base + 23, 205], pitch: 46, span: 149 },
  ]
  const { at, pitch, span } = layer === 'pile' ? { at: [657, base + 19, 200], pitch: 32, span: 157 } : views[layer]
  const p = THREE.MathUtils.degToRad(pitch), fov = 27
  const d = span / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)))
  return { c: [at[0], at[1] + d * Math.sin(p), at[2] + d * Math.cos(p)], t: [at[0], at[1], at[2]], fov }
}

// Parameterise each inscription on the actual object. The projected x of a letter
// stays nearly linear across the arc while its depth follows the lathed wall.
function surface(layer: number, u: number, v: number): V3 {
  if (layer === 1) return [754 + 162 * u, base + .94, 199 + 47 * v]
  const cup = layer === 0, centre = cup ? CUP : POT
  const y = cup ? mix(48, 7.6, v) : mix(93, 23, v)
  const r = radius(cup ? cupSection : potSection, y) + .65
  const x = (u - .5) * (cup ? 54 : 127)
  return [centre.x + x, base + y, centre.z + Math.sqrt(r * r - x * x)]
}

function inscription(layer: number) {
  const canvas = document.createElement('canvas')
  canvas.width = layer === 1 ? 1536 : 1024
  canvas.height = layer === 1 ? 530 : layer === 0 ? 766 : 564
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = '#fff'
  ctx.textBaseline = 'top'
  const face = (text: string, font: string, x: number, y: number) => { ctx.font = font; ctx.fillText(text, x, y) }
  const paragraph = (y: number, fontSize: number, leading: number) => {
    ctx.font = `500 ${fontSize}px Arial, sans-serif`
    let line = ''
    for (const word of (PROFILE.about?.[layer] ?? '').split(' ')) {
      const next = line ? line + ' ' + word : word
      if (line && ctx.measureText(next).width > canvas.width - 18) { ctx.fillText(line, 6, y); y += leading; line = word }
      else line = next
    }
    ctx.fillText(line, 6, y)
  }
  if (layer === 0) {
    face(PROFILE.chineseName, '55px "Microsoft YaHei", "Noto Sans CJK SC", sans-serif', 5, 4)
    face(PROFILE.name, 'bold 140px Georgia, serif', 0, 82)
    face(PROFILE.targetRole, '600 52px Arial, sans-serif', 6, 254)
    paragraph(366, 62, 78)
  } else if (layer === 1) {
    face('SKILLS', 'bold 83px Georgia, serif', 4, 0)
    let x = 6
    ctx.font = '600 46px Arial, sans-serif'
    for (const item of PROFILE.capabilities) {
      ctx.fillText(item, x, 111)
      x += ctx.measureText(item).width + 48
    }
    paragraph(222, 57, 73)
  } else {
    face('NOW', 'bold 91px Georgia, serif', 4, 4)
    paragraph(142, 51, 66)
  }
  const mask = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  const pixels: number[] = []
  for (let y = 1; y < canvas.height; y += 3)
    for (let x = 1; x < canvas.width; x += 3)
      if (mask[(y * canvas.width + x) * 4 + 3] > 144) pixels.push(y * canvas.width + x)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  const geometry = new THREE.PlaneGeometry(1, 1, 48, 24)
  const pos = geometry.getAttribute('position'), uv = geometry.getAttribute('uv')
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, ...surface(layer, uv.getX(i), 1 - uv.getY(i)))
  geometry.computeBoundingSphere()
  return { geometry, texture, pixels, width: canvas.width, height: canvas.height }
}

function dryLeaf(seed: number, dark: boolean) {
  const vertices: number[] = [], colors: number[] = []
  const colorset = dark ? ['#8c8660', '#554e38', '#aaa078', '#6d6849', '#353a2d'] : ['#6e6545', '#383c2c', '#948560', '#524b35', '#302e26']
  const shades = colorset.map(x => new THREE.Color(x))
  const point = (t: number, side: number): V3 => {
    const width = (Math.sin(Math.PI * t) ** .82) * (1 + .15 * Math.sin(t * 24 + seed))
    return [(t - .5) * 15, .38 + 1.9 * t * t + .43 * Math.sin(t * 9 + seed) + Math.abs(side) * width * (1.1 + .6 * Math.sin(t * 10 + side * seed)), 1.4 * Math.sin(t * 4 + seed) + side * width * 2.55]
  }
  function tri(a: V3, b: V3, c: V3, color: number) {
    vertices.push(...a, ...b, ...c)
    for (let i = 0; i < 3; i++) colors.push(...shades[color].toArray())
  }
  for (let i = 0; i < 12; i++) {
    const a = i / 12, b = (i + 1) / 12
    for (const s of [-1, 1]) {
      const p = point(a, 0), q = point(b, 0), l = point(a, s), r = point(b, s)
      const color = s > 0 ? (i % 4 === 0 ? 3 : 1) : (i % 5 === 0 ? 2 : 0)
      tri(p, l, q, color); tri(q, l, r, color)
    }
    const p = point(a, 0), q = point(b, 0)
    tri([p[0], p[1] + .08, p[2] - .13], [p[0], p[1] + .08, p[2] + .14], [q[0], q[1] + .08, q[2]], 2)
  }
  const stem = point(0, 0)
  tri([stem[0] - 2, .26, stem[2] - .35], [stem[0] + 1, stem[1] + .1, stem[2] + .3], [stem[0] + 1, stem[1] + .1, stem[2] - .32], 4)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  return geo
}

const FLECKS = 4608
const TRAVELLERS = 9
const brown = '#514c37'
/** the layer the inscriptions stand on beside the scene's own: `letters` draws that layer alone */
const LETTERS = 1
export function buildTeaReading(dark: boolean, potGroup: THREE.Group) {
  const scene = new THREE.Scene()
  const resources: { dispose(): void }[] = []
  function keep<T extends { dispose(): void }>(resource: T): T { resources.push(resource); return resource }
  const basic = (parameters: THREE.MeshBasicMaterialParameters) => keep(new THREE.MeshBasicMaterial({ ...parameters, toneMapped: false }))
  function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = scene) {
    const item = new THREE.Mesh(keep(geometry), material)
    parent.add(item)
    return item
  }
  // This last, full-resolution world pass preserves fine type. Depth-only copies
  // of the physical carriers occlude travelling matter behind the pot and tray.
  potGroup.updateWorldMatrix(true, true)
  const depth = basic({ colorWrite: false, side: THREE.DoubleSide })
  potGroup.traverse(obj => {
    if (!(obj instanceof THREE.Mesh)) return
    const proxy = new THREE.Mesh(obj.geometry, depth)
    proxy.matrixAutoUpdate = false; proxy.matrix.copy(obj.matrixWorld)
    proxy.renderOrder = -5; scene.add(proxy)
  })
  const tray = mesh(new THREE.BoxGeometry(275, TRAY.h, 220), depth)
  tray.position.set(787.5, base - TRAY.h / 2, 140); tray.renderOrder = -5
  const detailVertex = `varying vec3 local; void main() {
    local=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
  // A honed slate surface with its bevel, a perimeter drainage groove and
  // contact shade. All three objects share the physical top of this tray.
  const slate = keep(new THREE.ShaderMaterial({
    vertexShader: detailVertex,
    uniforms: { low: { value: new THREE.Color(dark ? '#27382f' : '#50635b') }, high: { value: new THREE.Color(dark ? '#435449' : '#75847a') } },
    fragmentShader: `varying vec3 local; uniform vec3 low,high;
      void main(){vec2 q=local.xz;vec2 e=vec2(137.5,110.)-abs(q);
      float edge=min(e.x,e.y);float soft=.45+.24*q.x/137.5-.16*q.y/110.;
      float grain=fract(sin(dot(floor(q*10.),vec2(12.9898,78.233)))*43758.5453);
      vec3 col=mix(low,high,soft+(grain-.5)*.055);
      float cup=length((q-vec2(-87.5,62.))/vec2(36.,34.));
      float pot=length((q-vec2(34.5,-22.))/vec2(81.,74.));
      col*=.78+.22*smoothstep(.86,1.40,min(cup,pot));
      col*=.72+.28*smoothstep(.09,.56,abs(edge-2.35));
      col+=high*.15*(1.-smoothstep(.12,.61,abs(edge-3.05)));
      col*=.75+.25*smoothstep(0.,1.15,edge);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      }`,
  }))
  const slateTop = mesh(new THREE.PlaneGeometry(275, 220).rotateX(-Math.PI / 2), slate)
  slateTop.position.set(787.5, base + .24, 140); slateTop.renderOrder = -2
  const cup = new THREE.Group()
  scene.add(cup); cup.position.set(CUP.x, base, CUP.z)
  const lathe = (points: number[][]) => new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), 96)
  function glaze(stations: number[][], inner: boolean) {
    const geo = lathe(stations), pos = geo.getAttribute('position'), colors: number[] = []
    const light = new THREE.Color(dark ? '#b5c5af' : '#d8e0cb')
    const shade = new THREE.Color(dark ? '#597565' : '#95ab99')
    for (let i = 0; i < pos.count; i++) {
      const angle = Math.atan2(pos.getX(i), pos.getZ(i)), h = pos.getY(i)
      const l = clamp(.44 + (inner ? -.38 : .38) * Math.cos(angle + .7) + .16 * h / 56)
      colors.push(...shade.clone().lerp(light, l).toArray())
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    return mesh(geo, basic({ vertexColors: true, side: THREE.DoubleSide }), cup)
  }
  glaze(cupSection, false)
  const inside = keep(new THREE.ShaderMaterial({
    side: THREE.DoubleSide, vertexShader: detailVertex,
    uniforms: { baseTone: { value: new THREE.Color(dark ? '#687e70' : '#82968a') }, lip: { value: new THREE.Color(dark ? '#bac7ad' : '#e2e5ce') } },
    fragmentShader: `varying vec3 local;uniform vec3 baseTone,lip;
      void main(){float r=length(local.xz),h=local.y;
      float wall=smoothstep(5.,55.,h),direction=dot(local.xz/max(1.,r),vec2(-.48,-.72));
      float light=.15+.56*wall+.20*(.5+.5*direction)*(.4+.6*wall);
      light+=.21*(1.-smoothstep(12.,23.,r));
      light-=.12*exp(-.13*pow(r-23.,2.))*(1.-smoothstep(5.,11.,h));
      light+=.13*smoothstep(54.,56.5,h);
      vec3 col=mix(baseTone,lip,clamp(light,0.,1.));
      col*=1.-.038*exp(-8.*abs(r-17.5))*(1.-smoothstep(5.,11.,h));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      }`,
  }))
  mesh(lathe([[46.5, 56.1875], [46.1, 56.75], [44.5, 56.65], [43.8, 55.4], [37.5, 34.1], [26.1, 7.5], [21.8, 5], [0, 5]]), inside, cup)
  const foot = mesh(lathe([[27.7, .15], [28.4, .7], [28.6, 2.4], [28.4, 3]]), basic({ color: dark ? '#455b4a' : '#778574', side: THREE.DoubleSide }), cup)
  foot.renderOrder = 1
  const waterMaterial = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { edge: { value: new THREE.Color(dark ? '#406c57' : '#91a875') }, centre: { value: new THREE.Color(dark ? '#8dab81' : '#c6ca90') } },
    vertexShader: 'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 st; uniform vec3 edge,centre;
      void main(){vec2 p=st*2.-1.;float r=length(p);
      vec3 col=mix(centre,edge,smoothstep(.22,1.,r)*.7+.16*(p.y+.5));
      col+=vec3(.075)*smoothstep(.953,.98,r)*(1.-smoothstep(.985,1.,r));
      col+=vec3(.12)*exp(-25.*abs(p.y-.54+.12*p.x+.10*p.x*p.x))*(1.-smoothstep(.34,.88,abs(p.x)));
      gl_FragColor=vec4(col,.78+.16*smoothstep(.63,1.,r));
      #include <colorspace_fragment>
      }`,
  }))
  const liquid = mesh(new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2), waterMaterial, cup)
  function level(fill: number) {
    liquid.visible = fill > .002
    const h = 6 + 46 * clamp(fill), r = radius(cupSection, h) - 2.55
    liquid.position.y = h; liquid.scale.set(r, 1, r)
  }
  level(1)
  const inscriptions = [0, 1, 2].map(layer => {
    const data = inscription(layer)
    /** these letters are ink, not cream */
    const deep = layer === 0 || (layer === 2 && !dark)
    const ink = deep ? '#202b22' : '#f7f1db'
    const material = basic({ map: keep(data.texture), color: ink, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    const body = mesh(data.geometry, material)
    body.renderOrder = 3; body.visible = false
    body.layers.enable(LETTERS)
    return { ...data, body, material, ink, deep, own: material.color.clone() }
  })
  let randomState = 44817
  const rnd = () => { randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0; return randomState / 4294967296 }
  const leafPaint = basic({ vertexColors: true, side: THREE.DoubleSide })
  const shadowPaint = basic({ color: dark ? '#111d17' : '#586552', transparent: true, opacity: .45, depthWrite: false })
  const shadowGeo = keep(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2))
  const leaves = Array.from({ length: 20 }, (_, i) => {
    const angle = rnd() * Math.PI * 2, distance = Math.sqrt(rnd()) * (i % 6 === 0 ? 21 : 14)
    const x = 628 + distance * Math.cos(angle), z = 194 + distance * .86 * Math.sin(angle)
    const original = new THREE.Vector3(Math.min(x, 642), TOP_Y + .6 + Math.max(0, 1 - distance / 12) * 2.8, z)
    const leaf = mesh(dryLeaf(i * .71, dark), leafPaint)
    leaf.position.copy(original); leaf.rotation.y = rnd() * Math.PI * 2
    const scale = .64 + .61 * rnd()
    leaf.scale.setScalar(scale)
    const shadow = new THREE.Mesh(shadowGeo, shadowPaint)
    shadow.position.set(original.x + .85, TOP_Y + .22, z + .8)
    shadow.scale.set(7.6 * scale, 1, 2.7 * scale); shadow.rotation.y = leaf.rotation.y
    scene.add(shadow)
    return { leaf, shadow, original, scale, yaw: leaf.rotation.y, roll: rnd() - .5 }
  })
  const targets = Array.from({ length: 4 }, () => new Float32Array(FLECKS * 3))
  const scatter = new Float32Array(FLECKS * 3)
  for (let i = 0; i < FLECKS; i++) {
    const leaf = leaves[i % TRAVELLERS]
    const long = (rnd() - .5) * 13 * leaf.scale, wide = (rnd() - .5) * 3 * leaf.scale
    targets[3].set([leaf.original.x + long * Math.cos(leaf.yaw) + wide * Math.sin(leaf.yaw), leaf.original.y + rnd() * 2, leaf.original.z - long * Math.sin(leaf.yaw) + wide * Math.cos(leaf.yaw)], i * 3)
    scatter.set([rnd(), rnd(), rnd()], i * 3)
    inscriptions.forEach((data, layer) => {
      const pixel = data.pixels[Math.floor(rnd() * data.pixels.length)]
      targets[layer].set(surface(layer, (pixel % data.width) / data.width, Math.floor(pixel / data.width) / data.height), i * 3)
    })
  }
  const current = targets[3].slice(), start = current.slice()
  const dust = keep(new THREE.BufferGeometry())
  dust.setAttribute('position', new THREE.BufferAttribute(current, 3).setUsage(THREE.DynamicDrawUsage))
  dust.setAttribute('seed', new THREE.BufferAttribute(scatter, 3))
  const dustPaint = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { pigment: { value: new THREE.Color(brown) }, opacity: { value: 1 }, px: { value: 1080 }, dayPotFlight: { value: 0 } },
    vertexShader: `attribute vec3 seed; varying vec3 s; uniform float px,dayPotFlight;
      void main(){s=seed;vec4 mv=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mv;gl_PointSize=clamp((.25+.38*seed.x)*px/(-mv.z)*(1.+.72*dayPotFlight),1.+.45*dayPotFlight,8.);}`,
    fragmentShader: `varying vec3 s; uniform vec3 pigment; uniform float opacity,dayPotFlight;
      void main(){vec2 q=2.*gl_PointCoord-1.;float a=s.y*6.28;
      q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
      float mask=1.-smoothstep(.64,1.,abs(q.x)*.9+abs(q.y)*1.65);
      vec3 color=pigment*(.82+.3*s.z);
      float fold=dayPotFlight*smoothstep(.58,.95,s.x)*smoothstep(.08,.34,q.y);
      color=mix(color,vec3(.25,.21,.125),fold);
      gl_FragColor=vec4(color,opacity*mask);
      #include <colorspace_fragment>
      }`,
  }))
  const points = new THREE.Points(dust, dustPaint)
  points.frustumCulled = false; points.visible = false; points.renderOrder = 4; scene.add(points)
  let restLayer: ReadingLayer = 3, travelling = false
  const weights = [0, 0, 0], pigment = new THREE.Color(brown)
  const dryPigment = new THREE.Color('#322f21')
  const leafState = { height: 0, size: 1 }
  function placeLeaves(h: number, scale: number) {
    leafState.height = h; leafState.size = scale
    leaves.slice(0, TRAVELLERS).forEach(({ leaf, shadow, original, yaw, roll, scale: s }, i) => {
      leaf.visible = scale > .002; shadow.visible = scale > .35
      leaf.position.set(original.x + h * .24, original.y + h * (1 + .035 * i), original.z + h * .12)
      leaf.rotation.set(h * .05 * roll, yaw + h * .034, h * (.018 + .003 * i))
      leaf.scale.setScalar(s * scale)
    })
  }
  function ink(layer: number, value: number) {
    weights[layer] = value
    inscriptions[layer].body.visible = value > .002
    inscriptions[layer].material.opacity = value
  }
  function settle(layer: ReadingLayer) {
    restLayer = layer; travelling = false; current.set(targets[layer]); points.visible = false
    inscriptions.forEach((_, i) => ink(i, layer === i ? 1 : 0))
    pigment.set(layer === 3 ? brown : inscriptions[layer].ink)
    placeLeaves(0, layer === 3 ? 1 : 0)
  }
  // Take a snapshot of where every fleck actually is. A mid-flight reversal then
  // starts from those positions, including its current ink and whole-leaf exposure.
  function transfer(layer: ReadingLayer, changingPassage: boolean, opening: boolean) {
    if (!travelling && restLayer === layer) return () => {}
    const fromPile = !travelling && restLayer === 3, toPile = layer === 3
    travelling = true; start.set(current)
    const initialWeight = [...weights], initialPigment = pigment.clone()
    const initialFlight = points.visible ? dustPaint.uniforms.dayPotFlight.value : 0
    const initialLeaf = { ...leafState }, initialDust = points.visible ? dustPaint.uniforms.opacity.value as number : 0
    const finalPigment = new THREE.Color(toPile ? brown : inscriptions[layer].ink)
    return (progress: number) => {
      if (progress >= 1) { settle(layer); return }
      const lift = fromPile ? (opening ? 18 * ease(progress / .24) : 13 * ease(progress / .45)) : 0
      const whole = fromPile ? 1 - ease((progress - .22) / .22) : toPile ? ease((progress - .79) / .21) : 0
      const h = fromPile ? lift : toPile ? 10 * (1 - ease((progress - .76) / .24)) : 0
      const wholeHeight = opening && fromPile ? lift : mix(initialLeaf.height, h, ease(progress / .22))
      placeLeaves(wholeHeight, mix(initialLeaf.size, whole, ease(progress / .21)))
      // The grains first lift free of their own strokes. Only then do they
      // start crossing to the next carrier, following the lens.
      const loosen = changingPassage ? ease(progress / .13) * (1 - ease((progress - .16) / .31)) : 0
      const movement = fromPile ? clamp((progress - .30) / .70) : changingPassage ? clamp((progress - .15) / .85) : progress
      for (let i = 0; i < FLECKS; i++) {
        const j = i * 3, s = scatter[j], lateral = scatter[j + 1] - .5, depth = scatter[j + 2] - .5
        const t = ease((movement - .16 * s) / .84), arc = Math.sin(Math.PI * t)
        const up = lift * (1 - t)
        current[j] = mix(start[j], targets[layer][j], t) + up * .24 + arc * (6 + 19 * lateral) + loosen * 2.4 * lateral
        current[j + 1] = mix(start[j + 1], targets[layer][j + 1], t) + up * (1 + .035 * (i % TRAVELLERS)) + arc * (toPile ? 9 + 9 * s : 19 + 16 * s) + loosen * (1.2 + 1.8 * s)
        // The cup stands between the pot and the pile. On return the flecks
        // round its near side before dropping to each source leaf's footprint.
        current[j + 2] = mix(start[j + 2], targets[layer][j + 2], t) + up * .12 + arc * (12 + 14 * depth) + loosen * (1.8 + depth)
        if (toPile && start[j] > CUP.x - 52) {
          const near = CUP.z + 69 + 11 * depth, across = ease((t - .18) / .64)
          current[j] = mix(start[j], targets[layer][j], across)
          const besideCup = mix(start[j + 2], near, ease(t / .31))
          current[j + 2] = mix(besideCup, targets[layer][j + 2], ease((t - .71) / .29))
        }
      }
      dust.attributes.position.needsUpdate = true
      const enter = ease((progress - (fromPile ? .23 : 0)) / .14)
      const leave = 1 - ease((progress - .87) / .13)
      dustPaint.uniforms.opacity.value = mix(initialDust, 1, enter) * leave
      points.visible = dustPaint.uniforms.opacity.value > .001
      pigment.copy(initialPigment).lerp(finalPigment, ease((progress - .38) / .56))
      // The cream inscription releases dark leaf fragments. Their lit folds
      // stay visible over slate; their ink faces read against the pale iron.
      const dry = !dark && layer === 2 ? 1 - ease((progress - .82) / .16) : 0
      const flight = mix(initialFlight, dry, ease(progress / .11))
      dustPaint.uniforms.dayPotFlight.value = flight
      if (flight) pigment.lerp(dryPigment, flight)
      dustPaint.uniforms.pigment.value.copy(pigment)
      inscriptions.forEach((_, i) => ink(i, initialWeight[i] * (1 - ease(progress / .17)) + (i === layer ? ease((progress - .82) / .18) : 0)))
    }
  }
  settle(3)
  return {
    level, settle, transfer,
    draw(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera) {
      dustPaint.uniforms.px.value = renderer.domElement.height * camera.projectionMatrix.elements[5] / 2
      renderer.autoClear = false
      renderer.clearDepth()
      renderer.render(scene, camera)
      renderer.autoClear = true
    },
    /**
     * R43 (briefs/r43-tea-drawing.md): the words in a change of theme's drawing (wire.ts). Its ground has just covered `cover` (0..1) of the frame `draw`
     * left, the words with it. They are laid again over the ground: the same glyphs on the same surface through the same lens, behind whatever `draw`
     * left before them in the depth buffer, each inscription at the weight it has (a passage in flight shows what is left of it and no more), in the
     * drawing's own line ink (`tone`, sRGB 0..1; `deep`: it is the ink, not the cream). Where that ink is of the letters' own kind they go over as the
     * ground comes. Where it is the other kind (the cup's ink by night, the tray's cream by day) they turn in one frame, as the ground under them has
     * passed between the two (a quarter of a pale ground drowns cream, half of a dark one ink): a letter is never mixed with its own opposite.
     */
    letters(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, tone: readonly [number, number, number], deep: boolean, cover: number) {
      let shown = false
      inscriptions.forEach((item, i) => {
        const strength = weights[i] * (item.deep === deep ? cover * (2 - cover) : cover < (deep ? .25 : .5) ? 0 : 1)
        item.body.visible = strength > .002
        item.material.opacity = strength
        item.material.color.setRGB(tone[0], tone[1], tone[2], THREE.SRGBColorSpace)
        shown ||= item.body.visible
      })
      if (shown) {
        const mask = camera.layers.mask
        camera.layers.set(LETTERS)
        renderer.autoClear = false
        renderer.render(scene, camera)
        renderer.autoClear = true
        camera.layers.mask = mask
      }
      inscriptions.forEach((item, i) => { ink(i, weights[i]); item.material.color.copy(item.own) })
    },
    dispose() { for (const item of resources) item.dispose() },
    get moving() { return travelling },
  }
}
