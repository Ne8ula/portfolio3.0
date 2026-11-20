'use client'

import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import type { Anchors } from '../contract'
import { splitSilk, type Point, type SpikeZones } from './silk'

export type SpikeAnchors = Anchors & { silk?: Point[][]; zones?: SpikeZones }
export type GetAnchors = () => SpikeAnchors | null

export function Han({ children, className = '', silk = true, fixed = false, anchors }: {
  children: string; className?: string; silk?: boolean; fixed?: boolean; anchors: GetAnchors
}) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    node.dataset.silk = 'false'
    if (!silk) return
    let live = true
    const update = () => {
      if (!live) return
      const box = node.getBoundingClientRect(), u = innerHeight / 1080
      const em = parseFloat(getComputedStyle(node).fontSize)
      const treated = em / u >= 95.9
      node.dataset.silk = String(treated)
      if (!treated) return
      const edges: [Point, Point][] = []
      if (!fixed) for (const polygon of anchors()?.silk ?? []) {
        // Prefer the right edge, as specified for GLASS.
        for (const i of [1, 3, 0, 2]) {
          const p = polygon[i], q = polygon[(i + 1) % 4]
          if (!p || !q || Math.max(p.x, q.x) < box.left || Math.min(p.x, q.x) > box.right || Math.max(p.y, q.y) < box.top || Math.min(p.y, q.y) > box.bottom) continue
          edges.push([{ x: p.x - box.left, y: p.y - box.top }, { x: q.x - box.left, y: q.y - box.top }])
        }
      }
      const split = splitSilk(box.width, box.height, edges)
      const polygon = (points: Point[]) => `polygon(${points.map(p => `${p.x}px ${p.y}px`).join(',')})`
      node.style.setProperty('--nd-front', polygon(split.front))
      node.style.setProperty('--nd-behind', polygon(split.back))
      node.dataset.sharp = String(split.sharp)
      node.dataset.split = split.source
      const [a, b] = split.line, length = Math.hypot(b.x - a.x, b.y - a.y), extend = .4 * em
      const line = node.querySelector<HTMLElement>('.nd-silk-line')!
      line.style.cssText = `left:${a.x - (b.x - a.x) / length * extend}px;top:${a.y - (b.y - a.y) / length * extend}px;width:${length + 2 * extend}px;transform:rotate(${Math.atan2(b.y - a.y, b.x - a.x)}rad)`
    }
    update()
    void document.fonts.ready.then(update)
    const observer = new ResizeObserver(update)
    observer.observe(node)
    window.addEventListener('resize', update)
    window.addEventListener('needle-drop:scene', update)
    return () => { live = false; observer.disconnect(); window.removeEventListener('resize', update); window.removeEventListener('needle-drop:scene', update) }
  }, [anchors, fixed, silk, children])
  return <span ref={ref} className={`nd-han ${className}`} lang="zh-Hans" data-silk="false" style={{ '--nd-sharp': .62 } as CSSProperties}>
    <span className="nd-han-real">{children}</span>
    {silk && <><span className="nd-han-copy" aria-hidden="true">{children}</span><i className="nd-silk-line" aria-hidden="true" /></>}
  </span>
}
