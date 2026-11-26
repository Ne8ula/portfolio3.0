'use client'

import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useRouter } from 'next/navigation'
import type { SceneEvent } from '../contract'
import { PROJECTS, type Project } from '@/lib/projects/catalog'
import { siteHref } from '@/components/notes/project-route'
import { listLayout } from '@/components/notes/list-layout'
import { ProjectsListing } from '@/components/notes/projects-listing'

export const dealToProjects = () => window.dispatchEvent(new Event('needle-drop:list'))

/** Measure the actual list markup, not a second approximation of its layout. */
export function ListReturn({ catalogue = PROJECTS, mapHref = siteHref }: { catalogue?: readonly Project[]; mapHref?: (href: string) => string } = {}) {
  const router = useRouter(), probe = useRef<HTMLDivElement>(null)
  const [measuring, setMeasuring] = useState(false)
  useEffect(() => {
    let pending = false, swap = 0
    const route = () => { router.push(mapHref('/projects')); }
    const request = () => {
      if (pending) return
      const scene = window.__nd?.scene
      if (!scene?.dealToList || matchMedia('(prefers-reduced-motion: reduce)').matches) { route(); return }
      flushSync(() => setMeasuring(true))
      const canvas = document.querySelector('.needle-canvas')!.getBoundingClientRect()
      const boxes = [...probe.current!.querySelectorAll('[data-cover-art]')].map(cover => {
        const rect = cover.getBoundingClientRect()
        return { left: rect.left - canvas.left, top: rect.top - canvas.top, right: rect.right - canvas.left, bottom: rect.bottom - canvas.top }
      })
      const { columns, firstRowOnly } = listLayout(catalogue.length)
      const targets = firstRowOnly ? boxes.slice(0, columns) : boxes
      const firstRowFits = !firstRowOnly || targets.every(b => Math.abs(b.top - targets[0]!.top) < 1)
      const visible = boxes.length === catalogue.length && firstRowFits && targets.every(b => b.left >= 0 && b.top >= 0 && b.right <= canvas.width && b.bottom <= canvas.height && b.right > b.left && b.bottom > b.top)
      if (!visible) { route(); return }
      pending = true
      if (!scene.dealToList(targets, firstRowOnly ? { firstRow: true } : undefined)) { pending = false; route() }
    }
    const landed = (event: Event) => {
      const detail = (event as CustomEvent<SceneEvent>).detail
      // The event precedes the landing print; never unmount its scene in that task.
      if (pending && detail.type === 'deal' && detail.phase === 'landed' && !swap) swap = requestAnimationFrame(route)
    }
    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || !(event.target instanceof Element)) return
      const link = event.target.closest<HTMLAnchorElement>('[data-nd-stage] a[href="/projects"]')
      if (!link) return
      event.preventDefault(); event.stopImmediatePropagation(); request()
    }
    router.prefetch(mapHref('/projects'))
    addEventListener('needle-drop:list', request); addEventListener('needle-drop:scene', landed)
    // Bubble lets the contact controller close its object before the deal begins.
    addEventListener('click', click)
    return () => { cancelAnimationFrame(swap); removeEventListener('needle-drop:list', request); removeEventListener('needle-drop:scene', landed); removeEventListener('click', click) }
  }, [router, catalogue, mapHref])
  return measuring ? <div ref={probe} className="notes notes-document-frame" data-list-probe aria-hidden="true" inert style={{ position: 'fixed', inset: 0, visibility: 'hidden', pointerEvents: 'none', overflow: 'hidden' }}><div className="notes-page"><div className="notes-document-content"><ProjectsListing catalogue={catalogue} /></div></div></div> : null
}
