'use client'

import { useEffect, useId, useRef, useState } from 'react'

type Mark = { kind: 'side' | 'sleeve' | 'plain'; x: number; y: number; radius: number; weight: number; clip?: number; line?: number[] }

/** The ring follows the actual painted Side, not its caption or plinth's hit box. */
export function FocusRing() {
  const host = useRef<SVGSVGElement>(null), clip = useId()
  const [mark, setMark] = useState<Mark | null>(null)
  useEffect(() => {
    const frame = host.current?.closest('.notes')
    let request = 0, previous = '', focused: Element | null = null
    const tick = () => {
      const target = document.activeElement
      let next: Mark | null = null
      if (target instanceof HTMLElement && target.closest('.notes') === frame && target.matches(':focus-visible') && target.checkVisibility() && !target.closest('[data-bar]') && !(target.closest('.needle-cue') && frame?.hasAttribute('data-restored-focus'))) {
        const c = Math.min(1, innerHeight / 1080, innerWidth / 1500)
        const cover = target.matches('.notes-record-row,.needle-proof,summary') && target.querySelector('.notes-cover-art')
        const side = target.querySelector('.player-vinyl') ?? target.closest('.player')?.querySelector('.player-vinyl')
        if (cover) {
          const r = cover.getBoundingClientRect(), radius = r.height * .46
          next = { kind: 'sleeve', x: r.right - radius + 20 * c, y: r.top + r.height / 2, radius, weight: 4 * c, clip: r.right }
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
          const css = getComputedStyle(numeral ?? target), line = parseFloat(css.lineHeight) || parseFloat(css.fontSize) * 1.5
          const radius = (numeral ? parseFloat(css.fontSize) * 1.6 : line) / 2
          next = { kind: 'plain', x: numeral ? r.x + r.width / 2 : r.x - 12 * c - radius, y: r.y + r.height / 2, radius, weight: 3 * c }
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
      <defs><clipPath id={clip}><rect x={mark.clip ?? 0} y="0" width="100%" height="100%" /></clipPath></defs>
      <g clipPath={mark.clip === undefined ? undefined : `url(#${clip})`}>
        <circle cx={mark.x} cy={mark.y} r={mark.radius} fill={mark.kind === 'sleeve' ? 'var(--nd-jadeDeep)' : 'none'} stroke="var(--nd-ink)" strokeWidth={mark.weight + 3} />
        <circle data-focus-ink cx={mark.x} cy={mark.y} r={mark.radius} fill="none" stroke="var(--nd-jade)" strokeWidth={mark.weight} />
      </g>
      {mark.line && <line x1={mark.line[0]} y1={mark.line[1]} x2={mark.line[2]} y2={mark.line[3]} stroke="var(--nd-jade)" strokeWidth="1.5" />}
    </>}
  </svg>
}
