import { describe, expect, it, vi } from 'vitest'
import { paintShoreInk, shoreInset, shoreLabelLayout, shoreLabelType } from '@/components/feed/stage/shore-ink'
import type { Anchors } from '@/components/feed/contract'

const shore = (y: number, solids: Anchors['solids'] = []) => ({
  objects: { waterlineA: { x: 48, y }, waterlineB: { x: 420, y } }, solids,
})
// An envelope wider than CONTACT; runtime measures all six loaded labels, not this fixture.
const metrics = (c: number) => ({ width: 156 * c, ascent: 29 * c })
const laptopPost = { name: 'roof-post', left: 1194.2717401969692, top: 169.25384909614013, right: 1260.0159691044046, bottom: 560.4629880555706 }
const portraitPost = { name: 'roof-post', left: 688.2927052788259, top: 116.3994416000715, right: 714.186381489346, bottom: 310.69593300021705 }

describe('R42 right-shore clearance', () => {
  it('keeps the original wide dry optical margin and reflection', () => {
    expect(shoreLabelLayout(shore(540.517), 1920, 1080, 1, metrics(1))).toEqual({ right: 1872, scale: 1, widthScale: 1, depth: 51 })
  })

  it('uses the actual post segment at the inscription, reclaiming margin before reducing type', () => {
    const c = 768 / 1080, w = 421.8822582448695
    const layout = shoreLabelLayout(shore(w, [laptopPost, { ...laptopPost, name: 'awning' }]), 1366, 768, c, metrics(c))!
    expect(layout.scale).toBe(1)
    expect(layout.right).toBeGreaterThan(1366 - 48 * c)
    expect(layout.right + 3).toBeLessThanOrEqual(1366 - 8 * c)
    const top = w - metrics(c).ascent - 1 - 8 * c
    const post = laptopPost.right + (laptopPost.left - laptopPost.right) * (top - laptopPost.top) / (laptopPost.bottom - laptopPost.top)
    expect(layout.right - metrics(c).width - 3).toBeCloseTo(post + 8 * c, 6)
    expect(1366 - layout.right).toBeGreaterThan(24)
  })

  it('uses a visible fallback in the old 1024px rain camera without demanding the new inset there', () => {
    const c = 1024 / 1500
    const post = { name: 'roof-post', left: 914.1424713975297, top: 150.5429704917941, right: 950.1138239584063, bottom: 422.15604055214385 }
    const layout = shoreLabelLayout(shore(336.4204236799845, [post]), 1024, 768, c, metrics(c))
    expect(layout.scale).toBeLessThan(1)
    expect(40 * c * layout.scale).toBeGreaterThanOrEqual(20)
    expect(20 * c * layout.scale).toBeGreaterThanOrEqual(10)
    expect(layout.depth).toBe(Math.floor(51 * c * layout.scale))
    expect(layout.right + 3).toBeLessThanOrEqual(1024 - 8 * c)
  })

  it.each([
    { deckTop: 257.7034766806006, lanternRight: 582.2208712114639 },
    { deckTop: 256.45633029161064, lanternRight: 581.8721291461046 },
  ])('keeps both portrait.json deck positions stable in the expanded physical lane: $deckTop', ({ deckTop, lanternRight }) => {
    const c = 768 / 1500, w = 249.65455624648922
    const solids = [
      portraitPost, { ...portraitPost, name: 'awning' },
      { name: 'crate', left: 366.5124741011397, top: 225.75263878733728, right: 446.7320554853884, bottom: 310.7451792938652 },
      { name: 'deck', left: 456.81911737002724, top: deckTop, right: 560.6131125255898, bottom: 301.9462238342194 },
      { name: 'lantern', left: 538.8328582363501, top: 147.87712689700066, right: lanternRight, bottom: 309.08580946728244 },
      { name: 'gourd', left: 572.0217248569036, top: 235.36653422444363, right: 605.5894892253732, bottom: 284.3444519402931 },
      { name: 'tea', left: 613.9160537736487, top: 238.6938786581797, right: 677.6767607224369, bottom: 288.15562015104706 },
    ]
    // The old x≈700 post cannot hold 20px lettering plus a 30px inset. Model the scene brief's 66px shift, not a hidden label.
    const expanded = solids.map(box => ({ ...box, left: box.left - 66, right: box.right - 66 }))
    const type = shoreLabelType(768, c), measured = { width: 88, ascent: 17 }
    const layout = shoreLabelLayout(shore(w, expanded), 768, 1024, c, measured)
    expect(layout).toEqual({ right: 738, scale: 1, widthScale: 1, depth: 26 })
    expect(type).toEqual({ main: 22, action: 12 })
    const left = layout.right - measured.width
    const top = w - measured.ascent - 1 - 8 * c
    const post = portraitPost.right - 66 + (portraitPost.left - portraitPost.right) * (top - portraitPost.top) / (portraitPost.bottom - portraitPost.top)
    expect(left - 3).toBeGreaterThanOrEqual(post + 8 * c)
    expect(shoreLabelLayout(shore(w, [expanded[0]]), 768, 1024, c, measured)).toEqual(layout)
    const old = shoreLabelLayout(shore(w, solids), 768, 1024, c, measured)
    expect(old.scale * type.main).toBe(20)
    expect(old.widthScale).toBeGreaterThanOrEqual(.9)
    expect(old.right + 3).toBeLessThanOrEqual(768 - 8 * c)
  })

  it.each([
    { width: 768, height: 1024, y: 239.84, edge: 642, inset: 30 },
    // At 1024, the 2:1 type ratio needs 24/12px (96px ink), plus 3px mask and 8c clearance.
    { width: 1024, height: 768, y: 319.78, edge: 887, inset: 32 },
  ])('fits upright ink and the full mirror beside a dry $width desk at readable size', ({ width, height, y, edge, inset }) => {
    const c = width / 1500, type = shoreLabelType(width, c)
    const measured = { width: 4 * type.main, ascent: .78 * type.main }
    const tea = { name: 'tea', left: edge - 100, right: edge, top: y - 10, bottom: y + 60 }
    const layout = shoreLabelLayout(shore(y, [tea]), width, height, c, measured)
    expect(width - layout.right).toBe(inset)
    expect(layout.widthScale).toBe(1)
    expect(type.main * layout.scale).toBeGreaterThanOrEqual(22)
    expect(type.action * layout.scale).toBeGreaterThanOrEqual(12)
    expect(layout.right - measured.width * layout.scale - 3).toBeGreaterThanOrEqual(edge + Math.max(4, 8 * c))
    expect(layout.depth).toBe(Math.floor(51 * c * layout.scale))
  })

  it('uses all available width in the tighter dry 1024 reservation without crossing the hard type floor', () => {
    const width = 1024, c = width / 1500, y = 319.78, edge = 890
    const type = shoreLabelType(width, c), measured = { width: 4 * type.main, ascent: .78 * type.main }
    const tea = { name: 'tea', left: edge - 100, right: edge, top: y - 10, bottom: y + 60 }
    const layout = shoreLabelLayout(shore(y, [tea]), width, 768, c, measured)
    const available = width - 32 - edge - 8 * c - 3
    // Only 93.538667px is available; preserving the 2:1 type ratio needs 96px for a 12px action.
    expect(available).toBeLessThan(measured.width * (12 / type.action))
    expect(layout.right).toBe(992)
    expect(layout.widthScale).toBe(1)
    expect(measured.width * layout.scale).toBeLessThanOrEqual(available)
    expect(measured.width * layout.scale).toBeCloseTo(available, 6)
    expect(type.main * layout.scale).toBeCloseTo(23.3846666667, 6)
    expect(type.action * layout.scale).toBeCloseTo(11.6923333333, 6)
    expect(type.main * layout.scale).toBeGreaterThanOrEqual(20)
    expect(type.action * layout.scale).toBeGreaterThanOrEqual(10)
    expect(layout.depth).toBe(29)
  })

  it('reserves the sloping 1024px rain post, including its wider top and the complete mirror', () => {
    const width = 1024, c = width / 1500, y = 336.42
    const post = { name: 'roof-post', left: 862, right: 898, top: 150.54, bottom: 422.16 }
    const type = shoreLabelType(width, c), measured = { width: 4 * type.main, ascent: .78 * type.main }
    const layout = shoreLabelLayout(shore(y, [post]), width, 768, c, measured)
    expect(layout.right).toBe(992)
    expect(layout.widthScale).toBe(1)
    expect(type.main * layout.scale).toBeGreaterThanOrEqual(22)
    expect(type.action * layout.scale).toBeGreaterThanOrEqual(12)
    const top = y - measured.ascent * layout.scale - 1 - 8 * c
    const atTop = post.right + (post.left - post.right) * (top - post.top) / (post.bottom - post.top)
    expect(layout.right - measured.width * layout.scale - 3).toBeGreaterThanOrEqual(atTop + 8 * c)
  })

  it('interpolates the narrow optical inset continuously and leaves laptop/ultrawide type alone', () => {
    expect(shoreInset(768, 768 / 1500)).toBe(30)
    expect(shoreInset(1024, 1024 / 1500)).toBe(32)
    for (const width of [1024, 1366]) {
      expect(Math.abs(shoreInset(width - .01, 768 / 1080) - shoreInset(width + .01, 768 / 1080))).toBeLessThan(.01)
    }
    for (const width of [1366, 1920, 3440, 3840]) {
      const c = width === 1366 ? 768 / 1080 : 1
      expect(shoreInset(width, c)).toBe(48 * c)
      expect(shoreLabelType(width, c)).toEqual({ main: 40 * c, action: 20 * c })
    }
  })

  it('never lets moving deck, arm or lantern bounds select a different edge or type', () => {
    const c = 768 / 1500, w = 249.65455624648922
    const before = shoreLabelLayout(shore(w, [portraitPost]), 768, 1024, c, metrics(c))
    for (const name of ['deck', 'cartridge', 'lantern']) {
      const moving = { name, left: 450, top: 220, right: 740, bottom: 320 }
      expect(shoreLabelLayout(shore(w, [portraitPost, moving]), 768, 1024, c, metrics(c))).toEqual(before)
    }
  })

  it('reserves obstacles below the upright text throughout the reflected depth', () => {
    const c = 768 / 1080
    const obstacle = { name: 'tea', left: 1245, right: 1280, top: 400, bottom: 460 }
    const layout = shoreLabelLayout(shore(384, [obstacle]), 1366, 768, c, metrics(c))!
    expect(layout.right - metrics(c).width * layout.scale - 3).toBeGreaterThanOrEqual(obstacle.right + 8 * c - .001)
  })

  it('re-evaluates projected clearance during camera travel without an active-label dependency', () => {
    const c = 768 / 1080
    const before = shoreLabelLayout(shore(421.882, [laptopPost]), 1366, 768, c, metrics(c))!
    const moved = shoreLabelLayout(shore(421.882, [{ ...laptopPost, left: laptopPost.left + 50, right: laptopPost.right + 50 }]), 1366, 768, c, metrics(c))
    expect(moved.right).toBeGreaterThanOrEqual(1366 - 48 * c)
    expect(moved.right + 3).toBeLessThanOrEqual(1366 - 8 * c)
    expect(moved.scale).toBeLessThan(before.scale)
    expect(shoreLabelLayout(shore(421.882, [laptopPost]), 1366, 768, c, metrics(c))).toEqual(before)
  })

  it('keeps active type visible even while an in-flight eave crosses the strip', () => {
    const c = 768 / 1080
    const blocked = shore(400, [{ name: 'roof-eave', left: 0, right: 1366, top: 0, bottom: 768 }])
    const layout = shoreLabelLayout(blocked, 1366, 768, c, metrics(c))
    expect(layout.right).toBe(1366 - 8 * c - 3)
    expect(40 * c * layout.scale).toBe(16)
    expect(layout.widthScale).toBe(.8)
    expect(layout.depth).toBe(20)
  })

  it('condenses reflected glyph ink horizontally without moving the contact baseline', () => {
    const pen = { scale: vi.fn(), save: vi.fn(), translate: vi.fn(), fillText: vi.fn(), restore: vi.fn() }
    const out = { drawImage: vi.fn(), globalAlpha: 0 }
    const source = { width: 0, height: 0, getContext: () => pen }
    const ink = { width: 0, height: 0, getContext: () => out }
    vi.stubGlobal('document', { createElement: vi.fn().mockReturnValueOnce(source).mockReturnValueOnce(ink) })
    try {
      const runs = [
        { font: '500 16px sans-serif', color: 'black', widthScale: .88389938, glyphs: [{ text: 'C', x: 3, baseline: 0, ascent: 12, descent: 0 }] },
        { font: '400 8px sans-serif', color: 'black', widthScale: .88389938, glyphs: [{ text: 'O', x: 25, baseline: 0, ascent: 6, descent: 0 }] },
      ]
      expect(paintShoreInk(runs, 60, 20, 4.8, .62, 2)).toBe(ink)
      expect(pen.scale.mock.calls).toEqual([[2, 2], [.88389938, -1], [.88389938, -1]])
      expect(pen.translate.mock.calls).toEqual([[3, 0], [25, 0]])
      expect(ink.width).toBe(120)
      expect(ink.height).toBe(40)
      expect(out.drawImage).toHaveBeenCalledTimes(40)
    } finally { vi.unstubAllGlobals() }
  })
})
