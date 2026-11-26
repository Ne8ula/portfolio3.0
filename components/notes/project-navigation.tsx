'use client'

import { useEffect, useState } from 'react'
import { PROJECTS, type Project } from '@/lib/projects/catalog'
import { numeralAt, TRACKS } from './labels'
import { RecordNumeral } from './record-numeral'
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
  return <nav className="liner-index" aria-label="Liner notes tracks"><ListPlayer han={numeralAt(number - 1)} hanSize={34} activeBand={active} section={false} rows={TRACKS.map((title, i) => ({ title, href: `#track-${i + 1}` }))} /></nav>
}

/** first: amendment 04 §2 (e), the same group on the first screen at D 64u; the foot group keeps the arrow keys. */
export function RecordNeighbours({ slug, first = false, insert = false, catalogue = PROJECTS }: { slug: string; first?: boolean; insert?: boolean; catalogue?: readonly Project[] }) {
  const index = catalogue.findIndex(project => project.slug === slug)
  const indices = [(index + catalogue.length - 1) % catalogue.length, (index + 1) % catalogue.length]
  useEffect(() => {
    if (first) return
    const key = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('.notes[data-contact-open]') || event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) return
      const next = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
      if (next) { event.preventDefault(); location.assign(projectHref(catalogue[(index + next + catalogue.length) % catalogue.length]!.slug)) }
    }
    addEventListener('keydown', key); return () => removeEventListener('keydown', key)
  }, [index, first, catalogue])
  if (insert) return <nav className="insert-neighbours" aria-label="Previous and next record">{indices.map((n, i) => <a key={i} data-neighbour={i === 0 ? -1 : 1} href={`/projects/${catalogue[n]!.slug}`}><span data-figures={n >= 9 || undefined} className="notes-han" lang="zh-Hans"><RecordNumeral index={n} /></span><span data-fact={`projects.${catalogue[n]!.slug}.title`}>{catalogue[n]!.title}</span></a>)}</nav>
  return <nav className={`liner-neighbours ${first ? 'liner-neighbours-first' : ''}`} aria-label="Previous and next record">{indices.map((n, i) => <div key={i} data-neighbour={i === 0 ? -1 : 1}><LooseSide size={first ? 64 : 96} han={numeralAt(n)} hanSize={34} caption={catalogue[n]!.title} captionFact={`projects.${catalogue[n]!.slug}.title`} href={`/projects/${catalogue[n]!.slug}`} /></div>)}</nav>
}
