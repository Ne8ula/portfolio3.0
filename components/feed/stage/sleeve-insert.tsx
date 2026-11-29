'use client'

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Project } from '@/lib/projects/catalog'
import { InsertHead, InsertPart } from '@/components/notes/project-insert'
import { INSERT_BANDS, InsertEmblem } from '@/components/notes/insert-emblems'
import { RecordNeighbours } from '@/components/notes/project-navigation'
import { NUMERALS } from '@/components/notes/labels'
import { writeWords } from '@/components/notes/write-words'
import { fitInsertCopy } from '@/components/notes/insert-scroll'
import { snapshotBody, turnInsertBody } from '@/components/notes/insert-turn'
import { INK_DARK, INK_LIGHT } from '../scene/inks'
import './sleeve-insert.css'

export { sleeveThumb } from '@/components/notes/insert-scroll'

// The scene's jade drawing ground; lettering keeps its opaque, committed paper underneath.
const DRAWING_PAPER = `color-mix(in srgb, ${INK_DARK.glass} 60%, color-mix(in srgb, ${INK_DARK.bed}, ${INK_LIGHT.bed}))`

export function createSleevePaper() {
  let paper: HTMLElement | null = null, animation: Animation | undefined, request = 0
  const clear = () => {
    request++
    animation?.cancel(); animation = undefined
    paper?.removeAttribute('data-theme-paper'); paper = null
  }
  const move = (to: string, duration: number) => {
    const from = getComputedStyle(paper!).backgroundColor
    animation?.cancel()
    animation = paper!.animate([{ backgroundColor: from }, { backgroundColor: to }], { duration, easing: 'ease-in-out', fill: 'both' })
    return animation
  }
  return {
    clear,
    begin(node: HTMLElement | null) {
      if (paper !== node) clear()
      paper = node
      const id = ++request
      if (!paper) return () => {}
      paper.setAttribute('data-theme-paper', '')
      move(DRAWING_PAPER, 120)
      let committed = false
      return () => {
        if (id !== request || !paper || committed) return
        committed = true
        const rise = move(getComputedStyle(paper).getPropertyValue('--insert-sheet'), 150)
        rise.onfinish = () => { if (id === request && animation === rise) clear() }
      }
    },
  }
}

export function SleeveInsert({ project, part, home, reduced, onPart, catalogue, work }: { project: Project; part: number; home: boolean; reduced: boolean; onPart: (part: number) => void; catalogue?: readonly Project[]; work?: ReactNode }) {
  const box = useRef<HTMLElement>(null)
  const [shown, setShown] = useState(part)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const previous = useRef({ home: false, part })
  const pending = useRef<{ body: HTMLElement; part: number } | null>(null)
  const land = useRef<(() => void) | undefined>(undefined)
  useEffect(() => {
    if (part === shown) return
    land.current?.()
    const show = () => {
      const panel = box.current?.querySelector<HTMLElement>('[role="tabpanel"]:not([hidden])')
      pending.current = !reduced && home && panel ? { body: snapshotBody(panel), part: shown } : null
      setShown(part)
    }
    if (reduced || !home) { show(); return }
    // The scene's arm touches after 120 ms; a later scene timing needs its own touch event.
    const timer = setTimeout(show, 120)
    const cut = () => { clearTimeout(timer); pending.current = null; setShown(part) }
    window.addEventListener('keydown', cut, true); window.addEventListener('click', cut, true)
    return () => { clearTimeout(timer); window.removeEventListener('keydown', cut, true); window.removeEventListener('click', cut, true) }
  }, [part, shown, home, reduced])
  useLayoutEffect(() => {
    if (!home || !box.current) { previous.current.home = false; return }
    const arriving = !previous.current.home
    const panel = box.current.querySelector<HTMLElement>('[role="tabpanel"]:not([hidden])')!
    const fit = fitInsertCopy(panel)
    if (arriving || document.activeElement?.closest('[role="tablist"]') === box.current.querySelector('[role="tablist"]')) box.current.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true })
    const restore = !reduced && arriving ? writeWords(box.current, 0, 380) : undefined
    const turn = pending.current
    pending.current = null
    if (turn && !reduced && !arriving) land.current = turnInsertBody(panel.parentElement!, turn.body, panel, turn.part, shown)
    previous.current = { home, part: shown }
    return () => { fit(); restore?.(); land.current?.() }
  }, [home, shown, reduced, project.slug])
  return <article ref={box} className="project-insert sleeve-insert" data-sleeve-insert data-insert={project.slug} data-home={home} aria-label={project.title} inert={!home || undefined}>
    <InsertHead project={project} />
    <div className="insert-index" role="tablist" aria-label="Project parts" aria-orientation="vertical">{INSERT_BANDS.map((title, i) => <button key={title} type="button" role="tab" id={`insert-tab-${i}`} aria-controls={`insert-part-${i}`} aria-selected={shown === i} tabIndex={shown === i ? 0 : -1} onClick={() => onPart(i)}>
      <InsertEmblem part={i} /><span className="notes-han" lang="zh-Hans">{NUMERALS[i]}</span><span className="insert-band-name">{title}</span>
    </button>)}</div>
    <div className="sleeve-parts">{INSERT_BANDS.map((title, i) => <section key={title} id={`insert-part-${i}`} role="tabpanel" aria-labelledby={`insert-tab-${i}`} hidden={shown !== i} tabIndex={0} className="insert-copy" data-track={i}>{(!mounted || shown === i) && (i === 2 && work !== undefined ? work : <InsertPart catalogue={catalogue} project={project} part={i} frontispiece />)}</section>)}</div>
    <footer className="insert-foot"><RecordNeighbours catalogue={catalogue} slug={project.slug} insert first /><span className="notes-mono" data-device="bar-counter">BAR {shown + 1}/5</span></footer>
    <i className="sleeve-leader-stub" aria-hidden="true" />
  </article>
}
