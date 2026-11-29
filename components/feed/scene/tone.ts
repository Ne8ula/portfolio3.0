// R43 (briefs/r43-scene.md): a change of theme re-tones the scene where it stands. The parts are built once. What a theme
// changes of them is a table: per material its two shader sources and the uniforms whose values differ, per mesh a flag
// or two. The table is read off a second kit on which the same builders ran for the other palette: no renderer, nothing
// uploaded. Its materials answer the live kit's one for one (kit.ts `meshes`, `calls`); its meshes and geometry are
// dropped, and only its strings, its values and the textures painted for its palette are kept.
import * as THREE from 'three'

import type { InkTheme } from './inks'
import type { Kit } from './kit'

type Val = unknown
type Side = { vs: string; fs: string; side: THREE.Side; vals: Record<string, Val> }
type Rec = { m: THREE.ShaderMaterial; dark: Side; light: Side }
type Flag = { mesh: THREE.Mesh; dark: { brush: unknown; cast: boolean; geo: THREE.BufferGeometry }; light: { brush: unknown; cast: boolean; geo: THREE.BufferGeometry } }

const list = (m: THREE.Material | THREE.Material[]) => (Array.isArray(m) ? m : [m]) as THREE.ShaderMaterial[]
const isTexture = (v: Val): v is THREE.Texture => !!v && (v as THREE.Texture).isTexture === true
const clone = (v: Val): Val =>
  Array.isArray(v) ? v.map(clone) : v && typeof v === 'object' && !isTexture(v) && typeof (v as { clone?: unknown }).clone === 'function' ? (v as { clone(): Val }).clone() : v
/** a texture the scene paints again as it runs (sleeve-view.ts): it stays the live one, and its owner paints it for the theme */
const live = (t: THREE.Texture) => t.userData.live === true
const sameBytes = (a: ArrayLike<number> | undefined, b: ArrayLike<number> | undefined) => {
  if (!a || !b || a.length !== b.length) return false
  if (a === b) return true // (what holds no token of a theme is made once and read by both kits: the wall's leaves, the figure's shade)
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}
const same = (a: Val, b: Val): boolean => {
  if (a === b) return true
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]))
  if (isTexture(a) && isTexture(b)) {
    if (live(a) && live(b)) return true
    const [p, q] = [a.image as { data?: ArrayLike<number>; width?: number } | null, b.image as { data?: ArrayLike<number>; width?: number } | null]
    return !!p?.data && !!q?.data && p.width === q.width && sameBytes(p.data, q.data)
  }
  if (a && b && typeof a === 'object' && typeof b === 'object' && typeof (a as { equals?: unknown }).equals === 'function') return (a as { equals(o: Val): boolean }).equals(b)
  return false
}
/** a value into a uniform, in the object it holds where it holds one: a builder's own reference to it stays good */
const put = (u: THREE.IUniform | undefined, v: Val) => {
  if (!u) return
  const cur = u.value as Val
  if (Array.isArray(cur) && Array.isArray(v) && cur.length === v.length) v.forEach((x, i) => { const c = cur[i] as { copy?(o: Val): void } | number; if (c && typeof c === 'object' && c.copy && x && typeof x === 'object') c.copy(x); else (cur as Val[])[i] = x })
  else if (cur && v && typeof cur === 'object' && !isTexture(cur) && typeof (cur as { copy?: unknown }).copy === 'function' && typeof v === 'object') (cur as { copy(o: Val): void }).copy(v)
  else u.value = isTexture(v) || typeof v !== 'object' || v === null ? v : clone(v)
}
const sameGeo = (a: THREE.BufferGeometry, b: THREE.BufferGeometry) => {
  const [p, q] = [Object.keys(a.attributes), Object.keys(b.attributes)]
  return p.length === q.length && p.every((k) => !!b.attributes[k] && sameBytes(a.attributes[k].array, b.attributes[k].array))
}

export type Pristine = ReturnType<typeof pristine>
/**
 * The live kit as built, before anything has run: each material's uniform values and each mesh's materials and flags (taken as the build ends).
 * `into`: taken again later for what the kit has made since (the cartridge, made after the first frame): what stands in it already is kept.
 */
