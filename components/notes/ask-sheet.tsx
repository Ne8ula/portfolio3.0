'use client'

import { useEffect, useState } from 'react'
import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'
import { ListPlayer, LooseSide } from './player'
import { pressedQuestions, UNAVAILABLE_ANSWER } from './ask-data'
import './ask.css'

export function AskSheet({ slug, open = false }: { slug?: string; open?: boolean }) {
  const project = PROJECTS.find(item => item.slug === slug)
  const questions = pressedQuestions(project)
  const [active, setActive] = useState(0), [enhanced, setEnhanced] = useState(false)
  useEffect(() => { setEnhanced(true) }, [])
  const Heading = open ? 'h1' : 'h2'
  return <section id="ask" className="notes-ask" data-enhanced={enhanced} aria-labelledby="notes-ask-title">
    <Heading id="notes-ask-title"><span className="notes-han" lang="zh-Hans">问</span> ASK<i className="notes-title-rule" aria-hidden="true" /></Heading>
    <p className="notes-mono">ON <span data-fact={project ? `projects.${project.slug}.title` : 'profile.name'}>{project?.title ?? PROFILE.name}</span></p>
    <div data-section-player={open ? 'ASK' : undefined} data-section-han="问" onClick={event => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#ask-answer-"]')
      if (link) setActive(Number(link.hash.replace('#ask-answer-', '')))
    }}><ListPlayer han="问" section={false} activeBand={active} rows={questions.map((item, i) => ({ title: item.question, href: `#ask-answer-${i}` }))} /></div>
    {/* Amendment 04 §1: no bare control; a new question is a Side not yet pressed, its words the caption. */}
    <div className="notes-ask-new"><LooseSide size={64} caption={<>CUT A NEW QUESTION<span className="player-caption-note player-mono">{UNAVAILABLE_ANSWER}</span></>} state="unavailable" /></div>
    {questions.map((item, i) => <section className="notes-answer" id={`ask-answer-${i}`} data-active={active === i} key={item.question}>
      <h2>{item.question}</h2><span className="notes-han notes-answer-han" lang="zh-Hans">答</span><p className="notes-mono">PRESSED · WORD FOR WORD</p>
      {item.fields.map(field => <p key={field.fact}>{field.href ? <a href={field.href} data-fact={field.fact}>{field.text}</a> : <span data-fact={field.fact}>{field.text}</span>}</p>)}
      <p className="notes-mono">DREW ON</p><ul className="notes-answer-sources">{item.fields.map(field => <li key={field.fact}>{field.fact}</li>)}</ul>
    </section>)}
  </section>
}
