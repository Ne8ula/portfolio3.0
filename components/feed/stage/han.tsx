'use client'

import { useLayoutEffect, useRef } from 'react'
import type { Anchors } from '../contract'
import { protectSilk, splitSilk, type Point, type SpikeZones } from './silk'

export type SpikeAnchors = Anchors & { fog?: Array<{ points: number[] }>; silk?: Point[][]; zones?: SpikeZones; solids?: Array<{ name: string; left: number; top: number; right: number; bottom: number }> }
export type GetAnchors = () => SpikeAnchors | null

export function Han({ children, className = '', silk = true, anchors }: {
  children: string; className?: string; silk?: boolean; anchors: GetAnchors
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
      for (const polygon of anchors()?.silk ?? []) {
        // Prefer the right edge, as specified for GLASS.
        for (const i of [1, 3, 0, 2]) {
          const p = polygon[i], q = polygon[(i + 1) % 4]
          if (!p || !q || Math.max(p.x, q.x) < box.left || Math.min(p.x, q.x) > box.right || Math.max(p.y, q.y) < box.top || Math.min(p.y, q.y) > box.bottom) continue
          edges.push([{ x: p.x - box.left, y: p.y - box.top }, { x: q.x - box.left, y: q.y - box.top }])
        }
      }
      const original = splitSilk(box.width, box.height, edges, [...children].length)
      const split = node.closest('[data-head="b"]') ? protectSilk(original, box.width, box.height, children) : original
      const path = (points: Point[]) => `M${points.map(p => `${p.x},${p.y}`).join('L')}Z`
      const patches = split.patches.map(path).join(' ')
      node.style.setProperty('--nd-front', `path(evenodd, "M0,0H${box.width}V${box.height}H0Z ${patches}")`)
      node.style.setProperty('--nd-behind', `path("${patches}")`)
      node.dataset.sharp = String(split.sharp)
      node.dataset.softAreas = JSON.stringify(split.patches)
      node.dataset.characterSoft = JSON.stringify(split.characterSoft)
      node.dataset.cellSoft = JSON.stringify(split.cellSoft ?? [])
      node.dataset.split = split.source
      const line = node.querySelector<HTMLElement>('.nd-silk-line')!
      line.style.display = split.line ? 'block' : 'none'
      if (split.line) {
        const [a, b] = split.line
        line.style.cssText = `left:${a.x}px;top:${a.y}px;width:${Math.hypot(b.x - a.x, b.y - a.y)}px;transform:rotate(${Math.atan2(b.y - a.y, b.x - a.x)}rad)`
      }
    }
    update()
    void document.fonts.ready.then(update)
    const observer = new ResizeObserver(update)
    observer.observe(node)
    window.addEventListener('resize', update)
    window.addEventListener('needle-drop:scene', update)
    window.addEventListener('needle-drop:layout', update)
    return () => { live = false; observer.disconnect(); window.removeEventListener('resize', update); window.removeEventListener('needle-drop:scene', update); window.removeEventListener('needle-drop:layout', update) }
  }, [anchors, silk, children])
  return <span ref={ref} className={`nd-han ${className}`} lang="zh-Hans" data-silk="false">
    <span className="nd-han-real">{children}</span>
    {silk && <><span className="nd-han-copy" aria-hidden="true">{children}</span><i className="nd-silk-line" aria-hidden="true" /></>}
  </span>
}
