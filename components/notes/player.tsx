'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { leadInRadii } from './lead-in'
import './player.css'

export type PlayerState = 'rest' | 'hover' | 'focus' | 'present' | 'unavailable'
const ink = (token: string) => `var(--nd-${token})`
// Past the widest plinth: a 1499 px viewport over the .683 px unit floor is 2195u.
const LEAD_IN_REACH = 2400
export const bandRadius = (band: number, count: number) => .96 - .32 * (band + .5) / count

/** Candidate A's drawing, moved unchanged except the specified small counterweight. */
export function ArmDrawing({ length, small = false, clearance = false }: { length: number; small?: boolean; clearance?: boolean }) {
  return <g>
    <rect x={small ? 7 : 1} y={small ? 12 : 7} width={small ? 16 : 22} height={small ? 20 : 30} fill={ink('ink')} />
    <path d={small ? 'M11 14v16m8-16v16' : 'M7 9v26m10-26v26'} fill="none" stroke={ink('rule')} />
    <circle cx="32" cy="22" r="10" fill={ink('topShade')} />
    <circle cx="32" cy="22" r="6" fill={ink('sheet')} />
    <path d={`M29 19.5 H${length - 22} V24.5 H29 Z`} fill={ink('sheet')} stroke={ink('ink')} />
    <path d={`M${length - 47} 14v16m-5-16h10`} fill="none" stroke={ink('row')} />
    <g transform={`translate(${length - 18} 22) rotate(-68)`}>
      <path d="M-7-12H7V12H-7Z" fill={ink('sheet')} />
      <path d="M-4-7v11h8" fill="none" stroke={ink('ink')} />
      <rect data-stylus={clearance ? undefined : true} x="-3" y="12" width="6" height="6" fill={ink('warm')} />
    </g>
  </g>
}

export function Side({ size, han = '', hanSize = 22, labelFact, word = '', pressing, bands = 0, band = -1, onPlinth = false, present = false }: { size: number; han?: string; hanSize?: number; labelFact?: string; word?: string; pressing?: 'dark' | 'light'; bands?: number; band?: number; onPlinth?: boolean; present?: boolean }) {
  const c = size / 2
  const [characters, figures] = han.split(' ')
  return <g data-form="side" data-device="label-side" data-pressing={pressing} data-present={present} data-on-plinth={onPlinth}>
    {onPlinth && <circle cx={c} cy={c} r={c * 1.06} fill={ink('ink')} />}
    <circle className="player-vinyl" cx={c} cy={c} r={c - .75} />
    <circle className="player-rim" cx={c} cy={c} r={c * .97} fill="none" strokeWidth={size * .03} />
    {bands > 0 && Array.from({ length: bands }, (_, i) => <circle data-band={i} key={i} cx={c} cy={c} r={c * bandRadius(i, bands)} fill="none" stroke={ink(i === band ? 'jade' : 'jadeDeep')} strokeWidth={c * .32 / bands} />)}
    {(bands ? Array.from({ length: bands - 1 }, (_, i) => .96 - .32 * (i + 1) / bands) : [.94, .86, .80, .68]).map(r => <circle className="player-groove" key={r} cx={c} cy={c} r={c * r} fill="none" strokeWidth={bands ? 2 : 1.5} />)}
    <circle cx={c} cy={c} r={c * .62} fill="none" stroke={ink('ink')} strokeWidth={size * .02} />
    <circle data-label-circle className="player-label" cx={c} cy={c} r={c * .56} />
    {(han || word) && <text data-control-text="label" data-fact={labelFact} className={word || /^\d+$/.test(han) ? 'player-mono player-label-text' : 'player-han player-label-text'} lang={han ? 'zh-Hans' : undefined} x={c} y={c} fontSize={word ? 13 : /^\d+$/.test(han) ? hanSize * .8 : hanSize} dominantBaseline="central" textAnchor="middle">{figures ? <><tspan x={c} y={c - hanSize * .29} fontSize={Math.min(hanSize * .82, size * .47 / characters!.length)}>{characters}</tspan><tspan x={c} y={c + hanSize * .43} fontSize={hanSize * .46} fontFamily="var(--font-mono), monospace">{figures}</tspan></> : han || word}</text>}
  </g>
}

