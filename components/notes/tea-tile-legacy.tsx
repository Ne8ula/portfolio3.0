'use client'

import { useEffect, useRef } from 'react'
import type { AnchorBox } from '@/components/feed/contract'
import { cartridgeFace, type FaceQuad } from './cartridge-face'
import { TeaLayer } from './tea-layer'
import type { TeaReadingLayer } from './tea-tile'
import './tea-tile-legacy.css'

const LAYERS = [0, 1, 2, 3] as const
export type TeaTileProps = {
  corners: FaceQuad | null
  layer: TeaReadingLayer
  home: boolean
  onLayer: (layer: TeaReadingLayer) => void
  onLines: (layer: TeaReadingLayer, boxes: AnchorBox[]) => void
  onReturn: () => void
}

/** Compatibility for the fixed-corner evidence fixture, not the live tea path. */
export function TeaTile({ corners, layer, home, onLayer, onLines, onReturn }: TeaTileProps) {
  const root = useRef<HTMLDivElement>(null)
  const face = corners && cartridgeFace(corners, 600, 400)
  useEffect(() => {
    const node = root.current
    if (!node) return
    let disposed = false
    const sent = new Map<number, string>()
    const measure = () => {
      if (disposed) return
      const transform = node.style.transform
      const measured: AnchorBox[][] = []
      // Ranges must be measured in the legacy face's 600 × 400 units, before projection.
      node.style.transform = 'none'
      try {
        const origin = node.getBoundingClientRect()
        for (const section of node.querySelectorAll('[data-tea-layer]')) {
          const boxes: AnchorBox[] = []
          for (const text of section.querySelectorAll('[data-fact], h2, [data-empty]')) {
            const range = document.createRange()
            range.selectNodeContents(text)
            for (const r of range.getClientRects()) if (r.width && r.height) boxes.push({ left: r.left - origin.left, top: r.top - origin.top, right: r.right - origin.left, bottom: r.bottom - origin.top })
          }
          measured.push(boxes)
        }
      } finally { node.style.transform = transform }
      measured.forEach((boxes, index) => {
        const key = JSON.stringify(boxes)
        if (sent.get(index) !== key) { sent.set(index, key); onLines(LAYERS[index], boxes) }
      })
    }
    const observer = new ResizeObserver(measure)
    void document.fonts.ready.then(() => { if (!disposed) { measure(); observer.observe(node) } })
    document.fonts.addEventListener('loadingdone', measure)
    return () => { disposed = true; observer.disconnect(); document.fonts.removeEventListener('loadingdone', measure) }
  }, [onLines])
  const turn = (direction: number) => onLayer(Math.max(0, Math.min(3, layer + direction)) as TeaReadingLayer)
  return <div ref={root} className="tea-tile-legacy" data-tea-tile data-layer={layer + 1} data-home={home} inert={!home || !face || undefined} style={{ transform: face?.transform, visibility: home && face ? 'visible' : 'hidden' }} onKeyDown={event => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
    event.preventDefault(); turn(['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1)
  }}>
    {LAYERS.map(index => <section key={index} data-tea-layer={index + 1} inert={index !== layer || undefined} style={{ visibility: index === layer && home && face ? 'visible' : 'hidden' }}>
      {index < 3 ? <TeaLayer index={index} /> : <p data-empty>Empty cup. Back to the desk.</p>}
    </section>)}
    <nav aria-label="Legacy tea passages">{LAYERS.map(index => <button type="button" key={index} data-tea-select={index} aria-current={index === layer ? 'step' : undefined} onClick={() => onLayer(index)}>{['CUP', 'TRAY', 'POT', 'EMPTY'][index]}</button>)}<button type="button" onClick={onReturn}>Back to the desk</button></nav>
  </div>
}
