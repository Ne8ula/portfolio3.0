'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { PROJECTS, type Project } from '@/lib/projects/catalog'
import { NeedleStage } from '@/components/feed/stage/needle-stage'
import { SleeveInsert } from '@/components/feed/stage/sleeve-insert'
import { SceneHarness } from '@/components/feed/scene/scene-harness'
import * as scene from '@/components/feed/scene/covers'
import { INK_DARK, INK_LIGHT } from '@/components/feed/scene/inks'
import * as dom from '@/components/notes/covers'
import { NotesFrame } from '@/components/notes/chrome'
import { ProjectsListing } from '@/components/notes/projects-listing'
import { ProjectSheet } from '@/components/notes/project-sheet'
import { RecordFlight } from '@/components/notes/record-flight'
import { RecordCover } from '@/components/notes/record-cover'
import './catalogue.css'

function harnessHref(href: string) {
  const url = new URL(href, location.origin)
  if (url.origin !== location.origin) return href
  const q = new URLSearchParams(url.search)
  if (url.pathname === '/projects') q.set('sheet', 'projects')
  else if (url.pathname.startsWith('/projects/')) { q.set('sheet','page'); q.set('record', url.pathname.slice('/projects/'.length)) }
  else if (url.pathname === '/') q.set('visitor', '1')
  else return href
  return '/v4-scene?' + q + url.hash
}

function PainterPair({ project, catalogue, size, theme, choice }: {project: Project; catalogue: readonly Project[]; size: number; theme: dom.CoverTheme; choice: string}) {
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let active = true
    const paint = async () => {
      await Promise.all([document.fonts.ready, dom.prepareCovers(catalogue), scene.prepareCovers(catalogue)])
      if (!active || !panel.current) return
      const palette = dom.coverPalette(), tokens = theme === 'dark' ? INK_DARK : INK_LIGHT
      const scenePalette = {sheet: tokens.sheet, ink: tokens.ink, top: tokens.top, shade: tokens.topShade, jade: tokens.jade}
      const alternate = !dom.hasOwnCover(project.slug)
      // The lettered panel previews retain their original light-ground comparison.
      // The visitor default and P2B use the owner's ink-ground pressing.
      if (alternate && ['a','p1b','p1c','p2a'].includes(choice)) {
        ;[palette.sheet,palette.ink] = [palette.ink,palette.sheet]
        ;[scenePalette.sheet,scenePalette.ink] = [scenePalette.ink,scenePalette.sheet]
      }
      for (const canvas of panel.current.querySelectorAll('canvas')) {
        const ctx = canvas.getContext('2d', { willReadFrequently:true })!
        if (canvas.dataset.painter === 'dom') dom.paintCover(ctx,project.slug,size,theme,palette,false,false,catalogue)
        else scene.paintCover(ctx,project.slug,size,'poster',{catalogue,palette:scenePalette})
        if (alternate && choice === 'p1b') {
          const y = Math.round(.56 * size) + (size < 160 ? 3 : 2)
          ctx.fillStyle = palette.ink; ctx.fillRect(0, y, size, size - y)
        } else if (alternate && choice === 'p1c') {
          ctx.fillStyle = palette.ink; ctx.fillRect(0,0,size,size)
          const lines = String(project.visual?.artTitle ?? project.title.toUpperCase()).split(/\n|\s+(?=\S+$)/)
          const height = size * .75 / lines.length
          ctx.fillStyle = palette.sheet; ctx.textBaseline = 'top'; ctx.textAlign = 'left'
          ctx.font = `900 ${height}px ${getComputedStyle(document.documentElement).getPropertyValue('--font-sans')}`
          ctx.fontStretch = 'ultra-condensed'
          lines.forEach((line,i) => ctx.fillText(line, size * .035, size * .19 + i * height, size * .93))
        }
        canvas.dataset.painted = 'true'
      }
    }
    void paint()
    return () => { active = false }
  }, [project,catalogue,size,theme,choice])
  return <div ref={panel} className="catalogue-painters">{['dom','scene'].map(name => <canvas key={name} data-painter={name} width={size} height={size} />)}</div>
}

function InsertSheet({project,catalogue,part,choice}: {project: Project; catalogue: readonly Project[]; part: number; choice: string}) {
  const [selected,setSelected] = useState(part)
  const rows = <ul className="liner-rows">{project.contributions.map((value,i) => <li key={i} data-fact={`projects.${project.slug}.contributions.${i}`}>{value}</li>)}</ul>
  const work = choice === 'p3b' ? rows : choice === 'p3c' ? <><figure className="liner-gatefold" data-own="alternative">
    <RecordCover slug={project.slug} gatefold printed catalogue={catalogue} />
    <p className="liner-gatefold-string" data-display data-fact={`projects.${project.slug}.outcomes.0`}>{project.outcomes[0]}</p>
  </figure>{rows}</> : undefined
  return <div className="notes catalogue-insert"><SleeveInsert project={project} catalogue={catalogue} part={selected} onPart={setSelected} reduced home work={work} /></div>
}

export function CatalogueHarness({ className }: {className: string}) {
  const q = useSearchParams(), router = useRouter()
  const [catalogue,setCatalogue] = useState<readonly Project[] | null>(null)
  const requestedTheme = q.get('theme')
  useEffect(() => {
    const data = (window as Window & {__ndCatalogue?: readonly Project[]}).__ndCatalogue
    if (requestedTheme === 'light' || requestedTheme === 'dark') document.documentElement.dataset.theme = requestedTheme
    setCatalogue(data?.length ? data : PROJECTS)
  }, [requestedTheme])
  if (!catalogue) return null
  const sheet = q.get('sheet'), slug = q.get('cover') ?? q.get('record'), choice = q.get('choice') ?? ''
  const project = catalogue.find(p => p.slug === slug) ?? catalogue[0]!
  const theme = requestedTheme === 'light' || document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
  if (!sheet && !q.has('cover') && !q.has('visitor')) return <SceneHarness catalogue={catalogue} className={className} />
  return <div data-local-flight data-choice={choice} onClick={event => {
    if (event.defaultPrevented) return
    const link = (event.target as Element).closest('a[href]')
    if (!link || link.closest('.notes-record-row') || link.getAttribute('href')?.startsWith('#') || link.closest('[data-nd-stage]') && !link.matches('[data-bar-band="desk"]')) return
    const href = link.getAttribute('href')!, mapped = harnessHref(href)
    if (href !== mapped) {
      event.preventDefault()
      if (link.matches('[data-bar-band="desk"]')) location.assign(mapped)
      else router.push(mapped)
    }
  }}>
    {q.has('cover') ? <PainterPair catalogue={catalogue} project={project} size={Math.min(2048,Math.max(3,Number(q.get('size')) || 1024))} theme={theme} choice={choice} /> :
      sheet === 'projects' ? <NotesFrame current="PROJECTS" backHref={harnessHref('/')} catalogue={catalogue}><ProjectsListing catalogue={catalogue} /></NotesFrame> :
      sheet === 'page' ? <ProjectSheet catalogue={catalogue} project={project} backHref={harnessHref('/projects')} /> :
      sheet === 'insert' ? <InsertSheet key={project.slug + q.get('part') + choice} catalogue={catalogue} project={project} part={Math.max(0,Math.min(4,Number(q.get('part') ?? 1) - 1))} choice={choice} /> :
      <NeedleStage catalogue={catalogue} mapHref={harnessHref} />}
    <RecordFlight catalogue={catalogue} mapHref={harnessHref} scoped />
  </div>
}
