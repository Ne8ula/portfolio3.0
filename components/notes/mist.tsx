'use client'

import { useEffect, useRef, useState } from 'react'
import { letteringLines } from '@/components/feed/stage/header-layout'
import type { AnchorBox } from '@/components/feed/contract'
import './mist.css'

/** ASK's paper follows only its words; the room and its objects stay uncovered. */
export function Mist({ ask = false }: { ask?: boolean; onClose?: () => void }) {
  const node = useRef<HTMLDivElement>(null)
  const [rects, setRects] = useState<AnchorBox[]>([])
  useEffect(() => {
    const host = node.current?.closest('.notes'), content = host?.querySelector<HTMLElement>('.needle-column, .notes-ask')
    if (!ask || !host || !content) return
    let frame = 0
    const measure = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => { frame = 0; setRects(host.hasAttribute('data-contact-open') ? [] : letteringLines(content)) })
    }
    const observer = new MutationObserver(measure), resize = new ResizeObserver(measure)
    observer.observe(content, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'data-open'] })
    observer.observe(host, { attributes: true, attributeFilter: ['data-ask-phase', 'data-contact-open'] })
    resize.observe(content); window.addEventListener('resize', measure); content.addEventListener('scroll', measure); measure()
    void document.fonts.ready.then(measure)
    return () => { cancelAnimationFrame(frame); observer.disconnect(); resize.disconnect(); window.removeEventListener('resize', measure); content.removeEventListener('scroll', measure) }
  }, [ask])
  return <div ref={node} className="notes-mist notes-ask-plate" data-mist data-open={ask} aria-hidden="true">{ask && rects.map((box, index) => <i key={index} style={{ left: box.left, top: box.top, width: box.right - box.left, height: box.bottom - box.top }} />)}</div>
}