export function pristine(kit: Kit, into?: { mats: Map<THREE.ShaderMaterial, Record<string, Val>>; meshes: { mats: THREE.ShaderMaterial[]; cast: boolean; visible: boolean; brush: unknown; geo: THREE.BufferGeometry }[] }) {
  const mats = into?.mats ?? new Map<THREE.ShaderMaterial, Record<string, Val>>()
  const take = (m: THREE.ShaderMaterial) => { if (m?.uniforms && !mats.has(m)) mats.set(m, Object.fromEntries(Object.entries(m.uniforms).map(([k, u]) => [k, clone(u.value)]))) }
  kit.calls.forEach(take)
  const meshes = into?.meshes ?? []
  for (const mesh of kit.meshes.slice(meshes.length)) { const own = list(mesh.material); own.forEach(take); meshes.push({ mats: own.slice(), cast: mesh.castShadow, visible: mesh.visible, brush: mesh.userData.brush as unknown, geo: mesh.geometry }) }
  return { mats, meshes }
}

export type Tone = NonNullable<ReturnType<typeof harvest>>
/**
 * The table, from the live kit (built in `theme`, as `was` has it) and a second kit built by the same calls for the other theme. Null where the two do not
 * answer one another (a builder that makes other parts by day than by night): the caller then keeps the scene's rebuild.
 */
