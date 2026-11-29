'use client'

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ProjectSheet } from '@/components/notes/project-sheet'
import { BandRow, ContactCard, Control, Credit, DeskPlate, LooseSide, RecordCover, Seal, Side, SummarySheet, TopLine } from '@/components/notes'
import { attachThemeHandler, toggleTheme } from '@/components/notes/theme-state'
import { AboutSheet, AboutText } from '@/components/notes/about-sheet'
import { TeaReading, type TeaReadingLayer } from '@/components/notes/tea-tile'
import { LandscapeSignature } from '@/components/notes/landscape-signature'
import { ShoreLabel } from '@/components/notes/shore-label'
import { createShoreInk } from './shore-ink'
import { createIdentification, MAIN_LABELS } from './main-identification'
import { AskRows } from '@/components/notes/ask-sheet'
import { askTextBox } from './ask-layout'
import { PROJECTS, type Project } from '@/lib/projects/catalog'
import type { AnchorBox, FeedScene, SceneEvent, SceneTarget } from '../contract'
import { spikeFonts } from './fonts'
import { fitTitleRules } from '@/components/notes/title-rule'
import { letteringLines } from './header-layout'
import { TRACK_NAMES } from './labels'
import { recordDigit, MAIN, needleHref, parentNeedle, readNeedle, returnLabel, type NeedleState } from './needle-state'
import { trackRows, type FactRow } from './needle-content'
import { createSleevePaper, SleeveInsert } from './sleeve-insert'
import { hasRecordFlight, takeRecordFlight, failRecordFlight } from '@/components/notes/record-flight'
import { ListReturn, dealToProjects } from './list-return'
import './needle-stage.css'

type Command = 'crate' | 'choose' | 'raise' | 'band' | 'drop' | 'back' | 'ask' | 'question' | 'bar' | 'weather' | 'notes' | 'about'
type HistoryEntry = { state: NeedleState; from?: string; askFrom?: string; teaLayer?: TeaReadingLayer }
type SceneHandle = FeedScene & { setAskHover?: (row: number | null) => void; info(): Record<string, unknown>; turn?: () => { count: number; phase: number; angle: number } }
declare global { interface Window { __nd?: { scene: SceneHandle; handoff?: { target: AnchorBox; actual: AnchorBox | null; error: number | null } } } }
import { numeralAt } from '@/lib/projects/record-number'
import { siteHref } from '@/components/notes/project-route'
const isTrack = (s: NeedleState) => /^T[1-5]$/.test(s.shot)
import { LANDING, landingParts, sleeveHandoff, type Landing } from './notes-landing'

function Fact({ row }: { row: FactRow }) {
  return row.href ? <Control href={row.href}><span data-fact={row.fact}>{row.text}</span></Control> : <p data-fact={row.fact}>{row.text}</p>
}

