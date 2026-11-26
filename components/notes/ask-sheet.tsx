'use client'

import { useId, useRef, useState } from 'react'
import { PROJECTS, type Project } from '@/lib/projects/catalog'
import { pressedQuestions } from './ask-data'
import { NUMERALS } from './labels'
import { MaterialState } from './material-state'
import './ask.css'

export function AskRows({ slug, active, onSelect, onHover, catalogue = PROJECTS }: { catalogue?: readonly Project[]; slug?: string; active?: number; onSelect?: (index: number) => void; onHover?: (index: number | null) => void }) {
  const questions = pressedQuestions(catalogue.find(item => item.slug === slug))
  const [local, setLocal] = useState(-1), id = useId()
  const selected = active ?? local
  const choose = (index: number) => { if (onSelect) onSelect(index); else setLocal(selected === index ? -1 : index) }
  const pointed = useRef<number | null>(null), focused = useRef<number | null>(null)
  const rowAt = (target: EventTarget) => {
    const button = target instanceof Element ? target.closest<HTMLElement>('[data-question]') : null
    return button ? button.dataset.question === 'own' ? questions.length : Number(button.dataset.question) : null
  }
  return <div className="notes-ask-rows" data-question-rows
    onPointerOver={event => { pointed.current = rowAt(event.target); onHover?.(pointed.current ?? focused.current) }}
    onPointerLeave={() => { pointed.current = null; onHover?.(focused.current) }}
    onFocusCapture={event => { focused.current = rowAt(event.target); onHover?.(focused.current ?? pointed.current) }}
    onBlurCapture={() => { focused.current = null; onHover?.(pointed.current) }}>
    {questions.map((item, i) => {
      const count = item.fields.reduce((sum, field) => sum + (field.text.match(/\S+/g)?.length ?? 0), 0)
      let word = 0
      return <section className="notes-ask-row" data-open={selected === i} key={item.question}>
      <button type="button" data-question={i} aria-expanded={selected === i} aria-controls={`${id}-${i}`} onClick={() => choose(i)}><span className="notes-han" lang="zh-Hans" aria-hidden="true">{NUMERALS[i]}</span><span>{item.question}</span></button>
      <div className="notes-answer" id={`${id}-${i}`} hidden={selected !== i}>
        <span className="notes-han notes-answer-han" lang="zh-Hans">答</span>
        {!item.fields.some(field => field.text) && <MaterialState kind="empty">NOTHING PRESSED YET</MaterialState>}
        {item.fields.map(field => {
          const text = field.text.split(/(\s+)/).map((part, j) => /\S/.test(part) ? <span key={j} data-answer-word style={{ animationDelay: `${900 * ++word / count - 900}ms` }}>{part}</span> : part)
          return <p key={field.fact}>{field.href ? <a href={field.href} data-fact={field.fact}>{text}</a> : <span data-fact={field.fact}>{text}</span>}</p>
        })}
      </div>
    </section>})}
    <section className="notes-ask-own"><button type="button" className="notes-mono" data-question="own" aria-expanded={selected === questions.length} onClick={() => choose(questions.length)}>ASK YOUR OWN</button>{selected === questions.length && <MaterialState kind="empty">NOT AVAILABLE YET</MaterialState>}</section>
  </div>
}

export function AskSheet({ slug, open = false, catalogue }: { catalogue?: readonly Project[]; slug?: string; open?: boolean }) {
  return <section id="ask" className="notes-ask" hidden={!open} aria-labelledby="notes-ask-title"><h1 id="notes-ask-title" className="notes-visually-hidden">ASK</h1><AskRows catalogue={catalogue} slug={slug} /><a className="notes-control notes-mono" href="/">BACK TO THE DESK</a></section>
}
