'use client'

import { useEffect, useState } from 'react'
import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'
import { ListPlayer } from './player'
import { pressedQuestions, UNAVAILABLE_ANSWER } from './ask-data'
import './ask.css'

export function AskSheet({ slug, open = false }: { slug?: string; open?: boolean }) {
  const project = PROJECTS.find(item => item.slug === slug)
  const questions = pressedQuestions(project)
  const [active, setActive] = useState(0), [enhanced, setEnhanced] = useState(false), [typed, setTyped] = useState('')
  useEffect(() => { setEnhanced(true) }, [])
  return <section id="ask" className="notes-ask" data-enhanced={enhanced} aria-labelledby="notes-ask-title">
    <h1 id="notes-ask-title"><span className="notes-han" lang="zh-Hans">问</span> ASK</h1><i className="notes-title-rule" aria-hidden="true" />
    <p className="notes-mono">ON <span data-fact={project ? `projects.${project.slug}.title` : 'profile.name'}>{project?.title ?? PROFILE.name}</span></p>
    <div data-section-player={open ? 'ASK' : undefined} data-section-han="问" onClick={event => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#ask-answer-"]')
      if (link) { setActive(Number(link.hash.replace('#ask-answer-', ''))); setTyped('') }
    }}><ListPlayer han="问" section={false} activeBand={active} rows={[...questions.map((item, i) => ({ title: item.question, href: `#ask-answer-${i}` })), { title: 'CUT A NEW QUESTION', href: '#ask-blank' }]} /></div>
    {questions.map((item, i) => <section className="notes-answer" id={`ask-answer-${i}`} data-active={active === i && !typed} key={item.question}>
      <h2>{item.question}</h2><span className="notes-han notes-answer-han" lang="zh-Hans">答</span><p className="notes-mono">PRESSED · WORD FOR WORD</p>
      {item.fields.map(field => <p key={field.fact}>{field.href ? <a href={field.href} data-fact={field.fact}>{field.text}</a> : <span data-fact={field.fact}>{field.text}</span>}</p>)}
      <p className="notes-mono">DREW ON</p><ul className="notes-answer-sources">{item.fields.map(field => <li key={field.fact}>{field.fact}</li>)}</ul>
    </section>)}
    <form id="ask-blank" className="notes-blank" onSubmit={event => { event.preventDefault(); const value = new FormData(event.currentTarget).get('question'); if (typeof value === 'string' && value.trim()) { setTyped(value); setActive(0) } }}>
      <label htmlFor="notes-question" className="notes-mono">CUT A NEW QUESTION</label><input id="notes-question" name="question" required maxLength={1000} autoComplete="off" disabled={!enhanced} /><button type="submit" disabled={!enhanced}>PLAY THE QUESTION</button>
    </form>
    {typed && <div className="notes-answer" data-unavailable><p className="notes-mono">YOU ASKED</p><h2>{typed}</h2><p className="notes-mono">{UNAVAILABLE_ANSWER}</p></div>}
    <noscript><p className="notes-mono">{UNAVAILABLE_ANSWER}</p></noscript>
  </section>
}
