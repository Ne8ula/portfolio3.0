'use client'

import { useEffect, useRef } from 'react'
import { DEFAULT_COVER, hasOwnCover, paintCover, prepareCovers } from './covers'
import fallbacks from './cover-fallbacks.json'
import { PROJECTS, type Project } from '@/lib/projects/catalog'
import { RecordNumeral } from './record-numeral'
import { subscribeTheme } from './theme-state'
import './covers.css'

/** A first-paint pressing for an entry that has no preprinted assets, including script-free visits. */
function PaperPressing({ project, gatefold }: { project: Project; gatefold: boolean }) {
  const artTitle = String(project.visual?.artTitle ?? project.title.toUpperCase())
  const title = artTitle.split('\n')
  const y = gatefold ? 28 : DEFAULT_COVER.field * 100
  const picture = project.cover.kind === 'image' ? project.cover : null
  const size = Math.min(30, 110 / Math.sqrt(artTitle.length || 1), 34 / title.length)
  return <svg className="notes-paper-pressing" viewBox="0 0 100 100" aria-hidden="true">
    {!gatefold && <rect width="100" height="100" fill="var(--nd-ink)" />}
    {!gatefold && title.map((line,i) => <text key={i} x="3.5" y={21 + i * size} dominantBaseline="hanging" fontSize={size} textLength={Math.min(93, line.length * size * .46)} lengthAdjust="spacingAndGlyphs" fill="var(--nd-sheet)">{line}</text>)}
    <svg x="0" y={y} width="100" height="44" viewBox="0 0 100 44" overflow="hidden">
      <rect width="100" height="44" fill="var(--nd-ink)" />
      {picture ? <image width="100" height="44" href={picture.src} preserveAspectRatio="xMidYMid slice" /> :
        <><circle cx="100" cy="44" r="44" fill="var(--nd-sheet)" />
          {DEFAULT_COVER.grooves.map(([inner,outer]) => <circle key={inner} cx="100" cy="44" r={(outer + inner) * 50} strokeWidth={(outer - inner) * 100} fill="none" stroke="var(--pressing-mid)" />)}
          <circle cx="100" cy="44" r="17" fill="var(--pressing-mid)" /></>}
    </svg>
    {!gatefold && <path d="M0 56H100" fill="none" stroke="var(--nd-jade)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />}
  </svg>
}

/** gatefold: the artwork alone in the cover's motif (amendment 04 §2), no tab; the lettered pressing only with scripts off. */
export function RecordCover({ slug, number = 1, gatefold = false, printed = false, catalogue = PROJECTS }: { slug: string; number?: number; gatefold?: boolean; printed?: boolean; catalogue?: readonly Project[] }) {
  const ref = useRef<HTMLCanvasElement>(null), print = useRef<HTMLImageElement>(null)
  useEffect(() => {
    let live = true, prepared = false
    const paint = () => {
      try {
        const target = printed ? print.current : ref.current
        if (!live || !prepared || !target) return
        const px = Math.min(4096, Math.round(target.getBoundingClientRect().width * devicePixelRatio))
        if (px < 3) return
        // The direct sheet has no canvas in its DOM; keep the same cover painter offscreen.
        const canvas = ref.current ?? document.createElement('canvas')
        canvas.width = canvas.height = px
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        paintCover(ctx, slug, px, document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', undefined, gatefold, false, catalogue)
        if (printed && print.current) print.current.src = canvas.toDataURL('image/png')
        target.dataset.painted = 'true'
      } catch { /* The server-rendered pressing and canonical title remain available. */ }
    }
    const resize = new ResizeObserver(paint), unsubscribeTheme = subscribeTheme(paint)
    const target = printed ? print.current : ref.current
    if (target) resize.observe(target)
    void prepareCovers(catalogue).then(() => { prepared = true; paint() }).catch(() => { /* Keep the server-rendered pressing if artwork cannot load. */ })
    return () => { live = false; resize.disconnect(); unsubscribeTheme() }
  }, [slug, gatefold, printed, catalogue])
  const sources = fallbacks as Record<string, Record<string, string>>
  const defaultProject = !hasOwnCover(slug) && catalogue.find(project => project.slug === slug)
  const pressings = (['dark', 'light'] as const).map(theme => sources[`${slug}-${theme}`]?.['440'] && <img key={theme} data-cover-theme={theme} src={sources[`${slug}-${theme}`]!['440']} width="440" height="440" alt="" />)
  return <span className="notes-cover" data-device="sleeve" data-gatefold={gatefold ? slug : undefined} aria-hidden="true">{!gatefold && <span className="notes-tab notes-han" lang="zh-Hans" data-device="sleeve" data-part="tab" data-default-pressing={!!defaultProject || undefined} data-figures={number > 9 || undefined}><RecordNumeral index={number - 1} /></span>}<span className="notes-cover-art" data-cover-art data-cover={slug}>
    {defaultProject ? <PaperPressing project={defaultProject} gatefold={gatefold} /> : gatefold ? <noscript>{pressings}</noscript> : pressings}
    {printed ? <img ref={print} data-printed-cover data-device="sleeve-art" data-cover-slug={slug} width="440" height="440" alt="" /> : <canvas ref={ref} data-device="sleeve-art" data-cover-slug={slug} />}
  </span></span>
}