export function harvest(kit: Kit, other: Kit, was: Pristine, theme: InkTheme) {
  if (kit.meshes.length !== other.meshes.length || kit.calls.length !== other.calls.length || was.meshes.length !== kit.meshes.length) return null
  const pool = new Map<string, string>()
  const intern = (s: string) => pool.get(s) ?? (pool.set(s, s), s)
  const valsOf = (m: THREE.ShaderMaterial) => was.mats.get(m) ?? Object.fromEntries(Object.entries(m.uniforms).map(([k, u]) => [k, u.value as Val]))
  const alike = (a: THREE.ShaderMaterial, b: THREE.ShaderMaterial) =>
    a === b || (a.fragmentShader === b.fragmentShader && a.vertexShader === b.vertexShader && a.side === b.side && Object.keys(a.uniforms).every((k) => k in b.uniforms && same(a.uniforms[k].value, b.uniforms[k].value)))
  const pair = new Map<THREE.ShaderMaterial, THREE.ShaderMaterial>()
  const forks = new Map<THREE.ShaderMaterial, THREE.ShaderMaterial[]>()
  const report = { forks: 0, loose: 0, slots: 0, visible: 0, flags: 0 }
  /** by the live theme two faces share one material that the other theme tells apart: the face takes a material of its own (the same program, its own ink) */
  const fork = (m: THREE.ShaderMaterial) => {
    const own = m.clone()
    for (const k of Object.keys(m.uniforms)) if (k !== 'uCol' && k !== 'uAux' && k !== 'uFlag' && k !== 'uP') own.uniforms[k] = m.uniforms[k]
    const kept = was.mats.get(m)
    if (kept) was.mats.set(own, kept)
    report.forks++
    return own
  }
  kit.meshes.forEach((mesh, i) => {
    const [mine, theirs] = [was.meshes[i].mats, list(other.meshes[i].material)]
    if (mine.length !== theirs.length) return void report.slots++
    mine.forEach((m, s) => {
      const d = theirs[s]
      const got = pair.get(m)
      if (!got) return void pair.set(m, d)
      if (alike(got, d)) return
      let own = (forks.get(m) ?? []).find((x) => alike(pair.get(x)!, d))
      if (!own) { own = fork(m); pair.set(own, d); forks.set(m, [...(forks.get(m) ?? []), own]) }
      // (a face the scene has since given another material keeps it)
      if (Array.isArray(mesh.material)) { if (mesh.material[s] === m) mesh.material[s] = own } else if (mesh.material === m) mesh.material = own
    })
  })
  // what no mesh wore as the build ended (a builder's spare: a state's other material)
  kit.calls.forEach((m, i) => {
    const d = other.calls[i]
    const got = pair.get(m)
    if (!got) pair.set(m, d)
    else if (!alike(got, d) && !(forks.get(m) ?? []).some((x) => alike(pair.get(x)!, d))) report.loose++
  })
  const recs: Rec[] = []
  /** the textures the other theme alone prints: uploaded ahead (feed-scene.ts), so its first frame uploads none */
  const textures = new Set<THREE.Texture>()
  /** and the live theme's own of the same uniforms: a part that holds the other theme's now no longer disposes these */
  const mine_ = new Set<THREE.Texture>()
  for (const [m, d] of pair) {
    const mine = valsOf(m)
    const names = Object.keys(d.uniforms).filter((k) => k in m.uniforms && !same(mine[k], d.uniforms[k].value))
    const a: Side = { vs: intern(m.vertexShader), fs: intern(m.fragmentShader), side: m.side, vals: Object.fromEntries(names.map((k) => [k, mine[k]])) }
    const b: Side = { vs: intern(d.vertexShader), fs: intern(d.fragmentShader), side: d.side, vals: Object.fromEntries(names.map((k) => [k, clone(d.uniforms[k].value)])) }
    if (a.fs === b.fs && a.vs === b.vs && a.side === b.side && !names.length) continue
    for (const v of Object.values(b.vals)) for (const t of Array.isArray(v) ? v : [v]) if (isTexture(t)) textures.add(t)
    for (const v of Object.values(a.vals)) for (const t of Array.isArray(v) ? v : [v]) if (isTexture(t)) mine_.add(t)
    recs.push(theme === 'dark' ? { m, dark: a, light: b } : { m, dark: b, light: a })
  }
  const flags: Flag[] = []
  kit.meshes.forEach((mesh, i) => {
    const [p, o] = [was.meshes[i], other.meshes[i]]
    if (p.visible !== o.visible) report.visible++
    const geo = sameGeo(p.geo, o.geometry) ? p.geo : o.geometry
    if (p.cast === o.castShadow && JSON.stringify(p.brush ?? null) === JSON.stringify(o.userData.brush ?? null) && geo === p.geo) return
    const [a, b] = [{ brush: p.brush, cast: p.cast, geo: p.geo }, { brush: o.userData.brush as unknown, cast: o.castShadow, geo }]
    flags.push(theme === 'dark' ? { mesh, dark: a, light: b } : { mesh, dark: b, light: a })
  })
  report.flags = flags.length
  // (a mesh that wears another number of materials by day than by night cannot be re-toned where it stands)
  if (report.slots) return null
  return {
    report: { ...report, materials: pair.size, toned: recs.length, sources: pool.size, textures: textures.size },
    textures: [...textures],
    /** every material and mesh as `theme` has it: its source (three keeps the program of each it has drawn), its tokens, its flags. No state is touched. */
    apply(to: InkTheme) {
      for (const r of recs) {
        const [m, t] = [r.m, r[to]]
        if (m.fragmentShader !== t.fs || m.vertexShader !== t.vs || m.side !== t.side) { m.fragmentShader = t.fs; m.vertexShader = t.vs; m.side = t.side; m.needsUpdate = true }
        for (const k in t.vals) put(m.uniforms[k], t.vals[k])
      }
      for (const f of flags) {
        const t = f[to]
        f.mesh.castShadow = t.cast
        if (t.brush === undefined) delete f.mesh.userData.brush
        else f.mesh.userData.brush = t.brush
        if (f.mesh.geometry !== t.geo && (f.mesh.geometry === f.dark.geo || f.mesh.geometry === f.light.geo)) f.mesh.geometry = t.geo
      }
    },
    dispose() {
      for (const t of [...textures, ...mine_]) t.dispose()
      for (const own of forks.values()) for (const m of own) m.dispose()
      for (const f of flags) if (f.dark.geo !== f.light.geo) { f.dark.geo.dispose(); f.light.geo.dispose() }
    },
  }
}
