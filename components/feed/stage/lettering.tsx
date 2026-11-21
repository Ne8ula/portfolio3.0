'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'

import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS, type Project } from '@/lib/projects/catalog'

// Plain shot data is the fallback until the scene publishes projected zones.
import { shotPose } from '../scene/shots'
import { isTrack, NUMERALS, SONG, TRACK_NAMES, type DiscMenuState, type MenuInput } from './disc-menu'
import { Han, type GetAnchors } from './han'
import { Masthead, NameBlock } from './headers'
import { headerSolids, placeHeader } from './header-layout'
import type { Box } from './silk'
import { BACK_LABELS, LABELS, controlCounter, weatherHan, type FaceVariant, type HeadVariant, type WeatherEvent } from './labels'
import './spike-stage.css'

export type LetteringPalette = { bed: string; sheet: string; ink: string; top: string; jade: string; warm: string }
export type LetteringTheme = 'dark' | 'light'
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
function TrackBody({ project, track, bar, titleAbove, onInput }: { project: Project; track: number; bar: number; titleAbove: boolean; onInput: (input: MenuInput) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const rows = useMemo(() => trackRows(project, track).filter(row => !titleAbove || row.field !== 'title'), [project, track, titleAbove])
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
      const unit = innerHeight / 1080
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
  anchors: GetAnchors
  onInput: (input: MenuInput) => void
  head: HeadVariant
  face: FaceVariant
  weight: number
  weather: WeatherEvent
  weatherAvailable: boolean
  onWeather: () => void
  onLayout: (rects: Box[]) => void
}

export function Lettering({ state, palette, theme, reducedMotion, anchors, onInput, head, face, weight, weather, weatherAvailable, onWeather, onLayout }: LetteringProps) {
  const project = PROJECTS[state.record ?? SONG], highlighted = PROJECTS[state.highlight], track = state.track ?? 0
  const rect = shotPose(state.shot).rect
  const root = useRef<HTMLDivElement>(null), title = useRef<HTMLSpanElement>(null), textRect = useRef<HTMLElement>(null)
  const outgoing = useRef<HTMLDivElement>(null), previous = useRef<{ shot: string; node: HTMLElement; css: string } | null>(null)
  const cue = useRef<HTMLButtonElement>(null), tapped = useRef(false)
  const [leader, setLeader] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null)
  const [cueLeader, setCueLeader] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null)

  useLayoutEffect(() => {
    let live = true
    const measure = () => {
      if (!live || !root.current) return
      const display = root.current.querySelector<HTMLElement>('.nd-display')
      const ctx = document.createElement('canvas').getContext('2d')
      if (display && ctx) {
        const css = getComputedStyle(display)
        ctx.font = `${css.fontWeight} 100px ${css.fontFamily}`
        root.current.style.setProperty('--nd-cap-ratio', String(ctx.measureText('H').actualBoundingBoxAscent / 100 || .7))
      }
    }
    measure(); void document.fonts.ready.then(measure)
    return () => { live = false }
  }, [head, face, weight, state.shot])

  useLayoutEffect(() => {
    const old = previous.current, host = outgoing.current
    if (host && old && old.shot !== state.shot && !state.instant && !reducedMotion) {
      host.style.cssText = old.css
      const copy = old.node.cloneNode(true) as HTMLElement
      copy.inert = true
      // The old han is not a third silk group during the two strike-out steps.
      copy.querySelectorAll('.nd-han').forEach(node => node.remove())
      host.replaceChildren(copy)
      const timer = setTimeout(() => host.replaceChildren(), 84)
      return () => { clearTimeout(timer); host.replaceChildren() }
    }
  }, [state.arrival, state.shot, state.instant, reducedMotion])

  useEffect(() => {
    if (state.busy || !textRect.current) return
    const content = textRect.current.querySelector<HTMLElement>('.nd-content')
    if (content) previous.current = { shot: state.shot, node: content.cloneNode(true) as HTMLElement, css: textRect.current.style.cssText }
  }, [state])

  useLayoutEffect(() => {
    let frame = 0, signature = '', live = true
    const update = () => {
      if (!live) return
      cancelAnimationFrame(frame)
      const scene = anchors(), u = innerHeight / 1080
      const block = root.current?.querySelector('.nd-block')?.getBoundingClientRect()
      if (!block || !root.current) return
      // Track body pagination still clears hardware; only DECK's column is a fixed header rail.
      const solids = head === 'b' && !isTrack(state.shot) ? [] : headerSolids(scene, head === 'b')
      const layoutKey = JSON.stringify([innerWidth, innerHeight, solids, scene?.objects.crateMin, scene?.objects.stylus, scene?.zones, head, face, root.current.dataset.weather])
      if (layoutKey === signature && !state.busy) {
        if (scene) frame = requestAnimationFrame(update)
        return
      }
      const xScale = Math.min(1, block.width / (1776 * u))
      const projected = (head === 'b' ? null : scene?.zones?.text) ?? { left: block.left + rect[0] * u * xScale, top: rect[1] * u, right: block.left + rect[2] * u * xScale, bottom: rect[3] * u }
      const zone = { ...projected, bottom: Math.min(projected.bottom, ...solids.filter(s => s.left < projected.right + 16 * u && s.right > projected.left - 16 * u && s.top > projected.top + 240 * u).map(s => s.top - 16 * u)) }
      if (head === 'b' && (['DECK', 'ASK'].includes(state.shot) || isTrack(state.shot))) {
        zone.top = Math.max(zone.top, 257 * u)
        zone.bottom = Math.min(zone.bottom, 935 * u)
        zone.right = Math.min(zone.right, ...solids.filter(s => s.left > zone.left + 240 * u && s.top < zone.bottom && s.bottom > zone.top).map(s => s.left - 16 * u))
      }
      if (textRect.current) textRect.current.style.cssText = `left:${zone.left - block.left}px;top:${zone.top}px;width:${zone.right - zone.left}px;height:${zone.bottom - zone.top}px`
      const tip = scene?.objects.stylus, heading = title.current?.getBoundingClientRect()
      const next = tip && heading && isTrack(state.shot) ? { x1: tip.x, y1: tip.y, x2: heading.right, y2: heading.bottom } : null
      setLeader(old => JSON.stringify(old) === JSON.stringify(next) ? old : next)
      const crate = scene?.objects.crateMin ?? scene?.objects.crate
      if (cue.current && crate) {
        cue.current.style.left = `${crate.x - block.left - cue.current.offsetWidth - 16 * u}px`
        cue.current.style.top = `${crate.y}px`
      }
      if (layoutKey !== signature) {
        placeHeader(root.current, scene, u)
        signature = layoutKey
        window.dispatchEvent(new Event('needle-drop:layout'))
        const lettering = root.current.querySelectorAll('.nd-site-nav,.nd-record-nav,.nd-name-block,.nd-cue,.nd-back,.nd-key-legend,.nd-weather,.nd-stage > .nd-loop,.nd-content > *')
        onLayout([...lettering].filter(node => !node.closest('.nd-outgoing')).map(node => {
          const { left, top, right, bottom } = node.getBoundingClientRect()
          return { left, top, right, bottom: bottom + (node.matches('.nd-deck-title,.nd-track-pair') ? 18 * u : 0) }
        }).filter(box => box.right > box.left && box.bottom > box.top))
      }
      if (cue.current && crate) {
        const b = cue.current.getBoundingClientRect()
        const line = { x1: b.right, y1: b.bottom - 2 * u, x2: crate.x, y2: crate.y }
        setCueLeader(old => JSON.stringify(old) === JSON.stringify(line) ? old : line)
      }
      if (scene || (!reducedMotion && state.busy)) frame = requestAnimationFrame(update)
    }
    const invalidate = () => { signature = ''; update() }
    update(); void document.fonts.ready.then(invalidate)
    window.addEventListener('resize', invalidate)
    window.addEventListener('needle-drop:scene', invalidate)
    return () => { live = false; cancelAnimationFrame(frame); window.removeEventListener('resize', invalidate); window.removeEventListener('needle-drop:scene', invalidate) }
  }, [anchors, onLayout, reducedMotion, state.shot, state.busy, state.bar, state.bars, state.lit, state.highlight, rect, head, face, weight])

  const back = state.shot === 'ASK' ? state.returnTo?.shot ?? 'DECK' : isTrack(state.shot) ? 'DECK' : state.shot === 'DECK' ? 'CRATE' : 'MAIN'
  const inputKey = (key: string) => onInput({ type: 'key', key })
  const goingBack = state.shot === 'MAIN' || state.from === 'ASK' || (state.shot === 'DECK' && isTrack(state.from)) || (state.shot === 'CRATE' && state.from === 'DECK')
  const duration = state.duration
  const numeralAt = goingBack ? 0 : state.shot === 'CRATE' || isTrack(state.shot) ? duration * .6 : duration
  const titleAt = goingBack ? 0 : state.shot === 'DECK' ? duration * .7 : duration
  const styles = {
    '--nd-weight-one': weight, '--nd-weight-two': Math.max(400, weight - 50),
    '--nd-field': palette.bed, '--nd-text': theme === 'dark' ? palette.sheet : palette.ink,
    '--nd-wash': palette.top, '--nd-jade': palette.jade, '--nd-warm': palette.warm, '--nd-ink': palette.ink,
    '--nd-numeral-at': `${numeralAt}ms`, '--nd-title-at': `${titleAt}ms`, '--nd-seal-at': `${duration}ms`,
    '--nd-lines-at': `${titleAt}ms`,
  } as CSSProperties
  const column = head === 'b' && (state.shot === 'DECK' || state.shot === 'ASK' || isTrack(state.shot))
  const band = state.lit
  return <div ref={root} className="nd-stage" style={styles} data-column={column} data-needle-drop data-head={head} data-face={face} data-weather={weather.state} data-shot={state.shot} data-busy={state.busy} data-arrival={state.arrival} data-motion={state.phase} data-instant={state.instant || reducedMotion} data-theme={theme}>
    <svg className="nd-leader" aria-hidden="true">{leader && <line {...leader} />}{state.shot === 'MAIN' && cueLeader && <line {...cueLeader} />}</svg>
    <Masthead state={state} head={head} onInput={onInput} />
    {state.shot !== 'MAIN' && <>
      <button className="nd-back nd-label" data-chrome onClick={() => inputKey('Escape')}>{BACK_LABELS[back]}</button>
      <div className="nd-key-legend nd-label" data-chrome>{state.shot === 'CRATE' ? LABELS.crateKeys : state.shot === 'DECK' ? LABELS.deckKeys : state.shot === 'ASK' ? LABELS.askKeys : LABELS.trackKeys}</div>
    </>}
    {column && <div className="nd-loop nd-label" data-chrome><i aria-hidden="true" /><span data-profile="name">{PROFILE.name}</span></div>}
    <button className="nd-weather nd-label" data-chrome onClick={onWeather} aria-pressed={weatherAvailable && weather.held}>
      <span>{LABELS.weather}</span><span className="nd-weather-state">{head === 'b' && <span className="nd-han nd-addition nd-weather-han" lang="zh-Hans" aria-hidden="true">{weatherHan(weatherAvailable ? weather.state : 'CLEAR')}</span>}<span>{weatherAvailable ? weather.state : 'CLEAR'}</span></span><span>{reducedMotion && weatherAvailable ? LABELS.steps : weather.held && weatherAvailable ? LABELS.releases : LABELS.holds}</span>
    </button>
    <div className="nd-block">
      {state.shot === 'MAIN' && <div key={`main-${state.arrival}`} className="nd-main-arrival">
        <NameBlock head={head} anchors={anchors} reducedMotion={reducedMotion} />
        <button ref={cue} className="nd-label nd-cue" onClick={() => onInput({ type: 'scene', event: { type: 'pick', target: 'crate' } })}>{LABELS.cue}</button>
      </div>}
      {state.shot !== 'MAIN' && <section ref={textRect} className="nd-rect" data-text-rect>
        <div className="nd-content" key={state.arrival}>
          {state.shot === 'CRATE' && <>
            <Han anchors={anchors} className="nd-numeral">{NUMERALS[state.highlight]}</Han>
            <h1 className="nd-display nd-crate-title" data-fact={highlighted ? 'title' : undefined} data-record={highlighted?.slug}>{highlighted?.title ?? LABELS.blank}</h1>
            <div className="nd-crate-index" aria-label={LABELS.records}>{NUMERALS.map((numeral, index) => PROJECTS[index] ? <button className="nd-label" key={numeral} aria-pressed={index === state.highlight}
              onFocus={() => onInput({ type: 'scene', event: { type: 'hover', target: 'sleeve', index } })}
              onPointerEnter={() => onInput({ type: 'scene', event: { type: 'hover', target: 'sleeve', index } })}
              onClick={() => onInput({ type: 'scene', event: { type: 'pick', target: 'sleeve', index } })}><Han anchors={anchors} silk={false}>{numeral}</Han></button>
              : <span className="nd-label" key={numeral}><Han anchors={anchors} silk={false}>{numeral}</Han></span>)}</div>
          </>}
          {state.shot === 'DECK' && <>
            <div className="nd-deck-title"><h1 className="nd-display" data-fact="title">{project.title}</h1><Han anchors={anchors} silk={false} className="nd-seal">渝</Han></div>
            <div className="nd-meta nd-label"><span className="nd-bracket" data-fact="category">{project.category}</span><span className="nd-bracket" data-fact="status">{project.status}</span><span data-fact="date">{project.date}</span></div>
            {head !== 'b' && <div className="nd-readout" data-readout>{band !== null && <><div className="nd-track-pair" key={band}><Han anchors={anchors} className="nd-numeral">{NUMERALS[band]}</Han><span className="nd-display nd-track-title">{TRACK_NAMES[band]}</span></div><span className="nd-label" data-control-counter>{controlCounter(band, 5)}</span></>}</div>}
            <div className={`nd-track-strip ${head === 'b' ? 'nd-band-list' : ''}`} aria-label="Tracks">{TRACK_NAMES.map((name, index) => <button key={name} className="nd-track" aria-label={name} aria-pressed={state.band === index} data-lit={state.lit === index}
              onPointerDown={() => { tapped.current = state.band === index }}
              onFocus={() => onInput({ type: 'focus-band', index })}
              onClick={event => onInput({ type: event.detail === 0 || tapped.current ? 'drop-band' : 'focus-band', index })}>
              <Han anchors={anchors} silk={false}>{NUMERALS[index]}</Han>
              {head === 'b' && <span className="nd-display nd-band-name">{name}</span>}
            </button>)}</div>
            {head !== 'b' && <Loop project={project} reducedMotion={reducedMotion} />}
          </>}
          {column && (isTrack(state.shot) || state.shot === 'ASK') && <div className="nd-display nd-record-title" data-fact="title">{project.title}</div>}
          {isTrack(state.shot) && <>
            <div className="nd-track-pair"><Han anchors={anchors} className="nd-numeral">{NUMERALS[track]}</Han><h1 className="nd-display nd-track-title">{TRACK_NAMES[track]}<span ref={title} className="nd-baseline" aria-hidden="true" /></h1></div>
            {head !== 'b' && <Loop project={project} reducedMotion={reducedMotion} />}
            <TrackBody project={project} track={track} bar={state.bar} titleAbove={head === 'b'} onInput={onInput} />
            <div className="nd-bar-controls nd-label"><button onClick={() => inputKey('ArrowUp')} aria-label="Previous bar">{LABELS.previous}</button><span data-bar-counter data-control-counter>{controlCounter(state.bar, state.bars)}</span><button onClick={() => inputKey('ArrowDown')} aria-label="Next bar">{LABELS.next}</button></div>
          </>}
          {state.shot === 'ASK' && <>
            <div className="nd-track-pair"><Han anchors={anchors} className="nd-numeral">问</Han><h1 className="nd-display nd-track-title">{LABELS.ask}</h1></div>
            <div className="nd-label nd-pressed">{LABELS.pressed}</div>
            <div className="nd-answer-label"><Han anchors={anchors} silk={false}>答</Han><span className="nd-label">{LABELS.answer}</span></div>
            <p className="nd-body nd-answer" data-fact="tagline">{project.tagline}</p>
          </>}
        </div>
      </section>}
      <div ref={outgoing} className="nd-outgoing" aria-hidden="true" />
    </div>
  </div>
}
