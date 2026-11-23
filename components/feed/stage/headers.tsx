'use client'

import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'
import { SITE_NAV } from '@/lib/site/navigation'
import { SONG, type DiscMenuState, type MenuInput } from './disc-menu'
import { Han, type GetAnchors } from './han'
import { LABELS, NUMERALS } from './labels'

export function Masthead({ state, onInput }: { state: DiscMenuState; onInput: (input: MenuInput) => void }) {
  const index = state.shot === 'CRATE' ? state.highlight : state.record ?? SONG
  const project = PROJECTS[index]
  return <header className="nd-masthead" data-chrome>
    <nav className="nd-site-nav" aria-label="Site">
      {SITE_NAV.map(item => <a key={item.label} href={item.href} className="nd-nav-word" data-nav={item.label}><span className="nd-nav-ink">{item.label}</span>{item.label === 'Contact' && <span className="nd-han nd-addition nd-contact-han" lang="zh-Hans" aria-hidden="true">联系</span>}</a>)}
    </nav>
    <div className="nd-record-nav">
      <button className="nd-records-word" onClick={() => onInput({ type: 'scene', event: { type: 'pick', target: 'crate' } })}><span className="nd-han nd-addition nd-records-han" lang="zh-Hans" aria-hidden="true">唱片</span><span className="nd-nav-ink">{LABELS.records}</span></button>
      <div className="nd-record-index" aria-label={LABELS.records}>
        {NUMERALS.map((numeral, n) => PROJECTS[n] ? <button className="nd-index-slot" key={numeral} aria-pressed={n === index}
          onClick={() => onInput({ type: 'scene', event: { type: 'pick', target: 'sleeve', index: n } })}>
          <span className="nd-index-glyph nd-han" lang="zh-Hans">{numeral}</span>
        </button> : <span className="nd-index-slot" key={numeral}><span className="nd-index-glyph nd-han" lang="zh-Hans">{numeral}</span></span>)}
      </div>
      {project && state.shot === 'MAIN' && <span className="nd-current-title" data-fact="title" data-record={project.slug}>{project.title}</span>}
    </div>
    <span className="nd-theme-slot" aria-hidden="true" />
  </header>
}

export function NameBlock({ anchors }: { anchors: GetAnchors }) {
  return <div className="nd-name-block" data-name-block>
    <h1 className="nd-display nd-name" data-profile="name">{PROFILE.name}</h1>
    <span data-fact="profile.chineseName"><Han anchors={anchors} silk={false} className="nd-name-han">{PROFILE.chineseName}</Han></span>
    <p className="nd-body nd-role" data-profile="targetRole">{PROFILE.targetRole}</p>
  </div>
}
