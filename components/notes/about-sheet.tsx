'use client'

import { useLayoutEffect, useRef } from 'react'
import { PROFILE } from '@/lib/portfolio/profile'
import { NotesFrame } from './chrome'
import { NUMERALS } from './labels'
import { writeWords } from './write-words'
import './about-sheet.css'

function TeaLayer({ index }: { index: number }) {
  const paragraph = PROFILE.about?.[index]
  return <>
    {index === 0 && <header className="tea-head">
      <span className="notes-han" lang="zh-Hans" data-fact="profile.chineseName">{PROFILE.chineseName}</span>
      <h1 data-fact="profile.name">{PROFILE.name}</h1><i aria-hidden="true" />
      <p data-fact="profile.targetRole">{PROFILE.targetRole}</p>
    </header>}
    {index > 0 && <h2 className="tea-label">{index === 1 ? 'SKILLS' : 'NOW'}</h2>}
    {index === 1 && <ul className="tea-capabilities">{PROFILE.capabilities.map((title, i) => <li key={title} data-fact={`profile.capabilities.${i}`}>{title}</li>)}</ul>}
    {paragraph && <p className="tea-paragraph" data-fact={`profile.about.${index}`}>{paragraph}</p>}
  </>
}

type TeaProps = { home?: boolean; instant?: boolean; onLayer?: (layer: number, instant: boolean) => void; onReturn?: () => void }

export function AboutText({ home = true, instant = true, onLayer, onReturn }: TeaProps) {
  const box = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ onLayer, onReturn })
  useLayoutEffect(() => { callbacks.current = { onLayer, onReturn } }, [onLayer, onReturn])
  useLayoutEffect(() => {
    const root = box.current!, layers = [...root.querySelectorAll<HTMLElement>('[data-tea-layer]')]
    let current = 0, lockedUntil = 0, moving = false
    let reveal: ReturnType<typeof setTimeout> | undefined, finish: ReturnType<typeof setTimeout> | undefined, undo: (() => void) | undefined
    const show = (write = false) => {
      undo?.(); undo = undefined
      layers.forEach((node, i) => { node.style.visibility = i === current ? 'visible' : 'hidden'; node.inert = i !== current })
      root.dataset.layer = String(current + 1)
      root.querySelectorAll('[data-tea-select]').forEach((node, i) => node.setAttribute('aria-current', String(i === current)))
      if (write && home) undo = writeWords(layers[current], 0, 200)
    }
    const settle = () => {
      clearTimeout(reveal); clearTimeout(finish); moving = false; root.dataset.sipping = 'false'; show()
    }
    const turn = (next: number) => {
      if (!home || document.hidden || document.querySelector('.notes[data-contact-open]')) return
      if (moving) { settle(); callbacks.current.onLayer?.(current + 1, true); return }
      if (next > 3) { callbacks.current.onReturn?.(); return }
      next = Math.max(0, next)
      if (next === current) return
      const down = next > current, jump = Math.abs(next - current) !== 1
      current = next; lockedUntil = performance.now() + 600
      const cut = jump || matchMedia('(prefers-reduced-motion: reduce)').matches
      callbacks.current.onLayer?.(current + 1, cut)
      if (cut) { show(); return }
      moving = true; root.dataset.sipping = 'true'
      layers.forEach(node => { node.style.visibility = 'hidden'; node.inert = true })
      reveal = setTimeout(() => show(true), down ? 950 : 450)
      finish = setTimeout(settle, down ? 1150 : 600)
    }
    const key = (event: KeyboardEvent) => {
      const control = event.target instanceof Element && event.target.closest('[data-tea-select]')
      if (!home || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.target instanceof Element && event.target.closest('a,button,input,textarea,select,[contenteditable]') && !control) return
      if (control && ['Enter', ' '].includes(event.key)) return
      const down = ['ArrowDown', 'ArrowRight', ' ', 'PageDown', 'Enter'].includes(event.key)
      if (!down && !['ArrowUp', 'ArrowLeft', 'PageUp'].includes(event.key)) return
      event.preventDefault(); turn(current + (down ? 1 : -1))
      root.querySelector<HTMLElement>(`[data-tea-select="${current}"]`)?.focus({ preventScroll: true })
    }
    const wheel = (event: WheelEvent) => {
      if (!home || document.querySelector('.notes[data-contact-open]') || Math.abs(event.deltaY) < 2) return
      event.preventDefault()
      if (performance.now() < lockedUntil) return
      lockedUntil = performance.now() + 600
      turn(current + (event.deltaY > 0 ? 1 : -1))
    }
    const click = (event: MouseEvent) => {
      const target = event.target as Element, select = target.closest<HTMLElement>('[data-tea-select]')
      if (select) turn(Number(select.dataset.teaSelect))
      else if (!target.closest('a,button')) turn(current + 1)
    }
    const visibility = () => { if (document.hidden) settle() }
    show(!instant); if (!instant) finish = setTimeout(settle, 200)
    window.addEventListener('keydown', key); window.addEventListener('wheel', wheel, { passive: false }); root.addEventListener('click', click)
    document.addEventListener('visibilitychange', visibility)
    return () => { clearTimeout(reveal); clearTimeout(finish); undo?.(); window.removeEventListener('keydown', key); window.removeEventListener('wheel', wheel); root.removeEventListener('click', click); document.removeEventListener('visibilitychange', visibility) }
  }, [home, instant])
  return <div ref={box} className="tea-text" data-tea-text data-layer="1" data-home={home} inert={!home || undefined} role="region" aria-label="About · sip the tea">
    {[0, 1, 2, 3].map(index => <section className="tea-layer" key={index} data-tea-layer={index + 1} inert={index !== 0 || undefined} style={{ visibility: index === 0 ? 'visible' : 'hidden' }}>
      {index < 3 ? <TeaLayer index={index} /> : <button type="button" className="tea-label" onClick={onReturn}>BACK TO THE DESK</button>}
    </section>)}
    <nav className="tea-pages" aria-label="Tea layers">{[0, 1, 2, 3].map(index => <button type="button" key={index} data-tea-select={index} aria-label={index === 3 ? 'Empty cup' : `Tea layer ${index + 1}`} aria-current={index === 0}>{index === 3 ? '○' : NUMERALS[index]}</button>)}</nav>
  </div>
}

export function AboutSheet({ noWebGL = false }: { noWebGL?: boolean }) {
  return <NotesFrame current="ABOUT" noWebGL={noWebGL}>
    <main className="about-sheet" data-about-sheet>
      <div className="about-plate" aria-hidden="true">{(['dark', 'light'] as const).map(theme => <img key={theme} data-about-theme={theme} src={`/v4/plate-about-${theme}.png`} width="960" height="1080" alt="" />)}</div>
      <div className="about-panes">{[0, 1, 2].map(index => <section className="about-pane" key={index} data-tea-layer={index + 1}><TeaLayer index={index} /></section>)}</div>
    </main>
  </NotesFrame>
}
