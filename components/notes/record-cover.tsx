'use client'

import { useEffect, useRef } from 'react'
import { paintCover, prepareCovers } from '@/components/print/covers'
import { PROJECTS } from '@/lib/projects/catalog'
import { NUMERALS } from './chrome'

export function RecordCover({ slug, number }: { slug: string; number: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let live = true
    const paint = async () => {
      try {
        await prepareCovers()
        const canvas = ref.current
        if (!live || !canvas) return
        const px = Math.round(canvas.getBoundingClientRect().width * devicePixelRatio)
        if (px < 1) return
        canvas.width = canvas.height = px
        const source = document.createElement('canvas'); source.width = source.height = px
        const ctx = source.getContext('2d'), output = canvas.getContext('2d')
        if (!ctx || !output) return
        const style = getComputedStyle(document.documentElement)
        const token = (key: string) => style.getPropertyValue(`--nd-${key}`).trim()
        // Generated sleeves are typographic artwork; disabling letters erases the art.
        const lettering = PROJECTS.find(project => project.slug === slug)?.cover.kind === 'generated'
        paintCover(ctx, slug, px, 'poster', { lettering, palette: { sheet: token('sheet'), ink: token('ink'), jade: token('jade'), top: token('top'), shade: token('topShade') } })
        // The old painter's numeric spine is replaced by the sleeve's Chinese tab.
        // shortcut: inset the legacy generated cover to contain its type; replace with the shared painter's safe area in the cover pass.
        const inset = lettering ? Math.ceil(px * .06) : 0
        output.fillStyle = token('ink'); output.fillRect(0, 0, px, px)
        output.drawImage(source, 0, px * .14, px, px * .86, inset, inset, px - 2 * inset, px - 2 * inset)
        canvas.dataset.painted = 'true'
      } catch { /* The adjacent canonical title remains present without artwork. */ }
    }
    const resize = new ResizeObserver(paint), theme = new MutationObserver(paint)
    if (ref.current) resize.observe(ref.current)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    void paint()
    return () => { live = false; resize.disconnect(); theme.disconnect() }
  }, [slug])
  return <span className="notes-cover" data-device="sleeve" aria-hidden="true"><span className="notes-tab notes-han" lang="zh-Hans" data-device="sleeve" data-part="tab">{NUMERALS[number - 1]}</span><canvas ref={ref} data-device="sleeve-art" /></span>
}
