'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Project } from '@/lib/projects/catalog'
import { InsertHead, InsertPart } from '@/components/notes/project-insert'
import { INSERT_BANDS, InsertEmblem } from '@/components/notes/insert-emblems'
import { RecordNeighbours } from '@/components/notes/project-navigation'
import { NUMERALS } from '@/components/notes/labels'
import { writeWords } from '@/components/notes/write-words'
import './sleeve-insert.css'

export function sleeveThumb(height: number, content: number, scroll: number) {
  return content > height + 1 && height > 0 ? { height: height * height / content, top: scroll * height / content } : null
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
    const line = () => parseFloat(getComputedStyle(panel).lineHeight)
    const thumb = () => {
      const track = panel.parentElement!, mark = sleeveThumb(panel.clientHeight, panel.scrollHeight, panel.scrollTop)
      track.dataset.overflow = String(Boolean(mark))
      track.style.setProperty('--thumb-height', `${mark?.height ?? 0}px`)
      track.style.setProperty('--thumb-top', `${mark?.top ?? 0}px`)
    }
    const fit = () => {
      const origin = panel.getBoundingClientRect().top - panel.scrollTop
      const walker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT)
      const lines: { top: number; bottom: number }[] = []
      while (walker.nextNode()) {
        const text = walker.currentNode, parent = text.parentElement!
        if (!text.textContent?.trim() || parent.closest('svg')) continue
        const range = document.createRange(); range.selectNodeContents(text)
        for (const rect of range.getClientRects()) {
          if (!rect.width || !rect.height) continue
          const leading = Math.max(0, (parseFloat(getComputedStyle(parent).lineHeight) - rect.height) / 2) || 0
          lines.push({ top: rect.top - origin - leading, bottom: rect.bottom - origin + leading })
        }
      }
      // The last text block sets the line grid, not the picture or margins above it.
      let height = panel.parentElement!.clientHeight
      for (;;) {
        const cut = lines.filter(row => row.top < height - .1 && row.bottom > height + .1)
        if (!cut.length) break
        height = Math.min(...cut.map(row => row.top))
      }
      panel.style.height = Math.max(0, height) + 'px'
      panel.tabIndex = panel.scrollHeight > panel.clientHeight + 1 ? 0 : -1
      thumb()
    }
    const snap = () => { const top = Math.round(panel.scrollTop / line()) * line(); if (Math.abs(panel.scrollTop - top) > .5) panel.scrollTop = top; thumb() }
    panel.addEventListener('scroll', snap)
    fit(); const observer = new ResizeObserver(fit); observer.observe(panel.parentElement!)
    let active = true
    document.fonts.ready.then(() => { if (active) fit() })
    if (arriving || document.activeElement?.closest('[role="tablist"]') === box.current.querySelector('[role="tablist"]')) box.current.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true })
    const restore = reduced ? undefined : writeWords(arriving ? box.current : panel, arriving ? 0 : 120, arriving ? 380 : 240)
    previous.current = { home, part: shown }
    return () => { active = false; observer.disconnect(); panel.removeEventListener('scroll', snap); restore?.() }
  }, [home, shown, reduced, project.slug])
  return <article ref={box} className="project-insert sleeve-insert" data-sleeve-insert data-insert={project.slug} data-home={home} aria-label={project.title} inert={!home || undefined}>
    <InsertHead project={project} />
    <div className="insert-index" role="tablist" aria-label="Project parts" aria-orientation="vertical">{INSERT_BANDS.map((title, i) => <button key={title} type="button" role="tab" id={`insert-tab-${i}`} aria-controls={`insert-part-${i}`} aria-selected={shown === i} tabIndex={shown === i ? 0 : -1} onClick={() => onPart(i)}>
      <InsertEmblem part={i} /><span className="notes-han" lang="zh-Hans">{NUMERALS[i]}</span><span className="insert-band-name">{title}</span>
    </button>)}</div>
    <div className="sleeve-parts">{INSERT_BANDS.map((title, i) => <section key={title} id={`insert-part-${i}`} role="tabpanel" aria-labelledby={`insert-tab-${i}`} hidden={shown !== i} tabIndex={0} className="insert-copy" data-track={i}><InsertPart project={project} part={i} frontispiece /></section>)}</div>
    <footer className="insert-foot"><RecordNeighbours slug={project.slug} insert first /><span className="notes-mono" data-device="bar-counter">BAR {shown + 1}/5</span></footer>
    <i className="sleeve-leader-stub" aria-hidden="true" />
  </article>
}
