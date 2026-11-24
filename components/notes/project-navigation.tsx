'use client'

import { useEffect, useState } from 'react'
import { PROJECTS } from '@/lib/projects/catalog'
import { NUMERALS, TRACKS } from './labels'
import { ListPlayer, LooseSide } from './player'
import { projectHref } from './project-route'

export function ProjectIndex({ number }: { number: number }) {
  const [active, setActive] = useState(0)
  useEffect(() => {
    const update = () => {
      const tracks = [...document.querySelectorAll<HTMLElement>('[data-track]')]
      setActive(Math.max(0, tracks.filter(track => track.getBoundingClientRect().top <= innerHeight * .4).length - 1))
    }
    update(); addEventListener('scroll', update, { passive: true }); addEventListener('resize', update)
    return () => { removeEventListener('scroll', update); removeEventListener('resize', update) }
  }, [])
  return <nav className="liner-index" aria-label="Liner notes tracks"><ListPlayer han={NUMERALS[number - 1]} hanSize={34} activeBand={active} section={false} rows={TRACKS.map((title, i) => ({ title, href: `#track-${i + 1}` }))} /></nav>
}

/** first: amendment 04 §2 (e), the same group on the first screen at D 64u; the foot group keeps the arrow keys. */
export function RecordNeighbours({ slug, first = false, insert = false }: { slug: string; first?: boolean; insert?: boolean }) {
  const index = PROJECTS.findIndex(project => project.slug === slug)
  const indices = [(index + PROJECTS.length - 1) % PROJECTS.length, (index + 1) % PROJECTS.length]
  useEffect(() => {
    if (first) return
    const key = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('.notes[data-contact-open]') || event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) return
      const next = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
      if (next) { event.preventDefault(); location.assign(projectHref(PROJECTS[(index + next + PROJECTS.length) % PROJECTS.length]!.slug)) }
    }
    addEventListener('keydown', key); return () => removeEventListener('keydown', key)
  }, [index, first])
  if (insert) return <nav className="insert-neighbours" aria-label="Previous and next record">{indices.map((n, i) => <a key={i} data-neighbour={i === 0 ? -1 : 1} href={`/projects/${PROJECTS[n]!.slug}`}><span className="notes-han" lang="zh-Hans">{NUMERALS[n]}</span><span data-fact={`projects.${PROJECTS[n]!.slug}.title`}>{PROJECTS[n]!.title}</span></a>)}</nav>
  return <nav className={`liner-neighbours ${first ? 'liner-neighbours-first' : ''}`} aria-label="Previous and next record">{indices.map((n, i) => <div key={i} data-neighbour={i === 0 ? -1 : 1}><LooseSide size={first ? 64 : 96} han={NUMERALS[n]} hanSize={34} caption={PROJECTS[n]!.title} captionFact={`projects.${PROJECTS[n]!.slug}.title`} href={`/projects/${PROJECTS[n]!.slug}`} /></div>)}</nav>
}
