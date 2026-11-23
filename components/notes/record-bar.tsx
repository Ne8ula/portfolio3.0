'use client'

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { barFoot, barLayout, barRadius } from './bar-geometry'
import { setTheme, useTheme } from './theme'
import { FocusRecord } from './focus-ring'
import type { Place } from './chrome'
import './record-bar.css'

export type BarWeather = { han: string; held: boolean; title: string; onClick: () => void }
export function RecordBar({ current, backHref = '/', backLabel = 'BACK TO THE DESK', askHref = '/?ask=1', weather, children }: { current: Place; backHref?: string; backLabel?: string; askHref?: string; weather?: BarWeather; children?: ReactNode }) {
  const host = useRef<HTMLElement>(null), clip = useId(), theme = useTheme()
  const [viewport, setViewport] = useState({ c: 1, width: 1920 })
  useEffect(() => {
    const fit = () => setViewport({ c: Math.min(1, innerHeight / 1080, innerWidth / 1500), width: innerWidth })
    fit(); addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [])
  const layout = barLayout(viewport.c, viewport.width, !!children)
  const place = current === 'TRACK' ? 'DECK' : current
  const selected = ['PROJECTS', 'ABOUT', 'CONTACT', 'ASK'].includes(place) ? place.toLowerCase() : 'place'
  const target = layout.bands.find(b => b.id === selected)!
  const [head, setHead] = useState({ x: target.post, y: target.y, grooveX: target.post, grooveY: target.y, band: selected })
  const pose = useRef(head)
  useEffect(() => {
    const from = pose.current, to = { x: target.post, y: target.y, grooveX: target.post, grooveY: target.y, band: selected }
    const draw = (next: typeof head) => { pose.current = next; setHead(next) }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || from.band === selected) { draw(to); return }
    draw({ ...from, y: from.y - 8 })
    let step = 0
    const timer = setInterval(() => {
      step++
      if (step > 4) { draw(to); clearInterval(timer) }
      else draw({ ...from, x: from.x + (to.x - from.x) * step / 4, y: from.y + (to.y - from.y) * step / 4 - 8 })
    }, 1000 / 24)
    return () => clearInterval(timer)
  }, [selected, target.post, target.y])
  const [hover, setHover] = useState<string | null>(null), [focus, setFocus] = useState<string | null>(null)
  const engaged = layout.bands.find(b => b.id === (focus ?? hover))
  const bandStyle = (b: typeof target) => {
    // At the 44px floor, grow the first row's target upward, not into row two.
    const top = b.y === 72 && layout.height > 128 ? Math.min(36, 108 - 44 / viewport.c) : b.y - 36
    return { left: `calc(${b.post} * var(--c))`, top: `calc(${top} * var(--c))`, '--bar-baseline': `calc(${b.y - top} * var(--c))`, width: `max(44px, calc(${b.end - b.post + 12} * var(--c)))` } as CSSProperties
  }
  const words: Record<string, [string, string?]> = { projects: ['PROJECTS', '唱片'], about: ['ABOUT'], contact: ['CONTACT', '联系'], ask: ['ASK', '问'], weather: ['W', weather?.han], night: ['NIGHT'], day: ['DAY'] }
  const hrefs: Record<string, string> = { projects: '/projects', about: '/about', contact: '#contact', ask: askHref }
  return <nav ref={host} className="record-bar" data-bar data-current-band={selected} data-gap={layout.gap} data-rows={layout.height === 128 ? 1 : 2} aria-label="Main navigation" style={{ height: `calc(${layout.height} * var(--c))` }} onPointerLeave={() => setHover(null)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocus(null) }}>
    <svg className="record-bar-ink" width="7680" height={layout.height} viewBox={`0 0 7680 ${layout.height}`} aria-hidden="true">
      <defs><clipPath id={clip}><path d={barFoot(7680, layout.height)} /></clipPath></defs>
      <g clipPath={`url(#${clip})`}>
        <path className="record-bar-ground" d={barFoot(7680, layout.height)} />
        <circle data-bar-label cx="16" cy="16" r="44" />
        <circle data-bar-hole cx="16" cy="16" r="5" />
        {[48, 53, 60].map(radius => <circle key={radius} data-bar-dead-wax cx="16" cy="16" r={radius} />)}
        {layout.rings.map((ring, i) => <circle key={i} data-bar-ring={ring.kind} cx="16" cy="16" r={ring.radius} strokeWidth={ring.weight} />)}
        <circle data-bar-groove="present" cx="16" cy="16" r={barRadius(head.grooveX, head.grooveY)} />
        {engaged && <circle data-bar-groove="hover" cx="16" cy="16" r={barRadius(engaged.post, engaged.y)} />}
        {focus && engaged && focus !== 'records' && <g data-bar-focus><FocusRecord x={engaged.post} y={engaged.y} /></g>}
        {layout.bands.filter(b => ['night', 'day'].includes(b.id) || b.id === 'weather' && weather?.held).map(b => <circle key={b.id} data-bar-dot={b.id} cx={b.post} cy={b.y - 9} r="4" />)}
        <g data-bar-head data-band={head.band} data-post-x={head.x} data-post-y={head.y} transform={`translate(${head.x} ${head.y}) rotate(35) translate(0 -15)`}>
          <path className="record-bar-shell" d="M-7-12H7V12H-7Z" />
          <path className="record-bar-cut" d="M-4-7v11h8" />
          <path className="record-bar-tip" d="M-3 12H3V18H-3Z" />
        </g>
      </g>
    </svg>
    {layout.bands.map(b => {
      const events = { onPointerEnter: () => setHover(b.id), onFocus: (event: React.FocusEvent<HTMLElement>) => { if (event.target.matches(':focus-visible')) setFocus(b.id) }, onBlur: () => setFocus(null) }
      if (b.id === 'records') return <div key={b.id} className="record-bar-index" style={bandStyle(b)} {...events}>{children}</div>
      if (b.id === 'weather' && !weather) return null
      const word = b.id === 'place' ? [place] : words[b.id]
      const label = <><span className="record-bar-word" data-bar-word={b.id}>{word[0]}{word[1] && <span className="notes-han" lang="zh-Hans">{word[1]}</span>}</span>{b.id === 'place' && place !== 'DESK' && <span className="record-bar-return notes-mono">{backLabel}<span>ESC</span></span>}</>
      const props = { ...events, className: `record-bar-band${b.id === 'place' ? ' notes-way-back' : ''}`, style: bandStyle(b), 'data-bar-band': b.id, 'data-place': b.id === 'place' ? place : undefined, 'data-contact-close': b.id === 'place' && place === 'CONTACT' ? '' : undefined }
      if (b.id === 'place' && place === 'DESK') return <div key={b.id} {...props}>{label}</div>
      if (b.id === 'place' || hrefs[b.id]) return <a key={b.id} {...props} href={b.id === 'place' ? backHref : hrefs[b.id]} aria-current={selected === b.id ? 'page' : undefined}>{label}</a>
      return <button key={b.id} type="button" {...props} title={b.id === 'weather' ? weather?.title : undefined} data-theme-choice={b.id === 'night' ? 'dark' : b.id === 'day' ? 'light' : undefined} aria-pressed={b.id === 'weather' ? weather?.held : theme === (b.id === 'night' ? 'dark' : 'light')} onClick={b.id === 'weather' ? weather?.onClick : () => setTheme(b.id === 'night' ? 'dark' : 'light')}>{label}</button>
    })}
  </nav>
}
