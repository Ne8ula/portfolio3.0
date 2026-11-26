'use client'

import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useRouter } from 'next/navigation'
import { PROJECTS, type Project } from '@/lib/projects/catalog'
import type { AnchorBox, FeedScene } from '@/components/feed/contract'
import { coverBoxAt, discBoxAt } from '@/components/feed/scene/cover-box'
import { paintCover, prepareCovers } from './covers'
import { Side } from './player'
import { numeralAt } from './labels'
import { siteHref } from './project-route'
import { coverFaceMatrix } from './cover-face'
import './record-flight.css'

let flight: { index: number; take: (scene: FeedScene, done: () => void) => void; fail: () => void } | null = null
export const hasRecordFlight = () => flight !== null
export function takeRecordFlight(scene: FeedScene, index: number, done: () => void) {
  if (!flight || flight.index !== index) return false
  flight.take(scene, done)
  return true
}
export const failRecordFlight = () => flight?.fail()

/** Lives beside the route, so the painted cover is never exchanged for a screenshot. */
export function RecordFlight({ catalogue = PROJECTS, mapHref = siteHref, scoped = false }: { catalogue?: readonly Project[]; mapHref?: (href: string) => string; scoped?: boolean } = {}) {
  const router = useRouter(), [index, setIndex] = useState<number | null>(null)
  const cover = useRef<HTMLCanvasElement>(null), disc = useRef<SVGSVGElement>(null)
  useEffect(() => {
    let frame = 0, routeTimer: ReturnType<typeof setTimeout> | undefined, deadline: ReturnType<typeof setTimeout> | undefined
    let warm = false, stop = () => {}, resume = () => {}
    const clean = () => {
      cancelAnimationFrame(frame); clearTimeout(routeTimer); clearTimeout(deadline)
      flight = null; resume = () => {}
      delete document.documentElement.dataset.recordFlight
      document.querySelectorAll('[data-flight-chosen]').forEach(node => node.removeAttribute('data-flight-chosen'))
      setIndex(null)
    }
    const prefetch = (event: Event) => {
      if (warm || !(event.target instanceof Element) || !event.target.closest('.notes-sleeves')) return
      if (Boolean(event.target.closest('[data-local-flight]')) !== scoped) return
      warm = true; router.prefetch(mapHref('/'))
      void import('@/components/feed/scene/feed-scene').catch(() => {})
      void prepareCovers(catalogue).catch(() => {})
    }
    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || !(event.target instanceof Element)) return
      const link = event.target.closest<HTMLAnchorElement>('.notes-sleeves .notes-record-row')
      if (Boolean(link?.closest('[data-local-flight]')) !== scoped) return
      const selected = catalogue.findIndex(project => link?.getAttribute('href') === `/projects/${project.slug}`)
      const art = link?.querySelector('[data-cover-art]')
      if (!link || !art || selected < 0 || flight) return
      event.preventDefault()
      const project = catalogue[selected]!, notes = mapHref(`/projects/${project.slug}`)
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || innerWidth < 768) { router.push(notes); return }
      const from = art.getBoundingClientRect(), began = performance.now()
      let target = coverBoxAt(innerWidth, innerHeight), source: AnchorBox = from, at = began, duration = 500
      let routed = false, fallback = false, finished = false, face = false, settled = false, scene: FeedScene | null = null, done = () => {}, angle = 0, painted = 0
      const place = (node: HTMLElement | SVGSVGElement, box: AnchorBox) => Object.assign(node.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.right - box.left}px`, height: `${box.bottom - box.top}px` })
      const fail = () => {
        if (fallback) return
        fallback = true; scene = null; clearTimeout(routeTimer); clearTimeout(deadline)
        source = cover.current?.getBoundingClientRect() ?? target
        router.replace(notes, { scroll: false })
      }
      stop = clean
      flight = { index: selected, take: (next, nextDone) => { scene = next; done = nextDone; resume() }, fail }
      link.setAttribute('data-flight-chosen', '')
      document.documentElement.dataset.recordFlight = 'travelling'
      flushSync(() => setIndex(selected))
      if (cover.current) place(cover.current, from)
      void prepareCovers(catalogue).catch(fail)
      // Request before the 300ms deadline; the route still has to commit beneath the flight.
      routeTimer = setTimeout(() => { routed = true; document.documentElement.dataset.recordFlight = 'loading'; router.push(mapHref(`/?record=${project.slug}`), { scroll: false }) }, 180)
      deadline = setTimeout(fail, 8000)
      const step = () => {
        frame = 0
        if (!flight || !cover.current || !disc.current || document.hidden) return
        const now = performance.now()
        if (face) {
          const sleeve = (scene as FeedScene & { info?(): { sleeve?: { theta: number; cover: { x: number; y: number }[] | null } } })?.info?.().sleeve
          if (!sleeve?.cover || sleeve.theta >= 20 || !scene?.busy?.()) { clean(); return }
          const side = target.right - target.left, matrix = coverFaceMatrix(sleeve.cover, side)
          if (matrix) Object.assign(cover.current.style, { left: '0px', top: '0px', transformOrigin: '0 0', transform: `matrix3d(${matrix.join(',')})` })
          frame = requestAnimationFrame(step); return
        }
        if (fallback && !finished) {
          const destination = document.querySelector('.liner-head [data-cover-art], .notes-project [data-cover-art], .notes-document [data-cover-art]')
          if (destination && location.pathname + location.search === notes) { target = destination.getBoundingClientRect(); at = now; duration = 500; finished = true }
        }
        const k = fallback && !finished ? 0 : Math.min(1, (now - at) / duration), t = k * k * (3 - 2 * k)
        const box = Object.fromEntries((['left', 'top', 'right', 'bottom'] as const).map(key => [key, source[key] + (target[key] - source[key]) * t])) as AnchorBox
        place(cover.current, box)
        const px = Math.min(4096, Math.max(3, Math.round((box.right - box.left) * devicePixelRatio)))
        if (painted !== px) {
          cover.current.width = cover.current.height = px
          const ctx = cover.current.getContext('2d')
          if (ctx) paintCover(ctx, project.slug, px, document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', undefined, false, false, catalogue)
          painted = px
        }
        cover.current.style.visibility = 'visible'
        const goalDisc = discBoxAt(innerWidth, innerHeight), goalCover = coverBoxAt(innerWidth, innerHeight)
        const scale = (box.right - box.left) / (goalCover.right - goalCover.left)
        const db = { left: box.left + (goalDisc.left - goalCover.left) * scale, top: box.top + (goalDisc.top - goalCover.top) * scale, right: box.left + (goalDisc.right - goalCover.left) * scale, bottom: box.top + (goalDisc.bottom - goalCover.top) * scale }
        place(disc.current, db)
        angle = ((now - began) / 1800 * Math.PI * 2) % (Math.PI * 2)
        disc.current.style.transform = `rotate(${angle}rad)`
        disc.current.style.visibility = fallback ? 'hidden' : 'visible'
        if (k === 1 && fallback && finished) { clean(); return }
        if (k === 1 && !fallback) {
          document.documentElement.dataset.recordFlight = 'holding'
          // Keep one painted frame at the final box before exchanging the disc.
          if (scene && routed && settled) {
            if (scene.startSleeve && scene.coverBox) {
              scene.resize(0)
              const actual = scene.coverBox(selected)
              const error = Math.max(...(['left', 'top', 'right', 'bottom'] as const).map(key => Math.abs(actual[key] - target[key])))
              if (error > 1) { fail(); frame = requestAnimationFrame(step); return }
              scene.startSleeve(selected, { angle, out: .18 })
              // §8's seam fallback: the scene's different cover painter is hidden until the hinge reaches 20°.
              face = true; clearTimeout(deadline)
              document.documentElement.dataset.recordFlight = 'face'
              disc.current.style.visibility = 'hidden'
              flushSync(done); frame = requestAnimationFrame(step); return
            }
            // An older scene keeps its normal sleeve road instead of leaving the cover stuck.
            flushSync(() => { done(); clean() }); return
          }
        }
        settled = k === 1
        frame = requestAnimationFrame(step)
      }
      resume = () => { if (!frame && !document.hidden) frame = requestAnimationFrame(step) }
      step()
    }
    const visibility = () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0 } else resume() }
    const back = () => stop()
    document.addEventListener('click', click)
    document.addEventListener('pointerover', prefetch, { passive: true })
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('popstate', back)
    return () => { clean(); document.removeEventListener('click', click); document.removeEventListener('pointerover', prefetch); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('popstate', back) }
  }, [router, catalogue, mapHref, scoped])
  return index === null ? null : <div className="notes record-flight" data-record-flight aria-hidden="true">
    <svg ref={disc} viewBox="0 0 200 200" data-flight-disc style={{ visibility: 'hidden' }}><Side size={200} han={numeralAt(index)} hanSize={34} present /></svg>
    <canvas ref={cover} data-flight-cover style={{ visibility: 'hidden' }} />
  </div>
}
