'use client'

import { useState, useSyncExternalStore } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { PROFILE } from '@/lib/portfolio/profile'
import { setTheme, ThemeControl } from '../theme'
import { Arm, Bamboo, DeskObject, Disc, NeedlePlace, Picture, Sleeve, SleeveBars } from './pictures'
import type { ObjectKind } from './pictures'
import './specimen.css'

type Candidate = 'a' | 'b' | 'c'
type State = 'rest' | 'hover' | 'focus' | 'present' | 'unavailable'
const destinations = ['PROJECTS', 'ABOUT', 'CONTACT', 'ASK']
const characters = ['唱片', '熊浩辰', '联系', '问']
const numerals = ['壹', '贰', '叁', '肆']
const objects: ObjectKind[] = ['crate', 'kettle', 'cup', 'single']
const contacts = [...PROFILE.links.map((link, i) => ({ ...link, source: `links.${i}.label` })), ...(PROFILE.email ? [{ label: PROFILE.email, href: `mailto:${PROFILE.email}`, source: 'email' }] : []), ...(PROFILE.resumeUrl ? [{ label: 'RÉSUMÉ · PDF', href: PROFILE.resumeUrl, source: 'resumeLabel' }] : [])]
const states: State[] = ['rest', 'hover', 'focus', 'present', 'unavailable']
const readTheme = () => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
const subscribe = (notify: () => void) => {
  const observer = new MutationObserver(notify)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}
const cap = (value: number) => ({ '--bo-cap': `${value}px` } as CSSProperties)

