import { readFileSync } from 'node:fs'
import { parse } from 'postcss'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSleevePaper } from '@/components/feed/stage/sleeve-insert'
import { INK_DARK, INK_LIGHT, lumOf, rgb } from '@/components/feed/scene/inks'

type Motion = { cancel: ReturnType<typeof vi.fn>; onfinish: (() => void) | null }
function surface(sheet = INK_LIGHT.sheet) {
  const motions: Motion[] = [], attributes = new Map<string, string>()
  const node = {
    color: sheet, sheet, scrollTop: 143,
    setAttribute: vi.fn((key: string, value: string) => attributes.set(key, value)),
    removeAttribute: vi.fn((key: string) => attributes.delete(key)),
    animate: vi.fn<(frames: Keyframe[], options: KeyframeAnimationOptions) => Motion>(() => {
      const motion: Motion = { cancel: vi.fn(), onfinish: null }
      motions.push(motion)
      return motion
    }),
  }
  return { node, element: node as unknown as HTMLElement, motions, attributes }
}

beforeEach(() => vi.stubGlobal('getComputedStyle', (node: ReturnType<typeof surface>['node']) => ({
  backgroundColor: node.color,
  getPropertyValue: (name: string) => name === '--insert-sheet' ? node.sheet : '',
})))
afterEach(() => vi.unstubAllGlobals())

