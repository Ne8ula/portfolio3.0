'use client'

import { useEffect, useRef } from 'react'
import { paintCover, prepareCovers } from './covers'
import fallbacks from './cover-fallbacks.json'
import { NUMERALS } from './chrome'
import './covers.css'

/** gatefold: the artwork alone in the cover's motif (amendment 04 §2), no tab; the lettered pressing only with scripts off. */
export function RecordCover({ slug, number = 1, gatefold = false, printed = false }: { slug: string; number?: number; gatefold?: boolean; printed?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), print = useRef<HTMLImageElement>(null)
  useEffect(() => {
    let live = true
    const paint = async () => {
      try {
        await prepareCovers()
        const target = printed ? print.current : ref.current
        if (!live || !target) return
        const px = Math.min(4096, Math.round(target.getBoundingClientRect().width * devicePixelRatio))
        if (px < 3) return
        // The direct sheet has no canvas in its DOM; keep the same cover painter offscreen.
        const canvas = ref.current ?? document.createElement('canvas')
        canvas.width = canvas.height = px
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        paintCover(ctx, slug, px, document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', undefined, gatefold)
        if (printed && print.current) print.current.src = canvas.toDataURL('image/png')
        target.dataset.painted = 'true'
      } catch { /* The server-rendered pressing and canonical title remain available. */ }
    }
    const resize = new ResizeObserver(paint), theme = new MutationObserver(paint)
    const target = printed ? print.current : ref.current
    if (target) resize.observe(target)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    void paint()
    return () => { live = false; resize.disconnect(); theme.disconnect() }
  }, [slug, gatefold, printed])
  const sources = fallbacks as Record<string, Record<string, string>>
  const pressings = (['dark', 'light'] as const).map(theme => sources[`${slug}-${theme}`]?.['440'] && <img key={theme} data-cover-theme={theme} src={sources[`${slug}-${theme}`]!['440']} width="440" height="440" alt="" />)
  return <span className="notes-cover" data-device="sleeve" data-gatefold={gatefold ? slug : undefined} aria-hidden="true">{!gatefold && <span className="notes-tab notes-han" lang="zh-Hans" data-device="sleeve" data-part="tab">{NUMERALS[number - 1]}</span>}<span className="notes-cover-art" data-cover-art data-cover={slug}>
    {gatefold ? <noscript>{pressings}</noscript> : pressings}
    {printed ? <img ref={print} data-printed-cover data-device="sleeve-art" data-cover-slug={slug} width="440" height="440" alt="" /> : <canvas ref={ref} data-device="sleeve-art" data-cover-slug={slug} />}
  </span></span>
}
