'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'

import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS, type Project } from '@/lib/projects/catalog'

import type { Anchors, ShotName } from '../contract'
import { isTrack, NUMERALS, SONG, TRACK_NAMES, type DiscMenuState, type MenuInput } from './disc-menu'
import './spike-stage.css'

export type LetteringPalette = { bed: string; sheet: string; ink: string; top: string; jade: string; warm: string }
export type LetteringTheme = 'dark' | 'light'
export const TEXT_RECTS: Record<ShotName, readonly [number, number, number, number]> = {
  MAIN: [48, 110, 520, 470], CRATE: [48, 110, 860, 970], DECK: [48, 110, 600, 970],
  T1: [48, 110, 700, 930], T2: [980, 150, 1728, 800], T3: [48, 110, 780, 970],
  T4: [48, 110, 700, 930], T5: [48, 110, 700, 930], ASK: [48, 110, 560, 970],
}
const FIELDS = [
  ['title', 'category', 'date', 'status', 'tagline', 'summary'],
  ['problem', 'constraints', 'team'], ['role', 'contributions'], ['outcomes'], ['tools', 'skills', 'links'],
] as const

type Row = { field: string; source: string; text: string; href?: string; first: boolean; lines?: number; step?: number }
function trackRows(project: Project, track: number): Row[] {
  return FIELDS[track].flatMap((field) => {
    const value = project[field]
    if (!value) return []
    if (typeof value === 'string') return [{ field, source: field, text: value, first: true }]
    return value.map((item, index) => typeof item === 'string'
      ? { field, source: `${field}.${index}`, text: item, first: index === 0 }
      : { field, source: `${field}.${index}.label`, text: item.label, href: item.href, first: index === 0 })
  })
}

function Loop({ project, reducedMotion }: { project: Project; reducedMotion: boolean }) {
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    if (reducedMotion) return
    const timer = setInterval(() => setTurn((value) => value + 1), 1800)
    return () => clearInterval(timer)
  }, [reducedMotion])
  return <div className="nd-loop nd-label"><i aria-hidden="true" />{reducedMotion
    ? <><span data-fact="title">{project.title}</span><span data-profile="name">{PROFILE.name}</span></>
    : turn % 2 ? <span data-profile="name">{PROFILE.name}</span> : <span data-fact="title">{project.title}</span>}</div>
}

/** Measure the actual body face and available rect; prefer whole fields, then items/sentences. */
function TrackBody({ project, track, bar, onInput }: { project: Project; track: number; bar: number; onInput: (input: MenuInput) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const rows = useMemo(() => trackRows(project, track), [project, track])
  const [pages, setPages] = useState<Row[][]>([rows])
  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    let live = true
    const measure = () => {
      if (!live) return
      const css = getComputedStyle(node)
      const context = document.createElement('canvas').getContext('2d')
      if (!context) return
      context.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
      const lineHeight = parseFloat(css.lineHeight)
      const unit = Math.min(innerHeight / 1080, innerWidth / 1500)
      const label = Math.max(11, 14 * unit) * 1.5 + 6 * unit
      const gap = 10 * unit
      const width = node.clientWidth - 2
      const height = node.clientHeight - 2
      const lineCount = (text: string) => {
        let lines = 1, line = ''
        for (const word of text.split(/\s+/)) {
          const next = line ? `${line} ${word}` : word
          if (line && context.measureText(next).width > width) { lines++; line = word } else line = next
        }
        return lines
      }
      const measured: Row[] = rows.flatMap((row) => {
        const lines = lineCount(row.text)
        if (lines * lineHeight + label + gap <= height) return [{ ...row, lines }]
        // Keep sentence whitespace: concatenating fragments is byte-equal to the field.
        return (row.text.match(/[^.!?]+[.!?]+\s*|[^.!?]+$/g) ?? [row.text]).map((text, index) => ({ ...row, text, first: row.first && index === 0, lines: lineCount(text) }))
      })
      const next: Row[][] = [[]]
      let used = 0, step = 0
      for (let index = 0; index < measured.length; index++) {
        const row = measured[index]
        const page = () => next[next.length - 1]
        const group = measured.slice(index).filter((item) => item.field === row.field)
        const groupHeight = group.reduce((sum, item) => sum + (item.lines ?? 1) * lineHeight + gap, label)
        if (row.first && used && groupHeight <= height && used + groupHeight > height) { next.push([]); used = 0; step = 0 }
        let first = !page().length || row.first
        let rowHeight = (row.lines ?? 1) * lineHeight + gap + (first ? label : 0)
        if (used && used + rowHeight > height) {
          next.push([]); used = 0; step = 0; first = true
          rowHeight = (row.lines ?? 1) * lineHeight + gap + label
        }
        page().push({ ...row, first, step })
        used += rowHeight
        step += (row.lines ?? 1) + (first ? 1 : 0)
      }
      setPages(next)
      onInput({ type: 'bars', count: next.length })
    }
    measure()
    void document.fonts.ready.then(measure)
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => { live = false; observer.disconnect() }
  }, [rows, onInput])
  return <div ref={ref} className="nd-body nd-bars" data-bars={pages.length}>
    <div className="nd-bar" key={`${track}-${bar}`}>
      {(pages[Math.min(bar, pages.length - 1)] ?? []).map((row, index) => <div className="nd-field" key={`${row.source}-${index}`} style={{ '--lines': row.lines ?? 1, '--line-delay': `${(row.step ?? 0) * 30}ms` } as CSSProperties}>
        {row.first && <div className="nd-label nd-field-label">{row.field}</div>}
        <p className="nd-lines">
          {row.href ? <a href={row.href} data-fact={row.source}>{row.text}</a> : <span data-fact={row.source}>{row.text}</span>}
        </p>
      </div>)}
    </div>
  </div>
}

