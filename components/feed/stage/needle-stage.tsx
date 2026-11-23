'use client'

import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ProjectSheet } from '@/components/notes/project-sheet'
import { BandRow, ContactCard, Control, Credit, DeskPlate, HeaderB, LooseSide, NUMERALS, Player, RecordCover, RecordMark, Seal, Side, SummarySheet, TopLine, setTheme } from '@/components/notes'
import { UNAVAILABLE_ANSWER } from '@/components/notes/ask-data'
import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'
import type { AnchorBox, FeedScene, SceneEvent } from '../contract'
import { spikeFonts } from './fonts'
import { fitTitleRules } from '@/components/notes/title-rule'
import { clearPosition, letteringLines } from './header-layout'
import { TRACK_NAMES, weatherHan } from './labels'
import { MAIN, needleHref, parentNeedle, readNeedle, returnLabel, type NeedleState } from './needle-state'
import { answerRows, QUESTIONS, trackRows, type FactRow } from './needle-content'
import './needle-stage.css'

type Command = 'crate' | 'choose' | 'raise' | 'band' | 'drop' | 'back' | 'ask' | 'question' | 'bar' | 'weather' | 'notes'
type HistoryEntry = { state: NeedleState; from?: string; askFrom?: string }
type SceneHandle = FeedScene & { info(): Record<string, unknown>; turn?: () => { count: number; phase: number; angle: number } }
declare global { interface Window { __nd?: { scene: SceneHandle; handoff?: { target: AnchorBox; actual: AnchorBox | null; error: number | null } } } }
const fact = (record: number, field: string) => `projects.${PROJECTS[record].slug}.${field}`
const isTrack = (s: NeedleState) => /^T[1-5]$/.test(s.shot)
/** Amendment 04 §5, the notes landing: from the handoff box the sleeve's outline grows past the frame's edges in six steps. */
const LANDING = { steps: 6, ms: 80 }
type Landing = { k: number; box: AnchorBox; record: AnchorBox | null }
const landingRect = ({ k, box }: Landing) => {
  const e = k / LANDING.steps, past = 2
  return { left: Math.round(box.left * (1 - e) - past * e), top: Math.round(box.top * (1 - e) - past * e), right: Math.round(box.right + (innerWidth + past - box.right) * e), bottom: Math.round(box.bottom + (innerHeight + past - box.bottom) * e) }
}

function Fact({ row }: { row: FactRow }) {
  return row.href ? <Control href={row.href}><span data-fact={row.fact}>{row.text}</span></Control> : <p data-fact={row.fact}>{row.text}</p>
}

