'use client'

import { useEffect, useRef, useState } from 'react'
import { BandRow, ContactCard, Control, Credit, DeskPlate, HeaderB, RecordCover, RecordMark, Seal, SummarySheet, TopLine, WayBack, setTheme } from '@/components/notes'
import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'
import type { AnchorBox, FeedScene, SceneEvent } from '../contract'
import { spikeFonts } from './fonts'
import { clearPosition, letteringLines } from './header-layout'
import { TRACK_NAMES, weatherHan } from './labels'
import { MAIN, needleHref, parentNeedle, readNeedle, type NeedleState } from './needle-state'
import { answerRows, QUESTIONS, trackRows, type FactRow } from './needle-content'
import './needle-stage.css'

type Command = 'crate' | 'choose' | 'raise' | 'band' | 'drop' | 'back' | 'ask' | 'question' | 'bar' | 'weather' | 'notes'
type HistoryEntry = { state: NeedleState; from?: string; askFrom?: string }
type SceneHandle = FeedScene & { info(): Record<string, unknown>; turn?: () => { count: number; phase: number; angle: number } }
declare global { interface Window { __nd?: { scene: SceneHandle } } }
const fact = (record: number, field: string) => `projects.${PROJECTS[record].slug}.${field}`
const isTrack = (s: NeedleState) => /^T[1-5]$/.test(s.shot)

function Fact({ row }: { row: FactRow }) {
  return row.href ? <Control href={row.href}><span data-fact={row.fact}>{row.text}</span></Control> : <p data-fact={row.fact}>{row.text}</p>
}

