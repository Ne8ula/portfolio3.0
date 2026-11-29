// Direction 04 amendment 03 §1 as replaced by amendment 05 §1: the sleeve view. The chosen record's sleeve rides the
// camera: a gatefold, two card panels joined at a spine. It is placed in u on the frame at the depth where a real sleeve
// (315 mm) is 776u across, so it is true in size, square to the lens and held by nothing. Its cover turns open on the
// spine like a book's (a rigid card on a real hinge, in the lens's own perspective); the back panel's inner face is the
// inside page: the blank field the DOM sets its words on. Faces are flat tokens (the lantern does not reach the lens);
// no lettering is drawn here but the cover's own print.
import * as THREE from 'three'

import { paintCoverPicture, prepareCovers as preparePictures } from '@/components/notes/covers'
import { recordNumberParts } from '@/lib/projects/record-number'
import { coverGround } from './covers'

import { COVER_BOX } from './cover-box'
import type { buildCrate } from './crate'
import { SLEEVE } from './crate'
import { FAM_LIT, INK_DARK, INK_LIGHT, rgb } from './inks'
import type { Ink } from './inks'
import type { Kit } from './kit'
import { COVER_BODY, COVER_HEAD } from './shaders'

/**
 * u from the frame's left and top (the same at every width). Both panels are `side` square and the closed sleeve lands on
 * the page's own box (`home` = `sheet`: the stage's `sleeve*` anchors equal its `insert*`). The cover: `lift` degrees as
 * its fore edge comes up, `past` at the swing's end, `rest` open (130, the Fallback: at 150 the strip in frame read as a
 * second panel beside the page, not as the cover); `back`: the gatefold's draw back from the lens while the
 * cover stands (mm: the least that keeps the cover under y 160u; 102u without it, 174u at 120); `panel`, `card`: the two
 * cards' thickness, mm; `gutter`: the shade at the fold on the cover's inside, mm; `over`: the landing's overshoot, u.
 */
// (amendment 09 §8: the box, the card and the panel are cover-box.ts's, which the stage reads before the scene exists)
export const SLEEVE_VIEW = { side: COVER_BOX.side, insert: 776, home: COVER_BOX.home, sheet: [136, 260], lift: 12, past: 136, rest: 130, back: 115, panel: COVER_BOX.panel, card: COVER_BOX.card, gutter: 10, over: 12, px: 2048 } as const
const V = SLEEVE_VIEW
/** a rig part: its token flat, and no mirror image in the pool */
const RIG = 'fam = 5.0; if (uMir > 0.5) discard;'
/** amendment 05 §1 "Shading in the turn": a face is one flat tint a frame: its print carried toward ink by uTint */
const TINT = 'col = mix(col, C_INK, uTint);'
// the cover's inside face: its own ground and, amendment 07 §5, that cover's picture printed on it (tStrip, bytes as painted); at the fold a gutter shade
// uP.x wide (uv; u runs to 1 at the spine), ink at 40% to nothing
const INSIDE = /* glsl */ `
  col = texture(tStrip, vUv).rgb;
  col = mix(col, C_INK, 0.4 * clamp((vUv.x - 1.0 + uP.x) / uP.x, 0.0, 1.0));
`
/**
 * Amendment 07 §5, the strip: of the opened cover's inside face the frame shows the `seen` of its width next the spine (about 140u). The picture is laid
 * `scale` times the face's size in the cover's ink at `ink` on the cover's ground; the Fallback's numeral stands `numeral` of the face tall.
 */
const STRIP = { px: 1024, src: 512, seen: 0.17, scale: 1.6, ink: 0.55, numeral: 96 / 776 }
// the inside page: the hard-edged shadow of the cover's fore edge, uP.x to uP.y across it (uv from the spine), ink at uP.z
const PAGE = /* glsl */ `
  if (vUv.x > uP.x && vUv.x < uP.y) col = mix(col, C_INK, uP.z);
`
const clamp = (k: number) => Math.min(1, Math.max(0, k))
const smooth = (k: number) => k * k * (3 - 2 * k)

