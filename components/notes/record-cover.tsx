'use client'

import { useEffect, useRef } from 'react'
import { paintCover, prepareCovers } from './covers'
import fallbacks from './cover-fallbacks.json'
import { NUMERALS } from './chrome'
import './covers.css'

export function RecordCover({ slug, number }: { slug: string; number: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let live = true
    const paint = async () => {
      try {
        await prepareCovers()
        const canvas = ref.current
        if (!live || !canvas) return
        const px = Math.min(4096, Math.round(canvas.getBoundingClientRect().width * devicePixelRatio))
        if (px < 3) return
        canvas.width = canvas.height = px
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        paintCover(ctx, slug, px, document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')
        canvas.dataset.painted = 'true'
      } catch { /* The server-rendered pressing and canonical title remain available. */ }
    }
    const resize = new ResizeObserver(paint), theme = new MutationObserver(paint)
    if (ref.current) resize.observe(ref.current)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    void paint()
    return () => { live = false; resize.disconnect(); theme.disconnect() }
  }, [slug])
  const sources = fallbacks as Record<string, Record<string, string>>
  return <span className="notes-cover" data-device="sleeve" aria-hidden="true"><span className="notes-tab notes-han" lang="zh-Hans" data-device="sleeve" data-part="tab">{NUMERALS[number - 1]}</span><span className="notes-cover-art" data-cover-art data-cover={slug}>
    {(['dark', 'light'] as const).map(theme => sources[`${slug}-${theme}`]?.['440'] && <img key={theme} data-cover-theme={theme} src={sources[`${slug}-${theme}`]!['440']} width="440" height="440" alt="" />)}
    <canvas ref={ref} data-device="sleeve-art" data-cover-slug={slug} />
  </span></span>
}
