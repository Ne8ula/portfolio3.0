'use client'

import { useEffect, useRef, useState } from 'react'

type Mark = { kind: 'side' | 'plain' | 'numeral'; x: number; y: number; radius: number; weight: number; line?: number[] }

export function FocusRecord({ x, y, radius = 16, unit = 1, numeral = false }: { x: number; y: number; radius?: number; unit?: number; numeral?: boolean }) {
  return <g data-focus-record transform={`translate(${x} ${y})`}>
    <circle data-focus-ink r={radius - 1.5 * unit} fill={numeral ? 'none' : 'var(--nd-jadeDeep)'} stroke="var(--nd-jade)" strokeWidth={3 * unit} />
    <circle r={radius - 6.5 * unit} fill="none" stroke={numeral ? 'var(--nd-jade)' : 'var(--nd-bed)'} strokeWidth={unit} />
    {!numeral && <><circle r={radius * .4} fill="none" stroke="var(--nd-bed)" strokeWidth={unit} /><circle data-focus-label r={4 * unit} fill="var(--nd-sheet)" /></>}
  </g>
}

/** The ring follows the actual painted Side, not its caption or plinth's hit box. */
export function FocusRing() {
  const host = useRef<SVGSVGElement>(null)
  const [mark, setMark] = useState<Mark | null>(null)
  useEffect(() => {
    const frame = host.current?.closest('.notes')
    let request = 0, previous = '', focused: Element | null = null
    const tick = () => {
      const target = document.activeElement
      let next: Mark | null = null
      if (target instanceof HTMLElement && target.closest('.notes') === frame && target.matches(':focus-visible') && target.checkVisibility() && (!target.closest('[data-bar]') || target.closest('.notes-record-index')) && !(target.closest('.needle-cue') && frame?.hasAttribute('data-restored-focus'))) {
        const c = Math.min(1, innerHeight / 1080, innerWidth / 1500)
        const cover = target.matches('.notes-record-row,.needle-proof,summary') && target.querySelector('.notes-cover-art')
        const candidateSide = target.querySelector('.player-vinyl') ?? target.closest('.player')?.querySelector('.player-vinyl')
        const side = candidateSide?.checkVisibility() ? candidateSide : null
        if (cover) {
          const numeral = target.querySelector('.notes-tab'), r = (numeral ?? cover).getBoundingClientRect()
          next = numeral ? { kind: 'numeral', x: r.x + r.width / 2, y: r.y + r.height / 2, radius: Math.max(r.width, r.height) / 2 + 8 * c, weight: 3 * c }
            : { kind: 'plain', x: r.right + 24 * c, y: r.y + r.height / 2, radius: 16 * c, weight: 3 * c }
        } else if (side) {
          // Native focus reveals the row, but can leave its Player's ring off-screen.
          if (target !== focused && !target.closest('.notes-topline')) {
            const r = side.getBoundingClientRect(), band = frame?.querySelector('.notes-topline')?.getBoundingClientRect().bottom ?? 0
            if (r.bottom + 10 * c > innerHeight || r.top - 10 * c < band) side.scrollIntoView({ block: 'center', behavior: 'instant' })
          }
          const r = side.getBoundingClientRect()
          next = { kind: 'side', x: r.x + r.width / 2, y: r.y + r.height / 2, radius: r.width / 2 + 6.5 * c, weight: 5 * c }
          const numeral = target.querySelector('.player-number'), tip = target.closest('.player')?.querySelector<SVGGraphicsElement>('[data-stylus]')
          if (numeral && tip) {
            const p = new DOMPoint(0, 15).matrixTransform(tip.getScreenCTM()!), n = numeral.getBoundingClientRect()
            next.line = [p.x, p.y, n.left, n.top + n.height / 2]
          }
        } else {
          const numeral = target.querySelector('[data-part="numeral"]'), r = (numeral ?? target).getBoundingClientRect()
          const radius = numeral ? Math.max(r.width, r.height) / 2 + 8 * c : 16 * c
          next = { kind: numeral ? 'numeral' : 'plain', x: numeral ? r.x + r.width / 2 : r.x - 8 * c - radius, y: r.y + r.height / 2, radius, weight: 3 * c }
        }
      }
      focused = target
      const key = JSON.stringify(next)
      if (key !== previous) { previous = key; setMark(next) }
      request = requestAnimationFrame(tick)
    }
    request = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(request)
  }, [])
  return <svg ref={host} className="notes-focus-ring" aria-hidden="true" data-focus-marker={mark?.kind}>
    {mark && <>
      {mark.kind === 'plain' || mark.kind === 'numeral' ? <FocusRecord x={mark.x} y={mark.y} radius={mark.radius} unit={mark.weight / 3} numeral={mark.kind === 'numeral'} /> : <>
        <circle cx={mark.x} cy={mark.y} r={mark.radius} fill="none" stroke="var(--nd-ink)" strokeWidth={mark.weight + 3} />
        <circle data-focus-ink cx={mark.x} cy={mark.y} r={mark.radius} fill="none" stroke="var(--nd-jade)" strokeWidth={mark.weight} />
        <circle cx={mark.x} cy={mark.y} r={mark.radius - mark.weight * 1.5} fill="none" stroke="var(--nd-jade)" strokeWidth={mark.weight / 3} />
      </>}
      {mark.line && <line x1={mark.line[0]} y1={mark.line[1]} x2={mark.line[2]} y2={mark.line[3]} stroke="var(--nd-jade)" strokeWidth="1.5" />}
    </>}
  </svg>
}