export type LetteringProps = {
  state: DiscMenuState
  palette: LetteringPalette
  theme: LetteringTheme
  reducedMotion: boolean
  anchors: () => Anchors | null
  onInput: (input: MenuInput) => void
}

export function Lettering({ state, palette, theme, reducedMotion, anchors, onInput }: LetteringProps) {
  const project = PROJECTS[state.record ?? SONG]
  const highlighted = PROJECTS[state.highlight]
  const track = state.track ?? 0
  const rect = TEXT_RECTS[state.shot]
  const title = useRef<HTMLSpanElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const priorTrack = useRef<{ track: number; content: HTMLElement; rect: typeof rect } | null>(null)
  const outgoing = useRef<HTMLDivElement>(null)
  const [leader, setLeader] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null)
  const tapped = useRef(false)

  useLayoutEffect(() => {
    const previous = priorTrack.current
    const host = outgoing.current
    if (!host || !previous || !isTrack(state.shot) || previous.track === track || state.instant || reducedMotion) return
    const [left, top, right, bottom] = previous.rect
    host.style.cssText = `left:max(${left} * var(--nd-u), var(--nd-safe-inset));top:calc(${top} * var(--nd-u));right:max(${1776 - right} * var(--nd-u), var(--nd-safe-inset));height:calc(${bottom - top} * var(--nd-u))`
    const copy = previous.content.cloneNode(true) as HTMLElement
    copy.inert = true
    host.replaceChildren(copy)
    const timer = setTimeout(() => host.replaceChildren(), 60)
    return () => { clearTimeout(timer); host.replaceChildren() }
  }, [state.shot, state.instant, track, reducedMotion])

  useEffect(() => {
    if (!isTrack(state.shot)) { priorTrack.current = null; return }
    if (state.busy) return
    const frame = requestAnimationFrame(() => {
      const content = root.current?.querySelector<HTMLElement>('.nd-rect > .nd-content')
      if (content) priorTrack.current = { track, content: content.cloneNode(true) as HTMLElement, rect }
    })
    return () => cancelAnimationFrame(frame)
  }, [state, track, rect])

  useEffect(() => {
    let frame = 0
    const update = () => {
      const tip = anchors()?.objects.stylus
      const heading = title.current?.getBoundingClientRect()
      const bounds = root.current?.getBoundingClientRect()
      const next = tip && heading && bounds && isTrack(state.shot)
        ? { x1: tip.x, y1: tip.y, x2: heading.right - bounds.left, y2: heading.bottom - bounds.top }
        : null
      setLeader((old) => JSON.stringify(old) === JSON.stringify(next) ? old : next)
      if (!reducedMotion && state.busy) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('resize', update)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', update) }
  }, [anchors, reducedMotion, state.shot, state.busy])

  const backName = state.shot === 'ASK' ? (state.returnTo?.shot ?? 'DECK') : isTrack(state.shot) ? 'DECK' : state.shot === 'DECK' ? 'CRATE' : 'DESK'
  const inputKey = (key: string) => onInput({ type: 'key', key })
  const styles = {
    '--nd-field': palette.bed, '--nd-text': theme === 'dark' ? palette.sheet : palette.ink,
    '--nd-wash': palette.top, '--nd-jade': palette.jade, '--nd-warm': palette.warm, '--nd-ink': palette.ink,
  } as CSSProperties

  return <div ref={root} className="nd-stage" style={styles} data-needle-drop data-shot={state.shot} data-busy={state.busy} data-arrival={state.arrival} data-motion={reducedMotion || state.instant || !state.busy ? 'rest' : 'arrive'} data-theme={theme}>
    {leader && <svg className="nd-leader" aria-hidden="true"><line {...leader} /></svg>}
    <div className="nd-block">
      <nav className="nd-chrome nd-label" aria-label="Needle Drop">
        <button onClick={() => onInput({ type: 'scene', event: { type: 'pick', target: 'crate' } })}>RECORDS</button>
        <a href={PROFILE.links.find((link) => link.kind === 'email')?.href}>CONTACT</a>
        <button onClick={() => inputKey('f')} aria-label="Theme is not included in this spike">{theme === 'dark' ? 'LIGHT' : 'DARK'}</button>
      </nav>
      {state.shot !== 'MAIN' && <button className="nd-back nd-label" onClick={() => inputKey('Escape')}>BACK TO THE {backName} · ESC</button>}
      <section className="nd-rect" data-text-rect style={{ left: `max(${rect[0]} * var(--nd-u), var(--nd-safe-inset))`, top: `calc(${rect[1]} * var(--nd-u))`, right: `max(${1776 - rect[2]} * var(--nd-u), var(--nd-safe-inset))`, height: `calc(${rect[3] - rect[1]} * var(--nd-u))` }}>
        <div className="nd-content" key={state.arrival}>
          {state.shot === 'MAIN' && <>
            <div className="nd-name-lockup">
              <h1 className="nd-display nd-name" data-profile="name">{PROFILE.name}</h1>
              <span className="nd-han nd-name-han" lang="zh-Hans">熊浩辰</span>
            </div>
            <p className="nd-body nd-role" data-profile="targetRole">{PROFILE.targetRole}</p>
            <button className="nd-label nd-cue" onClick={() => onInput({ type: 'scene', event: { type: 'pick', target: 'crate' } })}>PICK A RECORD</button>
          </>}
          {state.shot === 'CRATE' && <>
            <div className="nd-numeral nd-han" lang="zh-Hans">{NUMERALS[state.highlight]}</div>
            <h1 className="nd-display nd-crate-title" data-fact={highlighted ? 'title' : undefined} data-record={highlighted?.slug}>{highlighted?.title ?? 'NOT YET PRESSED'}</h1>
            <div className="nd-crate-index" aria-label="Records">{NUMERALS.map((numeral, index) => <button className="nd-label" key={numeral} aria-pressed={index === state.highlight}
              onFocus={() => onInput({ type: 'scene', event: { type: 'hover', target: 'sleeve', index } })}
              onPointerEnter={() => onInput({ type: 'scene', event: { type: 'hover', target: 'sleeve', index } })}
              onClick={() => onInput({ type: 'scene', event: { type: 'pick', target: 'sleeve', index } })}><span className="nd-han" lang="zh-Hans">{numeral}</span><span>{index + 1}</span></button>)}</div>
          </>}
          {state.shot === 'DECK' && <>
            <div className="nd-deck-title"><h1 className="nd-display" data-fact="title">{project.title}</h1><span className="nd-seal nd-han" lang="zh-Hans">渝</span></div>
            <div className="nd-track-list" aria-label="Tracks">{TRACK_NAMES.map((name, index) => <button key={name} className="nd-track nd-label" aria-pressed={state.band === index}
              onPointerDown={() => { tapped.current = state.band === index }}
              onFocus={() => onInput({ type: 'focus-band', index })}
              onClick={(event) => onInput({ type: event.detail === 0 || tapped.current ? 'drop-band' : 'focus-band', index })}>
              <span className="nd-han" lang="zh-Hans">{NUMERALS[index]}</span><span>{name}</span>
            </button>)}</div>
            <Loop project={project} reducedMotion={reducedMotion} />
          </>}
          {isTrack(state.shot) && <>
            <div className="nd-numeral nd-han" lang="zh-Hans">{NUMERALS[track]}</div>
            <h1 className="nd-display nd-track-title">{TRACK_NAMES[track]}<span ref={title} className="nd-baseline" aria-hidden="true" /></h1>
            <Loop project={project} reducedMotion={reducedMotion} />
            <TrackBody project={project} track={track} bar={state.bar} onInput={onInput} />
            <div className="nd-bar-controls nd-label"><button onClick={() => inputKey('ArrowUp')} aria-label="Previous bar">↑</button><span data-bar-counter>{state.bar + 1}/{state.bars}</span><button onClick={() => inputKey('ArrowDown')} aria-label="Next bar">↓</button></div>
          </>}
          {state.shot === 'ASK' && <>
            <div className="nd-numeral nd-han" lang="zh-Hans">问</div>
            <h1 className="nd-display">ASK</h1>
            <div className="nd-label nd-pressed">PRESSED · WORD FOR WORD</div>
            <div className="nd-answer-label"><span className="nd-han" lang="zh-Hans">答</span><span className="nd-label">ANSWER</span></div>
            <p className="nd-body nd-answer" data-fact="tagline">{project.tagline}</p>
          </>}
          {(state.shot === 'DECK' || isTrack(state.shot)) && <button className="nd-sleeve nd-label" onClick={() => inputKey('f')}>SLEEVE BACK · F</button>}
        </div>
      </section>
      <div ref={outgoing} className="nd-outgoing" aria-hidden="true" />
    </div>
  </div>
}
