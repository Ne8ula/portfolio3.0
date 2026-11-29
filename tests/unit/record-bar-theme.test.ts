import { readFileSync } from 'node:fs'
import { parse, type Rule } from 'postcss'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { RecordBar } from '@/components/notes/record-bar'

const state = vi.hoisted(() => ({ theme: 'dark' as 'dark' | 'light' }))
vi.mock('@/components/notes/theme', () => ({ useTheme: () => state.theme, setTheme: vi.fn(), toggleTheme: vi.fn() }))

describe('shared day/night selector', () => {
  it('snaps the underline at theme commit without requiring reduced motion', () => {
    const css = parse(readFileSync('components/notes/record-bar.css', 'utf8'))
    const indicator = css.nodes.find(node => node.type === 'rule' && node.selector === '.record-bar-theme-track::after') as Rule
    expect(indicator.nodes).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: 'decl', prop: 'transition', value: 'none' }),
    ]))
  })

  it.each(['dark', 'light'] as const)('keeps fixed labels and an accessible center switch in %s', theme => {
    state.theme = theme
    const html = renderToStaticMarkup(createElement(RecordBar, { current: 'DESK' }))
    expect(html.match(/data-theme-window="true"/g)).toHaveLength(1)
    expect(html.match(/class="record-bar-panes notes-mono"/g)).toHaveLength(1)
    expect(html).toContain(`class="record-bar-panes notes-mono" role="switch" aria-label="Night mode" aria-checked="${theme === 'dark'}"`)
    expect(html).toContain('class="record-bar-day" data-theme-choice="light"><span>DAY</span>')
    expect(html).toContain('class="record-bar-night" data-theme-choice="dark"><span>NIGHT</span>')
    expect(html.indexOf('>DAY<')).toBeLessThan(html.indexOf('>NIGHT<'))
  })

  it.each(['DESK', 'PROJECTS', 'NOTES', 'ABOUT', 'SUMMARY', 'ASK', 'CONTACT'] as const)('has no weather button or caption in %s', current => {
    const html = renderToStaticMarkup(createElement(RecordBar, { current }))
    expect(html).not.toMatch(/record-bar-weather|Weather held clear|>晴<|>雨</)
    expect(html.match(/data-theme-window="true"/g)).toHaveLength(1)
  })
})