describe('active sleeve paper at the canvas theme boundary', () => {
  it.each([INK_LIGHT.sheet, INK_DARK.topShade])('lifts %s to the same jade and waits for the real commit, not a deadline', sheet => {
    const { node, element, motions, attributes } = surface(sheet)
    createSleevePaper().begin(element)
    expect(node.animate).toHaveBeenCalledExactlyOnceWith([
      { backgroundColor: sheet },
      { backgroundColor: `color-mix(in srgb, ${INK_DARK.glass} 60%, color-mix(in srgb, ${INK_DARK.bed}, ${INK_LIGHT.bed}))` },
    ], { duration: 120, easing: 'ease-in-out', fill: 'both' })
    expect(motions[0].onfinish).toBeNull()
    expect(attributes.has('data-theme-paper')).toBe(true)
    expect(node.sheet).toBe(sheet)
    expect(node.scrollTop).toBe(143)
  })

  it.each([INK_LIGHT.sheet, INK_DARK.topShade])('rises to the committed %s from the currently displayed paper, then restores settled CSS', destination => {
    const { node, element, motions, attributes } = surface()
    const rise = createSleevePaper().begin(element)
    node.color = 'rgb(94, 123, 106)'
    node.sheet = destination
    rise(); rise()
    expect(node.animate).toHaveBeenCalledTimes(2)
    expect(node.animate).toHaveBeenLastCalledWith([
      { backgroundColor: node.color }, { backgroundColor: destination },
    ], { duration: 150, easing: 'ease-in-out', fill: 'both' })
    expect(motions[0].cancel).toHaveBeenCalledOnce()
    motions[1].onfinish?.()
    expect(motions[1].cancel).toHaveBeenCalledOnce()
    expect(attributes.has('data-theme-paper')).toBe(false)
    expect(node.scrollTop).toBe(143)
  })

  it('reverses before commit without restarting from the source or accepting the cancelled ready callback', () => {
    const { node, element, motions } = surface(), paper = createSleevePaper()
    const oldReady = paper.begin(element)
    node.color = 'rgb(180, 191, 174)'
    const ready = paper.begin(element)
    oldReady()
    expect(node.animate).toHaveBeenCalledTimes(2)
    expect(node.animate.mock.calls[1][0]).toEqual([
      { backgroundColor: node.color }, { backgroundColor: expect.stringContaining('color-mix') },
    ])
    expect(motions[0].cancel).toHaveBeenCalledOnce()
    ready()
    expect(node.animate).toHaveBeenLastCalledWith([
      { backgroundColor: node.color }, { backgroundColor: INK_LIGHT.sheet },
    ], expect.objectContaining({ duration: 150 }))
  })

  it('ignores stale rise cleanup after a post-commit reversal and a third request', () => {
    const { node, element, motions, attributes } = surface(), paper = createSleevePaper()
    const first = paper.begin(element)
    node.sheet = INK_DARK.topShade; node.color = 'rgb(94, 123, 106)'; first()
    const staleFinish = motions[1].onfinish
    node.color = 'rgb(48, 72, 60)'
    const second = paper.begin(element), third = paper.begin(element)
    staleFinish?.(); second()
    expect(attributes.has('data-theme-paper')).toBe(true)
    expect(node.animate).toHaveBeenCalledTimes(4)
    third()
    expect(node.animate).toHaveBeenCalledTimes(5)
    staleFinish?.()
    expect(motions[4].cancel).not.toHaveBeenCalled()
    motions[4].onfinish?.()
    expect(attributes.has('data-theme-paper')).toBe(false)
  })

  it('clears motion on instant/fallback paths and rejects later callbacks', () => {
    const { node, element, motions, attributes } = surface(), paper = createSleevePaper()
    const ready = paper.begin(element)
    paper.begin(null)(); ready()
    expect(motions[0].cancel).toHaveBeenCalledOnce()
    expect(node.animate).toHaveBeenCalledOnce()
    expect(attributes.has('data-theme-paper')).toBe(false)
    paper.begin(null)()
    expect(node.animate).toHaveBeenCalledOnce()
  })

  it('cleans up on departure/disposal without letting old callbacks touch the next record', () => {
    const first = surface(), second = surface(), paper = createSleevePaper()
    const ready = paper.begin(first.element)
    ready()
    const staleFinish = first.motions[1].onfinish
    paper.clear()
    paper.begin(second.element)
    staleFinish?.(); ready()
    expect(first.attributes.has('data-theme-paper')).toBe(false)
    expect(second.attributes.has('data-theme-paper')).toBe(true)
    expect(second.motions[0].cancel).not.toHaveBeenCalled()
  })

  it('keeps opaque committed paper under facts, controls and the active index without fading ink', () => {
    const css = parse(readFileSync('components/feed/stage/sleeve-insert.css', 'utf8'))
    const rules: string[] = []
    css.walkRules(rule => { if (rule.selector.includes('[data-theme-paper]')) rules.push(rule.toString()) })
    expect(rules).toHaveLength(2)
    expect(rules[0]).toContain('[data-fact]')
    expect(rules[0]).toContain('.insert-index button')
    expect(rules[0]).toContain('.insert-foot a')
    expect(rules[0]).toContain('background-color: var(--insert-sheet)')
    expect(rules.join('')).not.toMatch(/opacity|filter|transform|display|position/)
    for (const [ink, sheet] of [[INK_DARK.letter, INK_DARK.topShade], [INK_LIGHT.letter, INK_LIGHT.sheet]]) {
      const pair = [lumOf(rgb(ink)), lumOf(rgb(sheet))].sort((a, b) => a - b)
      expect((pair[1] + 0.05) / (pair[0] + 0.05)).toBeGreaterThan(7)
    }
  })

  it('limits the coordinator to visible desktop sleeves and starts the rise only after an accepted commit', () => {
    const stage = readFileSync('components/feed/stage/needle-stage.tsx', 'utf8')
    const coordinator = stage.slice(stage.indexOf('if (scene.setTheme) detachTheme'), stage.indexOf('}).catch', stage.indexOf('if (scene.setTheme) detachTheme')))
    expect(coordinator).toContain('rm || notesIndex !== null || innerWidth < 768')
    expect(coordinator).toContain("dataset.shot === 'SLEEVE'")
    expect(coordinator).toContain('[data-sleeve-insert][data-home="true"]')
    expect(coordinator).toContain('paper?.checkVisibility()')
    expect(coordinator).toContain("matchMedia('(forced-colors: active)').matches")
    expect(coordinator.indexOf('!commit()) return')).toBeLessThan(coordinator.indexOf('risePaper()'))
    expect(coordinator).not.toMatch(/setTimeout|requestAnimationFrame|setState|setInsertHome|cloneNode/)
  })
})