function Word({ children, size = 18, className = '' }: { children: ReactNode; size?: number; className?: string }) {
  return <span className={`bo-word ${className}`} style={cap(size)}>{children}</span>
}
function Control({ children, state, className = '', onClick, label }: { children: ReactNode; state?: State; className?: string; onClick?: () => void; label?: string }) {
  return <button type="button" className={`bo-control ${className}`} data-state={state ?? 'rest'} disabled={state === 'unavailable'} onClick={onClick} aria-label={label} aria-pressed={state === 'present' ? true : undefined}>{children}{state === 'unavailable' && <span className="bo-not-yet bo-mono">NOT YET PRESSED</span>}</button>
}
function PlainLinks() {
  return <div className="bo-links">{contacts.map(link => <a className="bo-control bo-plain bo-mono" key={link.source} href={link.href} data-source={link.source}>{link.label}</a>)}</div>
}
function Head({ word, children }: { word: string; children: ReactNode }) {
  return <div className="bo-head">{children}<h2 className="bo-heading"><Word size={44}>{word}</Word><i className="bo-title-rule" /></h2></div>
}
function SpineRow({ children, numeral, source, state }: { children: ReactNode; numeral?: string; source?: string; state?: State }) {
  return <Control state={state} className={`bo-spine ${numeral ? 'bo-numbered-spine' : 'bo-link-spine'}`}>
    <svg className="bo-spine-background bo-picture" width="100%" height="44" data-picture="sleeve spine" data-floor="44" data-axis="height" aria-hidden="true">
      <rect className="bo-spine-paper" x=".75" y=".75" width="calc(100% - 1.5px)" height="42.5" />
      {numeral && <rect className="bo-spine-cell" x=".75" y=".75" width="43.25" height="42.5" />}
      <path d="M5 5V39" fill="none" stroke="var(--nd-rule)" />
      <rect x="calc(100% - 7px)" y="4" width="2" height="36" fill="var(--nd-topShade)" stroke="none" />
    </svg>
    {numeral && <span className="bo-spine-numeral bo-han">{numeral}</span>}
    <span className={numeral ? 'bo-word' : 'bo-mono'} style={numeral ? cap(20) : undefined} data-source={source}>{children}</span>
  </Control>
}
function DividerTab({ word, han, state, heading = false, compact = false, onClick }: { word: string; han?: string; state?: State; heading?: boolean; compact?: boolean; onClick?: () => void }) {
  const contents = <><svg className="bo-tab-paper bo-picture" width="100%" height="100%" data-picture="divider tab" data-floor={44} data-axis="height" aria-hidden="true"><rect x=".75" y=".75" width="calc(100% - 1.5px)" height="calc(100% - 1.5px)" /></svg><Word size={heading ? compact ? 34 : 44 : 18}>{word}</Word>{han && <span className="bo-han bo-tab-han">{han}</span>}</>
  return heading ? <div className={`bo-divider-head ${compact ? 'bo-divider-compact' : ''}`}>
    <div className="bo-heading-tab">{contents}<i className="bo-title-rule" /></div>
    <SleeveBars width={compact ? 350 : 420} count={3} />
  </div> : <Control className="bo-divider-tab" state={state} onClick={onClick}>{contents}</Control>
}
function DividerRun({ theme, nav = false }: { theme: 'dark' | 'light'; nav?: boolean }) {
  const [current, setCurrent] = useState(0)
  const words = nav ? destinations : ['NIGHT', 'DAY']
  return <div className={`bo-divider-run ${nav ? 'bo-nav-run' : 'bo-theme-run'}`}>
    <SleeveBars width={nav ? 640 : 280} count={nav ? 14 : 6} />
    <div className="bo-run-tabs">{words.map((word, i) => <div className="bo-run-tab" key={word} style={{ '--bo-bar': nav ? [2, 5, 8, 11][i] : [2, 4][i] } as CSSProperties}>
      <DividerTab word={word} han={nav ? characters[i] : undefined} state={(nav ? current === i : theme === (i === 0 ? 'dark' : 'light')) ? 'present' : 'rest'} onClick={() => nav ? setCurrent(i) : setTheme(i === 0 ? 'dark' : 'light')} />
    </div>)}</div>
  </div>
}
function ScrollPlace({ candidate }: { candidate: Candidate }) {
  const [progress, setProgress] = useState(.4)
  const update = (element: HTMLElement, y: number) => {
    const rect = element.getBoundingClientRect()
    setProgress(Math.max(0, Math.min(1, (y - rect.top) / rect.height)))
  }
  return <div className={`bo-slider bo-slider-${candidate} bo-control`} role="slider" tabIndex={0} aria-label="Document position" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}
    onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); update(event.currentTarget, event.clientY) }}
    onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) update(event.currentTarget, event.clientY) }}
    onKeyDown={event => {
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
      event.preventDefault()
      setProgress(event.key === 'Home' ? 0 : event.key === 'End' ? 1 : Math.max(0, Math.min(1, progress + (['ArrowUp', 'ArrowLeft'].includes(event.key) ? -.05 : .05))))
    }}>
    {candidate === 'a' && <NeedlePlace progress={progress} />}
    {candidate === 'b' && <Picture width={64} height={280} name="crate side" floor={44} axis="width">
      <path d="M31 1H59V279H31V274H56V6H31Z" fill="var(--nd-topShade)" />
      {Array.from({ length: 24 }, (_, i) => <rect key={i} x={34 + [0, 2, -1, 3, 1][i % 5]} y={i * 11.5 + 1} width="20" height={[6, 10, 7, 12, 8][i % 5]} fill={`var(--nd-${['row', 'top', 'topShade'][i % 3]})`} />)}
      <path className="bo-place-tab" d={`M6 ${16 + progress * 228}H34V${36 + progress * 228}H6Z`} fill="var(--nd-jade)" />
    </Picture>}
    {candidate === 'c' && <Bamboo progress={progress} />}
  </div>
}
function A({ subject, theme }: { subject: number; theme: 'dark' | 'light' }) {
  const [current, setCurrent] = useState(0)
  const [band, setBand] = useState(-1)
  if (subject === 1) return <div className="bo-disc-nav">{destinations.map((word, i) => <Control key={word} state={current === i ? 'present' : 'rest'} className="bo-disc-choice" onClick={() => setCurrent(i)}>
    <Disc size={96} han={characters[i]} hanSize={[22, 16, 22, 34][i]} /><Arm length={120} className="bo-current-arm" /><Word>{word}</Word>
  </Control>)}</div>
  if (subject === 2) return <Control className="bo-back"><Arm /><span className="bo-mono">BACK TO THE DESK</span><span className="bo-mono bo-key">ESC</span></Control>
  if (subject === 3) return <Head word="RECORDS"><Disc size={132} han="唱片" hanSize={30} /></Head>
  if (subject === 4) return <div className="bo-disc-tracks"><Disc size={200} han="熊浩辰" hanSize={30} tracks band={band} /><div className="bo-tracks">{PROFILE.capabilities.map((word, i) => <button type="button" className="bo-control bo-track" key={word} onMouseEnter={() => setBand(i)} onMouseLeave={() => setBand(-1)} onFocus={() => setBand(i)} onBlur={() => setBand(-1)}><span className="bo-han bo-track-number">{numerals[i]}</span><span className="bo-word" style={cap(26)} data-source={`capabilities.${i}`}>{word}</span></button>)}</div></div>
  if (subject === 5) return <div className="bo-contact"><Disc size={132} han="联系" hanSize={30} /><div><h2><Word size={34}>CONTACT</Word></h2><PlainLinks /></div></div>
  if (subject === 6) return <div className="bo-pressings">{(['dark', 'light'] as const).map((value, i) => <Control key={value} state={theme === value ? 'present' : 'rest'} className="bo-pressing-choice" onClick={() => setTheme(value)}><Disc size={72} pressing={value === 'dark' ? 'bo-black' : 'bo-white'} /><span className="bo-mono">{i === 0 ? 'NIGHT' : 'DAY'}</span></Control>)}<span className="bo-mono bo-key">T</span></div>
  return <ScrollPlace candidate="a" />
}
function B({ subject, theme }: { subject: number; theme: 'dark' | 'light' }) {
  if (subject === 1) return <DividerRun theme={theme} nav />
  if (subject === 2) return <Control className="bo-back bo-sleeve-back"><Sleeve /><span className="bo-mono">BACK TO THE DESK</span><span className="bo-mono bo-key">ESC</span></Control>
  if (subject === 3) return <DividerTab word="RECORDS" han="唱片" heading />
  if (subject === 4) return <div className="bo-spines">{PROFILE.capabilities.map((word, i) => <SpineRow key={word} numeral={numerals[i]} source={`capabilities.${i}`}>{word}</SpineRow>)}</div>
  if (subject === 5) return <div className="bo-contact-spines"><DividerTab word="CONTACT" han="联系" heading compact /><div className="bo-spines">{contacts.map(link => <SpineRow key={link.source} source={link.source}>{link.label}</SpineRow>)}</div></div>
  if (subject === 6) return <div className="bo-row"><DividerRun theme={theme} /><span className="bo-mono bo-key">T</span></div>
  return <ScrollPlace candidate="b" />
}
function C({ subject, theme }: { subject: number; theme: 'dark' | 'light' }) {
  const [current, setCurrent] = useState(0)
  if (subject === 1) return <div className="bo-object-nav">{destinations.map((word, i) => <Control key={word} className="bo-object-choice" state={current === i ? 'present' : 'rest'} onClick={() => setCurrent(i)}><DeskObject kind={objects[i]} /><Word>{word}</Word></Control>)}</div>
  if (subject === 2) return <Control className="bo-back"><DeskObject kind="desk" height={132} /><span className="bo-mono">BACK TO THE DESK</span><span className="bo-mono bo-key">ESC</span></Control>
  if (subject === 3) return <Head word="RECORDS"><DeskObject kind="crate" height={132} /></Head>
  if (subject === 4) return <div className="bo-cup-tracks">{PROFILE.capabilities.map((word, i) => <Control className="bo-cup-track" key={word}><DeskObject kind="cup" height={56} han={numerals[i]} /><span className="bo-word" style={cap(26)} data-source={`capabilities.${i}`}>{word}</span></Control>)}</div>
  if (subject === 5) return <div className="bo-contact"><DeskObject kind="cup" height={96} han="联系" /><div><h2><Word size={34}>CONTACT</Word></h2><PlainLinks /></div></div>
  if (subject === 6) return <Control className="bo-lantern-theme bo-back" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} label="Change theme"><DeskObject kind="lantern" height={132} /><span className="bo-mono"><span data-current={theme === 'dark'}>NIGHT</span> · <span data-current={theme === 'light'}>DAY</span></span><span className="bo-mono bo-key">T</span></Control>
  return <ScrollPlace candidate="c" />
}
function StateStrip({ candidate }: { candidate: Candidate }) {
  return <section className="bo-state-strip" data-state-strip={candidate} aria-label={`${candidate.toUpperCase()} forms in five states`}>
    {states.map(state => <div className="bo-state-row" key={state}><h3 className="bo-mono">{state === 'unavailable' ? 'NOT YET AVAILABLE' : state.toUpperCase()}</h3><div className="bo-state-forms">
      {candidate === 'a' && <><Control state={state} className="bo-disc-choice"><Disc size={96} han="唱片" /><Arm length={120} className="bo-current-arm" /><Word>PROJECTS</Word></Control><Control state={state} className="bo-state-arm"><Arm /><span className="bo-mono">BACK TO THE DESK</span></Control><Control className="bo-plain bo-mono" state={state}>CONTACT</Control></>}
      {candidate === 'b' && <><div className="bo-state-divider" data-state={state}><SleeveBars width={190} count={6} /><DividerTab word="PROJECTS" han="唱片" state={state} /></div><Control state={state} className="bo-state-sleeve"><Sleeve /><span className="bo-mono">BACK TO THE DESK</span></Control><SpineRow state={state} numeral="壹">{PROFILE.capabilities[0]}</SpineRow></>}
      {candidate === 'c' && <><Control state={state} className="bo-object-choice"><DeskObject kind="cup" /><Word>CONTACT</Word></Control><Control state={state} className="bo-state-bamboo" label="Document position"><Bamboo height={140} /></Control><Control className="bo-plain bo-mono" state={state}>CONTACT</Control></>}
    </div></div>)}
  </section>
}
export function Bakeoff() {
  const theme = useSyncExternalStore<'dark' | 'light'>(subscribe, readTheme, () => 'dark')
  return <main className="bakeoff">
    <header className="bo-toolbar"><h1 className="bo-mono">FURNITURE BAKE-OFF · 1u = 1px</h1><ThemeControl /></header>
    <div className="bo-column-labels">{['A · LABEL SIDE', 'B · CRATE ROW', 'C · DESK SET'].map(label => <h2 className="bo-mono" key={label}>{label}</h2>)}</div>
    <div className="bo-grid">{Array.from({ length: 7 }, (_, i) => i + 1).flatMap(subject => (['a', 'b', 'c'] as const).map(candidate => <section className="bo-cell" key={`${candidate}-${subject}`} aria-label={`${candidate.toUpperCase()} subject ${subject}`}>
      <div className={`bo-subject bo-${candidate}-${subject}`} data-candidate={candidate} data-subject={subject} data-crop-box="subject">
        {candidate === 'a' ? <A subject={subject} theme={theme} /> : candidate === 'b' ? <B subject={subject} theme={theme} /> : <C subject={subject} theme={theme} />}
      </div>
    </section>))}</div>
    <div className="bo-states">{(['a', 'b', 'c'] as const).map(candidate => <StateStrip key={candidate} candidate={candidate} />)}</div>
  </main>
}
