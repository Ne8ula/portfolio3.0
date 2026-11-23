'use client'

import { useId, useState } from 'react'
import { PROJECTS } from '@/lib/projects/catalog'
import { pressedQuestions } from './ask-data'
import { NUMERALS } from './labels'
import './ask.css'

export function AskRows({ slug, active, onSelect }: { slug?: string; active?: number; onSelect?: (index: number) => void }) {
  const questions = pressedQuestions(PROJECTS.find(item => item.slug === slug))
  const [local, setLocal] = useState(-1), id = useId()
  const selected = active ?? local
  const choose = (index: number) => { if (onSelect) onSelect(index); else setLocal(selected === index ? -1 : index) }
  return <div className="notes-ask-rows" data-question-rows>
    {questions.map((item, i) => <section className="notes-ask-row" data-open={selected === i} key={item.question}>
      <button type="button" data-question={i} aria-expanded={selected === i} aria-controls={`${id}-${i}`} onClick={() => choose(i)}><span className="notes-han" lang="zh-Hans" aria-hidden="true">{NUMERALS[i]}</span><span>{item.question}</span></button>
      <div className="notes-answer" id={`${id}-${i}`} hidden={selected !== i}>
        <span className="notes-han notes-answer-han" lang="zh-Hans">答</span>
        {item.fields.map(field => <p key={field.fact}>{field.href ? <a href={field.href} data-fact={field.fact}>{field.text}</a> : <span data-fact={field.fact}>{field.text}</span>}</p>)}
      </div>
    </section>)}
    <section className="notes-ask-own"><button type="button" className="notes-mono" data-question="own" aria-expanded={selected === questions.length} onClick={() => choose(questions.length)}>ASK YOUR OWN</button>{selected === questions.length && <p className="notes-mono" role="status">NOT AVAILABLE YET</p>}</section>
  </div>
}

export function AskSheet({ slug, open = false }: { slug?: string; open?: boolean }) {
  return <section id="ask" className="notes-ask" hidden={!open} aria-labelledby="notes-ask-title"><h1 id="notes-ask-title" className="notes-visually-hidden">ASK</h1><AskRows slug={slug} /><a className="notes-control notes-mono" href="/">BACK TO THE DESK</a></section>
}
