'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { setTheme, useTheme } from './theme'
import type { Place } from './chrome'
import './record-bar.css'

export type BarWeather = { han: string; held: boolean; title: string; onClick: () => void }
export function RecordBar({ current, contact = false, backHref = '/', backLabel = 'BACK TO THE DESK', askHref = '/?ask=1', weather, children }: { current: Place; contact?: boolean; backHref?: string; backLabel?: string; askHref?: string; weather?: BarWeather; children?: ReactNode }) {
  const host = useRef<HTMLElement>(null), theme = useTheme()
  const place = current === 'TRACK' ? 'DECK' : current
  const selected = contact ? 'contact' : ['PROJECTS', 'ABOUT', 'ASK'].includes(place) ? place.toLowerCase() : place === 'DESK' ? 'desk' : 'place'
  const [engaged, setEngaged] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const target = engaged ?? selected
  useEffect(() => {
    const node = host.current!
    const fit = () => {
      const c = Math.min(1, innerHeight / 1080, innerWidth / 1500), unit = innerWidth < 768 ? .75 : c
      const origin = node.getBoundingClientRect(), word = node.querySelector(`[data-bar-word="${target}"]`)?.getBoundingClientRect()
      const disc = node.querySelector('[data-bar-record]')!.getBoundingClientRect()
      const end = node.querySelector('[data-bar-word="ask"]')!.getBoundingClientRect()
      const y = target === 'desk' ? disc.top - origin.top + 16 * unit : word ? word.top - origin.top : 88 * unit
      node.style.setProperty('--pointer-x', `${target === 'desk' ? disc.left - origin.left + disc.width * .94 : word ? word.left - origin.left + word.width / 2 : disc.right - origin.left}px`)
      node.style.setProperty('--pointer-y', `${y}px`)
      node.style.setProperty('--rail-y', `${y - 68 * unit}px`)
      node.style.setProperty('--rail-end', `${end.right - origin.left}px`)
    }
    fit(); void document.fonts.ready.then(fit)
    const observer = new ResizeObserver(fit); observer.observe(node)
    addEventListener('resize', fit)
    return () => { observer.disconnect(); removeEventListener('resize', fit) }
  }, [target])
  useEffect(() => () => clearTimeout(timer.current), [])
  const enter = (id: string) => { clearTimeout(timer.current); setEngaged(id) }
  const leave = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setEngaged(null), 400) }
  const choices = [['projects', 'PROJECTS', '唱片', '/projects'], ['about', 'ABOUT', '', '/about'], ['contact', 'CONTACT', '联系', '#contact'], ['ask', 'ASK', '问', askHref]]
  return <nav ref={host} className="record-bar" data-bar data-current-band={selected} aria-label="Main navigation" onPointerLeave={leave} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) leave() }}>
    <div className="record-bar-rail" aria-hidden="true" />
    <a className="record-bar-desk" href="/" aria-label="DESK" data-bar-band="desk" onPointerEnter={() => enter('desk')} onFocus={() => enter('desk')}>
      <svg data-bar-record viewBox="0 0 128 51" aria-hidden="true">
        <ellipse cx="64" cy="27" rx="64" ry="24" fill="var(--nd-jadeDeep)" />
        <ellipse cx="64" cy="24" rx="63.25" ry="23.25" fill="var(--nd-jadeDeep)" stroke="var(--nd-jade)" strokeWidth="1.5" />
        {[.88, .72, .49].map(radius => <ellipse key={radius} cx="64" cy="24" rx={64 * radius} ry={24 * radius} fill="none" stroke="var(--nd-rule)" strokeWidth="1" />)}
        <g transform="translate(64 24) scale(1 .375)"><g data-bar-label className="record-bar-label"><circle r="21" fill="var(--nd-sheet)" /><path d="M9-13v9" stroke="var(--nd-ink)" strokeWidth="3" /></g></g>
        <path d="M16 13Q64-1 108 14L103 16Q64 5 24 16Z" fill="var(--nd-glass)" />
      </svg>
    </a>
    <div className="record-bar-row">
      <a className="record-bar-place record-bar-band notes-way-back" data-bar-band="place" data-place={place} href={backHref} onPointerEnter={() => enter(place === 'DESK' ? 'desk' : 'place')} onFocus={() => enter(place === 'DESK' ? 'desk' : 'place')}>
        <span className="record-bar-word" data-bar-word="place">{place}</span>
        {place !== 'DESK' && <span className="record-bar-return notes-mono">{backLabel}<span>ESC</span></span>}
      </a>
      {choices.map(([id, word, han, href]) => <a key={id} className="record-bar-band" data-bar-band={id} href={href} aria-current={selected === id ? 'page' : undefined} onPointerEnter={() => enter(id)} onFocus={() => enter(id)}><span className="record-bar-word" data-bar-word={id}>{word}{han && <span className="notes-han" lang="zh-Hans">{han}</span>}</span></a>)}
      {children && <div className="record-bar-index">{children}</div>}
    </div>
    <svg className="record-bar-pointer" data-pointer data-bar-head data-band={target} viewBox="-28 -74 40 84" aria-hidden="true">
      <rect x="-24" y="-74" width="20" height="12" fill="var(--nd-glass)" stroke="var(--nd-jade)" />
      <path d={target === 'desk' ? 'M-14-68L-3.36-17.31' : 'M-14-68L-3.36-25.31'} stroke="var(--nd-sheet)" strokeWidth="3" />
      <g transform={target === 'desk' ? 'translate(0 8)' : undefined}>
        <rect x="-6" y="-24" width="12" height="20" fill="var(--nd-sheet)" />
        <path d="M-3-20v11h6" fill="none" stroke="var(--nd-ink)" />
        <rect data-pointer-tip x="-2" y="-4" width="4" height="4" fill="var(--nd-warm)" />
      </g>
    </svg>
    <div className="record-bar-window" data-theme-window>
      <button type="button" className="record-bar-panes" aria-label={`Switch to ${theme === 'dark' ? 'day' : 'night'}`} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
        <span className="record-bar-pane record-bar-night notes-mono" data-front={theme === 'dark'}>NIGHT</span><span className="record-bar-pane record-bar-day notes-mono" data-front={theme === 'light'}>DAY</span>
      </button>
      <button type="button" className="record-bar-weather notes-mono" title={weather?.title ?? 'Weather held clear'} aria-pressed={weather?.held ?? true} onClick={weather?.onClick}>W <span className="notes-han" lang="zh-Hans">{weather?.han ?? '晴'}</span></button>
    </div>
  </nav>
}