export function NeedleStage({ catalogue = PROJECTS, mapHref = siteHref }: { catalogue?: readonly Project[]; mapHref?: (href: string) => string } = {}) {
  const fact = (record: number, field: string) => `projects.${catalogue[record]!.slug}.${field}`
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])
  const [state, setState] = useState<NeedleState>(MAIN)
  const [back, setBack] = useState<NeedleState>(MAIN)
  const stateRef = useRef(state)
  const [mode, setMode] = useState<'loading' | 'live' | 'phone' | 'failed'>('loading')
  const [ready, setReady] = useState(false), [busy, setBusy] = useState(false)
  const [insertHome, setInsertHome] = useState(false), [insertInstant, setInsertInstant] = useState(false)
  const [teaHome, setTeaHome] = useState(false), [teaInstant, setTeaInstant] = useState(false)
  const [tileEnabled, setTileEnabled] = useState(false)
  const [tileLayer, setTileLayer] = useState<TeaReadingLayer>(0)
  const [notes, setNotes] = useState<number | null>(null)
  const [notesPhase, setNotesPhase] = useState<'preparing' | 'landing' | 'open'>('preparing')
  const [landing, setLanding] = useState<Landing | null>(null)
  const [leadReady, setLeadReady] = useState(false)
  const [askPhase, setAskPhase] = useState<'rise' | 'writing' | 'ready'>('ready')
  const [answerWriting, setAnswerWriting] = useState(false)
  const [weather, setWeather] = useState({ state: 'CLEAR', held: false })
  const [reduced, setReduced] = useState(false)
  const questionBandRef = useRef(0), askHoverRef = useRef<number | null>(null)
  const askAttention = useRef<(index: number | null) => void>(() => {})
  const [hover, setHover] = useState(''), [contact, setContact] = useState(false)
  const identify = useRef<(source: 'pointer' | 'focus' | 'scene', target: SceneTarget) => void>(() => {})
  const syncShore = useRef<() => void>(() => {})
  useLayoutEffect(() => { syncShore.current() }, [hover, contact, state.shot])
  const objectEvents = (target: SceneTarget) => ({
    onPointerEnter: () => identify.current('pointer', target),
    onPointerMove: () => identify.current('pointer', target),
    onPointerLeave: () => identify.current('pointer', null),
    onFocus: () => identify.current('focus', target),
    onBlur: () => identify.current('focus', null),
  })
  const canvas = useRef<HTMLCanvasElement>(null), root = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<SceneHandle | null>(null), leaderMask = useId()
  const command = useRef<(name: Command, n?: number) => void>(() => {})
  const send = (name: Command, n?: number) => command.current(name, n)
  const teaLayer = useCallback((layer: TeaReadingLayer) => {
    if (stateRef.current.shot !== 'TEA') return
    setTileLayer(layer)
    history.replaceState({ ...history.state, nd: { ...history.state?.nd, teaLayer: layer } }, '')
    sceneRef.current?.setTeaLayer?.(layer, { instant: reduced })
  }, [reduced])

  useEffect(() => {
    if (!hydrated) return
    let disposed = false, applying = false, frame = 0, wheelAt = 0, started = false, layoutUntil = 0
    function wakeLayout() {
      if (disposed || document.hidden) return
      const passage = !rm && (weatherValue.state === 'RAIN COMING' || weatherValue.state === 'CLEARING')
      // Cover the six-second passage plus a final sample, also after visibility/busy resumes; short wakes never shorten it.
      layoutUntil = Math.max(layoutUntil, performance.now() + (passage ? 7000 : 1000))
      if (!frame) frame = requestAnimationFrame(tick)
    }
    const sleevePaper = createSleevePaper()
    let scene: SceneHandle | null = null, insertWasHome = false, insertCut = false, insertWritingUntil = 0, leaderKey = ''
    let shore: ReturnType<typeof createShoreInk> | undefined, pointerTarget: SceneTarget = null, identified: SceneTarget = null
    const identification = createIdentification()
    identify.current = (source, target) => {
      if (source !== 'focus') pointerTarget = target
      const next = identification.set(source, target)
      if (root.current?.hasAttribute('data-contact-open') || applying) return
      if (stateRef.current.shot !== 'MAIN') {
        identified = target
        if (source !== 'scene') scene?.setHover(target)
        setHover(target ? MAIN_LABELS[target] ?? '' : ''); return
      }
      if (next === identified) {
        if (source === 'scene' && next !== target) scene?.setHover(next)
        return
      }
      identified = next
      if (source !== 'scene' || next !== target) scene?.setHover(next)
      setHover(next ? MAIN_LABELS[next] ?? '' : '')
      wakeLayout()
    }
    const metricsChanged = () => wakeLayout()
    let teaWasHome = false, teaCut = false, teaWritingUntil = 0
    let notesIndex: number | null = null, handoffFrame = 0, readyTimer: ReturnType<typeof setTimeout> | undefined
    let landK = 0, landFrame = 0, shutting = false, askInstant = false
    let askTimer: ReturnType<typeof setTimeout> | undefined, answerTimer: ReturnType<typeof setTimeout> | undefined
    /** One 24/s stepper draws the sleeve operation forward or in reverse. */
    const land = (to: number, done: () => void) => {
      cancelAnimationFrame(landFrame)
      const rect = (selector: string) => root.current?.querySelector(`.needle-liner ${selector}`)?.getBoundingClientRect()
      const box = rect('.notes-cover [data-device="sleeve-art"]'), side = rect('.liner-index [data-form="side"]')
      const end = () => { landK = to; flushSync(() => { setLanding(null); done() }) }
      if (rm || !box || landK === to) { end(); return }
      const from = landK, at = performance.now(), record = side ? { left: side.left, top: side.top, right: side.right, bottom: side.bottom } : null
      const step = () => {
        if (disposed) return
        const k = from + Math.sign(to - from) * Math.min(Math.abs(to - from), Math.floor((performance.now() - at) / LANDING.ms) + 1)
        if (performance.now() - at >= (Math.abs(to - from) + 1) * LANDING.ms) { end(); return }
        if (k !== landK) { landK = k; flushSync(() => { setNotesPhase('landing'); setLanding({ k, box, handoff: sleeveHandoff(box), record }) }) }
        landFrame = requestAnimationFrame(step)
      }
      step()
    }
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let rm = motion.matches
    setReduced(rm)
    let weatherValue = { state: 'CLEAR', held: false }
    let last = 0, marked: number | null = null
    try { const stored = sessionStorage.getItem('nd-last-record'); if (stored !== null && catalogue[Number(stored)]) marked = last = Number(stored) } catch { /* Storage is optional. */ }
    const entry = () => history.state?.nd as HistoryEntry | undefined
    const initial = readNeedle(location.search, entry()?.state, last, catalogue)
    const tileQuery = new URLSearchParams(location.search).get('tile')
    const tileOn = tileQuery !== '0'
    setTileEnabled(tileOn)
    const save = (s: NeedleState, extra: Partial<HistoryEntry> = {}, push = false) => {
      const url = new URL(mapHref(needleHref(s, catalogue)), location.origin)
      if (tileQuery === '0' || tileQuery === '1') url.searchParams.set('tile', tileQuery)
      if (new URLSearchParams(location.search).get('contact') === '1') url.searchParams.set('contact', '1')
      url.hash = location.hash
      history[push ? 'pushState' : 'replaceState']({ ...history.state, nd: { ...entry(), ...extra, state: s } }, '', url)
    }
    const publish = (s: NeedleState) => {
      if (s.shot !== stateRef.current.shot) setHover('')
      stateRef.current = s; setState(s); setBack(parentNeedle(s.shot === 'ASK' ? { ...s, question: null } : s, entry()?.askFrom, catalogue))
    }
    publish(initial); save(initial)
    const apply = (s: NeedleState, instant = rm) => {
      if (!scene) return
      sleevePaper.clear()
      applying = true
      shore?.clear(); identification.reset(); pointerTarget = identified = null
      scene.setHover(null); setHover(''); scene.setLeader?.(null)
      insertWasHome = false; setInsertHome(false); setInsertInstant(instant); insertCut = instant; insertWritingUntil = 0; leaderKey = ''
      // Hide the DOM face in this input task; insertHome() restores it only when the scene lands.
      root.current?.querySelector('[data-sleeve-insert]')?.setAttribute('data-home', 'false')
      teaWasHome = false; setTeaHome(false); teaCut = instant; setTeaInstant(instant); teaWritingUntil = 0
      scene.setState({ view: s.shot === 'CRATE' ? 'crate' : 'desk', record: s.record }, { instant })
      scene.setFan(s.shot === 'CRATE')
      scene.setHighlight(s.shot === 'CRATE' ? s.raised : null)
      askInstant = instant
      clearTimeout(askTimer); askTimer = undefined; clearTimeout(answerTimer)
      scene.setAnswering?.(false)
      scene.setAskWriting?.(false); setAnswerWriting(false)
      scene.setAskHover?.(null); scene.setAskLook?.(null); askHoverRef.current = null
      setAskPhase(s.shot === 'ASK' && !instant && scene.askReady ? 'rise' : 'ready')
      scene.setAskField?.(s.shot === 'ASK' && instant ? s.question === null ? 'questions' : 'answer' : 'closed', { instant })
      scene.setShot?.(s.shot, { instant })
      if (tileOn && s.shot === 'TEA') {
        const layer = ([0, 1, 2, 3] as const).find(value => value === entry()?.teaLayer) ?? 0
        setTileLayer(layer)
        if (layer) scene.setTeaLayer?.(layer, { instant })
      }
      scene.setAsk?.(s.shot === 'ASK', { over: s.record, instant })
      if (s.shot === 'ASK') {
        questionBandRef.current = s.question === null || s.question === 0 ? 0 : s.question - (s.record === null ? 1 : 6)
        scene.setQuestion?.(s.question === null || s.question === 0 ? null : questionBandRef.current)
      } else scene.setBand?.(s.shot === 'SLEEVE' ? s.band : null)
      scene.setBar?.(s.bar, rows(s).length || 1, { instant })
      scene.setPlayed?.(marked)
      scene.setMark?.(s.shot === 'MAIN' ? null : marked)
      applying = false
      setBusy(!rm && !!scene.busy?.())
    }
    const rows = (s: NeedleState) => s.record !== null && isTrack(s) ? trackRows(s.record, s.band, catalogue) : []
    const skip = (target: EventTarget | null = null) => {
      // Explicit ASK actions must reach their handlers, not spend the first tap finishing the reveal.
      if (stateRef.current.shot === 'ASK' && target instanceof Element && target.closest('button, a[href]')) return false
      if (!scene || root.current?.hasAttribute('data-contact-open')) return false
      if (!started) { started = true; clearTimeout(readyTimer); setReady(true) }
      // The R40 controls retarget even during entry; setShot here would refill the cup.
      if (stateRef.current.shot === 'TEA' && (tileOn || teaWasHome)) return false
      const opening = stateRef.current.shot === 'SLEEVE' && (!!scene.busy?.() || performance.now() < insertWritingUntil)
      const pouring = stateRef.current.shot === 'TEA' && (!!scene.busy?.() || performance.now() < teaWritingUntil)
      const rising = stateRef.current.shot === 'ASK' && (scene.askReady?.() === false || askTimer !== undefined || root.current?.dataset.askPhase === 'rise')
      if (stateRef.current.shot === 'ASK' && root.current?.dataset.answerWriting === 'true') { clearTimeout(answerTimer); scene.setAskWriting?.(false); setAnswerWriting(false); scene.setAskField?.('answer', { instant: true }); return true }
      if (scene.busy?.() || rising || opening || pouring) {
        if (pouring) { setTeaInstant(true); teaCut = true; teaWritingUntil = 0 }
        if (opening) { setInsertInstant(true); insertCut = true; insertWritingUntil = 0 }
        scene.setShot?.(stateRef.current.shot, { instant: true })
        if (stateRef.current.shot === 'ASK') {
          askInstant = true; clearTimeout(askTimer); askTimer = undefined
          scene.setAsk?.(true, { over: stateRef.current.record, instant: true }); scene.setAskField?.(stateRef.current.question === null ? 'questions' : 'answer', { instant: true }); setAskPhase('ready')
        }
        setBusy(false)
      }
      return rising || opening || pouring
    }
    const go = (next: NeedleState, push = true) => {
      const before = stateRef.current
      if (document.activeElement instanceof HTMLElement && root.current?.contains(document.activeElement)) document.activeElement.blur()
      save(before)
      if (next.record !== null) {
        marked = next.record
        try { sessionStorage.setItem('nd-last-record', String(next.record)) } catch { /* Storage is optional. */ }
      }
      save(next, { teaLayer: 0, from: !push && before.shot === 'SLEEVE' ? entry()?.from : needleHref(before, catalogue), ...(next.shot === 'ASK' && before.shot !== 'ASK' ? { askFrom: needleHref(before, catalogue) } : {}) }, push)
      publish(next); apply(next)
    }
    const openNotes = (index: number, push = true) => {
      if (!scene || notesIndex !== null || shutting) return
      sleevePaper.clear()
      notesIndex = index
      flushSync(() => { setNotes(index); setNotesPhase('preparing') })
      const cover = root.current?.querySelector('.needle-liner .notes-cover [data-device="sleeve-art"]')?.getBoundingClientRect()
      const origin = canvas.current?.getBoundingClientRect()
      if (!cover || !origin) { notesIndex = null; setNotes(null); return }
      const handoff = sleeveHandoff(cover)
      const target = { left: handoff.left - origin.left, top: handoff.top - origin.top, right: handoff.right - origin.left, bottom: handoff.bottom - origin.top }
      scene.turnSleeve?.(index, { cover: target, instant: rm })
      const finish = () => {
        if (disposed || notesIndex === null) return
        if (scene?.busy?.()) { handoffFrame = requestAnimationFrame(finish); return }
        const actual = scene?.anchors().cover ?? null
        if (window.__nd) window.__nd.handoff = { target, actual, error: actual ? Math.max(...(['left', 'top', 'right', 'bottom'] as const).map(k => Math.abs(actual[k] - target[k]))) : null }
        if (push) history.pushState({ ...history.state, nd: { state: stateRef.current, from: needleHref(stateRef.current, catalogue) } }, '',           mapHref('/projects/' + catalogue[index].slug))
        // The DOM owns the sleeve now; remove the scene's larger backing, not the held deck.
        scene?.turnSleeve?.(null, { instant: true })
        land(LANDING.steps, () => { setNotesPhase('open'); setBusy(false); scrollTo(0, 0) })
      }
      handoffFrame = requestAnimationFrame(finish)
    }
    const back = () => {
      if (notesIndex !== null) { history.back(); return }
      const s = stateRef.current
      if (s.shot === 'MAIN') return
      if (s.shot === 'SLEEVE') { dealToProjects(); return }
      if (s.shot === 'ASK') { if (s.question !== null) command.current('question', -1); else go(parentNeedle(s, entry()?.askFrom, catalogue)); return }
      const target = parentNeedle(s, entry()?.askFrom, catalogue)
      if (entry()?.from === needleHref(target, catalogue)) history.back()
      else go(target)
    }
    command.current = (name, n = 0) => {
      wakeLayout()
      const s = stateRef.current
      if (!['raise', 'band', 'about', 'crate', 'choose', 'ask', 'back', 'question', 'weather'].includes(name) && skip()) return
      if (name === 'about') go({ ...MAIN, shot: 'TEA', raised: s.record ?? s.raised })
      if (name === 'crate') go({ ...s, shot: 'CRATE', record: null, question: null, bar: 0 })
      if (name === 'choose') {
        if (!catalogue[n]) { scene?.shake?.(n); setHover('NOT YET PRESSED'); return }
        go({ ...s, shot: 'SLEEVE', record: n, raised: n, band: 0, bar: 0, question: null }, s.shot !== 'SLEEVE')
      }
      if (name === 'raise') {
        // Publish the title and cue before the scene paints the highlighted sleeve.
        const next = { ...s, raised: (n + catalogue.length) % catalogue.length }; flushSync(() => publish(next)); save(next); scene?.setHighlight(next.raised)
      }
      if ((name === 'band' || name === 'drop') && s.shot === 'SLEEVE') {
        const next = { ...s, band: (n + 5) % 5 }; setInsertInstant(rm); publish(next); save(next); scene?.setBand?.(next.band)
      }
      if (name === 'band' && s.shot === 'ASK') { questionBandRef.current = n; scene?.setQuestion?.(n) }
      if (name === 'back') back()
      if (name === 'ask') {
        questionBandRef.current = 0
        go({ ...s, shot: 'ASK', question: null, bar: 0 })
      }
      if (name === 'question') {
        const count = s.record === null ? 5 : 3
        if (n > count || n < -1) return
        if (n >= 0) questionBandRef.current = n
        const question = n < 0 ? null : n === count ? 0 : n + (s.record === null ? 1 : 6)
        const next = { ...s, question: s.question === question ? null : question, bar: 0 }
        publish(next); save(next, {}, true)
        askHoverRef.current = null
        scene?.setAskField?.(next.question === null ? 'questions' : 'answer', { active: null, instant: rm })
        scene?.setQuestion?.(n === count || next.question === null ? null : n)
        clearTimeout(answerTimer); scene?.setAnswering?.(false)
        const writing = !rm && next.question !== null && n !== count
        scene?.setAskWriting?.(writing); setAnswerWriting(writing)
        if (writing) answerTimer = setTimeout(() => { scene?.setAskWriting?.(false); setAnswerWriting(false) }, 1420)
        if (n === count && next.question !== null) {
          scene?.setAnswering?.(true)
          answerTimer = setTimeout(() => scene?.setAnswering?.(false), rm ? 0 : 600)
        }
      }
      if (name === 'bar') {
        const next = { ...s, bar: Math.max(0, Math.min(rows(s).length - 1, s.bar + n)) }
        publish(next); save(next); scene?.setBar?.(next.bar, rows(s).length || 1, { instant: rm })
      }
      if (name === 'weather') scene?.setWeather?.(rm ? weatherValue.state === 'CLEAR' ? 'rain' : 'clear' : weatherValue.held ? 'auto' : weatherValue.state.includes('RAIN') ? 'rain' : 'clear', { instant: rm })
      if (name === 'notes' && s.record !== null) { save(s); openNotes(s.record) }
    }
    let pickedCanvas = false
    const onEvent = (event: SceneEvent) => {
      if (disposed) return
      // Let the ray pick first, including touch with no hover; a tassel never skips the live scene.
      if (event.type === 'pick') {
        pickedCanvas = true
        if (event.target !== 'tassel' && skip(canvas.current)) return
      }
      if (event.type !== 'hover' && event.type !== 'weather') wakeLayout()
      window.dispatchEvent(new CustomEvent('needle-drop:scene', { detail: event }))
      if (event.type === 'ready') {
        setLeadReady(true); setMode('live')
        if (scene && stateRef.current.record !== null && takeRecordFlight(scene, stateRef.current.record, () => {
          if (disposed || !scene) return
          if (!scene.startSleeve) apply(stateRef.current, true)
          else { scene.setBand?.(stateRef.current.band); scene.setPlayed?.(stateRef.current.record); scene.setMark?.(stateRef.current.record) }
          started = true; setReady(true); wakeLayout()
        })) return
        readyTimer = setTimeout(() => { if (!disposed && !started && scene) { started = true; setReady(true); if (stateRef.current.shot === 'MAIN' && !root.current?.hasAttribute('data-contact-open')) scene.arrive?.() } }, rm ? 0 : 180)
      }
      if (event.type === 'ask') {
        clearTimeout(askTimer); askTimer = undefined
        if (stateRef.current.shot === 'ASK' && event.phase === 'rise') setAskPhase('rise')
        if (stateRef.current.shot === 'ASK' && event.phase === 'ready') {
          scene?.setAskField?.(stateRef.current.question === null ? 'questions' : 'answer', { instant: rm || askInstant })
          if (!scene?.setAskField || rm || askInstant) setAskPhase('ready')
        }
        if (stateRef.current.shot === 'ASK' && event.phase === 'lit') {
          if (root.current) root.current.dataset.askPhase = 'ready'
          setAskPhase('ready')
        }
      }
      if (event.type === 'contact' && event.phase === 'open') { shore?.clear(); identification.reset(); pointerTarget = identified = null; setHover('') }
      if (event.type === 'contact' && event.phase === 'closed' && stateRef.current.shot === 'ASK') apply(stateRef.current, true)
      if (event.type === 'busy' && !applying) {
        if (stateRef.current.shot === 'TEA' && !event.busy) flushSync(() => setBusy(false))
        else setBusy(!rm && event.busy)
      }
      if (event.type === 'weather') { weatherValue = { state: event.state.toUpperCase(), held: event.held }; setWeather(weatherValue); wakeLayout() }
      if (event.type === 'hover') {
        identify.current('scene', event.target)
        if (event.target === 'band' && event.index !== undefined && stateRef.current.shot !== 'SLEEVE') command.current('band', event.index)
      }
      if (event.type === 'pick') {
        if (root.current?.hasAttribute('data-contact-open') || event.target === 'slot') return
        if (event.target === 'crate') command.current('crate')
        if (event.target === 'sleeve' && event.index !== undefined) command.current(stateRef.current.shot === 'CRATE' && event.index !== stateRef.current.raised ? 'raise' : 'choose', event.index)
        if (event.target === 'band') command.current(stateRef.current.shot === 'ASK' ? 'question' : 'drop', event.index ?? stateRef.current.band)
        if (event.target === 'single' || event.target === 'ask' || event.target === 'gourd') command.current(stateRef.current.shot === 'ASK' ? 'back' : 'ask')
        if (event.target === 'tea') command.current('about')
        if (event.target === 'tassel') toggleTheme()
      }
    }
    const pop = () => {
      // Cross-route Back belongs to Next: keep its list and scroll restoration intact.
      if (location.pathname !== new URL(mapHref('/'), location.origin).pathname) return
      if (new URLSearchParams(location.search).has('contact') || root.current?.hasAttribute('data-contact-open')) return
      const returning = notesIndex
      notesIndex = null; cancelAnimationFrame(handoffFrame); scrollTo(0, 0)
      const next = readNeedle(location.search, entry()?.state, stateRef.current.raised, catalogue)
      publish(next); apply(next)
      shutting = returning !== null
      land(0, () => {
        shutting = false; setNotes(null)
        if (returning !== null) {
          scene?.turnSleeve?.(returning, { instant: true })
          scene?.turnSleeve?.(null, { instant: rm })
        }
      })
    }
    const key = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('.notes[data-contact-open]')) return
      if (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable]')) return
      const s = stateRef.current, k = event.key.toLowerCase()
      if (event.defaultPrevented || k === 't' || ['enter', ' '].includes(k) && event.target instanceof Element && event.target.closest('[data-theme-window], [data-main-target="tassel"]')) return
      if (!['escape', 'tab', 'p', 'q', 'c'].includes(k) && !(event.target instanceof Element && event.target.closest('.needle-chrome')) && skip(event.target)) { event.preventDefault(); event.stopImmediatePropagation(); return }
      if (s.shot === 'SLEEVE' && k === 'tab') {
        const selectors = ['.notes-way-back a', '[data-sleeve-insert] [role="tab"][aria-selected="true"]', '[data-sleeve-insert] [role="tabpanel"]:not([hidden])[tabindex="0"]', '[data-sleeve-insert] [role="tabpanel"]:not([hidden]) a', '[data-sleeve-insert] .insert-head a', '[data-sleeve-insert] .insert-foot a', '[data-crate-hit]', '.needle-chrome a:not(.notes-way-back a)', '.needle-chrome button']
        const items = selectors.flatMap(selector => [...root.current!.querySelectorAll<HTMLElement>(selector)]).filter(node => node.checkVisibility() && !node.closest('[inert]'))
        const at = items.indexOf(document.activeElement as HTMLElement)
        event.preventDefault(); items[(at + (event.shiftKey ? items.length - 1 : 1)) % items.length]?.focus()
        return
      }
      if (s.shot === 'SLEEVE' && (k === 'pageup' || k === 'pagedown' || k === ' ' && !(event.target instanceof Element && event.target.closest('a,button')))) {
        const panel = root.current?.querySelector<HTMLElement>('[data-sleeve-insert] [role="tabpanel"]:not([hidden])')
        event.preventDefault(); panel?.scrollBy({ top: panel.clientHeight * (k === 'pageup' || event.shiftKey ? -1 : 1), behavior: 'instant' }); return
      }
      if (s.shot === 'ASK' && k === 'tab') {
        const items = [...root.current!.querySelectorAll<HTMLElement>('.needle-column button,.needle-column a[href],.needle-column [data-answer-scroll]')].filter(node => node.checkVisibility() && !node.closest('[inert], [aria-hidden="true"]'))
        const index = items.indexOf(document.activeElement as HTMLElement)
        if (event.shiftKey && index <= 0) { event.preventDefault(); items.at(-1)?.focus() }
        if (!event.shiftKey && (index < 0 || index === items.length - 1)) { event.preventDefault(); items[0]?.focus() }
        return
      }
      // An answer's focused heading scrolls its own reading region with native keys.
      if (s.shot === 'ASK' && s.question !== null && (k === 'arrowup' || k === 'arrowdown' || k === ' ' && !(event.target instanceof Element && event.target.closest('button, a')))) return
      if (s.shot === 'ASK' && !['escape', 'enter', ' ', 'arrowup', 'arrowdown', 'w'].includes(k)) return
      if (k === 'escape') { event.preventDefault(); event.stopImmediatePropagation(); back(); return }
      if (notesIndex !== null) return
      if (s.shot === 'TEA' && !['p', 'q', 'c'].includes(k)) return
      if ((k === 'enter' || k === ' ') && event.target instanceof Element && event.target.closest('a,button')) return
      if (!/^(enter| |arrowup|arrowdown|arrowleft|arrowright|[1-9qwpc])$/.test(k)) return
      event.preventDefault()
      if (k === 'p') { dealToProjects(); return }
      if (k === 'c') { root.current?.querySelector<HTMLAnchorElement>('a[href="#contact"]')?.click(); return }
      if (k === 'q') { command.current('ask'); return }
      if (k === 'w') { command.current('weather'); return }
      const digit = recordDigit(k, catalogue.length)
      if (digit && (s.shot === 'MAIN' || s.shot === 'CRATE')) {
        command.current('choose', digit.index); return
      }
      if (s.shot === 'MAIN') { if (k === 'enter' || k === ' ') command.current('crate') }
      else if (s.shot === 'CRATE') {
        if (k === 'enter' || k === ' ') command.current('choose', s.raised)
        else if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) command.current('raise', s.raised + (k === 'arrowdown' || k === 'arrowright' ? 1 : -1))
      } else if (s.shot === 'SLEEVE') {
        if (/^[1-5]$/.test(k)) command.current('band', Number(k) - 1)
        else if (k === 'arrowup' || k === 'arrowdown') command.current('band', s.band + (k === 'arrowdown' ? 1 : -1))
        else if (k === 'arrowleft' || k === 'arrowright') command.current('choose', (s.record! + (k === 'arrowright' ? 1 : catalogue.length - 1)) % catalogue.length)
      } else if (isTrack(s)) {
        if (k === 'arrowleft' || k === 'arrowright') command.current('drop', (s.band + (k === 'arrowright' ? 1 : 4)) % 5)
        else if (k === 'arrowup' || k === 'arrowdown') command.current('bar', k === 'arrowdown' ? 1 : -1)
      } else if (s.shot === 'ASK' && s.question === null) {
        if (k === 'arrowup' || k === 'arrowdown') {
          const count = s.record === null ? 6 : 4
          questionBandRef.current = (questionBandRef.current + (k === 'arrowdown' ? 1 : count - 1)) % count
          root.current?.querySelectorAll<HTMLButtonElement>('[data-question]')[questionBandRef.current]?.focus()
        } else if (k === 'enter' || k === ' ') command.current('question', questionBandRef.current)
      }
    }
    const wheel = (event: WheelEvent) => {
      if (notesIndex !== null || document.querySelector('.notes[data-contact-open]') || event.target instanceof Element && event.target.closest('input,textarea')) return
      const s = stateRef.current
      if (s.shot === 'SLEEVE' && event.target instanceof Element && event.target.closest('[data-sleeve-insert]')) {
        event.preventDefault()
        const panel = root.current?.querySelector<HTMLElement>('[role="tabpanel"]:not([hidden])')
        if (panel) { const line = parseFloat(getComputedStyle(panel).lineHeight); panel.scrollBy({ top: Math.sign(event.deltaY) * Math.max(1, Math.round(Math.abs(event.deltaY) / line)) * line, behavior: 'instant' }) }
        return
      }
      if (s.shot === 'MAIN' || s.shot === 'ASK' || s.shot === 'TEA' || Math.abs(event.deltaY) < 2) return
      event.preventDefault()
      if (performance.now() - wheelAt < 180) return
      wheelAt = performance.now()
      key(new KeyboardEvent('keydown', { key: event.deltaY > 0 ? 'ArrowDown' : 'ArrowUp' }))
    }
    let detachTheme = () => {}
    const preference = () => { rm = motion.matches; setReduced(rm); scene?.setReducedMotion?.(rm); if (rm) { apply(stateRef.current, true); scene?.setWeather?.('clear', { instant: true }) } }
    const fit = () => { if (innerWidth < 768) sleevePaper.clear(); scene?.resize(0); wakeLayout() }
    const lost = (event: Event) => { event.preventDefault(); sleevePaper.clear(); setMode('failed'); shore?.clear(); shore = undefined; scene?.dispose(); scene = null; sceneRef.current = null; delete window.__nd; detachTheme() }
    const target = canvas.current
    let attentionKey = ''
    function updateAskAttention() {
      if (!scene || stateRef.current.shot !== 'ASK' || root.current?.dataset.askPhase === 'rise') return
      const answer = stateRef.current.question !== null, index = askHoverRef.current
      const node = root.current?.querySelector<HTMLElement>(answer ? '[data-answer-heading]' : `[data-question="${index === (stateRef.current.record === null ? 5 : 3) ? 'own' : index}"]`)
      const rect = node?.getBoundingClientRect(), origin = canvas.current?.getBoundingClientRect()
      const active = rect && node?.checkVisibility() ? { left: rect.left - (origin?.left ?? 0), top: rect.top - (origin?.top ?? 0), right: rect.right - (origin?.left ?? 0), bottom: rect.bottom - (origin?.top ?? 0) } : null
      const key = JSON.stringify([answer, index, active])
      if (attentionKey === key) return
      attentionKey = key
      scene.setAskField?.(answer ? 'answer' : 'questions', { active, instant: rm })
      if (scene.setAskLook) scene.setAskLook(active ? { x: (active.left + active.right) / 2, y: (active.top + active.bottom) / 2 } : null)
      else scene.setAskHover?.(index)
    }
    askAttention.current = index => { askHoverRef.current = index; updateAskAttention(); wakeLayout() }
    syncShore.current = () => {
      if (!scene || !root.current) return
      const anchors = scene.anchors(), c = Math.min(innerHeight / 1080, innerWidth / 1500, 1)
      shore?.update(anchors, c)
    }
    let keepOutKey = ''
    function tick() {
      frame = 0
      if (disposed || document.hidden || notesIndex !== null) return
      if (scene && root.current) {
        const anchors = scene.anchors(), u = Math.min(innerHeight / 1080, innerWidth / 1500), c = Math.min(u, 1)
        const objects = scene.objects?.()
        for (const [selector, name] of [['[data-gourd-hit]', 'gourd'], ['[data-slot-hit]', 'gourd'], ['[data-tea-hit]', 'cup'], ['[data-crate-hit]', 'crate']]) {
          const hit = root.current.querySelector<HTMLElement>(selector), own = objects?.find(object => object.name === name)?.own
          if (hit && own !== undefined) hit.inert = !own
        }
        const { gourdMin, gourdMax, slotMin, slotMax, insertMin, insertMax, crateMin, crateMax, roundCentre, roundRadius, teaMin, teaMax } = anchors.objects
        syncShore.current()
        const teaReady = stateRef.current.shot === 'TEA' && root.current.dataset.ready === 'true' && ((!tileOn && teaWasHome) || !!scene.roundHome?.())
        if (teaReady !== teaWasHome) { teaWasHome = teaReady; setTeaHome(teaReady); teaWritingUntil = teaReady && !teaCut && !rm ? performance.now() + 400 : 0 }
        const tea = root.current.querySelector<HTMLElement>('[data-tea-view]')
        const teaText = tea?.querySelector<HTMLElement>('[data-tea-text]'), fieldHex = scene.tea?.().fieldHex
        if (teaText && fieldHex && teaText.style.getPropertyValue('--tea-ground') !== fieldHex) teaText.style.setProperty('--tea-ground', fieldHex)
        if (!tileOn && tea && roundCentre && roundRadius) {
          const width = 568 * c, height = 568 * c
          Object.assign(tea.style, { left: roundCentre.x - width / 2 + 'px', top: roundCentre.y - height / 2 + 'px', width: width + 'px', height: height + 'px' })
        }
        const teaHit = root.current.querySelector<HTMLElement>('[data-tea-hit]')
        if (teaHit && teaMin && teaMax) Object.assign(teaHit.style, { display: 'block', left: Math.min(teaMin.x, teaMax.x) + 'px', top: Math.min(teaMin.y, teaMax.y) + 'px', width: Math.max(44, Math.abs(teaMax.x - teaMin.x)) + 'px', height: Math.max(44, Math.abs(teaMax.y - teaMin.y)) + 'px' })
        const insert = root.current.querySelector<HTMLElement>('[data-sleeve-insert]')
        const home = stateRef.current.shot === 'SLEEVE' && !!scene.insertHome?.()
        if (home !== insertWasHome) { insertWasHome = home; setInsertHome(home); insertWritingUntil = home && !insertCut && !rm ? performance.now() + 380 : 0 }
        if (insert && insertMin && insertMax) {
          const left = Math.min(insertMin.x, insertMax.x) + 3 * u, top = Math.min(insertMin.y, insertMax.y) + 3 * u
          const width = Math.abs(insertMax.x - insertMin.x) - 6 * u, height = Math.abs(insertMax.y - insertMin.y) - 6 * u
          Object.assign(insert.style, { left: left + 'px', top: top + 'px', width: width + 'px', height: height + 'px' })
          const emblem = insert.querySelector('[aria-selected="true"] .insert-emblem')?.getBoundingClientRect()
          if (home && emblem) {
            const y = (emblem.top + emblem.bottom) / 2
            insert.style.setProperty('--leader-y', y - top + 'px'); insert.style.setProperty('--leader-width', left + width - emblem.right + 'px')
            const key = `${emblem.right},${y}`
            if (key !== leaderKey) { leaderKey = key; scene.setLeader?.({ x: emblem.right, y }) }
          }
        }
        const crateHit = root.current.querySelector<HTMLElement>('[data-crate-hit]')
        if (crateHit && crateMin && crateMax) Object.assign(crateHit.style, { display: home || stateRef.current.shot === 'MAIN' ? 'block' : 'none', left: Math.min(crateMin.x, crateMax.x) + 'px', top: Math.min(crateMin.y, crateMax.y) + 'px', width: Math.abs(crateMax.x - crateMin.x) + 'px', height: Math.abs(crateMax.y - crateMin.y) + 'px' })
        // Keyboard proxies leave the scene's precise lantern/tassel pointer picking intact.
        const { lanternMin, lanternMax } = anchors.objects
        if (lanternMin && lanternMax) for (const target of ['lantern', 'tassel']) {
          const hit = root.current.querySelector<HTMLElement>(`[data-main-target="${target}"]`)
          const height = Math.max(44, (lanternMax.y - lanternMin.y) / 2), width = Math.max(44, lanternMax.x - lanternMin.x)
          if (hit) Object.assign(hit.style, { display: 'block', left: `${(lanternMin.x + lanternMax.x - width) / 2}px`, top: `${target === 'lantern' ? lanternMin.y : lanternMax.y - height}px`, width: `${width}px`, height: `${height}px` })
          if (hit) {
            // shortcut: optical bounds within the lantern projection; revise if shade/tassel geometry changes.
            const span = lanternMax.y - lanternMin.y, tassel = target === 'tassel'
            hit.style.setProperty('--focus-y', `${tassel ? height - span * 0.185 : span * 0.26}px`)
            hit.style.setProperty('--focus-width', `${Math.max(24, (lanternMax.x - lanternMin.x) * (tassel ? 0.12 : 1) + 4)}px`)
            hit.style.setProperty('--focus-height', `${Math.max(22, span * (tassel ? 0.17 : 0.52) + 4)}px`)
          }
        }
        const gourdHit = root.current.querySelector<HTMLElement>('[data-gourd-hit]')
        if (gourdHit && gourdMin && gourdMax) {
          Object.assign(gourdHit.style, { display: 'block', left: Math.min(gourdMin.x, gourdMax.x) + 'px', top: Math.min(gourdMin.y, gourdMax.y) + 'px', width: Math.abs(gourdMax.x - gourdMin.x) + 'px', height: Math.abs(gourdMax.y - gourdMin.y) + 'px' })
        }
        const slotHit = root.current.querySelector<HTMLElement>('[data-slot-hit]')
        if (slotHit && slotMin && slotMax) {
          const width = Math.max(56 * c, 44, Math.abs(slotMax.x - slotMin.x)), height = Math.max(44, Math.abs(slotMax.y - slotMin.y))
          const left = (slotMin.x + slotMax.x - width) / 2, top = (slotMin.y + slotMax.y - height) / 2
          Object.assign(slotHit.style, { display: 'block', left: left + 'px', top: top + 'px', width: width + 'px', height: height + 'px' })
          slotHit.style.setProperty('--focus-width', `${Math.max(26, Math.abs(slotMax.x - slotMin.x) + 8)}px`)
          slotHit.style.setProperty('--focus-height', `${Math.max(22, Math.abs(slotMax.y - slotMin.y) + 8)}px`)
          if (gourdHit) {
            // The painted gourd wins over CONTACT's padding, except at the actual slot.
            const b = gourdHit.getBoundingClientRect(), x = Math.min(slotMin.x, slotMax.x) - b.left, y = Math.min(slotMin.y, slotMax.y) - b.top
            const w = Math.abs(slotMax.x - slotMin.x), h = Math.abs(slotMax.y - slotMin.y)
            gourdHit.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${x}px ${y}px, ${x}px ${y + h}px, ${x + w}px ${y + h}px, ${x + w}px ${y}px, ${x}px ${y}px)`
          }
        } else if (gourdHit) gourdHit.style.clipPath = 'none'
        // Focus ink follows the object even when its activation area has a 44px minimum.
        for (const [hit, min, max] of [[crateHit, crateMin, crateMax], [gourdHit, gourdMin, gourdMax], [teaHit, teaMin, teaMax]] as const) {
          if (!hit || !min || !max) continue
          const width = Math.abs(max.x - min.x), height = Math.abs(max.y - min.y)
          hit.style.setProperty('--focus-x', `${width / 2}px`)
          hit.style.setProperty('--focus-y', `${height / 2}px`)
          hit.style.setProperty('--focus-width', `${width}px`)
          hit.style.setProperty('--focus-height', `${height}px`)
        }
        if (stateRef.current.shot === 'ASK') {
          const column = root.current.querySelector<HTMLElement>('.needle-column')
          const bar = root.current.querySelector('.needle-chrome [data-chrome="band"]')?.getBoundingClientRect().bottom ?? 0
          const box = askTextBox(anchors.objects, stateRef.current.question !== null, innerWidth, innerHeight, bar)
          if (column) Object.assign(column.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.right - box.left}px`, maxHeight: `${box.bottom - box.top}px` })
          updateAskAttention()
        }
        // The scene adds 16c; round outward with 2px for ribbon width and antialiasing at its clip edge.
        const origin = canvas.current?.getBoundingClientRect()
        const rects = letteringLines(root.current).map(b => ({ left: Math.floor(b.left - (origin?.left ?? 0)) - 2, top: Math.floor(b.top - (origin?.top ?? 0)) - 2, right: Math.ceil(b.right - (origin?.left ?? 0)) + 2, bottom: Math.ceil(b.bottom - (origin?.top ?? 0)) + 2 }))
        const band = root.current.querySelector('.needle-page [data-chrome="band"]')
        const topInset = band ? band.getBoundingClientRect().bottom : 0
        const signature = JSON.stringify([rects, topInset])
        if (signature !== keepOutKey) { keepOutKey = signature; scene.setKeepOut?.(rects, { topInset }) }
        const occlusion = root.current.querySelector<SVGRectElement>('[data-leader-occlusion]')
        const crate = anchors.solids?.find(solid => solid.name === 'crate')
        if (occlusion) {
          const box = crate ? { x: crate.left - 6 * c, y: crate.top - 6 * c, width: crate.right - crate.left + 12 * c, height: crate.bottom - crate.top + 12 * c } : { x: 0, y: 0, width: 0, height: 0 }
          for (const [name, value] of Object.entries(box)) occlusion.setAttribute(name, String(value))
        }
        const tip = anchors.objects.stylus
        const row = root.current.querySelector('.needle-column [aria-pressed="true"] [data-part="numeral"]')?.getBoundingClientRect()
        const line = root.current.querySelector<SVGLineElement>('[data-stylus-leader]')
        if (line && tip && row) { line.setAttribute('x1', String(tip.x)); line.setAttribute('y1', String(tip.y)); line.setAttribute('x2', String(row.right)); line.setAttribute('y2', String((row.top + row.bottom) / 2)) }
      }
      if (scene && (scene.busy?.() || performance.now() < layoutUntil)) frame = requestAnimationFrame(tick)
    }
    const layoutObserver = new MutationObserver(wakeLayout)
    if (root.current) layoutObserver.observe(root.current, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['data-shot', 'data-ready', 'data-busy', 'data-home', 'data-ask-phase', 'data-contact-open', 'hidden', 'inert', 'aria-selected', 'aria-pressed'] })
    const visibility = () => {
      cancelAnimationFrame(frame); frame = 0
      if (root.current) root.current.dataset.pageHidden = String(document.hidden)
      if (!document.hidden) wakeLayout()
    }
    document.addEventListener('visibilitychange', visibility); visibility()
    const click = (event: MouseEvent) => {
      if (event.target === target) { pickedCanvas = false; return }
      // Navigation and theme input never finish an unrelated animation.
      if (!(event.target instanceof Element && event.target.closest('.needle-chrome a, .needle-chrome button, [data-theme-window], [data-main-target="tassel"]')) && skip(event.target)) { event.preventDefault(); event.stopImmediatePropagation() }
    }
    const canvasClick = (event: MouseEvent) => { if (event.target === target && !pickedCanvas) skip(event.target) }
    const pointerMove = (event: PointerEvent) => {
      if (stateRef.current.shot !== 'MAIN') return
      if (event.target === target) identify.current('pointer', pointerTarget)
      else if (!(event.target instanceof Element && event.target.closest('[data-main-target]'))) identify.current('pointer', null)
    }
    const pointerLeave = () => { if (stateRef.current.shot === 'MAIN') identify.current('pointer', null) }
    const stageRoot = root.current
    stageRoot?.addEventListener('pointermove', pointerMove)
    stageRoot?.addEventListener('pointerleave', pointerLeave)
    stageRoot?.addEventListener('shore-metrics', metricsChanged)
    window.addEventListener('keydown', key)
    window.addEventListener('click', click, true)
    window.addEventListener('click', canvasClick)
    window.addEventListener('popstate', pop)
    window.addEventListener('resize', fit)
    window.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('scroll', wakeLayout, true)
    motion.addEventListener('change', preference)
    target?.addEventListener('webglcontextlost', lost)
    if (innerWidth < 768) setMode('phone')
    else {
      const probe = document.createElement('canvas').getContext('webgl2')
      if (!probe) { failRecordFlight(); setMode('failed') }
      else {
        probe.getExtension('WEBGL_lose_context')?.loseContext()
        void Promise.all([import('../scene/feed-scene'), import('../scene/covers')]).then(async ([{ createFeedScene }, { prepareCovers }]) => {
          await Promise.all([document.fonts.ready, prepareCovers(catalogue)])
          if (disposed || !target) return
          const printed = document.createElement('canvas')
          scene = createFeedScene(target, { catalogue, printed, look: { name: 'ink', theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', hanFont: getComputedStyle(target).getPropertyValue('--font-nd-xiaowei').trim() }, reducedMotion: rm, onEvent })
          sceneRef.current = scene; window.__nd = { scene }
          if (root.current) shore = createShoreInk(root.current, target, scene)
          if (tileOn) scene.setTeaTile?.(true)
          if (!hasRecordFlight()) apply(stateRef.current, true)
          fit()
          if (scene.setTheme) detachTheme = attachThemeHandler((next, commit) => {
            const instant = rm || notesIndex !== null || innerWidth < 768
            const paper = !instant && root.current?.dataset.shot === 'SLEEVE' && !root.current.hasAttribute('data-contact-open') && !matchMedia('(forced-colors: active)').matches
              ? root.current.querySelector<HTMLElement>('[data-sleeve-insert][data-home="true"]') : null
            const risePaper = sleevePaper.begin(paper?.checkVisibility() ? paper : null)
            const options = { instant, onReady: () => {
              if (disposed || !scene || !commit()) return
              risePaper()
              syncShore.current()
              const teaText = root.current?.querySelector<HTMLElement>('[data-tea-text]'), fieldHex = scene.tea?.().fieldHex
              if (teaText && fieldHex) teaText.style.setProperty('--tea-ground', fieldHex)
              wakeLayout()
            } }
            scene?.setTheme?.(next, options)
          })
        }).catch(() => { if (!disposed) { failRecordFlight(); setMode('failed') } })
      }
    }
    return () => {
      sleevePaper.clear(); shore?.clear(); identify.current = syncShore.current = () => {}
      stageRoot?.removeEventListener('pointermove', pointerMove); stageRoot?.removeEventListener('pointerleave', pointerLeave); stageRoot?.removeEventListener('shore-metrics', metricsChanged)
      disposed = true; clearTimeout(readyTimer); clearTimeout(askTimer); clearTimeout(answerTimer); cancelAnimationFrame(handoffFrame); cancelAnimationFrame(landFrame); cancelAnimationFrame(frame); scene?.dispose(); sceneRef.current = null; delete window.__nd; detachTheme()
      window.removeEventListener('keydown', key); window.removeEventListener('click', click, true); window.removeEventListener('click', canvasClick); window.removeEventListener('popstate', pop); window.removeEventListener('resize', fit); window.removeEventListener('wheel', wheel)
      layoutObserver.disconnect(); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('scroll', wakeLayout, true)
      motion.removeEventListener('change', preference); target?.removeEventListener('webglcontextlost', lost)
    }
  }, [hydrated, catalogue, mapHref])

  // The name's rule and every stage title's are as long as their line's ink, seal included (amendment 04 §1).
  useEffect(() => {
    const fit = () => { if (root.current) fitTitleRules(root.current) }
    fit(); void document.fonts.ready.then(fit); addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [state.shot, state.record, state.raised, state.band, state.question, mode])
  const project = state.record === null ? null : catalogue[state.record]
  const selected = catalogue[state.raised]
  const rows = state.record !== null && isTrack(state) ? trackRows(state.record, state.band, catalogue) : []
  const row = rows[Math.min(state.bar, rows.length - 1)]
  const fallback = mode === 'phone' || mode === 'failed'
  const showingNotes = notes !== null && notesPhase === 'open'
  const parts = landing && landingParts(landing, innerWidth, innerHeight, root.current?.querySelector('.notes-topline')?.getBoundingClientRect().bottom ?? 128)
  const ask = <><h1 id="ask-stage-title" className="notes-visually-hidden">ASK</h1><AskRows catalogue={catalogue} slug={project?.slug} projected={!fallback} active={state.question === null ? -1 : state.question === 0 ? state.record === null ? 5 : 3 : state.question - (state.record === null ? 1 : 6)} onSelect={index => send('question', index)} onHover={index => askAttention.current(index)} /><button hidden={!fallback && state.question !== null} type="button" className="notes-control notes-mono" onClick={() => send('back')}>{returnLabel(back)}</button></>
  if (fallback && state.shot !== 'ASK') return <div className={spikeFonts}>{state.shot === 'TEA' ? <AboutSheet noWebGL /> : project ? <ProjectSheet catalogue={catalogue} project={project} /> : <SummarySheet catalogue={catalogue} rendererFailure={mode === 'failed'} />}</div>
  return <div ref={root} className={`notes needle-stage ${spikeFonts}`} data-initial={!hydrated ? '' : undefined} data-nd-stage data-shot={contact ? 'CONTACT' : notes !== null && notesPhase === 'open' ? 'NOTES' : state.shot} data-notes={notes !== null ? notesPhase : undefined} data-busy={busy || notes !== null && notesPhase !== 'open'} data-weather={weather.state} data-ready={ready || fallback} data-reduced={reduced} data-fallback={fallback} data-ask-phase={askPhase} data-answer-writing={answerWriting}>
    <div className="notes-page needle-page" onClickCapture={event => {
      const placeholder = (event.target as Element).closest<HTMLButtonElement>('.notes-record-index button')
      if (placeholder) send('choose', catalogue.length + [...placeholder.parentElement!.querySelectorAll('button')].indexOf(placeholder))
      const link = (event.target as Element).closest<HTMLAnchorElement>('a')
      if (link?.closest('[data-contact-close]')) return
      if (link?.closest('.notes-way-back')) { event.preventDefault(); send('back'); return }
      if (link?.getAttribute('href')?.startsWith('/?ask')) { event.preventDefault(); send('ask') }
      if (link?.getAttribute('href') === '/?about=1') { event.preventDefault(); send('about') }
      if (state.shot === 'TEA' && link?.getAttribute('href') === '/') { event.preventDefault(); send('back') }
      if (link?.getAttribute('href') === '/?view=crate') { event.preventDefault(); send('crate') }
      const record = catalogue.findIndex(p => link?.getAttribute('href') === `/projects/${p.slug}`)
      if (record >= 0) { event.preventDefault(); send('choose', record) }
    }}>
      {!fallback && <ListReturn catalogue={catalogue} mapHref={mapHref} />}
      {!fallback && <canvas ref={canvas} className="needle-canvas" aria-label="Record player on a tea table" />}
      {!ready && !fallback && <div className="needle-arrive-plate" aria-hidden="true" data-device="arrive-plate">{(['dark', 'light'] as const).map(theme => <img key={theme} data-arrive-theme={theme} src={`/v4/plate-arrive-${theme}.png`} srcSet={`/v4/plate-arrive-${theme}.png 3840w, /v4/plate-arrive-${theme}@2x.png 7680w`} sizes="calc(3840 * min(100vh / 1080, 100vw / 1500))" width="3840" height="1080" alt="" fetchPriority="high" />)}</div>}
      {fallback && <DeskPlate />}
      {!fallback && (state.shot === 'MAIN' || state.shot === 'ASK') && <button type="button" className="needle-gourd-hit" data-gourd-hit data-main-target="gourd" aria-label={state.shot === 'ASK' ? 'Close ASK' : 'ASK'} onClick={() => send(state.shot === 'ASK' ? 'back' : 'ask')} {...objectEvents('gourd')} />}
      {!fallback && state.shot !== 'ASK' && <button type="button" className="needle-slot-hit" data-slot-hit data-main-target="slot" data-contact-open-trigger aria-label="CONTACT" {...objectEvents('slot')}>{state.shot !== 'MAIN' && <span className="notes-mono">CONTACT</span>}</button>}
      {!fallback && state.shot === 'MAIN' && <>
        <button type="button" className="needle-crate-hit" data-crate-hit data-main-target="crate" aria-label="CRATE · OPEN" onClick={() => send('crate')} {...objectEvents('crate')} />
        <button type="button" className="needle-tea-hit" data-tea-hit data-main-target="tea" aria-label="ABOUT" onClick={() => send('about')} {...objectEvents('tea')} />
        <button type="button" className="needle-key-hit" data-main-target="lantern" aria-label="PUSH" onClick={() => sceneRef.current?.pushLantern?.()} {...objectEvents('lantern')} />
        <button type="button" className="needle-key-hit" data-main-target="tassel" aria-label="NIGHT · DAY" onClick={() => toggleTheme()} {...objectEvents('tassel')} />
      </>}
      {notes === null && <div className="needle-chrome" data-chrome><TopLine catalogue={catalogue} current={state.shot === 'MAIN' ? 'DESK' : isTrack(state) ? 'TRACK' : state.shot === 'CRATE' ? 'CRATE' : state.shot === 'ASK' ? 'ASK' : state.shot === 'TEA' ? 'ABOUT' : 'DECK'} record={catalogue[state.record ?? state.raised]?.slug} noWebGL={fallback} onRecord={fallback ? undefined : slug => send('choose', catalogue.findIndex(p => p.slug === slug))} backHref={state.shot === 'SLEEVE' ? '/projects' : needleHref(back, catalogue)} backLabel={state.shot === 'ASK' && state.question !== null ? 'BACK TO THE QUESTIONS' : state.shot === 'SLEEVE' ? 'BACK TO THE RECORDS' : state.shot === 'TEA' ? (tileEnabled ? (tileLayer === 3 ? 'Back to the desk' : 'Desk') : 'SIP ↕/SCROLL · TO DESK') : returnLabel(back)} /></div>}
      {state.shot === 'MAIN' && <><div className="needle-name" data-layout-group><LandscapeSignature /></div><ShoreLabel label={contact ? '' : hover} /></>}
      {state.shot !== 'MAIN' && state.shot !== 'TEA' && !showingNotes && <main key={state.shot} className="needle-column" role={state.shot === 'ASK' ? 'dialog' : undefined} aria-modal={state.shot === 'ASK' ? true : undefined} aria-labelledby={state.shot === 'ASK' ? 'ask-stage-title' : undefined} data-layout-group data-record={project?.slug}>
        {state.shot === 'CRATE' && <><h1 className="needle-title" data-device="record-title">{selected ? <span data-fact={fact(state.raised, 'title')}>{selected.title}</span> : 'NOT YET PRESSED'}</h1><i className="player-title-rule" aria-hidden="true" />{selected && <button className="needle-crate-cue notes-mono" onClick={() => send('choose', state.raised)}>ENTER PLAY · ARROWS NEXT</button>}</>}
        {state.shot === 'DECK' && project && <><div className="needle-title-row"><h1 className="needle-title" data-fact={fact(state.record!, 'title')}>{project.title}</h1><Seal /></div><i className="player-title-rule" aria-hidden="true" /><div className="needle-credits"><Credit label="Category" fact={fact(state.record!, 'category')}>{project.category}</Credit><Credit label="Status" fact={fact(state.record!, 'status')}>{project.status}</Credit><Credit label="Date" fact={fact(state.record!, 'date')}>{project.date}</Credit></div><p className="needle-tagline" data-fact={fact(state.record!, 'tagline')}>{project.tagline}</p><div className="needle-notes-side"><LooseSide size={64} word="F" caption={hover || 'LINER NOTES'} state={hover ? 'hover' : 'rest'} href={`/projects/${project.slug}`} /></div><div className="needle-bands" data-device="band-list">{TRACK_NAMES.map((title, i) => <button key={title} data-band={i} data-device="band" aria-pressed={state.band === i} onPointerEnter={() => send('band', i)} onFocus={() => send('band', i)} onClick={() => send('drop', i)}><BandRow number={i + 1} title={title} current={state.band === i} numeral="end" /></button>)}</div></>}
        {isTrack(state) && project && <><div className="notes-mono" data-fact={fact(state.record!, 'title')}>{project.title}</div><h1 className="needle-title" data-device="track-title"><BandRow number={state.band + 1} title={TRACK_NAMES[state.band]} current /></h1><i className="player-title-rule" aria-hidden="true" />{row && <Fact row={row} />}</>}
        {state.shot === 'ASK' && ask}
        {isTrack(state) && hover && <div className="needle-shot-cue" data-device="cue"><LooseSide size={52} caption={hover} state="hover" onClick={() => hover.includes('ASK') ? send('ask') : hover === 'PUSH' ? sceneRef.current?.pushLantern?.() : toggleTheme()} /></div>}
        {rows.length > 1 && <div className="needle-bars" data-device="bar-controls"><LooseSide size={64} word="↑" caption="PREVIOUS BAR" onClick={() => send('bar', -1)} /><span className="notes-mono" data-device="bar-counter">BAR {state.bar + 1}/{rows.length}</span><LooseSide size={64} word="↓" caption="NEXT BAR" onClick={() => send('bar', 1)} /></div>}
      </main>}
      {state.shot === 'DECK' && <svg className="needle-leader" aria-hidden="true" data-device="stylus-leader"><defs><mask id={leaderMask} maskUnits="userSpaceOnUse"><rect width="100%" height="100%" fill="white" stroke="none" /><rect data-leader-occlusion fill="black" stroke="none" /></mask></defs><line data-stylus-leader mask={`url(#${leaderMask})`} /></svg>}
      {tileEnabled && state.shot === 'TEA' && <main className="needle-tea" data-tea-view><TeaReading layer={tileLayer} home={teaHome && !busy} onLayer={teaLayer} onReturn={() => send('back')} /></main>}
      {state.shot === 'TEA' && !tileEnabled && <main className="needle-tea" data-tea-view><AboutText home={teaHome} instant={reduced || teaInstant} onLayer={(pane, instant) => {
        const scene = sceneRef.current, layer = ([0, 1, 2, 3] as const)[pane - 1]
        if (layer === undefined || !scene?.setTeaLayer) return
        // The setter ignores its current layer; cut the in-flight view before restoring that layer.
        if (instant && scene.busy?.()) scene.setShot?.('TEA', { instant: true })
        scene.setTeaLayer(layer, { instant })
      }} onReturn={() => send('back')} /></main>}
      {state.shot === 'SLEEVE' && project && <><SleeveInsert catalogue={catalogue} key={project.slug} project={project} part={state.band} home={insertHome} reduced={reduced || insertInstant} onPart={n => send('band', n)} /><button type="button" className="needle-crate-hit" data-crate-hit aria-label="All records · BACK TO THE CRATE" onClick={() => send('crate')} onPointerEnter={() => sceneRef.current?.setHover('crate')} onPointerLeave={() => sceneRef.current?.setHover(null)} onFocus={() => sceneRef.current?.setHover('crate')} onBlur={() => sceneRef.current?.setHover(null)}><span className="notes-mono">CRATE · ALL RECORDS</span></button></>}
      {!ready && !fallback && <div className="needle-loading" data-device="lead-in"><svg viewBox="0 0 400 180" aria-hidden="true"><ellipse cx="200" cy="90" rx="190" ry="76" /><ellipse cx="200" cy="90" rx="52" ry="22" /></svg><span className="notes-mono">{leadReady ? 'READY' : 'LEAD-IN'}</span></div>}
    </div>
    {mode !== 'loading' && notes === null && <ContactCard onOpenChange={setContact} />}
    {notes !== null && landing && parts && <div className="needle-landing" aria-hidden="true" data-step={landing.k}>
      <svg className="needle-landing-sheet" width="100%" height="100%"><path d={`M${parts.sheet.left} ${parts.sheet.top}H${parts.sheet.right}V${(parts.sheet.top + parts.sheet.bottom) / 2 - parts.thumb}a${parts.thumb} ${parts.thumb} 0 0 0 0 ${2 * parts.thumb}V${parts.sheet.bottom}H${parts.sheet.left}Z`} /></svg>
      <svg className="needle-landing-record" viewBox="0 0 200 200" style={{ left: parts.disc.left, top: parts.disc.top, width: parts.disc.size, height: parts.disc.size }}><Side size={200} han={numeralAt(notes)} hanSize={34} present /></svg>
      <div className="needle-landing-cover" style={{ left: parts.cover.left, top: parts.cover.top, width: parts.cover.right - parts.cover.left }}><RecordCover catalogue={catalogue} slug={catalogue[notes].slug} number={notes + 1} /></div>
    </div>}
    {notes !== null && <div className="needle-liner" data-phase={notesPhase} data-text={parts?.text} onClickCapture={event => {
      if ((event.target as Element).closest('[data-contact-close]')) return
      if ((event.target as Element).closest('.notes-way-back a,a.notes-way-back')) { event.preventDefault(); event.stopPropagation(); send('back') }
    }}><ProjectSheet catalogue={catalogue} project={catalogue[notes]} askSheet={false} backHref={needleHref(state, catalogue)} backLabel={returnLabel(state)} />
    </div>}
  </div>
}
