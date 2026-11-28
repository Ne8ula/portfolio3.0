import { readFileSync } from 'node:fs'
import { parse, type Rule } from 'postcss'
import { describe, expect, it } from 'vitest'

const css = parse(readFileSync('components/feed/stage/needle-stage.css', 'utf8'))
const focus = ".needle-stage[data-shot='MAIN'] [data-main-target]:focus-visible"
const rule = (selector: string) => css.nodes.find(node => node.type === 'rule' && node.selectors.includes(selector)) as Rule
const declarations = (node: Rule) => Object.fromEntries(node.nodes.filter(n => n.type === 'decl').map(n => [n.prop, n.value]))

describe('physical MAIN keyboard focus', () => {
  it('gives every MAIN target the same unlit, pointer-transparent open corners', () => {
    const under = rule(`${focus}::before`)
    expect(under.selectors).toEqual([`${focus}::before`, `${focus}::after`])
    const ink = declarations(under)
    expect(ink.content).toBe("''")
    expect(ink['pointer-events']).toBe('none')
    expect(ink.color).toBe('var(--nd-ink)')
    expect(ink.width).toBe('calc(var(--focus-width) - var(--focus-inset))')
    expect(ink.height).toBe('calc(var(--focus-height) - var(--focus-inset))')
    expect(ink.left).toBe('var(--focus-x, 50%)')
    expect(ink.top).toBe('var(--focus-y, 50%)')
    expect(ink.background.match(/linear-gradient/g)).toHaveLength(8)
    for (const property of ['filter', 'opacity', 'animation', 'transition', 'border', 'box-shadow']) expect(ink[property]).toBeUndefined()
  })

  it('pairs a 2px sheet stroke with a 1px ink edge, without shrinking with the scene', () => {
    const under = declarations(rule(`${focus}::before`))
    const over = css.nodes.find(node => node.type === 'rule' && node.selectors.length === 1 && node.selector === `${focus}::after`) as Rule
    const ink = declarations(over)
    expect(under['--focus-stroke']).toBe('4px')
    expect(ink['--focus-stroke']).toBe('2px')
    expect(under['--focus-inset']).toBe('2px')
    expect(ink['--focus-inset']).toBe('4px')
    expect(ink.color).toBe('var(--nd-sheet)')
    expect(under['--focus-leg']).toContain('50% - 3px')
    expect(ink['--focus-leg']).toContain('50% - 3px')
  })

  it('keeps the system outline and hides both inks in forced colors', () => {
    const system: Record<string, Record<string, string>> = {}
    css.walkAtRules('media', media => {
      if (media.params === '(forced-colors: active)') media.walkRules(r => { for (const selector of r.selectors) system[selector] = declarations(r) })
    })
    expect(system[focus]).toEqual({ outline: '2px solid Highlight', 'outline-offset': '-2px' })
    expect(system[`${focus}::before`].display).toBe('none')
    expect(system[`${focus}::after`].display).toBe('none')
    expect(declarations(rule('[data-main-target]:focus-visible')).outline).toBe('2px solid var(--nd-jade)')
  })
})