/** Solve the real warm stylus centre, not the headshell origin, against a groove. */
export function armPose(size: number, radius: number, loose = false, scroll = false) {
  // The compact plinth keeps the full 16×20 counterweight inside its 12u margin.
  const px = scroll ? size * .5 : size * 1.16, py = scroll ? size * .5 - 76 : size * (loose ? .30 : size < 96 ? .28 : .16)
  const dy = 15 * Math.sin(22 * Math.PI / 180)
  const lever = scroll ? 76 : loose ? Math.hypot(70 + 15 * Math.cos(22 * Math.PI / 180), dy) : size * .5
  const length = loose ? 120 : 50 + Math.sqrt(lever ** 2 - dy ** 2) - 15 * Math.cos(22 * Math.PI / 180)
  const dx = length - 50 + 15 * Math.cos(22 * Math.PI / 180)
  const distance = Math.hypot(px - size / 2, py - size / 2)
  const angle = Math.atan2(size / 2 - py, size / 2 - px) - Math.acos(Math.max(-1, Math.min(1, (distance ** 2 + lever ** 2 - radius ** 2) / (2 * distance * lever)))) - Math.atan2(dy, dx)
  return { px, py, length, angle: angle * 180 / Math.PI, x: px + dx * Math.cos(angle) - dy * Math.sin(angle), y: py + dx * Math.sin(angle) + dy * Math.cos(angle) }
}
export function Arm({ size, radius, lowered = false, loose = false, scroll = false, clearance = false }: { size: number; radius: number; lowered?: boolean; loose?: boolean; scroll?: boolean; clearance?: boolean }) {
  const pose = armPose(size, radius, loose, scroll)
  // The lead-in's knock-out: the same silhouette, 8u wider all round, in the plinth's own tone.
  if (clearance) return <g data-groove-clearance transform={`translate(${pose.px} ${pose.py}) rotate(${pose.angle}) translate(-32 -22)`}><ArmDrawing length={pose.length} small={!loose && size < 160} clearance /></g>
  return <g data-form="arm" data-device="tonearm" data-pose={lowered ? 'lowered' : 'parked'} data-tip-x={pose.x} data-tip-y={pose.y} transform={`translate(${pose.px} ${pose.py}) rotate(${pose.angle}) translate(-32 -22)`}><ArmDrawing length={pose.length} small={!loose && size < 160} /></g>
}

export function ChoiceArm({ index }: { index: number }) {
  if (index < 0) return null
  const seat = index
  return <svg className="player-choice-arm" width="64" height="64" viewBox="0 0 96 96" style={{ '--choice': seat, '--choice-column': seat % 2, '--choice-row': Math.floor(seat / 2) } as CSSProperties} data-device="choosing-arm"><Arm size={96} radius={48 * (index < 0 ? 1.12 : .8)} lowered={index >= 0} loose /></svg>
}
export function LooseSide({ han, hanSize = 22, labelFact, word, caption, captionFact, current = false, href, onClick, pressing, state = 'rest', size = 96 }: { han?: string; hanSize?: number; labelFact?: string; word?: string; caption?: ReactNode; captionFact?: string; current?: boolean; href?: string; onClick?: () => void; pressing?: 'dark' | 'light'; state?: PlayerState; arm?: boolean; size?: number }) {
  const [engaged, setEngaged] = useState(false)
  const present = current || state === 'present'
  const lowered = state !== 'unavailable' && (engaged || state === 'hover' || state === 'focus' || present)
  const content = <><svg className="player-loose-picture" width={size} height={size} viewBox="0 0 96 96" data-device="loose-side"><Side size={96} han={han} hanSize={hanSize} labelFact={labelFact} word={word} pressing={pressing} present={lowered} /></svg>{caption && <span className="player-caption" data-control-text="caption" data-fact={captionFact}>{caption}</span>}{state === 'unavailable' && <span className="player-not-yet player-mono" data-control-text="caption">NOT YET PRESSED</span>}</>
  const props = { className: 'player-loose', style: { '--loose-size': size } as CSSProperties, 'data-device': 'side-control', 'data-state': present ? 'present' : state, 'data-pressing': pressing, onClick, onPointerEnter: () => setEngaged(true), onPointerLeave: () => setEngaged(false), onFocus: () => setEngaged(true), onBlur: () => setEngaged(false) }
  return href && state !== 'unavailable' ? <a {...props} href={href} aria-current={present ? 'page' : undefined}>{content}</a> : <button {...props} type="button" disabled={state === 'unavailable'} aria-pressed={present}>{content}</button>
}

