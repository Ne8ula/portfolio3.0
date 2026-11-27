import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { RecordBar } from '@/components/notes/record-bar'

const state = vi.hoisted(() => ({ theme: 'dark' as 'dark' | 'light' }))
vi.mock('@/components/notes/theme', () => ({ useTheme: () => state.theme, setTheme: vi.fn() }))

describe('shared day/night selector', () => {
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

  it('keeps weather outside the theme switch with its own held state', () => {
    const html = renderToStaticMarkup(createElement(RecordBar, { current: 'DESK', weather: { han: '雨', held: false, title: 'Hold rain', onClick: vi.fn() } }))
    expect(html).toContain('</button><button type="button" class="record-bar-weather notes-mono" title="Hold rain" aria-pressed="false"')
    expect(html).toContain('lang="zh-Hans">雨</span></button>')
  })
})
