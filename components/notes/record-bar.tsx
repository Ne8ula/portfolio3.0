'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { setTheme, useTheme } from './theme'
import type { Place } from './chrome'
import './record-bar.css'

export type BarWeather = { han: string; held: boolean; title: string; onClick: () => void }
export function RecordBar({ current, contact = false, backHref = '/', backLabel = 'BACK TO THE DESK', askHref = '/?ask=1', aboutHref = '/about', weather, children }: { current: Place; contact?: boolean; backHref?: string; backLabel?: string; askHref?: string; aboutHref?: string; weather?: BarWeather; children?: ReactNode }) {
  const host = useRef<HTMLElement>(null), theme = useTheme()
  const place = contact ? 'CONTACT' : current === 'TRACK' ? 'DECK' : current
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
  useEffect(() => {
    let reset: ReturnType<typeof setTimeout> | undefined
    const cue = (event: Event) => {
      if ((event as CustomEvent).detail?.type !== 'inert' || !host.current) return
      clearTimeout(reset); host.current.dataset.inertCue = 'true'
      reset = setTimeout(() => { if (host.current) delete host.current.dataset.inertCue }, 400)
    }
    window.addEventListener('needle-drop:scene', cue)
    return () => { clearTimeout(reset); window.removeEventListener('needle-drop:scene', cue) }
  }, [])
  const enter = (id: string) => { clearTimeout(timer.current); setEngaged(id) }
  const leave = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setEngaged(null), 400) }
  const choices = [['projects', 'PROJECTS', '唱片', '/projects'], ['about', 'ABOUT', '', aboutHref], ['contact', 'CONTACT', '联系', '#contact'], ['ask', 'ASK', '问', askHref]]
  return <nav ref={host} className="record-bar" data-bar data-current-band={selected} aria-label="Main navigation" onPointerLeave={leave} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) leave() }}>
    <div className="record-bar-rail" aria-hidden="true" />
    <a className="record-bar-desk" href="/" aria-label="DESK" data-bar-band="desk" onPointerEnter={() => enter('desk')} onFocus={() => enter('desk')}>
      <svg data-bar-record viewBox="0 0 128 51" aria-hidden="true">
        <ellipse cx="64" cy="27" rx="64" ry="24" fill="var(--nd-jadeDeep)" />
        <ellipse cx="64" cy="24" rx="63.25" ry="23.25" fill="var(--nd-jade)" stroke="var(--nd-jadeDeep)" strokeWidth="1.5" />
        <defs><linearGradient id="bar-disc-sheen"><stop stopColor="var(--nd-jade)" /><stop offset=".5" stopColor="var(--bar-disc-light)" /><stop offset="1" stopColor="var(--nd-jade)" /></linearGradient></defs>
        <ellipse cx="64" cy="24" rx="62" ry="22.5" fill="none" stroke="var(--bar-disc-light)" strokeWidth="1" />
        <path d="M12.19 10.66A63.25 23.25 0 0 1 58.49 .84L61.56 13.54A28 10.5 0 0 0 41.06 17.98Z" fill="url(#bar-disc-sheen)" />
        {[.88, .72, .49].map(radius => <ellipse key={radius} cx="64" cy="24" rx={64 * radius} ry={24 * radius} fill="none" stroke="var(--nd-jadeDeep)" strokeWidth="1" />)}
        <ellipse cx="64" cy="24" rx="28" ry="10.5" fill="var(--nd-jadeDeep)" />
        <g transform="translate(64 24) scale(1 .375)"><g data-bar-label className="record-bar-label"><circle r="21" fill="var(--nd-sheet)" /><path d="M9-13v9" stroke="var(--nd-ink)" strokeWidth="3" /></g></g>
      </svg>
    </a>
    <div className="record-bar-row">
      <a className="record-bar-place record-bar-band notes-way-back" data-bar-band="place" data-place={place} data-contact-close={contact ? '' : undefined} href={backHref} onPointerEnter={() => enter(place === 'DESK' ? 'desk' : 'place')} onFocus={() => enter(place === 'DESK' ? 'desk' : 'place')}>
        <span className="record-bar-word" data-bar-word="place">{place}</span>
        {place !== 'DESK' && <span className="record-bar-return notes-mono">{contact ? 'BACK TO THE DESK' : backLabel}<span>ESC</span></span>}
      </a>
      {choices.map(([id, word, han, href]) => <a key={id} className="record-bar-band" data-bar-band={id} href={href} aria-current={selected === id ? 'page' : undefined} onPointerEnter={() => enter(id)} onFocus={() => enter(id)}><span className="record-bar-word" data-bar-word={id}>{word}{han && <span className="notes-han" lang="zh-Hans">{han}</span>}</span></a>)}
      {children && <div className="record-bar-index">{children}</div>}
    </div>
    <svg className="record-bar-pointer" data-pointer data-bar-head data-band={target} viewBox="-28 -74 40 84" aria-hidden="true">
      <g data-part="carriage">
        <rect x="-24" y="-74" width="20" height="12" fill="var(--nd-glass)" stroke="var(--nd-jade)" />
        <circle cx="-14" cy="-62" r="1.5" fill="var(--nd-rule)" />
      </g>
      <g data-part="arm">
        <path d={`M-15.5-61.6L-4.36 ${target === 'desk' ? -10.75 : -18.75}L-2.36 ${target === 'desk' ? -11.25 : -19.25}L-12.5-62.4Z`} fill="var(--nd-sheet)" />
        <path d={`M-15-61.7L-3.86 ${target === 'desk' ? -10.88 : -18.88}`} stroke="var(--nd-rule)" />
      </g>
      <g transform={target === 'desk' ? 'translate(0 8)' : undefined}>
        <g data-part="headshell">
          <path d="M-12-19H4V-16H-12Z" fill="var(--nd-sheet)" />
          <path d="M4-19Q10-19 10-25" fill="none" stroke="var(--nd-sheet)" strokeWidth="1.5" />
        </g>
        <g data-part="cartridge">
          <path d="M-10-16H2V-10L-1-7H-10Z" fill="var(--nd-glass)" />
          <path d="M-10-13H2" stroke="var(--nd-rule)" />
        </g>
        <g data-part="stylus">
          <path d="M-2.56-7.5L0-2" stroke="var(--nd-sheet)" />
          <circle data-pointer-tip cx="0" cy="-2" r="1" fill="var(--nd-warm)" />
        </g>
      </g>
    </svg>
    <div className="record-bar-window" data-theme-window>
      <button type="button" className="record-bar-panes notes-mono" role="switch" aria-label="Night mode" aria-checked={theme === 'dark'} onClick={event => {
        const choice = (event.target as HTMLElement).closest<HTMLElement>('[data-theme-choice]')?.dataset.themeChoice
        setTheme(choice === 'light' || choice === 'dark' ? choice : document.documentElement.dataset.theme === 'light' ? 'dark' : 'light')
      }}>
        <span className="record-bar-day" data-theme-choice="light"><span>DAY</span></span>
        <span className="record-bar-night" data-theme-choice="dark"><span>NIGHT</span></span>
        <span className="record-bar-theme-track" aria-hidden="true" />
      </button>
      <button type="button" className="record-bar-weather notes-mono" title={weather?.title ?? 'Weather held clear'} aria-pressed={weather?.held ?? true} onClick={weather?.onClick}>W <span className="notes-han" lang="zh-Hans">{weather?.han ?? '晴'}</span></button>
    </div>
  </nav>
}
