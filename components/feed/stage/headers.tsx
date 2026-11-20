'use client'

import { useLayoutEffect, useRef } from 'react'
import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'
import { SITE_NAV } from '@/lib/site/navigation'
import { SONG, type DiscMenuState, type MenuInput } from './disc-menu'
import { Han, type GetAnchors } from './han'
import { LABELS, NUMERALS, type HeadVariant } from './labels'

export function Masthead({ state, head, onInput }: { state: DiscMenuState; head: HeadVariant; onInput: (input: MenuInput) => void }) {
  const index = state.shot === 'CRATE' ? state.highlight : state.record ?? SONG
  const project = PROJECTS[index]
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const node = ref.current
    if (!node || state.shot === 'MAIN') return
    node.style.removeProperty('--nd-top-size')
    delete node.dataset.fit
    delete node.dataset.nameClearance
  }, [head, state.shot])
  return <header ref={ref} className="nd-masthead" data-chrome>
    <nav className="nd-site-nav" aria-label="Site">
      {SITE_NAV.map(item => <a key={item.label} href={item.href} className="nd-nav-word" data-nav={item.label}><span className="nd-nav-ink">{item.label}</span></a>)}
    </nav>
    <div className="nd-record-nav">
      <button className="nd-records-word" onClick={() => onInput({ type: 'scene', event: { type: 'pick', target: 'crate' } })}><span className="nd-nav-ink">{LABELS.records}</span></button>
      <div className="nd-record-index" aria-label={LABELS.records}>
        {NUMERALS.map((numeral, n) => PROJECTS[n] ? <button className="nd-index-slot" key={numeral} aria-pressed={n === index}
          onClick={() => onInput({ type: 'scene', event: { type: 'pick', target: 'sleeve', index: n } })}>
          <span className="nd-index-glyph nd-han" lang="zh-Hans">{numeral}</span>
        </button> : <span className="nd-index-slot" key={numeral}><span className="nd-index-glyph nd-han" lang="zh-Hans">{numeral}</span></span>)}
      </div>
      {project && <span className={`nd-current-title ${head === 'b' ? '' : 'nd-bracket nd-label'}`} data-fact="title" data-record={project.slug}>{project.title}</span>}
    </div>
    <span className="nd-theme-slot" aria-hidden="true" />
  </header>
}

export function NameBlock({ head, anchors }: { head: HeadVariant; anchors: GetAnchors }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    let live = true
    const fit = () => {
      if (!live) return
      const stage = node.closest<HTMLElement>('.nd-stage')!, block = node.parentElement!.getBoundingClientRect()
      const u = innerHeight / 1080, scale = Math.min(1, block.width / (1776 * u))
      let cap = head === 'a' ? 140 : head === 'b' ? 64 : 110
      const name = node.querySelector<HTMLElement>('.nd-name')!, han = node.querySelector<HTMLElement>('.nd-name-han')!
      han.style.removeProperty('left'); han.style.removeProperty('top')
      node.style.setProperty('--nd-name-cap', String(cap))
      const limit = head === 'a' ? Math.min(1320 * scale * u, block.width - 420 * scale * u) : Math.min(560 * scale * u, block.width - 48 * u)
      while (name.getBoundingClientRect().width > limit && cap > 32) {
        cap -= head === 'a' ? 4 : 8
        node.style.setProperty('--nd-name-cap', String(cap))
      }
      const bounds = name.getBoundingClientRect()
      if (head === 'a') {
        const range = document.createRange(), text = name.firstChild!
        range.setStart(text, Math.max(0, text.textContent!.length - 1)); range.setEnd(text, text.textContent!.length)
        const g = range.getBoundingClientRect()
        han.style.left = `${g.left - bounds.left + g.width * .5}px`
        han.style.top = `${bounds.height / 2 - 75 * u}px`
      }
      if (head === 'c') {
        const first = name.querySelector<HTMLElement>('span')!
        han.style.left = `${first.getBoundingClientRect().width + 12 * u}px`
      }
      node.dataset.cap = String(cap)
      stage.dataset.nameFit = `${head}:${cap}`
      // A4b's 40u clearance: only the variant's largest top-line type steps down.
      const chrome = stage.querySelector<HTMLElement>('.nd-masthead')!
      const nav = chrome.querySelector<HTMLElement>('.nd-site-nav')!
      if (head === 'c' && innerWidth / u >= 1776) {
        const records = chrome.querySelector('.nd-records-word')!.getBoundingClientRect()
        nav.style.right = `${innerWidth - records.left + 32 * u}px`
      } else nav.style.removeProperty('right')
      let topSize = head === 'a' ? 64 : 88
      chrome.style.setProperty('--nd-top-size', String(topSize))
      const conflicts = () => [...chrome.querySelectorAll<HTMLElement>('a,button,.nd-index-glyph,.nd-current-title')].some(item => {
        const r = item.getBoundingClientRect(), n = node.getBoundingClientRect(), gap = 40 * u
        return r.right > n.left - gap && r.left < n.right + gap && r.bottom > n.top - gap && r.top < n.bottom + gap
      })
      // Do not shrink past the presence floor to mask a collision caused by another element.
      while (innerWidth / u >= 1776 && conflicts() && topSize > 64) {
        topSize -= 8
        chrome.style.setProperty('--nd-top-size', String(topSize))
      }
      chrome.dataset.fit = String(topSize)
      chrome.dataset.nameClearance = String(!conflicts())
    }
    fit(); void document.fonts.ready.then(fit)
    window.addEventListener('resize', fit)
    const observer = new ResizeObserver(fit)
    observer.observe(node.parentElement!)
    observer.observe(node.querySelector('.nd-name')!)
    return () => { live = false; observer.disconnect(); window.removeEventListener('resize', fit) }
  }, [head, anchors])
  return <div ref={ref} className="nd-name-block" data-name-block>
    <h1 className="nd-display nd-name" data-profile="name">{head === 'c'
      ? <>{PROFILE.name.split(' ').map((part, i) => <span key={part}>{i > 0 && ' '}{part}</span>)}</>
      : PROFILE.name}</h1>
    <Han anchors={anchors} className="nd-name-han" silk={head !== 'c'} fixed={head === 'a'}>熊浩辰</Han>
    <p className="nd-body nd-role" data-profile="targetRole">{PROFILE.targetRole}</p>
  </div>
}
