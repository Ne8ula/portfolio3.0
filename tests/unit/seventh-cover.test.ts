import { afterEach, describe, expect, it, vi } from 'vitest'
import { PROJECTS, type Project } from '@/lib/projects/catalog'
import * as scene from '@/components/feed/scene/covers'
import * as dom from '@/components/notes/covers'
import { fixtureSlug, makeCatalogue, makeFixture } from './fixtures/seventh-project'
import { recordingCanvas } from './fixtures/recording-canvas'
import before from './fixtures/six-cover-calls.json'

const px = 192
const palette = {ink:'#040807', sheet:'#cfcbb8', row:'#435a4d', topShade:'#1b2a24', jade:'#58d9a0'}
type Painter = 'scene' | 'dom'

function draw(painter: Painter, slug: string, catalogue: readonly Project[]) {
  const record = recordingCanvas()
  if (painter === 'scene') scene.paintCover(record.ctx,slug,px,'poster',{catalogue})
  else dom.paintCover(record.ctx,slug,px,'dark',palette,false,false,catalogue)
  return record
}

afterEach(() => vi.unstubAllGlobals())

describe('amendment 13 cover painters', () => {
  it('exports matching default cover dimensions', () => {
    expect(scene.DEFAULT_COVER).toBeDefined()
    expect(dom.DEFAULT_COVER).toEqual(scene.DEFAULT_COVER)
  })

  for (const painter of ['dom','scene'] as const) {
    it(painter + ' prints the quarter record and title in sheet on an ink ground', () => {
      const catalogue = makeCatalogue(7)
      const {ctx,calls} = recordingCanvas()
      if (painter === 'scene') scene.paintCover(ctx,fixtureSlug,px,'poster',{catalogue,palette:{ink:palette.ink,sheet:palette.sheet}})
      else dom.paintCover(ctx,fixtureSlug,px,'dark',palette,false,false,catalogue)
      let color: unknown, ground: unknown, vinyl: unknown
      const titleColors = []
      for (const [,op,...args] of calls) {
        if (op === 'fillStyle') color = args[0]
        if (op === 'fillRect' && args.join(',') === [0,0,px,px].join(',')) ground = color
        if (op === 'fillText') titleColors.push(color)
        if (op === 'arc' && args[2] === .44 * px) vinyl = color
      }
      expect(ground).toBe(palette.ink)
      expect(vinyl).toBe(palette.sheet)
      expect(titleColors.length).toBeGreaterThan(0)
      expect(new Set(titleColors)).toEqual(new Set([palette.sheet]))
      expect(scene.coverGround(fixtureSlug)).toBe('ink')
    })

    it(painter + ' retains the six original canvas call logs across insertions', async () => {
      recordingCanvas()
      for (const position of ['first','middle','last'] as const) {
        const catalogue = makeCatalogue(7,position)
        await (painter === 'scene' ? scene : dom).prepareCovers(catalogue)
        for (const {slug} of PROJECTS) {
          const expected = before[slug as keyof typeof before][painter]
          expect(draw(painter,slug,catalogue).digest(), position+' '+slug).toBe(expected)
        }
      }
    })

    it(painter + ' fits full titles of 4, 16, 32 and 90 characters inside the title field', () => {
      const lines = []
      for (const count of [4,16,32,90]) {
        const title = 'TEST '.repeat(20).slice(0,count - 1) + 'T'
        expect(title).toHaveLength(count)
        const project = {...makeFixture(),title}
        const {lettering} = draw(painter,project.slug,[...PROJECTS,project])
        // The scene also prints the record's own title on the shared spine band.
        const body = lettering.filter(line => line.y >= .14 * px)
        expect(body.map(line=>line.text).join(' ')).toBe(title)
        for (const line of body) {
          expect(line.x / px).toBeGreaterThanOrEqual(.035 - 1e-6)
          expect((line.x + (line.width ?? 0)) / px).toBeLessThanOrEqual(.965 + 1e-6)
          expect(line.y / px).toBeGreaterThanOrEqual(.19 - 1e-6)
          expect((line.y + .8 * line.height) / px).toBeLessThanOrEqual(.54 + 1e-6)
        }
        lines.push(body.length)
      }
      expect(lines[0]).toBe(1)
      expect(lines.at(-1)).toBe(4)
      expect(lines).toEqual([...lines].sort((a,b)=>a-b))
    })

    it(painter + ' respects explicit artwork line breaks', () => {
      const project = {...makeFixture(), visual:{artTitle:'EXACT\nTWO LINES'}}
      const {lettering} = draw(painter,project.slug,[...PROJECTS,project])
      expect(lettering.filter(line=>line.y >= .14 * px).map(line=>line.text)).toEqual(['EXACT','TWO LINES'])
    })
  }

  it('uses the interior picture only when the current record has a working image', async () => {
    recordingCanvas()
    const generated = makeCatalogue(7)
    const image = makeCatalogue(7,'last','image')
    const missing = [...PROJECTS,{...makeFixture(),cover:{kind:'image',src:'/missing.png',alt:'Missing fixture image'} as const}]
    // Deliberately use the same slug for all three, then switch back again.
    for (const [catalogue, hasImage] of [[image,true],[missing,false],[generated,false],[image,true]] as const) {
      await Promise.all([dom.prepareCovers(catalogue),scene.prepareCovers(catalogue)])
      const {ctx} = recordingCanvas()
      expect(dom.paintCoverPicture(ctx,fixtureSlug,px,'dark',palette,catalogue)).toBe(hasImage)
      expect(() => draw('scene',fixtureSlug,catalogue)).not.toThrow()
      expect(() => draw('dom',fixtureSlug,catalogue)).not.toThrow()
    }
  })

  it('omits all cover type when printing the gatefold motif or the scene without lettering', () => {
    const catalogue = makeCatalogue(7)
    const gatefold = recordingCanvas()
    dom.paintCover(gatefold.ctx,fixtureSlug,px,'dark',palette,true,false,catalogue)
    expect(gatefold.lettering).toEqual([])
    const unlettered = recordingCanvas()
    scene.paintCover(unlettered.ctx,fixtureSlug,px,'poster',{catalogue,lettering:false})
    expect(unlettered.lettering).toEqual([])
  })
})
