'use client'

import { useEffect, useRef } from 'react'
import { NUMERALS } from './labels'
import { TeaLayer } from './tea-layer'
import './tea-tile.css'

export { TeaTile, type TeaTileProps } from './tea-tile-legacy'

export type TeaReadingLayer = 0 | 1 | 2 | 3
const LAYERS = [0, 1, 2, 3] as const
const LABELS = ['Introduction · cup', 'Skills · tray', 'Now · teapot', 'Drain the cup']

type TeaReadingProps = {
  layer: TeaReadingLayer
  home: boolean
  onLayer: (layer: TeaReadingLayer) => void
  onReturn: () => void
}

/** The scene owns the visible passages; this is their transcript and always-available input. */
export function TeaReading({ layer, home, onLayer, onReturn }: TeaReadingProps) {
  const wheelUntil = useRef(0), current = useRef(layer)
  current.current = layer
  const turn = (next: number) => {
    if (document.hidden || document.querySelector('.notes[data-contact-open]')) return
    if (next > 3) { onReturn(); return }
    const value = Math.max(0, next) as TeaReadingLayer
    if (value === current.current) return
    current.current = value
    onLayer(value)
  }
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || document.querySelector('.notes[data-contact-open]')) return
      if (target?.closest('a,button,input,textarea,select,[contenteditable]') && !target.closest('[data-tea-select]')) return
      if (target?.closest('[data-tea-select]') && ['Enter', ' '].includes(event.key)) return
      const down = ['ArrowDown', 'ArrowRight', 'PageDown', ' ', 'Enter'].includes(event.key)
      if (!down && !['ArrowUp', 'ArrowLeft', 'PageUp'].includes(event.key)) return
      event.preventDefault(); turn(current.current + (down ? 1 : -1))
    }
    const wheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < 2 || event.ctrlKey || document.querySelector('.notes[data-contact-open]')) return
      if (event.target instanceof Element && event.target.closest('.needle-chrome,a,input,textarea,select')) return
      event.preventDefault()
      if (performance.now() < wheelUntil.current) return
      wheelUntil.current = performance.now() + 300
      turn(current.current + (event.deltaY > 0 ? 1 : -1))
    }
    window.addEventListener('keydown', key); window.addEventListener('wheel', wheel, { passive: false })
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('wheel', wheel) }
  })
  return <div className="tea-reading" data-tea-reading data-tea-text data-layer={layer + 1} data-home={home} role="region" aria-label="About · sip the tea">
    <div className="notes-visually-hidden" aria-live="polite" aria-atomic="true">
      {LAYERS.map(index => <section key={index} data-tea-layer={index + 1} hidden={index !== layer}>
        {index < 3 ? <TeaLayer index={index} /> : <p>{home ? 'Empty cup.' : 'Draining…'} Return to the desk or choose a previous passage.</p>}
      </section>)}
    </div>
    <div className="tea-reading-controls">
      <nav className="tea-reading-pages" aria-label="Tea passages">{LAYERS.map(index => <button type="button" key={index} data-tea-select={index} aria-current={index === layer ? 'step' : undefined} aria-label={LABELS[index]} onClick={() => turn(index)}><span lang={index < 3 ? 'zh-Hans' : undefined} aria-hidden="true">{index === 3 ? '○' : NUMERALS[index]}</span><span>{['CUP', 'TRAY', 'POT', 'DRAIN'][index]}</span></button>)}</nav>
      <div className="tea-reading-actions">
        <button type="button" data-tea-previous disabled={layer === 0} onClick={() => turn(current.current - 1)}>↑ PREVIOUS</button>
        {layer < 3 && <button type="button" data-tea-sip onClick={() => turn(current.current + 1)}>SIP ↓</button>}
        {layer === 3 && <button type="button" data-tea-return onClick={onReturn}>Back to the desk</button>}
        <a href="/about">READ AS A SHEET</a>
      </div>
      <p className="tea-reading-hint">{layer === 3 ? (home ? 'Empty cup · ↑ to restore' : 'Draining… · ↑ to restore') : 'Scroll to sip.'}</p>
    </div>
  </div>
}
