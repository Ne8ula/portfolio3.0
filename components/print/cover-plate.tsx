'use client'

import { useEffect, useRef, type CSSProperties } from 'react'
import { PROJECTS } from '@/lib/projects/catalog'
import { paintCover, prepareCovers, type CoverMode } from './covers'
import { Keyline } from './sheet'

export function CoverPlate({ slug, size, mode = 'poster', fixed = false, lettering = true }: { slug: string; size: number; mode?: CoverMode; fixed?: boolean; lettering?: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const index = PROJECTS.findIndex(project => project.slug === slug)
  const project = PROJECTS[index]
  useEffect(() => {
    let active = true
    const paint = async () => {
      try {
        await prepareCovers()
        if (!active || !host.current || !canvas.current) return
        const cssPx = Math.round(host.current.getBoundingClientRect().width * window.devicePixelRatio) / window.devicePixelRatio
        const px = Math.max(1, Math.round(cssPx * window.devicePixelRatio))
        canvas.current.width = canvas.current.height = px
        canvas.current.style.width = canvas.current.style.height = `${cssPx}px`
        const ctx = canvas.current.getContext('2d')
        if (!ctx) return
        paintCover(ctx, slug, px, mode, { lettering })
        canvas.current.dataset.painted = 'true'
      } catch { /* The server-rendered spine remains readable if artwork is unavailable. */ }
    }
    const observer = new ResizeObserver(paint)
    if (host.current) observer.observe(host.current)
    window.addEventListener('resize', paint)
    void paint()
    return () => { active = false; observer.disconnect(); window.removeEventListener('resize', paint) }
  }, [slug, mode, lettering])
  if (!project) return null
  return <div ref={host} className="cover-plate" style={{ '--cover-size': fixed ? `${size}px` : `calc(${size} * var(--u))` } as CSSProperties}>
    <Keyline>
      <div className={`cover-fallback ${[1, 2, 4].includes(index) ? 'cover-dark' : ''}`} style={index === 3 ? { background: 'var(--top)' } : undefined}>
        <span className="cover-spine label">{String(index + 1).padStart(2, '0')} {project.title}</span>
      </div>
      <canvas ref={canvas} role="img" aria-label={project.cover.alt || project.title} />
    </Keyline>
  </div>
}
