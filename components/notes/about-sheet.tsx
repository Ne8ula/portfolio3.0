'use client'

import { useLayoutEffect, useRef } from 'react'
import { PROFILE } from '@/lib/portfolio/profile'
import { NotesFrame } from './chrome'
import { writeWords } from './write-words'
import './about-sheet.css'

export function AboutText({ home = true, instant = true }: { home?: boolean; instant?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!home || !box.current) return
    box.current.scrollTop = 0
    if (!instant) return writeWords(box.current, 0, 400)
  }, [home, instant])
  return <div ref={box} className="tea-text" data-tea-text data-home={home} inert={!home || undefined} tabIndex={home ? 0 : -1} role="region" aria-label="About">
    <header className="tea-head">
      <span className="notes-han" lang="zh-Hans" data-fact="profile.chineseName">{PROFILE.chineseName}</span>
      <h1 data-fact="profile.name">{PROFILE.name}</h1>
      <i aria-hidden="true" />
      <p data-fact="profile.targetRole">{PROFILE.targetRole}</p>
    </header>
    {(PROFILE.about ?? [PROFILE.summary]).map((paragraph, i) => <p key={paragraph} data-fact={PROFILE.about ? `profile.about.${i}` : 'profile.summary'}>{paragraph}</p>)}
    <ul className="tea-capabilities">{PROFILE.capabilities.map((title, i) => <li key={title} data-fact={`profile.capabilities.${i}`}>{title}</li>)}</ul>
    <nav className="tea-links" aria-label="Contact">{PROFILE.links.map((link, i) => <a key={link.href} href={link.href} data-fact={`profile.links.${i}.label`}>{link.label}</a>)}
      {PROFILE.email && <a href={`mailto:${PROFILE.email}`} data-fact="profile.email">{PROFILE.email}</a>}
      {PROFILE.resumeUrl && <a href={PROFILE.resumeUrl}>RÉSUMÉ · PDF</a>}
    </nav>
  </div>
}

export function AboutSheet({ noWebGL = false }: { noWebGL?: boolean }) {
  return <NotesFrame current="ABOUT" noWebGL={noWebGL}>
    <main className="about-sheet" data-about-sheet>
      <div className="about-plate" aria-hidden="true">{(['dark', 'light'] as const).map(theme => <img key={theme} data-about-theme={theme} src={`/v4/plate-about-${theme}.png`} width="960" height="1080" alt="" />)}</div>
      <div className="about-round" data-about-round><AboutText /></div>
    </main>
  </NotesFrame>
}
