'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { PROJECTS, type Project } from '@/lib/projects/catalog'
import { pressedQuestions } from './ask-data'
import { NUMERALS } from './labels'
import { MaterialState } from './material-state'
import './ask.css'

export function AskRows({ slug, active, onSelect, onHover, projected = false, catalogue = PROJECTS }: { catalogue?: readonly Project[]; slug?: string; active?: number; onSelect?: (index: number) => void; onHover?: (index: number | null) => void; projected?: boolean }) {
  const questions = pressedQuestions(catalogue.find(item => item.slug === slug))
  const [local, setLocal] = useState(-1), id = useId(), root = useRef<HTMLDivElement>(null)
  const selected = active ?? local, previous = useRef(-1)
  const choose = (index: number) => { if (onSelect) onSelect(index); else setLocal(selected === index ? -1 : index) }
  const pointed = useRef<number | null>(null), focused = useRef<number | null>(null)
  const [reading, setReading] = useState({ overflow: false, more: false })
  useEffect(() => {
    const scroller = root.current?.querySelector<HTMLElement>('[data-answer-scroll]')
    if (!scroller) return
    scroller.scrollTop = 0
    const measure = () => {
      const overflow = scroller.scrollHeight > scroller.clientHeight + 1
      const more = overflow && scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop > 1
      if (!more && document.activeElement === root.current?.querySelector('[data-answer-more]')) scroller.focus({ preventScroll: true })
      setReading(current => current.overflow === overflow && current.more === more ? current : { overflow, more })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(scroller)
    for (const child of scroller.children) observer.observe(child)
    scroller.addEventListener('scroll', measure, { passive: true })
    measure()
    return () => { observer.disconnect(); scroller.removeEventListener('scroll', measure) }
  }, [projected, selected, slug, catalogue])
  const readMore = () => {
    const scroller = root.current?.querySelector<HTMLElement>('[data-answer-scroll]')
    if (scroller) scroller.scrollBy({ top: Math.max(1, scroller.clientHeight - 2 * parseFloat(getComputedStyle(scroller).lineHeight)), behavior: 'instant' })
  }
  useEffect(() => {
    if (!projected) return
    if (selected >= 0) root.current?.querySelector<HTMLElement>('[data-answer-heading]')?.focus({ preventScroll: true })
    else if (previous.current >= 0) root.current?.querySelector<HTMLElement>(`[data-question="${previous.current === questions.length ? 'own' : previous.current}"]`)?.focus({ preventScroll: true })
    previous.current = selected
  }, [projected, selected, questions.length])
  const rowAt = (target: EventTarget | null) => {
    const button = target instanceof Element ? target.closest<HTMLElement>('[data-question]') : null
    return button && root.current?.contains(button) ? button.dataset.question === 'own' ? questions.length : Number(button.dataset.question) : null
  }
  const hover = (index: number | null) => { if (!projected || selected < 0) onHover?.(index) }
  return <div ref={root} className="notes-ask-rows" data-question-rows data-projected={projected} data-reading={selected >= 0}
    onPointerOver={event => { pointed.current = rowAt(event.target); hover(pointed.current ?? focused.current) }}
    onPointerDown={event => { pointed.current = rowAt(event.target); hover(pointed.current) }}
    onPointerLeave={() => { pointed.current = null; hover(focused.current) }}
    onFocusCapture={event => { focused.current = rowAt(event.target); hover(focused.current ?? pointed.current) }}
    onBlurCapture={event => { focused.current = rowAt(event.relatedTarget); hover(focused.current ?? pointed.current) }}>
    {questions.map((item, i) => {
      const count = item.fields.reduce((sum, field) => sum + (field.text.match(/\S+/g)?.length ?? 0), 0)
      let word = 0
      return <section className="notes-ask-row" data-open={selected === i} hidden={projected && selected >= 0 && selected !== i} key={item.question}>
        <button type="button" hidden={projected && selected === i} id={`${id}-question-${i}`} data-question={i} aria-expanded={selected === i} aria-controls={`${id}-${i}`} onClick={() => choose(i)}><span className="notes-han" lang="zh-Hans" aria-hidden="true">{NUMERALS[i]}</span><span>{item.question}</span></button>
        <div className="notes-answer" id={`${id}-${i}`} hidden={selected !== i} role="region" aria-labelledby={projected ? `${id}-heading-${i}` : `${id}-question-${i}`} data-answer-scroll={projected && selected === i || undefined} tabIndex={projected && selected === i ? 0 : undefined}>
          {projected ? selected === i && <h2 id={`${id}-heading-${i}`} data-answer-heading tabIndex={-1}><span className="notes-han notes-answer-han" lang="zh-Hans" aria-hidden="true">答</span>{item.question}</h2> : <span className="notes-han notes-answer-han" lang="zh-Hans">答</span>}
          {!item.fields.some(field => field.text) && <MaterialState kind="empty">NOTHING PRESSED YET</MaterialState>}
          {item.fields.map(field => {
            const text = field.text.split(/(\s+)/).map((part, j) => /\S/.test(part) ? <span key={j} data-answer-word style={{ animationDelay: `${520 + 900 * ++word / count - 900}ms` }}>{part}</span> : part)
            return <p key={field.fact}>{field.href ? <a href={field.href} data-fact={field.fact}>{text}</a> : <span data-fact={field.fact}>{text}</span>}</p>
          })}
        </div>
      </section>
    })}
    <section className="notes-ask-own" hidden={projected && selected >= 0 && selected !== questions.length}>
      <button type="button" hidden={projected && selected === questions.length} className="notes-mono" data-question="own" aria-expanded={selected === questions.length} onClick={() => choose(questions.length)}>ASK YOUR OWN</button>
      {selected === questions.length && <>{projected && <h2 data-answer-heading tabIndex={-1}>ASK YOUR OWN</h2>}<MaterialState kind="empty">NOT AVAILABLE YET</MaterialState></>}
    </section>
    {projected && selected >= 0 && <div className="notes-answer-controls">
      <button type="button" className="notes-control notes-mono" data-ask-return onClick={() => choose(-1)}>BACK TO THE QUESTIONS</button>
      {selected < questions.length && reading.overflow && <button type="button" className="notes-control notes-mono" data-answer-more data-more={reading.more} aria-hidden={!reading.more} tabIndex={reading.more ? 0 : -1} aria-label="Read more of the answer" aria-controls={`${id}-${selected}`} onClick={readMore}>READ MORE ↓</button>}
    </div>}
  </div>
}

export function AskSheet({ slug, open = false, catalogue }: { catalogue?: readonly Project[]; slug?: string; open?: boolean }) {
  return <section id="ask" className="notes-ask" hidden={!open} aria-labelledby="notes-ask-title"><h1 id="notes-ask-title" className="notes-visually-hidden">ASK</h1><AskRows catalogue={catalogue} slug={slug} /><a className="notes-control notes-mono" href="/">BACK TO THE DESK</a></section>
}