export function NeedleStage() {
  const [state, setState] = useState<NeedleState>(MAIN)
  const stateRef = useRef(state)
  const [mode, setMode] = useState<'loading' | 'live' | 'phone' | 'failed'>('loading')
  const [ready, setReady] = useState(false), [busy, setBusy] = useState(false), [cue, setCue] = useState(true)
  const [weather, setWeather] = useState({ state: 'CLEAR', held: false })
  const [reduced, setReduced] = useState(false)
  const [questionBand, setQuestionBand] = useState(0)
  const questionBandRef = useRef(0)
  const [typing, setTyping] = useState(false), [typed, setTyped] = useState(''), [unavailable, setUnavailable] = useState(false)
  const [hover, setHover] = useState(''), [turn, setTurn] = useState({ count: 0, phase: 0, angle: 0 })
  const canvas = useRef<HTMLCanvasElement>(null), root = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null)
  const sceneRef = useRef<SceneHandle | null>(null)
  const command = useRef<(name: Command, n?: number) => void>(() => {})
  const send = (name: Command, n?: number) => command.current(name, n)

  useEffect(() => {
    let disposed = false, applying = false, frame = 0, wheelAt = 0, started = false
    let scene: SceneHandle | null = null
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let rm = motion.matches
    setReduced(rm)
    let weatherValue = { state: 'CLEAR', held: false }
    let last = 0
    try { last = Number(sessionStorage.getItem('nd-last-record')) || 0 } catch { /* Storage is optional. */ }
    const entry = () => history.state?.nd as HistoryEntry | undefined
    const initial = readNeedle(location.search, entry()?.state, last)
    const save = (s: NeedleState, extra: Partial<HistoryEntry> = {}, push = false) => history[push ? 'pushState' : 'replaceState']({ ...history.state, nd: { ...entry(), ...extra, state: s } }, '', needleHref(s) + location.hash)
    const publish = (s: NeedleState) => { stateRef.current = s; setState(s) }
    publish(initial); save(initial)
    const apply = (s: NeedleState, instant = rm) => {
      if (!scene) return
      applying = true
      scene.setState({ view: s.shot === 'CRATE' ? 'crate' : 'desk', record: s.record }, { instant })
      scene.setFan(s.shot === 'CRATE')
      scene.setHighlight(s.shot === 'CRATE' ? s.raised : null)
      scene.setBand?.(s.shot === 'DECK' || isTrack(s) ? s.band : s.shot === 'ASK' ? questionBandRef.current % 5 : null)
      scene.setBar?.(s.bar, rows(s).length || 1, { instant })
      scene.setShot?.(s.shot, { instant })
      applying = false
      setBusy(!rm && !!scene.busy?.())
    }
    const rows = (s: NeedleState) => s.shot === 'ASK' ? answerRows(s.question ?? 0, s.record) : s.record !== null && isTrack(s) ? trackRows(s.record, s.band) : []
    const skip = () => {
      setCue(false)
      if (scene?.busy?.()) { scene.setShot?.(stateRef.current.shot, { instant: true }); setBusy(false) }
    }
    const go = (next: NeedleState, push = true) => {
      const before = stateRef.current
      if (document.activeElement instanceof HTMLElement && root.current?.contains(document.activeElement)) document.activeElement.blur()
      save(before)
      if (next.record !== null) {
        try { sessionStorage.setItem('nd-last-record', String(next.record)) } catch { /* Storage is optional. */ }
      }
      save(next, { from: needleHref(before), ...(next.shot === 'ASK' && before.shot !== 'ASK' ? { askFrom: needleHref(before) } : {}) }, push)
      publish(next); apply(next)
    }
    const back = () => {
      const s = stateRef.current
      if (s.shot === 'MAIN') return
      if (input.current) { setTyping(false); input.current.blur(); return }
      const target = s.shot === 'ASK' && s.question !== null ? { ...s, question: null, bar: 0 }
        : s.shot === 'ASK' && entry()?.askFrom ? readNeedle(entry()!.askFrom!.split('?')[1] ?? '', undefined, s.raised) : parentNeedle(s)
      if (entry()?.from === needleHref(target)) history.back()
      else go(target)
      setUnavailable(false)
    }
    command.current = (name, n = 0) => {
      const s = stateRef.current
      if (!['raise', 'band'].includes(name)) skip()
      if (name === 'crate') go({ ...s, shot: 'CRATE', record: null, question: null, bar: 0 })
      if (name === 'choose') {
        if (!PROJECTS[n]) { scene?.shake?.(n); setHover('NOT YET PRESSED'); return }
        go({ ...s, shot: 'DECK', record: n, raised: n, band: 0, bar: 0, question: null })
      }
      if (name === 'raise') {
        const next = { ...s, raised: (n + 9) % 9 }; publish(next); save(next); scene?.setHighlight(next.raised)
      }
      if (name === 'band' && s.shot === 'DECK') {
        const next = { ...s, band: (n + 5) % 5 }; publish(next); save(next); scene?.setBand?.(next.band)
      }
      if (name === 'drop' && s.record !== null) go({ ...s, shot: `T${n + 1}` as NeedleState['shot'], band: n, bar: 0 })
      if (name === 'back') back()
      if (name === 'ask') {
        questionBandRef.current = 0; setQuestionBand(0); setTyping(false); setUnavailable(false)
        go({ ...s, shot: 'ASK', question: null, bar: 0 })
      }
      if (name === 'question') {
        const count = s.record === null ? 5 : 3
        questionBandRef.current = n; setQuestionBand(n)
        if (n === count) { setTyping(true); setUnavailable(false); return }
        setTyping(false); setUnavailable(false)
        go({ ...s, question: n + (s.record === null ? 1 : 6), bar: 0 })
      }
      if (name === 'bar') {
        const next = { ...s, bar: Math.max(0, Math.min(rows(s).length - 1, s.bar + n)) }
        publish(next); save(next); scene?.setBar?.(next.bar, rows(s).length || 1, { instant: rm })
      }
      if (name === 'weather') scene?.setWeather?.(rm ? weatherValue.state === 'CLEAR' ? 'rain' : 'clear' : weatherValue.held ? 'auto' : weatherValue.state.includes('RAIN') ? 'rain' : 'clear', { instant: rm })
      // shortcut: the scene has no sleeve-turn API; use the real project route until that device is implemented.
      if (name === 'notes' && s.record !== null) location.assign(`/projects/${PROJECTS[s.record].slug}`)
    }
    const onEvent = (event: SceneEvent) => {
      if (disposed) return
      if (event.type === 'ready') {
        setReady(true); setMode('live')
        queueMicrotask(() => { if (!disposed && !started && scene) { started = true; if (stateRef.current.shot === 'MAIN') scene.arrive?.() } })
      }
      if (event.type === 'busy' && !applying) setBusy(!rm && event.busy)
      if (event.type === 'weather') { weatherValue = { state: event.state.toUpperCase(), held: event.held }; setWeather(weatherValue) }
      if (event.type === 'hover') {
        setHover(event.target === 'crate' ? 'CRATE · OPEN' : event.target === 'single' || event.target === 'ask' ? '问 ASK · Q' : event.target === 'lamp' || event.target === 'tassel' ? 'NIGHT · DAY' : '')
        if (event.target === 'sleeve' && stateRef.current.shot === 'CRATE' && event.index !== undefined) command.current('raise', event.index)
        if (event.target === 'band' && event.index !== undefined) command.current('band', event.index)
      }
      if (event.type === 'pick') {
        if (event.target === 'crate') command.current('crate')
        if (event.target === 'sleeve' && event.index !== undefined) command.current('choose', event.index)
        if (event.target === 'band') command.current('drop', event.index ?? stateRef.current.band)
        if (event.target === 'single' || event.target === 'ask') command.current('ask')
        if (event.target === 'lamp' || event.target === 'tassel') setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light')
      }
    }
    const pop = () => { const next = readNeedle(location.search, entry()?.state, stateRef.current.raised); publish(next); apply(next); setTyping(false); setUnavailable(false) }
    const key = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('.notes[data-contact-open]')) return
      if (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable]')) {
        if (event.key === 'Escape') { event.preventDefault(); setTyping(false) }
        return
      }
      skip()
      const s = stateRef.current, k = event.key.toLowerCase()
      if (k === 'escape') { event.preventDefault(); back(); return }
      if ((k === 'enter' || k === ' ') && event.target instanceof Element && event.target.closest('a,button')) return
      if (!/^(enter| |arrowup|arrowdown|arrowleft|arrowright|[1-9qfwpc])$/.test(k)) return
      event.preventDefault()
      if (k === 'p') { location.assign('/projects'); return }
      if (k === 'c') { root.current?.querySelector<HTMLAnchorElement>('a[href="#contact"]')?.click(); return }
      if (k === 'q') { command.current('ask'); return }
      if (k === 'f') { command.current('notes'); return }
      if (k === 'w') { command.current('weather'); return }
      if (/^[7-9]$/.test(k)) { scene?.shake?.(Number(k) - 1); setHover('NOT YET PRESSED'); return }
      if (s.shot === 'MAIN') { if (/^[1-6]$/.test(k)) command.current('choose', Number(k) - 1); else if (k === 'enter' || k === ' ') command.current('crate') }
      else if (s.shot === 'CRATE') {
        if (/^[1-6]$/.test(k)) command.current('choose', Number(k) - 1)
        else if (k === 'enter' || k === ' ') command.current('choose', s.raised)
        else if (k === 'arrowup' || k === 'arrowdown') command.current('raise', s.raised + (k === 'arrowdown' ? 1 : -1))
      } else if (s.shot === 'DECK') {
        if (/^[1-5]$/.test(k)) command.current('band', Number(k) - 1)
        else if (k === 'arrowup' || k === 'arrowdown') command.current('band', s.band + (k === 'arrowdown' ? 1 : -1))
        else if (k === 'enter' || k === ' ') command.current('drop', s.band)
      } else if (isTrack(s)) {
        if (k === 'arrowleft' || k === 'arrowright') command.current('drop', (s.band + (k === 'arrowright' ? 1 : 4)) % 5)
        else if (k === 'arrowup' || k === 'arrowdown') command.current('bar', k === 'arrowdown' ? 1 : -1)
      } else if (s.shot === 'ASK') {
        if (s.question !== null && (k === 'arrowup' || k === 'arrowdown')) command.current('bar', k === 'arrowdown' ? 1 : -1)
        else if (k === 'arrowup' || k === 'arrowdown') {
          const count = s.record === null ? 6 : 4
          questionBandRef.current = (questionBandRef.current + (k === 'arrowdown' ? 1 : count - 1)) % count
          setQuestionBand(questionBandRef.current); scene?.setBand?.(questionBandRef.current % 5)
        } else if (k === 'enter' || k === ' ') command.current('question', questionBandRef.current)
      }
    }
    const wheel = (event: WheelEvent) => {
      if (document.querySelector('.notes[data-contact-open]') || event.target instanceof Element && event.target.closest('input,textarea')) return
      const s = stateRef.current
      if (s.shot === 'MAIN' || Math.abs(event.deltaY) < 2) return
      event.preventDefault()
      if (performance.now() - wheelAt < 180) return
      wheelAt = performance.now()
      key(new KeyboardEvent('keydown', { key: event.deltaY > 0 ? 'ArrowDown' : 'ArrowUp' }))
    }
    const theme = () => scene?.setTheme?.(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', { instant: rm })
    const observer = new MutationObserver(theme)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const preference = () => { rm = motion.matches; setReduced(rm); if (rm) { apply(stateRef.current, true); scene?.setWeather?.('clear', { instant: true }) } }
    const fit = () => scene?.resize(0)
    const lost = (event: Event) => { event.preventDefault(); setMode('failed'); scene?.dispose(); scene = null; sceneRef.current = null; delete window.__nd }
    const target = canvas.current
    let keepOutKey = '', layoutKey = ''
    const tick = () => {
      if (disposed) return
      if (scene && root.current) {
        const anchors = scene.anchors(), u = Math.min(innerHeight / 1080, innerWidth / 1500)
        const nextLayout = JSON.stringify([stateRef.current, innerWidth, innerHeight, anchors.solids, weatherValue])
        if (nextLayout !== layoutKey) {
          layoutKey = nextLayout
          const fixed = [...root.current.querySelectorAll<HTMLElement>('.needle-name,.needle-column,.needle-chrome')].map(n => n.getBoundingClientRect())
          const obstacles: AnchorBox[] = [...(anchors.solids ?? []), ...fixed]
          for (const node of root.current.querySelectorAll<HTMLElement>('.needle-now,.needle-weather,.needle-cue')) {
            node.style.translate = 'none'
            const box = node.getBoundingClientRect()
            const next = clearPosition(box, obstacles, { left: 16 * u, top: (innerWidth < 1280 ? 292 : 196) * u, right: innerWidth - 16 * u, bottom: innerHeight - 16 * u }, 16 * u)
            if (next) { node.style.translate = `${next.left - box.left}px ${next.top - box.top}px`; obstacles.push(next) }
          }
        }
        const rects = letteringLines(root.current).map(b => ({ left: b.left - 4 * u, top: b.top - 4 * u, right: b.right + 4 * u, bottom: b.bottom + 4 * u }))
        const signature = JSON.stringify(rects)
        if (signature !== keepOutKey) { keepOutKey = signature; scene.setKeepOut?.(rects) }
        const clock = scene.turn?.()
        if (clock) setTurn(old => old.count === clock.count && Math.abs(old.phase - clock.phase) < .05 ? old : clock)
        const tip = anchors.objects.stylus
        const row = root.current.querySelector('[data-band][aria-pressed="true"] .notes-band')?.getBoundingClientRect()
        const line = root.current.querySelector<SVGLineElement>('[data-stylus-leader]')
        if (line && tip && row) { line.setAttribute('x1', String(tip.x)); line.setAttribute('y1', String(tip.y)); line.setAttribute('x2', String(row.right)); line.setAttribute('y2', String((row.top + row.bottom) / 2)) }
      }
      frame = requestAnimationFrame(tick)
    }
    window.addEventListener('keydown', key)
    window.addEventListener('pointerdown', skip, true)
    window.addEventListener('popstate', pop)
    window.addEventListener('resize', fit)
    window.addEventListener('wheel', wheel, { passive: false })
    motion.addEventListener('change', preference)
    target?.addEventListener('webglcontextlost', lost)
    if (innerWidth < 768) setMode('phone')
    else {
      const probe = document.createElement('canvas').getContext('webgl2')
      if (!probe) setMode('failed')
      else {
        probe.getExtension('WEBGL_lose_context')?.loseContext()
        void Promise.all([import('../scene/feed-scene'), import('@/components/print/covers')]).then(async ([{ createFeedScene }, { prepareCovers }]) => {
          await Promise.all([document.fonts.ready, prepareCovers()])
          if (disposed || !target) return
          const printed = document.createElement('canvas')
          scene = createFeedScene(target, { printed, look: { name: 'ink', theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', hanFont: getComputedStyle(target).getPropertyValue('--font-nd-xiaowei').trim() }, reducedMotion: rm, onEvent })
          sceneRef.current = scene; window.__nd = { scene }
          apply(stateRef.current, true); fit(); tick()
        }).catch(() => { if (!disposed) setMode('failed') })
      }
    }
    return () => {
      disposed = true; cancelAnimationFrame(frame); observer.disconnect(); scene?.dispose(); sceneRef.current = null; delete window.__nd
      window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', skip, true); window.removeEventListener('popstate', pop); window.removeEventListener('resize', fit); window.removeEventListener('wheel', wheel)
      motion.removeEventListener('change', preference); target?.removeEventListener('webglcontextlost', lost)
    }
  }, [])

  useEffect(() => { if (typing) input.current?.focus() }, [typing])
  const project = state.record === null ? null : PROJECTS[state.record]
  const selected = PROJECTS[state.raised]
  const rows = state.shot === 'ASK' ? answerRows(state.question ?? 0, state.record) : state.record !== null && isTrack(state) ? trackRows(state.record, state.band) : []
  const row = rows[Math.min(state.bar, rows.length - 1)]
  const fallback = mode === 'phone' || mode === 'failed'
  const back = parentNeedle(state)
  const scope = project ? { text: project.title, fact: fact(state.record!, 'title') } : { text: PROFILE.name, fact: 'profile.name' }
  const questions = state.record === null ? QUESTIONS.slice(0, 5) : QUESTIONS.slice(5)
  const ask = <>
    <h1 className="needle-title" data-device="ask"><span className="notes-han" lang="zh-Hans">问</span> ASK</h1>
    <div className="notes-mono" data-device="ask-scope">ON <span data-fact={scope.fact}>{scope.text}</span></div>
    {state.question === null && <div className="needle-questions" data-device="question-bands">{[...questions, 'CUT A NEW QUESTION'].map((q, i) => <button key={q} aria-pressed={questionBand === i} onClick={() => send('question', i)} data-device="question-band"><BandRow number={i + 1} title={q} current={questionBand === i} /></button>)}</div>}
    {typing && <form data-device="blank-band" onSubmit={event => { event.preventDefault(); setTyping(false); setUnavailable(true); questionBandRef.current = 0; setQuestionBand(0); sceneRef.current?.setBand?.(0) }}><label className="notes-mono" htmlFor="needle-question" data-device="blank-band">CUT A NEW QUESTION</label><input id="needle-question" ref={input} value={typed} onChange={event => setTyped(event.target.value)} autoComplete="off" /><Control onClick={() => input.current?.form?.requestSubmit()}>DROP</Control></form>}
    {unavailable && <div data-device="unavailable"><div className="notes-mono">YOU ASKED</div><p>{typed}</p><p className="notes-mono">IMPROVISED ANSWERS ARE NOT CUT YET · THE PRESSED TRACKS STILL PLAY</p></div>}
    {state.question !== null && <><h2 data-device="question">{QUESTIONS[state.question - 1]}</h2><div className="notes-mono" data-device="pressed">PRESSED · WORD FOR WORD</div><div className="needle-answer notes-han" lang="zh-Hans" data-device="answer">答</div>{row && <Fact row={row} />}<div className="notes-mono" data-device="sources">DREW ON {row?.fact}</div></>}
  </>
  if (fallback && state.shot !== 'ASK') return <div className={spikeFonts}><SummarySheet rendererFailure={mode === 'failed'} /></div>
  return <div ref={root} className={`notes needle-stage ${spikeFonts}`} data-nd-stage data-shot={state.shot} data-busy={busy} data-weather={weather.state} data-ready={ready || fallback} data-reduced={reduced} data-fallback={fallback}>
    <div className="notes-page needle-page" onClickCapture={event => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a')
      if (link?.getAttribute('href')?.startsWith('/?ask')) { event.preventDefault(); send('ask') }
      if (link?.getAttribute('href') === '/?view=crate') { event.preventDefault(); send('crate') }
      if (link?.closest('.notes-way-back')) { event.preventDefault(); send('back') }
    }}>
      {!fallback && <canvas ref={canvas} className="needle-canvas" aria-label="Record player on a tea table" />}
      {fallback && <DeskPlate />}
      <div className="needle-chrome" data-chrome><TopLine current={state.shot === 'MAIN' ? 'DESK' : isTrack(state) ? 'TRACK' : state.shot === 'CRATE' ? 'CRATE' : state.shot === 'ASK' ? 'ASK' : 'DECK'} record={PROJECTS[state.record ?? state.raised]?.slug} noWebGL={fallback} onRecord={fallback ? undefined : slug => send('choose', PROJECTS.findIndex(p => p.slug === slug))} />{state.shot !== 'MAIN' && <WayBack href={needleHref(back)} label={back.shot === 'CRATE' ? 'BACK TO THE CRATE' : back.shot === 'DECK' ? 'BACK TO THE DECK' : 'BACK TO THE DESK'} />}</div>
      {state.shot === 'MAIN' && <><div className="needle-name" data-layout-group><HeaderB /></div>{cue && <div className="needle-cue" data-device="cue" data-layout-group onPointerDown={event => { event.preventDefault(); send('crate') }}><Control href="/?view=crate">PICK A RECORD</Control></div>}</>}
      {state.shot !== 'MAIN' && <main className="needle-column" data-layout-group data-record={project?.slug}>
        {state.shot === 'CRATE' && <><h1 className="needle-title" data-device="record-title">{selected ? <span data-fact={fact(state.raised, 'title')}>{selected.title}</span> : 'NOT YET PRESSED'}</h1>{selected && <button className="needle-proof" data-device="sleeve-unit" aria-label={`Choose ${selected.title}`} onClick={() => send('choose', state.raised)}><RecordCover slug={selected.slug} number={state.raised + 1} /></button>}</>}
        {state.shot === 'DECK' && project && <><div className="needle-title-row"><h1 className="needle-title" data-fact={fact(state.record!, 'title')}>{project.title}</h1><Seal /></div><div className="needle-credits"><Credit label="Category" fact={fact(state.record!, 'category')}>{project.category}</Credit><Credit label="Status" fact={fact(state.record!, 'status')}>{project.status}</Credit><Credit label="Date" fact={fact(state.record!, 'date')}>{project.date}</Credit></div><p className="needle-tagline" data-fact={fact(state.record!, 'tagline')}>{project.tagline}</p><Control href={`/projects/${project.slug}`} keyHint="F">LINER NOTES</Control><div className="needle-bands" data-device="band-list">{TRACK_NAMES.map((title, i) => <button key={title} data-band={i} data-device="band" aria-pressed={state.band === i} onPointerEnter={() => send('band', i)} onFocus={() => send('band', i)} onClick={() => send('drop', i)}><BandRow number={i + 1} title={title} current={state.band === i} /></button>)}</div></>}
        {isTrack(state) && project && <><div className="notes-mono" data-fact={fact(state.record!, 'title')}>{project.title}</div><h1 className="needle-title" data-device="track-title"><BandRow number={state.band + 1} title={TRACK_NAMES[state.band]} current /></h1>{row && <Fact row={row} />}</>}
        {state.shot === 'ASK' && ask}
        {rows.length > 1 && <div className="needle-bars" data-device="bar-controls"><Control onClick={() => send('bar', -1)}>PREVIOUS BAR</Control><span className="notes-mono" data-device="bar-counter">BAR {state.bar + 1}/{rows.length}</span><Control onClick={() => send('bar', 1)}>NEXT BAR</Control></div>}
      </main>}
      {state.shot === 'DECK' && <svg className="needle-leader" aria-hidden="true" data-device="stylus-leader"><line data-stylus-leader /></svg>}
      {project && <div className="needle-now notes-mono" data-device="now-playing" data-layout-group><RecordMark state="present" playing angle={turn.angle * 180 / Math.PI} />{reduced ? <><span data-fact={fact(state.record!, 'title')}>{project.title}</span> · <span data-fact="profile.name">{PROFILE.name}</span></> : <span data-fact={turn.count % 2 ? 'profile.name' : fact(state.record!, 'title')}>{turn.count % 2 ? PROFILE.name : project.title}</span>}</div>}
      {!fallback && <div className="needle-weather" data-device="weather" data-layout-group><Control onClick={() => send('weather')}><span className="notes-han" lang="zh-Hans">{weatherHan(weather.state)}</span> {weather.state} · {reduced ? 'W STEPS' : weather.held ? 'W RELEASES' : 'W HOLDS'}</Control></div>}
      {hover && <div className="needle-hover notes-mono" data-device="pointer-tag">{hover}</div>}
      {!ready && !fallback && <div className="needle-loading" data-device="lead-in"><svg viewBox="0 0 400 180" aria-hidden="true"><ellipse cx="200" cy="90" rx="190" ry="76" /><ellipse cx="200" cy="90" rx="52" ry="22" /></svg><span className="notes-mono">LEAD-IN</span></div>}
    </div>
    <ContactCard />
    <noscript><SummarySheet /></noscript>
  </div>
}