/** A plinth carries its Side's lead-in grooves across its whole face (amendment 04 §1), server-rendered. */
export function Plinth({ size, margin, han, hanSize, labelFact, word, bands, band, lowered }: { size: number; margin: number; han?: string; hanSize?: number; labelFact?: string; word?: string; bands?: number; band?: number; lowered: boolean }) {
  return <svg className="player-plinth" width="100%" height="100%" data-form="plinth" data-device="player-body">
    <rect className="player-body" x=".75" y=".75" width="calc(100% - 1.5px)" height="calc(100% - 1.5px)" />
    <g className="player-hardware" style={{ '--side': size, '--margin': margin } as CSSProperties}>
      <g data-lead-in>{leadInRadii(size, LEAD_IN_REACH).map(r => <circle key={r} cx={size / 2} cy={size / 2} r={r} />)}</g>
      <Side size={size} han={han} hanSize={hanSize} labelFact={labelFact} word={word} bands={bands} band={band} onPlinth present={lowered} />
    </g>
    <rect className="player-outline" x=".75" y=".75" width="calc(100% - 1.5px)" height="calc(100% - 1.5px)" />
  </svg>
}
export function Player({ children, size = 132, margin = 20, han, hanSize = 30, labelFact, word, bands = 0, band = -1, current = false, state = 'rest', className = '', section }: { children: ReactNode; size?: number; margin?: number; han?: string; hanSize?: number; labelFact?: string; word?: string; bands?: number; band?: number; current?: boolean; state?: PlayerState; className?: string; section?: string }) {
  const [hover, setHover] = useState(false)
  const [present, setPresent] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!section) return
    const update = () => {
      const heads = [...document.querySelectorAll<HTMLElement>('.notes-page [data-section-player]')].filter(node => node.checkVisibility())
      const active = heads.filter(node => node.getBoundingClientRect().top <= innerHeight * .4).at(-1) ?? heads[0]
      setPresent(active === ref.current)
    }
    update(); addEventListener('scroll', update, { passive: true }); addEventListener('resize', update)
    return () => { removeEventListener('scroll', update); removeEventListener('resize', update) }
  }, [section])
  const lowered = state !== 'unavailable' && (current || present || hover || ['hover', 'focus', 'present'].includes(state))
  return <div ref={ref} className={`player ${className}`} data-device="player" data-state={state} data-lowered={lowered} data-section-player={section} data-section-han={han} style={{ '--side': size, '--margin': margin } as CSSProperties} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setHover(false) }}>
    <Plinth size={size} margin={margin} han={han} hanSize={hanSize} labelFact={labelFact} word={word} bands={bands} band={band} lowered={lowered || band >= 0} />
    <div className="player-legends" data-device="plinth-legends">{children}</div>
  </div>
}
export function SectionHead({ word, han = '', levelOne = false, heading: Heading = 'h2', id, section = true }: { word: string; han?: string; levelOne?: boolean; heading?: 'h1' | 'h2'; id?: string; section?: boolean }) {
  return <Player han={han} className={`player-head ${levelOne ? 'player-level-one' : ''}`} section={section ? word : undefined}><Heading id={id} data-control-text="legend">{word}</Heading>{levelOne && <i className="player-title-rule" aria-hidden="true" />}</Player>
}
export type PlayerRow = { title: string; fact?: string; href?: string }
export function ListPlayer({ rows, title, han = '', hanSize = 30, labelFact, activeBand = -1, section = true, compact = false, tight = false, size = 200, footer }: { rows: readonly PlayerRow[]; title?: string; han?: string; hanSize?: number; labelFact?: string; activeBand?: number; section?: boolean; compact?: boolean; tight?: boolean; size?: number; footer?: ReactNode }) {
  const [hoveredBand, setBand] = useState(-1)
  const band = hoveredBand < 0 ? activeBand : hoveredBand
  return <Player size={size} margin={tight ? 16 : 28} han={han} hanSize={hanSize} labelFact={labelFact} bands={rows.length} band={band} current={activeBand >= 0} className={`player-list ${compact ? 'player-link-list' : ''} ${tight ? 'player-tight' : ''}`} section={section ? title ?? 'CAPABILITIES' : undefined}>
    {title && <h2 data-control-text="legend">{title}</h2>}
    <div className="player-rows">{rows.map((row, i) => {
      const content = <><span className="player-number" data-part="numeral" data-control-text="legend" lang="zh-Hans">{['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'][i]}</span><span className="player-row-word" data-control-text="legend" data-fact={row.fact}>{row.title}</span></>
      const props = { className: 'player-row', 'data-row': i, 'data-current': band === i, onPointerEnter: () => setBand(i), onPointerLeave: () => setBand(-1), onFocus: () => setBand(i), onBlur: () => setBand(-1) }
      return row.href ? <a {...props} key={row.title} href={row.href}>{content}</a> : <div {...props} key={row.title} tabIndex={0}>{content}</div>
    })}</div>
    {footer}
  </Player>
}

export function ScrollSide({ progress, labels, active, onChange }: { progress: number; labels: readonly string[]; active: number; onChange: (progress: number) => void }) {
  const label = labels[active] ?? ''
  return <div className="player-scroll" data-device="scroll-side" role="slider" tabIndex={0} aria-label="Document position" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-valuetext={label || `${Math.round(progress * 100)}%`}
    onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); const box = event.currentTarget.getBoundingClientRect(); onChange(Math.max(0, Math.min(1, (event.clientY - box.top) / box.height))) }}
    onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) { const box = event.currentTarget.getBoundingClientRect(); onChange(Math.max(0, Math.min(1, (event.clientY - box.top) / box.height))) } }}
    onKeyDown={event => { if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return; event.preventDefault(); onChange(event.key === 'Home' ? 0 : event.key === 'End' ? 1 : Math.max(0, Math.min(1, progress + (event.key === 'ArrowUp' ? -.05 : .05)))) }}>
    <svg width="100" height="132" viewBox="-18 -68 100 132" overflow="visible"><Side size={64} han={label.length < 3 ? label : ''} hanSize={16} bands={Math.max(1, labels.length)} band={active} onPlinth={false} present /><Arm size={64} radius={32 * (.96 - .32 * progress)} lowered scroll /></svg>
  </div>
}