export function NeedleStage() {
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])
  const [state, setState] = useState<NeedleState>(MAIN)
  const [back, setBack] = useState<NeedleState>(MAIN)
  const stateRef = useRef(state)
  const [mode, setMode] = useState<'loading' | 'live' | 'phone' | 'failed'>('loading')
  const [ready, setReady] = useState(false), [busy, setBusy] = useState(false), [cue, setCue] = useState(true)
  const [notes, setNotes] = useState<number | null>(null)
  const [notesPhase, setNotesPhase] = useState<'preparing' | 'landing' | 'open'>('preparing')
  const [landing, setLanding] = useState<Landing | null>(null)
  const [leadReady, setLeadReady] = useState(false)
  const [weather, setWeather] = useState({ state: 'CLEAR', held: false })
  const [reduced, setReduced] = useState(false)
  const [questionBand, setQuestionBand] = useState(0)
  const questionBandRef = useRef(0)
  const [hover, setHover] = useState(''), [turn, setTurn] = useState({ count: 0, phase: 0, angle: 0 })
  const canvas = useRef<HTMLCanvasElement>(null), root = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<SceneHandle | null>(null)
  const command = useRef<(name: Command, n?: number) => void>(() => {})
  const send = (name: Command, n?: number) => command.current(name, n)

  useEffect(() => {
    if (!hydrated) return
    let disposed = false, applying = false, frame = 0, wheelAt = 0, started = false
    let scene: SceneHandle | null = null
    let notesIndex: number | null = null, handoffFrame = 0, readyTimer: ReturnType<typeof setTimeout> | undefined
    let landK = 0, landFrame = 0, shutting = false
    /** The one stepper of the landing: the rect walks from where it stands to the frame (6) or back to the handoff box (0), a step every LANDING.ms. */
    const land = (to: number, done: () => void) => {
      cancelAnimationFrame(landFrame)
      const rect = (selector: string) => root.current?.querySelector(`.needle-liner ${selector}`)?.getBoundingClientRect()
      const box = rect('.notes-cover canvas'), side = rect('.liner-index [data-form="side"]')
      const end = () => { landK = to; flushSync(() => { setLanding(null); done() }) }
      if (rm || !box || landK === to) { end(); return }
      const from = landK, at = performance.now(), record = side ? { left: side.left, top: side.top, right: side.right, bottom: side.bottom } : null
      const step = () => {
        if (disposed) return
        const k = from + Math.sign(to - from) * Math.min(Math.abs(to - from), Math.floor((performance.now() - at) / LANDING.ms) + 1)
        if (k === to) { end(); return }
        if (k !== landK) { landK = k; flushSync(() => { setNotesPhase('landing'); setLanding({ k, box, record }) }) }
        landFrame = requestAnimationFrame(step)
      }
      step()
    }
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let rm = motion.matches
    setReduced(rm)
    let weatherValue = { state: 'CLEAR', held: false }
    let last = 0, marked: number | null = null
    try { const stored = sessionStorage.getItem('nd-last-record'); if (stored !== null && PROJECTS[Number(stored)]) marked = last = Number(stored) } catch { /* Storage is optional. */ }
    const entry = () => history.state?.nd as HistoryEntry | undefined
    const initial = readNeedle(location.search, entry()?.state, last)
    const save = (s: NeedleState, extra: Partial<HistoryEntry> = {}, push = false) => history[push ? 'pushState' : 'replaceState']({ ...history.state, nd: { ...entry(), ...extra, state: s } }, '', needleHref(s) + location.hash)
    const publish = (s: NeedleState) => { stateRef.current = s; setState(s); setBack(parentNeedle(s, entry()?.askFrom)) }
    publish(initial); save(initial)
    const apply = (s: NeedleState, instant = rm) => {
      if (!scene) return
      applying = true
      scene.setState({ view: s.shot === 'CRATE' ? 'crate' : 'desk', record: s.record }, { instant })
      scene.setFan(s.shot === 'CRATE')
      scene.setHighlight(s.shot === 'CRATE' ? s.raised : null)
      scene.setShot?.(s.shot, { instant })
      scene.setAsk?.(s.shot === 'ASK', { over: s.record, instant })
      if (s.shot === 'ASK') {
        questionBandRef.current = s.question === null ? questionBandRef.current : s.question - (s.record === null ? 1 : 6)
        setQuestionBand(questionBandRef.current)
        scene.setQuestion?.(questionBandRef.current)
      } else scene.setBand?.(s.shot === 'DECK' || isTrack(s) ? s.band : null)
      scene.setBar?.(s.bar, rows(s).length || 1, { instant })
      scene.setMark?.(marked)
      applying = false
      setBusy(!rm && !!scene.busy?.())
    }
    const rows = (s: NeedleState) => s.shot === 'ASK' ? answerRows(s.question ?? 0, s.record) : s.record !== null && isTrack(s) ? trackRows(s.record, s.band) : []
    const skip = () => {
      setCue(false)
      if (scene && !started) { started = true; clearTimeout(readyTimer); setReady(true) }
      if (scene?.busy?.()) { scene.setShot?.(stateRef.current.shot, { instant: true }); setBusy(false) }
    }
    const go = (next: NeedleState, push = true) => {
      const before = stateRef.current
      if (document.activeElement instanceof HTMLElement && root.current?.contains(document.activeElement)) document.activeElement.blur()
      save(before)
      if (next.record !== null) {
        marked = next.record
        try { sessionStorage.setItem('nd-last-record', String(next.record)) } catch { /* Storage is optional. */ }
      }
      save(next, { from: needleHref(before), ...(next.shot === 'ASK' && before.shot !== 'ASK' ? { askFrom: needleHref(before) } : {}) }, push)
      publish(next); apply(next)
    }
    const openNotes = (index: number, push = true) => {
      if (!scene || notesIndex !== null || shutting) return
      notesIndex = index
      flushSync(() => { setNotes(index); setNotesPhase('preparing') })
      const cover = root.current?.querySelector('.needle-liner .notes-cover canvas')?.getBoundingClientRect()
      const origin = canvas.current?.getBoundingClientRect()
      if (!cover || !origin) { notesIndex = null; setNotes(null); return }
      const target = { left: cover.left - origin.left, top: cover.top - origin.top, right: cover.right - origin.left, bottom: cover.bottom - origin.top }
      scene.turnSleeve?.(index, { cover: target, instant: rm })
      const finish = () => {
        if (disposed || notesIndex === null) return
        if (scene?.busy?.()) { handoffFrame = requestAnimationFrame(finish); return }
        const actual = scene?.anchors().cover ?? null
        if (window.__nd) window.__nd.handoff = { target, actual, error: actual ? Math.max(...(['left', 'top', 'right', 'bottom'] as const).map(k => Math.abs(actual[k] - target[k]))) : null }
        if (push) history.pushState({ ...history.state, nd: { state: stateRef.current, from: needleHref(stateRef.current) } }, '',           '/projects/' + PROJECTS[index].slug)
        land(LANDING.steps, () => { setNotesPhase('open'); setBusy(false); scrollTo(0, 0) })
      }
      handoffFrame = requestAnimationFrame(finish)
    }
    const back = () => {
      if (notesIndex !== null) { history.back(); return }
      const s = stateRef.current
      if (s.shot === 'MAIN') return
      const target = parentNeedle(s, entry()?.askFrom)
      if (entry()?.from === needleHref(target)) history.back()
      else go(target)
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
        // Publish the title and cue before the scene paints the highlighted sleeve.
        const next = { ...s, raised: (n + 9) % 9 }; flushSync(() => publish(next)); save(next); scene?.setHighlight(next.raised)
      }
      if (name === 'band' && s.shot === 'DECK') {
        const next = { ...s, band: (n + 5) % 5 }; publish(next); save(next); scene?.setBand?.(next.band)
      }
      if (name === 'band' && s.shot === 'ASK') { questionBandRef.current = n; setQuestionBand(n); scene?.setQuestion?.(n) }
      if (name === 'drop' && s.record !== null) go({ ...s, shot: `T${n + 1}` as NeedleState['shot'], band: n, bar: 0 })
      if (name === 'back') back()
      if (name === 'ask') {
        questionBandRef.current = 0; setQuestionBand(0)
        go({ ...s, shot: 'ASK', question: null, bar: 0 })
      }
      if (name === 'question') {
        if (n >= (s.record === null ? 5 : 3)) return
        questionBandRef.current = n; setQuestionBand(n)
        scene?.setQuestion?.(n)
        go({ ...s, question: n + (s.record === null ? 1 : 6), bar: 0 })
        scene?.setAnswering?.(true)
      }
      if (name === 'bar') {
        const next = { ...s, bar: Math.max(0, Math.min(rows(s).length - 1, s.bar + n)) }
        publish(next); save(next); scene?.setBar?.(next.bar, rows(s).length || 1, { instant: rm })
      }
      if (name === 'weather') scene?.setWeather?.(rm ? weatherValue.state === 'CLEAR' ? 'rain' : 'clear' : weatherValue.held ? 'auto' : weatherValue.state.includes('RAIN') ? 'rain' : 'clear', { instant: rm })
      if (name === 'notes' && s.record !== null) { save(s); openNotes(s.record) }
    }
    const onEvent = (event: SceneEvent) => {
      if (disposed) return
      if (event.type === 'ready') {
        setLeadReady(true); setMode('live')
        readyTimer = setTimeout(() => { if (!disposed && !started && scene) { started = true; setReady(true); if (stateRef.current.shot === 'MAIN') scene.arrive?.() } }, rm ? 0 : 180)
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
        if (event.target === 'band') command.current(stateRef.current.shot === 'ASK' ? 'question' : 'drop', event.index ?? stateRef.current.band)
        if (event.target === 'single' || event.target === 'ask') command.current('ask')
        if (event.target === 'lamp' || event.target === 'tassel') setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light')
      }
    }
    const pop = () => {
      const index = PROJECTS.findIndex(p => location.pathname === '/projects/' + p.slug)
      if (index >= 0) { openNotes(index, false); return }
      const returning = notesIndex !== null
      notesIndex = null; cancelAnimationFrame(handoffFrame); scrollTo(0, 0)
      const next = readNeedle(location.search, entry()?.state, stateRef.current.raised)
      publish(next); apply(next)
      // Back reverses the landing: the rect closes on the handoff box, then the sleeve turns back to the crate as before.
      shutting = returning
      land(0, () => { shutting = false; setNotes(null); if (returning) scene?.turnSleeve?.(null, { instant: rm }) })
    }
    const key = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('.notes[data-contact-open]')) return
      if (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable]')) return
      skip()
      const s = stateRef.current, k = event.key.toLowerCase()
      if (k === 'escape') { event.preventDefault(); event.stopImmediatePropagation(); back(); return }
      if (notesIndex !== null) return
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
          const count = s.record === null ? 5 : 3
          questionBandRef.current = (questionBandRef.current + (k === 'arrowdown' ? 1 : count - 1)) % count
          setQuestionBand(questionBandRef.current); scene?.setQuestion?.(questionBandRef.current)
        } else if (k === 'enter' || k === ' ') command.current('question', questionBandRef.current)
      }
    }
    const wheel = (event: WheelEvent) => {
      if (notesIndex !== null || document.querySelector('.notes[data-contact-open]') || event.target instanceof Element && event.target.closest('input,textarea')) return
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
    const preference = () => { rm = motion.matches; setReduced(rm); scene?.setReducedMotion?.(rm); if (rm) { apply(stateRef.current, true); scene?.setWeather?.('clear', { instant: true }) } }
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
          const stage = root.current.querySelector('.needle-page')!
          const fixed = [...stage.querySelectorAll<HTMLElement>('.needle-name,.needle-column')].map(n => n.getBoundingClientRect())
          const obstacles: AnchorBox[] = [...(anchors.solids ?? []), ...fixed]
          const chrome = [...stage.querySelectorAll<HTMLElement>('.notes-sides,.notes-theme,.notes-way-back,.notes-record-index,.needle-weather')]
          for (const node of chrome) node.style.translate = 'none'
          obstacles.push(...chrome.map(node => node.getBoundingClientRect()))
          const movers = ['.needle-now'].flatMap(selector => { const node = stage.querySelector<HTMLElement>(selector); return node ? [node] : [] })
          for (const node of movers) node.style.translate = 'none'
          for (const node of movers) {
            const box = node.getBoundingClientRect()
            const next = clearPosition(box, obstacles, { left: Math.max(12, 16 * u), top: Math.max(12, 16 * u), right: innerWidth - Math.max(12, 16 * u), bottom: innerHeight - 16 * u }, 16 * u)
            node.dataset.clear = String(!!next)
            if (next) node.style.translate = `${next.left - box.left}px ${next.top - box.top}px`
            obstacles.push(next ?? box)
          }
        }
        const rects = letteringLines(root.current).map(b => ({ left: b.left - 4 * u, top: b.top - 4 * u, right: b.right + 4 * u, bottom: b.bottom + 4 * u }))
        const band = root.current.querySelector('.needle-page .notes-topline')
        const topInset = band ? band.getBoundingClientRect().bottom : 0
        const signature = JSON.stringify([rects, topInset])
        if (signature !== keepOutKey) { keepOutKey = signature; scene.setKeepOut?.(rects, { topInset }) }
        const clock = scene.turn?.()
        if (clock) setTurn(old => old.count === clock.count && Math.abs(old.phase - clock.phase) < .05 ? old : clock)
        const tip = anchors.objects.stylus
        const row = root.current.querySelector('.needle-column [aria-pressed="true"] [data-part="numeral"]')?.getBoundingClientRect()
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
      disposed = true; clearTimeout(readyTimer); cancelAnimationFrame(handoffFrame); cancelAnimationFrame(landFrame); cancelAnimationFrame(frame); observer.disconnect(); scene?.dispose(); sceneRef.current = null; delete window.__nd
      window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', skip, true); window.removeEventListener('popstate', pop); window.removeEventListener('resize', fit); window.removeEventListener('wheel', wheel)
      motion.removeEventListener('change', preference); target?.removeEventListener('webglcontextlost', lost)
    }
  }, [hydrated])

  // The name's rule and every stage title's are as long as their line's ink, seal included (amendment 04 §1).
  useEffect(() => {
    const fit = () => { if (root.current) fitTitleRules(root.current) }
    fit(); void document.fonts.ready.then(fit); addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [state.shot, state.record, state.raised, state.band, state.question, mode])
  const project = state.record === null ? null : PROJECTS[state.record]
  const selected = PROJECTS[state.raised]
  const rows = state.shot === 'ASK' ? answerRows(state.question ?? 0, state.record) : state.record !== null && isTrack(state) ? trackRows(state.record, state.band) : []
  const row = rows[Math.min(state.bar, rows.length - 1)]
  const fallback = mode === 'phone' || mode === 'failed'
  const showingNotes = notes !== null && notesPhase === 'open'
  const cut = landing && landingRect(landing)
  const scope = project ? { text: project.title, fact: fact(state.record!, 'title') } : { text: PROFILE.name, fact: 'profile.name' }
  const questions = state.record === null ? QUESTIONS.slice(0, 5) : QUESTIONS.slice(5)
  const ask = <>
    <h1 className="needle-title" data-device="ask"><span className="notes-han" lang="zh-Hans">问</span> ASK</h1><i className="player-title-rule" aria-hidden="true" />
    <div className="notes-mono" data-device="ask-scope">ON <span data-fact={scope.fact}>{scope.text}</span></div>
    {state.question === null && <div className="needle-questions" data-device="question-bands">{questions.map((q, i) => <button key={q} aria-pressed={questionBand === i} onPointerEnter={() => send('band', i)} onFocus={() => send('band', i)} onClick={() => send('question', i)} data-device="question-band"><BandRow number={i + 1} title={q} current={questionBand === i} numeral="end" /></button>)}</div>}
    {state.question === null && <div className="needle-ask-new" data-device="blank-band"><LooseSide size={64} caption={<>CUT A NEW QUESTION<span className="player-caption-note player-mono" data-device="unavailable">{UNAVAILABLE_ANSWER}</span></>} state="unavailable" /></div>}
    {state.question !== null && <><h2 data-device="question">{QUESTIONS[state.question - 1]}</h2><div className="notes-mono" data-device="pressed">PRESSED · WORD FOR WORD</div><div className="needle-answer notes-han" lang="zh-Hans" data-device="answer">答</div>{row && <Fact row={row} />}<div className="notes-mono" data-device="sources">DREW ON {row?.fact}</div></>}
  </>
  if (!hydrated || fallback && state.shot !== 'ASK') return <div className={spikeFonts}><SummarySheet rendererFailure={mode === 'failed'} /></div>
  return <div ref={root} className={`notes needle-stage ${spikeFonts}`} data-nd-stage data-shot={notes !== null && notesPhase === 'open' ? 'NOTES' : state.shot} data-notes={notes !== null ? notesPhase : undefined} data-busy={busy || notes !== null && notesPhase !== 'open'} data-weather={weather.state} data-ready={ready || fallback} data-reduced={reduced} data-fallback={fallback}>
    <div className="notes-page needle-page" onClickCapture={event => {
      const placeholder = (event.target as Element).closest<HTMLButtonElement>('.notes-record-index button')
      if (placeholder) send('choose', 6 + [...placeholder.parentElement!.querySelectorAll('button')].indexOf(placeholder))
      const link = (event.target as Element).closest<HTMLAnchorElement>('a')
      if (link?.closest('[data-contact-close]')) return
      if (link?.closest('.notes-way-back')) { event.preventDefault(); send('back'); return }
      if (link?.getAttribute('href')?.startsWith('/?ask')) { event.preventDefault(); send('ask') }
      if (link?.getAttribute('href') === '/?view=crate') { event.preventDefault(); send('crate') }
      if (project && link?.getAttribute('href') === `/projects/${project.slug}`) { event.preventDefault(); send('notes') }
    }}>
      {!fallback && <canvas ref={canvas} className="needle-canvas" aria-label="Record player on a tea table" />}
      {fallback && <DeskPlate />}
      <div className="needle-chrome" data-chrome><TopLine current={state.shot === 'MAIN' ? 'DESK' : isTrack(state) ? 'TRACK' : state.shot === 'CRATE' ? 'CRATE' : state.shot === 'ASK' ? 'ASK' : 'DECK'} record={PROJECTS[state.record ?? state.raised]?.slug} noWebGL={fallback} onRecord={fallback ? undefined : slug => send('choose', PROJECTS.findIndex(p => p.slug === slug))} backHref={needleHref(back)} backLabel={returnLabel(back)} />{!fallback && <div className="needle-weather" data-device="weather" title={`${weather.state} · ${reduced ? 'W STEPS' : weather.held ? 'W RELEASES' : 'W HOLDS'}`}><LooseSide size={64} han={weatherHan(weather.state)} hanSize={33} caption="W" current={weather.held} onClick={() => send('weather')} /></div>}</div>
      {state.shot === 'MAIN' && <div className="needle-name" data-layout-group><HeaderB />{cue && <div className="needle-cue" data-device="cue" onPointerDown={event => { event.preventDefault(); send('crate') }}><LooseSide size={52} caption="PICK A RECORD" href="/?view=crate" /></div>}</div>}
      {state.shot !== 'MAIN' && !showingNotes && <main className="needle-column" data-layout-group data-record={project?.slug}>
        {state.shot === 'CRATE' && <><h1 className="needle-title" data-device="record-title">{selected ? <span data-fact={fact(state.raised, 'title')}>{selected.title}</span> : 'NOT YET PRESSED'}</h1><i className="player-title-rule" aria-hidden="true" />{selected && <><button className="needle-proof" data-device="sleeve-unit" aria-label={`Choose ${selected.title}`} onClick={() => send('choose', state.raised)}><RecordCover slug={selected.slug} number={state.raised + 1} /></button><button className="needle-crate-cue" data-device="crate-cue" onClick={() => send('choose', state.raised)}><Player size={64} margin={12} han={NUMERALS[state.raised]} current><span className="player-mono" data-control-text="legend">ENTER  PLAY THIS RECORD</span><span className="player-mono" data-control-text="legend">ARROWS  NEXT SLEEVE</span></Player></button></>}</>}
        {state.shot === 'DECK' && project && <><div className="needle-title-row"><h1 className="needle-title" data-fact={fact(state.record!, 'title')}>{project.title}</h1><Seal /></div><i className="player-title-rule" aria-hidden="true" /><div className="needle-credits"><Credit label="Category" fact={fact(state.record!, 'category')}>{project.category}</Credit><Credit label="Status" fact={fact(state.record!, 'status')}>{project.status}</Credit><Credit label="Date" fact={fact(state.record!, 'date')}>{project.date}</Credit></div><p className="needle-tagline" data-fact={fact(state.record!, 'tagline')}>{project.tagline}</p><div className="needle-notes-side"><LooseSide size={64} word="F" caption="LINER NOTES" href={`/projects/${project.slug}`} /></div><div className="needle-bands" data-device="band-list">{TRACK_NAMES.map((title, i) => <button key={title} data-band={i} data-device="band" aria-pressed={state.band === i} onPointerEnter={() => send('band', i)} onFocus={() => send('band', i)} onClick={() => send('drop', i)}><BandRow number={i + 1} title={title} current={state.band === i} numeral="end" /></button>)}</div></>}
        {isTrack(state) && project && <><div className="notes-mono" data-fact={fact(state.record!, 'title')}>{project.title}</div><h1 className="needle-title" data-device="track-title"><BandRow number={state.band + 1} title={TRACK_NAMES[state.band]} current /></h1><i className="player-title-rule" aria-hidden="true" />{row && <Fact row={row} />}</>}
        {state.shot === 'ASK' && ask}
        {rows.length > 1 && <div className="needle-bars" data-device="bar-controls"><LooseSide size={64} word="↑" caption="PREVIOUS BAR" onClick={() => send('bar', -1)} /><span className="notes-mono" data-device="bar-counter">BAR {state.bar + 1}/{rows.length}</span><LooseSide size={64} word="↓" caption="NEXT BAR" onClick={() => send('bar', 1)} /></div>}
      </main>}
      {(state.shot === 'DECK' || state.shot === 'ASK' && state.question === null) && <svg className="needle-leader" aria-hidden="true" data-device="stylus-leader"><line data-stylus-leader /></svg>}
      {project && <div className="needle-now notes-mono" data-device="now-playing" data-layout-group><RecordMark state="present" playing angle={turn.angle * 180 / Math.PI} />{reduced ? <><span data-fact={fact(state.record!, 'title')}>{project.title}</span> · <span data-fact="profile.name">{PROFILE.name}</span></> : <span data-fact={turn.count % 2 ? 'profile.name' : fact(state.record!, 'title')}>{turn.count % 2 ? PROFILE.name : project.title}</span>}</div>}
      {hover && <div className="needle-hover notes-mono" data-device="pointer-tag">{hover}</div>}
      {!ready && !fallback && <div className="needle-loading" data-device="lead-in"><svg viewBox="0 0 400 180" aria-hidden="true"><ellipse cx="200" cy="90" rx="190" ry="76" /><ellipse cx="200" cy="90" rx="52" ry="22" /></svg><span className="notes-mono">{leadReady ? 'READY' : 'LEAD-IN'}</span></div>}
    </div>
    {mode !== 'loading' && notes === null && <ContactCard />}
    {notes !== null && landing && cut && <i className="needle-landing-outline" aria-hidden="true" data-step={landing.k} style={{ left: cut.left, top: cut.top, width: cut.right - cut.left, height: cut.bottom - cut.top }} />}
    {notes !== null && <div className="needle-liner" data-phase={notesPhase} style={cut ? { clipPath: `inset(${cut.top}px ${innerWidth - cut.right}px ${innerHeight - cut.bottom}px ${cut.left}px)` } : undefined} onClickCapture={event => {
      if ((event.target as Element).closest('[data-contact-close]')) return
      if ((event.target as Element).closest('.notes-way-back a')) { event.preventDefault(); event.stopPropagation(); send('back') }
    }}><ProjectSheet project={PROJECTS[notes]} askSheet={false} backHref={needleHref(state)} backLabel={returnLabel(state)} />
      {/* The record slides out of the sleeve to its seat as the track index's Side, on the same steps. */}
      {landing?.record && <svg className="needle-landing-record" aria-hidden="true" viewBox="-6 -6 212 212" style={{ left: landing.record.left, top: landing.record.top, width: landing.record.right - landing.record.left, height: landing.record.bottom - landing.record.top, translate: `0 ${Math.round(Math.min(0, (landing.box.top + landing.box.bottom - landing.record.top - landing.record.bottom) / 2) * (1 - landing.k / LANDING.steps))}px` }}><Side size={200} han={NUMERALS[notes]} hanSize={34} bands={5} band={0} onPlinth present /></svg>}
    </div>}
  </div>
}
