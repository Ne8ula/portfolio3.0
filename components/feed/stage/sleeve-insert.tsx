'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Project } from '@/lib/projects/catalog'
import { InsertHead, InsertPart } from '@/components/notes/project-insert'
import { INSERT_BANDS, InsertEmblem } from '@/components/notes/insert-emblems'
import { RecordNeighbours } from '@/components/notes/project-navigation'
import { NUMERALS } from '@/components/notes/labels'
import './sleeve-insert.css'

/** Temporary word wrappers leave the original text nodes (and React's ownership) intact. */
function writeWords(root: HTMLElement, delay: number, duration: number) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const texts: Text[] = []
  while (walker.nextNode()) if (walker.currentNode.textContent?.trim() && !walker.currentNode.parentElement?.closest('svg,[hidden]')) texts.push(walker.currentNode as Text)
  const count = texts.reduce((n, text) => n + text.data.trim().split(/\s+/).length, 0)
  let word = 0
  const undo = texts.map(text => {
    const wrapper = document.createElement('span')
    for (const value of text.data.split(/(\s+)/)) {
      if (!value.trim()) { wrapper.append(value); continue }
      const span = document.createElement('span'); span.textContent = value; wrapper.append(span)
      span.animate([{ visibility: 'hidden' }, { visibility: 'visible' }], { duration: 1, delay: delay + duration * word++ / count, fill: 'backwards' })
    }
    text.replaceWith(wrapper)
    return () => wrapper.replaceWith(text)
  })
  return () => undo.forEach(restore => restore())
}

export function SleeveInsert({ project, part, home, reduced, onPart }: { project: Project; part: number; home: boolean; reduced: boolean; onPart: (part: number) => void }) {
  const box = useRef<HTMLElement>(null)
  const [shown, setShown] = useState(part)
  const previous = useRef({ home: false, part })
  useEffect(() => {
    if (reduced || !home) { setShown(part); return }
    const timer = setTimeout(() => setShown(part), 120)
    return () => clearTimeout(timer)
  }, [part, home, reduced])
  useLayoutEffect(() => {
    if (!home || !box.current) { previous.current.home = false; return }
    const arriving = !previous.current.home
    const panel = box.current.querySelector<HTMLElement>('[role="tabpanel"]:not([hidden])')!
    panel.scrollTop = 0
    const fit = () => { panel.tabIndex = panel.scrollHeight > panel.clientHeight + 1 ? 0 : -1 }
    fit(); const observer = new ResizeObserver(fit); observer.observe(panel)
    if (arriving || document.activeElement?.closest('[role="tablist"]') === box.current.querySelector('[role="tablist"]')) box.current.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true })
    const restore = reduced ? undefined : writeWords(arriving ? box.current : panel, arriving ? 0 : 120, arriving ? 380 : 240)
    previous.current = { home, part: shown }
    return () => { observer.disconnect(); restore?.() }
  }, [home, shown, reduced])
  return <article ref={box} className="project-insert sleeve-insert" data-sleeve-insert data-insert={project.slug} data-home={home} aria-label={project.title} inert={!home || undefined}>
    <InsertHead project={project} />
    <div className="insert-index" role="tablist" aria-label="Project parts" aria-orientation="vertical">{INSERT_BANDS.map((title, i) => <button key={title} type="button" role="tab" id={`insert-tab-${i}`} aria-controls={`insert-part-${i}`} aria-selected={shown === i} tabIndex={shown === i ? 0 : -1} onClick={() => onPart(i)}>
      <InsertEmblem part={i} /><span className="notes-han" lang="zh-Hans">{NUMERALS[i]}</span><span className="insert-band-name">{title}</span>
    </button>)}</div>
    <div className="sleeve-parts">{INSERT_BANDS.map((title, i) => <section key={title} id={`insert-part-${i}`} role="tabpanel" aria-labelledby={`insert-tab-${i}`} hidden={shown !== i} tabIndex={0} className="insert-copy" data-track={i}><InsertPart project={project} part={i} /></section>)}</div>
    <footer className="insert-foot"><RecordNeighbours slug={project.slug} insert first /><span className="notes-mono" data-device="bar-counter">BAR {shown + 1}/5</span></footer>
    <i className="sleeve-leader-stub" aria-hidden="true" />
  </article>
}