export function buildSleeveView(kit: Kit, crate: ReturnType<typeof buildCrate>, camera: THREE.PerspectiveCamera, redraw?: () => void, need?: () => number) {
  const S = SLEEVE.size
  const pal = kit.look?.pal
  const flat = (hex: string): Ink => ({ fam: FAM_LIT, weight: 0, col: rgb(hex) })
  const group = new THREE.Group()
  const hinge = new THREE.Group()
  group.visible = false
  kit.scene.add(group)
  group.add(hinge)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = V.px
  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 8
  texture.userData.live = true // (R43, tone.ts: painted again as the scene runs: it stays this one in both themes)
  const tMap = { value: texture as THREE.Texture }
  const paper = (id: number) => kit.mat(flat(pal?.row ?? '#EEF2E6'), id, THREE.FrontSide, RIG, new THREE.Vector4())
  // the back panel: its inner face is the inside page: night, the next darker token under the grooved panels' ground
  // (`top` gives 6.5:1 under the pale words, `topShade` 9.3:1); day, the covers' cream. Its face lies in the rig's plane.
  const sheetHex = pal ? (kit.look?.theme === 'dark' ? pal.topShade : pal.sheet) : '#FAF8F0'
  const sheetId = kit.newId()
  const shade = new THREE.Vector4(2, 2, 0, 0)
  const panel = kit.mesh(new THREE.BoxGeometry(S, S, V.panel), kit.ink.SHEET, [0, 0, -V.panel / 2], { parent: group, id: sheetId, cast: false })
  const edge = paper(sheetId)
  panel.material = [edge, edge, edge, edge, kit.mat(flat(sheetHex), sheetId, THREE.FrontSide, PAGE + RIG, shade), edge]
  // the cover: a rigid card hinged on the spine (the left edge), its front the record's cover, its inside that cover's own ground
  const id = kit.newId()
  const tints = { front: { value: 0 }, inside: { value: 0 } }
  // (uP.w 0.25: the cover is in view, so its strip keeps the numeral and prints no second title: shaders.ts COVER_BODY)
  const coverMat = kit.mat(flat(pal?.sheet ?? '#FAF8F0'), id, THREE.FrontSide, COVER_BODY + TINT + RIG, new THREE.Vector4(0, 66 / S, 4 / S, 0.25), `${COVER_HEAD}\nuniform float uTint;`, { tMap, uRow: { value: 0 }, uTint: tints.front })
  // amendment 07 §5: the inside face's own print: the cover's ground and its picture, lettering and tab left out
  // (r27 run 3, speed: a strip a record, each painted once: before `ready` while the print pass links, or while the scene idles after it (`warm`), so a
  // record's first opening paints nothing: 80 ms of the move's first frame went on it)
  const catalogue = crate.catalogue
  // (R43: a strip is a theme's print: a set a theme, each painted once; the theme that stands first, the other in the idle turns after it)
  type Theme = 'dark' | 'light'
  const themeNow = (): Theme => (kit.look?.theme === 'light' ? 'light' : 'dark')
  const stripSet = () => catalogue.map(() => { const c = document.createElement('canvas'); c.width = c.height = STRIP.px; return c })
  const stripsOf: Record<Theme, HTMLCanvasElement[]> = { dark: stripSet(), light: stripSet() }
  const doneOf: Record<Theme, boolean[]> = { dark: catalogue.map(() => false), light: catalogue.map(() => false) }
  const stripTexture = new THREE.CanvasTexture(stripsOf[themeNow()][0])
  stripTexture.anisotropy = 8
  stripTexture.userData.live = true
  const insideMat = kit.mat(flat(pal?.sheet ?? '#FAF8F0'), id, THREE.FrontSide, INSIDE + TINT + RIG, new THREE.Vector4(V.gutter / S), 'uniform float uTint;\nuniform sampler2D tStrip;', { uTint: tints.inside, tStrip: { value: stripTexture } })
  // the stage's picture layer (components/notes/covers.ts paintCoverPicture) loads its own artwork: until it has, the strip is the cover's ground
  const pictures = preparePictures(catalogue).then(() => true, () => false)
  let painted = -1
  /**
   * The strip of record `i`: its cover's ground (crate.ts GROUNDS); on it the cover's picture as the painter gives it without lettering or tab, in the
   * cover's ink at 0.55, 1.6 times the face's size, placed so that the densest 140u of it stands in the part of the face the frame shows. The painter
   * holds no picture (a cover of type alone) or is not to hand: the Fallback, the record's numeral from its tab with the tab's dot, in the strip's upper third.
   */
  const paintStrip = (i: number, theme: Theme = themeNow()) => {
    const ctx = stripsOf[theme][i]?.getContext('2d')
    if (!ctx || !kit.look || !catalogue[i]) return
    const pal = theme === 'light' ? INK_LIGHT : INK_DARK
    const stripDone = doneOf[theme]
    stripDone[i] = true
    const N = STRIP.px, M = STRIP.src
    const tone = coverGround(catalogue[i].slug)
    const [ground, ink] = [pal[tone], tone === 'ink' ? pal.sheet : pal.ink]
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = ground
    ctx.fillRect(0, 0, N, N)
    const src = document.createElement('canvas')
    src.width = src.height = M
    const sctx = src.getContext('2d', { willReadFrequently: true })
    let has = false
    try {
      has = !!sctx && paintCoverPicture(sctx, catalogue[i].slug, M, theme, { ink: pal.ink, sheet: pal.sheet, row: pal.row, topShade: pal.topShade, jade: pal.jade }, catalogue)
    } catch {
      // not prepared yet: once it is, this record's strip is painted again
      stripDone[i] = false
      if (painted !== i) void pictures.then((ok) => { if (ok && index === i) { painted = i; paintStrip(i); stripTexture.image = stripsOf[themeNow()][i]; stripTexture.needsUpdate = true; redraw?.() } })
    }
    if (has && sctx) {
      const img = sctx.getImageData(0, 0, M, M), d = img.data
      const luma = (k: number) => 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]
      const g = luma((3 * M + 3) * 4)
      const [r, gr, b] = rgb(ink).map((c) => Math.round(c * 255))
      const m = new Float32Array(M * M)
      let top = 1
      for (let k = 0; k < M * M; k++) { m[k] = Math.abs(luma(k * 4) - g); top = Math.max(top, m[k]) }
      for (let k = 0; k < M * M; k++) { m[k] /= top; d.set([r, gr, b, Math.round(255 * STRIP.ink * m[k])], k * 4) }
      // the densest columns the frame can show, then the densest rows of them
      const [wide, tall] = [Math.round((M * STRIP.seen) / STRIP.scale), Math.round(M / STRIP.scale)]
      const best = (len: number, win: number, sum: (at: number) => number) => {
        const line = Array.from({ length: len }, (_, at) => sum(at))
        let [at, most, run] = [0, -1, 0]
        for (let k = 0; k < len; k++) { run += line[k] - (k >= win ? line[k - win] : 0); if (k >= win - 1 && run > most) { most = run; at = k - win + 1 } }
        return at
      }
      const x0 = best(M, wide, (x) => { let t = 0; for (let y = 0; y < M; y += 2) t += m[y * M + x]; return t })
      const y0 = best(M, tall, (y) => { let t = 0; for (let x = x0; x < x0 + wide; x++) t += m[y * M + x]; return t })
      sctx.putImageData(img, 0, 0)
      const k = (STRIP.scale * N) / M
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(src, (1 - STRIP.seen) * N - x0 * k, -y0 * k, M * k, M * k)
    } else if (kit.look?.han) {
      const h = STRIP.numeral * N, x = (1 - STRIP.seen / 2 - 0.01) * N
      ctx.fillStyle = ink
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const { han, figures } = recordNumberParts(i)
      if (figures) {
        ctx.font = `900 ${h * .72}px ${kit.look.han}`
        ctx.fillText(han, x, .18 * N, STRIP.seen * N * .86)
        ctx.font = `500 ${h * .6}px ${getComputedStyle(document.documentElement).getPropertyValue('--font-mono') || 'monospace'}`
        ctx.fillText(figures, x, .25 * N, STRIP.seen * N * .86)
      } else {
        ctx.font = `900 ${h}px ${kit.look.han}`
        ctx.fillText(han, x, .2 * N)
      }
      ctx.fillStyle = pal.jade
      ctx.beginPath()
      ctx.arc(x, 0.2 * N + 0.95 * h, 0.3 * h, 0, 2 * Math.PI)
      ctx.fill()
    }
  }
  let prepared = false
  const warmedOf: Record<Theme, boolean[]> = { dark: catalogue.map(() => false), light: catalogue.map(() => false) }
  void pictures.then(() => { prepared = true })
  hinge.position.set(-S / 2, 0, 0)
  const cover = kit.mesh(new THREE.BoxGeometry(S, S, V.card), kit.ink.ROW, [S / 2, 0, V.card / 2], { parent: hinge, id, cast: false })
  const card = paper(id)
  // BoxGeometry groups: +X, -X, +Y, -Y, +Z, -Z
  cover.material = [card, card, card, card, coverMat, insideMat]
  // the leader: a 1u jade line from a point of the frame to a point of the world, a mark (flat, no outline, no mirror image)
  const lineGeo = new THREE.BufferGeometry()
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3))
  lineGeo.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3))
  lineGeo.setIndex([0, 1, 2, 2, 1, 3])
  const leader = kit.mesh(lineGeo, kit.ink.JADE, [0, 0, 0], { cast: false })
  leader.material = kit.mat(flat(pal?.jade ?? '#0E9F6E'), leader.userData.id as number, THREE.DoubleSide, `id = -id; ${RIG}`, new THREE.Vector4())
  leader.frustumCulled = false
  leader.visible = false

  let index: number | null = null
  /** the page's box and the sleeve's (one box since amendment 05), u from the frame's left and top: x, y, side */
  const boxU: { sleeve: number[]; insert: number[] } = { sleeve: [V.home[0], V.home[1], V.side], insert: [V.sheet[0], V.sheet[1], V.insert] }
  const from = new THREE.Vector3(), start = new THREE.Quaternion(), end = new THREE.Vector3()
  /** u at 1 mm before the lens, the rig's depth (mm) and mm a u there */
  const lens = () => {
    const f = 540 / Math.tan((camera.fov * Math.PI) / 360)
    return { f, depth: (S * f) / V.side, mm: S / V.side }
  }
  /** the middle of a square of the frame (u from its left and top; `w`: the frame's width, u), `z` mm nearer the lens than the rig's plane, in the world */
  const at = (out: THREE.Vector3, x: number, y: number, s: number, w: number, z = 0) => {
    const { depth, mm } = lens()
    return out.set((x + s / 2 - w / 2) * mm, (540 - y - s / 2) * mm, -depth + z).applyMatrix4(camera.matrixWorld)
  }

  return {
    /** R43: the theme changed: the record at the lens wears the theme's cover and strip (both made ahead as a rule: nothing is painted) */
    retone() {
      if (index === null) return
      const k = index
      index = null
      this.select(k)
    },
    /** the sleeve view's record (catalogue index): its cover is painted at the lens's size */
    select(next: number) {
      if (!crate.sleeves[next]) return false
      if (next === index) return true
      index = next
      // (r27 run 3, speed: where the frame shows the cover no larger than the crate's own print of it (1,024 px: every frame up to 1,414 device px
      // high), that print is the lens's cover too, and nothing is painted or uploaded as the move starts: 320 ms of its first frame went on it)
      const shared = crate.textures[next]
      const ctx = canvas.getContext('2d')
      if (shared && (shared.image as HTMLCanvasElement).width >= (need?.() ?? V.px)) tMap.value = shared
      else if (ctx) {
        try {
          crate.paint(ctx, next, V.px)
        } catch { /* the painter is not ready: the sleeve's ground stands */ }
        tMap.value = texture
        texture.needsUpdate = true
      }
      painted = -1
      if (!doneOf[themeNow()][next]) paintStrip(next)
      stripTexture.image = stripsOf[themeNow()][next]
      stripTexture.needsUpdate = true
      return true
    },
    /** r27 run 3, speed: paint one strip not yet painted (the pictures being to hand); true while one is left. Called a frame apart, never during a move. */
    // (R43, `own`: only the theme that stands: the other theme's strips wait until that theme itself is ready)
    warm(own = false) {
      if (!prepared) return !own
      for (const theme of (own ? [themeNow()] : [themeNow(), themeNow() === 'dark' ? 'light' : 'dark']) as Theme[]) {
        const i = doneOf[theme].findIndex((done, k) => !done && !warmedOf[theme][k])
        if (i < 0) continue
        warmedOf[theme][i] = true
        paintStrip(i, theme)
        return true
      }
      return false
    },
    /**
     * Stand it. `fly`: 0 the sleeve in the crate (not drawn here) .. 1 at the lens, closed and square on the page's box;
     * `theta`: the cover's angle on its spine, degrees (0 closed, 180 flat open); `back`: the whole gatefold drawn back
     * from the lens along its axis, mm; `w`: the frame's width, u.
     */
    place(fly: number, theta: number, back: number, w: number) {
      group.visible = index !== null && fly > 0
      if (!group.visible || index === null) return
      camera.updateMatrixWorld()
      const { depth } = lens()
      // the landing's overshoot: toward the lens, gone in the flight's last eighth
      const over = fly < 1 ? (V.over / V.side) * depth * Math.sin(Math.PI * clamp((fly - 0.72) / 0.28)) : 0
      at(end, V.home[0], V.home[1], V.side, w, over - back)
      if (fly < 1) {
        const s = crate.sleeves[index].group
        s.updateWorldMatrix(true, false)
        from.set(0, S / 2, 0).applyMatrix4(s.matrixWorld)
        s.getWorldQuaternion(start)
        const k = smooth(clamp(fly / 0.86))
        group.position.copy(from).lerp(end, k)
        group.position.y += Math.sin(k * Math.PI) * 70
        group.quaternion.copy(start).slerp(camera.quaternion, k)
      } else {
        group.position.copy(end)
        group.quaternion.copy(camera.quaternion)
      }
      // the turn: the fore edge comes toward the lens and falls to the left; each face one flat tint
      const a = (theta * Math.PI) / 180
      hinge.rotation.y = -a
      tints.front.value = theta < 90 ? 0.35 * Math.sin(a) : 0
      tints.inside.value = theta >= 90 ? 0.35 * Math.sin(a) * clamp((V.rest - theta) / (V.rest - 90)) : 0
      // the fore edge's shadow on the page: 0.15 of the cover's overhang wide, gone once the cover stands
      shade.set(Math.cos(a), 1.15 * Math.cos(a), theta > 0 && theta < 90 ? 0.4 : 0, 0)
      group.updateMatrixWorld(true)
    },
    /**
     * The leader: from a point of the frame (u from its left and top; null: none) to a point of the world. It lies level,
     * at that point's own height: its near end is where the ray through the frame's point meets that level, so it runs
     * over the table and passes behind (or through) whatever stands between.
     */
    lead(fromU: [number, number] | null, to: THREE.Vector3 | null, w: number) {
      leader.visible = !!fromU && !!to
      if (!fromU || !to || !leader.visible) return
      camera.updateMatrixWorld()
      const { f } = lens()
      const ray = new THREE.Vector3(fromU[0] - w / 2, 540 - fromU[1], -f).transformDirection(camera.matrixWorld)
      const far = new THREE.Vector3().subVectors(to, camera.position).length()
      const t = ray.y < -1e-4 ? Math.min((to.y - camera.position.y) / ray.y, 4 * far) : far
      const a = new THREE.Vector3().copy(camera.position).addScaledVector(ray, t)
      const d = new THREE.Vector3().subVectors(a, camera.position).dot(new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld))
      const fwd = new THREE.Vector3(0, 0, -1).transformDirection(camera.matrixWorld)
      const across = new THREE.Vector3().subVectors(to, a).cross(fwd).normalize()
      const pos = lineGeo.getAttribute('position') as THREE.BufferAttribute
      // 1u wide at each end's own depth
      ;[[a, d], [to, new THREE.Vector3().subVectors(to, camera.position).dot(fwd)]].forEach(([p, depth], i) => {
        const half = (0.5 * (depth as number)) / f
        const q = p as THREE.Vector3
        pos.setXYZ(i * 2, q.x + across.x * half, q.y + across.y * half, q.z + across.z * half)
        pos.setXYZ(i * 2 + 1, q.x - across.x * half, q.y - across.y * half, q.z - across.z * half)
      })
      pos.needsUpdate = true
    },
    /** the rig's depth before the lens, m (the print pass keeps the halo and the brushed strokes off what stands this near) */
    get depth() {
      return lens().depth / 1000
    },
    get index() {
      return index
    },
    get shown() {
      return group.visible
    },
    /** amendment 09 §8: the cover's printed face as it stands, in the world: top left, top right, bottom right, bottom left */
    corners: () => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => cover.localToWorld(new THREE.Vector3((x * S) / 2, (y * S) / 2, V.card / 2)).toArray()),
    /** the gatefold (its origin is the middle of the page's face) */
    group,
    boxU,
    sheetHex,
    ids: { sleeve: id, insert: sheetId },
    dispose: () => { texture.dispose(); stripTexture.dispose() },
  }
}
