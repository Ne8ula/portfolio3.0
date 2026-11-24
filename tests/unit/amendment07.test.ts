import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PROJECTS } from '@/lib/projects/catalog'
import { InsertPart } from '@/components/notes/project-insert'
import { InsertEmblem } from '@/components/notes/insert-emblems'
import { SleeveInsert } from '@/components/feed/stage/sleeve-insert'
import { ProjectSheet } from '@/components/notes/project-sheet'
import { TopLine } from '@/components/notes/chrome'
import { MaterialState } from '@/components/notes/material-state'
import { paintCoverPicture } from '@/components/notes/covers'

const render = renderToStaticMarkup

describe('amendment 07 stage', () => {
  it('replaces THE WORK tonearm with a slab, body, sleds and five window ticks', () => {
    const html = render(createElement(InsertEmblem, { part: 2 }))
    const path = html.match(/ d="([^"]+)"/)![1]
    expect(path).toMatch(/^M3 12h50v6/)
    expect(path.match(/v9h2v-9/g)).toHaveLength(5)
    expect(path).not.toMatch(/[lLqQcC]/)
    expect(html).not.toContain('data-pointer')
  })
  for (const project of PROJECTS) {
    it(`${project.slug}: one pointer, one frontispiece only on part one, no duplicate on plain page`, () => {
      const sleeve = render(createElement(SleeveInsert, { project, part: 0, home: true, reduced: true, onPart: () => {} }))
      const chrome = render(createElement(TopLine, { current: 'DECK', record: project.slug }))
      expect((sleeve + chrome).match(/data-pointer="true"/g)).toHaveLength(1)
      expect(sleeve.match(/class="insert-frontispiece"/g)).toHaveLength(1)
      expect(sleeve.includes('data-cover-size="176"')).toBe(['chuyuhong', 'nyuwelcome', 'shanghainoir', 'procgendungeon'].includes(project.slug))
      expect(sleeve).toContain(`data-cover="${project.slug}"`)
      for (const part of [1, 2, 3, 4]) expect(render(createElement(InsertPart, { project, part, frontispiece: true }))).not.toContain('insert-frontispiece')
      const plain = render(createElement(ProjectSheet, { project, askSheet: false }))
      expect(plain).not.toContain('insert-frontispiece')
      expect(plain.match(/data-pointer="true"/g)).toHaveLength(1)
    })
  }
  it('uses the empty record only for a genuinely empty part', () => {
    const project = { ...PROJECTS[0], outcomes: [''] as [string] }
    const html = render(createElement(InsertPart, { project, part: 3 }))
    expect(html).toContain('data-material-state="empty"')
    expect(html).toContain('data-emblem="1"')
    expect(html).not.toContain('data-fact')
    const error = render(createElement(MaterialState, { kind: 'error', children: 'UNABLE TO PLAY THIS RECORD' }))
    expect(error).toContain('data-emblem="4"')
    expect(error).toContain('BACK TO THE DESK')
  })
  it('explicitly asks the scene to use the numeral fallback for typography-only Tencent', () => {
    const palette = { ink: '#040807', sheet: '#CFCBB8', row: '#435A4D', topShade: '#1B2A24' }
    expect(paintCoverPicture({} as CanvasRenderingContext2D, 'tencentgames', 256, 'dark', palette)).toBe(false)
    expect(() => paintCoverPicture({} as CanvasRenderingContext2D, 'missing', 256, 'dark', palette)).toThrow('Invalid cover request')
  })
})
