'use client'

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { snapshotBody, turnInsertBody } from './insert-turn'
import { fitInsertCopy } from './insert-scroll'

/** Server HTML stays the whole pressing; script gives its index the sleeve's leaf. */
export function PrintedParts({ children, whole = false }: { children: ReactNode; whole?: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  const [part, setPart] = useState<number | null>(null)
  const current = useRef<number | null>(null)
  const pending = useRef<{ body: HTMLElement; part: number } | null>(null)
  const land = useRef<(() => void) | undefined>(undefined)
  useEffect(() => {
    if (whole) return
    const host = root.current!, nav = host.parentElement!.querySelector<HTMLElement>('.insert-index')!
    const select = (next: number) => {
      if (next === current.current) return
      land.current?.()
      const panel = current.current === null ? null : host.querySelector<HTMLElement>(`[data-track="${current.current}"] .insert-copy`)
      pending.current = panel && !matchMedia('(prefers-reduced-motion: reduce)').matches ? { body: snapshotBody(panel), part: current.current! } : null
      current.current = next; setPart(next)
    }
    const hash = () => select(Math.max(0, Math.min(4, Number(location.hash.match(/^#track-([1-5])$/)?.[1] ?? 1) - 1)))
    const click = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#track-"]')
      if (!link) return
      event.preventDefault(); history.replaceState(null, '', link.hash); hash()
    }
    hash(); nav.addEventListener('click', click); window.addEventListener('hashchange', hash)
    return () => { nav.removeEventListener('click', click); window.removeEventListener('hashchange', hash); land.current?.() }
  }, [whole])
  useLayoutEffect(() => {
    if (part === null || !root.current) return
    const panel = root.current.querySelector<HTMLElement>(`[data-track="${part}"] .insert-copy`)!
    const fit = fitInsertCopy(panel), turn = pending.current
    pending.current = null
    if (turn) land.current = turnInsertBody(panel.parentElement!, turn.body, panel, turn.part, part)
    return () => { fit(); land.current?.() }
  }, [part])
  return <div ref={root} className="insert-parts printed-parts" data-part={part ?? undefined}>{children}</div>
}
