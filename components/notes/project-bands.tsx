'use client'

import { useEffect, useRef, useState } from 'react'
import { BandRow } from './chrome'

/** The gutter stylus plays the contribution nearest the middle of the viewport. */
export function ContributionBands({ slug, rows }: { slug: string; rows: readonly string[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(-1)
  const [leader, setLeader] = useState<number[] | null>(null)
  useEffect(() => {
    let frame = 0
    const update = () => {
      if (!ref.current) return
      const bands = [...ref.current.querySelectorAll<HTMLElement>('.notes-band')]
      const visible = bands.filter(node => { const r = node.getBoundingClientRect(); return r.top < innerHeight && r.bottom > innerHeight * .15 })
      const row = visible.reduce<HTMLElement | undefined>((nearest, node) => {
        const distance = (item: HTMLElement) => { const r = item.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - innerHeight / 2) }
        return !nearest || distance(node) < distance(nearest) ? node : nearest
      }, undefined)
      setActive(row ? bands.indexOf(row) : -1)
      const tip = document.querySelector('.notes-scroll [data-stylus]')?.getBoundingClientRect()
      const r = row?.getBoundingClientRect()
      setLeader(r && tip && innerWidth >= 768 ? [tip.x + tip.width / 2, tip.y + tip.height / 2, r.right + 8, r.y + r.height / 2] : null)
    }
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update) }
    schedule(); void document.fonts.ready.then(schedule)
    addEventListener('scroll', schedule, { passive: true }); addEventListener('resize', schedule)
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', schedule); removeEventListener('resize', schedule) }
  }, [])
  return <div ref={ref} className="liner-bands" data-own="procgendungeon" id="element">
    {rows.map((title, i) => <div key={title} data-display data-own-row={i}><BandRow number={i + 1} title={title} fact={`projects.${slug}.contributions.${i}`} numeral="end" current={active === i} /></div>)}
    {leader && <svg className="liner-own-leader" aria-hidden="true"><line data-own-leader x1={leader[0]} y1={leader[1]} x2={leader[2]} y2={leader[3]} /></svg>}
  </div>
}
