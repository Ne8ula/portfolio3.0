'use client'

import { useEffect, useRef, type CSSProperties } from 'react'
import type { AnchorBox } from '@/components/feed/contract'
import { PROFILE } from '@/lib/portfolio/profile'
import { cartridgeFace, type FaceQuad } from './cartridge-face'
import { NUMERALS } from './labels'
import './tea-tile.css'

// shortcut: 0.85u bounds the fixed TEA pose's least scale; recheck if that lens changes.
export const teaLayoutScale = (width: number, height: number) => .85 * Math.min(height / 1080, width / 1500)

type Layer = 0 | 1 | 2 | 3
type TeaTileProps = {
  corners: FaceQuad | null
  layer: Layer
  home: boolean
  busy?: boolean
  onLayer?: (layer: Layer) => void
  onReturn?: () => void
  onLines?: (layer: Layer, boxes: AnchorBox[]) => void
}

/** The same printed face at every layer; the scene alone decides when it stands. */
export function TeaTile({ corners, layer, home, busy = false, onLayer, onReturn, onLines }: TeaTileProps) {
  const host = useRef<HTMLDivElement>(null), wheelUntil = useRef(0), focusAfter = useRef<Layer | null>(null)
  const face = corners && cartridgeFace(corners, 600, 400)
  const ready = home && !busy && !!face
  useEffect(() => {
    let cancelled = false
    const sent: Partial<Record<Layer, string>> = {}
    const measure = async () => {
      const root = host.current
      if (cancelled || !root) return
      const scale = teaLayoutScale(innerWidth, innerHeight)
      root.style.setProperty('--tea-body-floor', `${13 / scale}px`)
      root.style.setProperty('--tea-label-floor', `${11 / scale}px`)
      root.style.setProperty('--tea-hit', `${44 / scale}px`)
      // Hidden numerals don't request their unicode font subset until explicitly loaded.
      await Promise.allSettled([...root.querySelectorAll('[data-fact],.tea-tile-label,button')].map(node => document.fonts.load(getComputedStyle(node).font, node.textContent ?? '')))
      if (cancelled) return
      const autarchistLoaded = [...document.fonts].some(face => face.family.replace(/['"]/g, '').toLowerCase() === 'autarchist-vf' && face.status === 'loaded')
      root.toggleAttribute('data-skills-fallback', !autarchistLoaded)
      // Measure the final layout before opening; moving anchors only change its projection.
      const transform = root.style.transform
      root.style.transform = 'none'
      try {
        const pages = root.querySelector<HTMLElement>('.tea-tile-pages')!
        pages.style.gap = '8px'
        const labels = [...root.querySelectorAll<HTMLElement>('[data-tea-foot]')]
        // Keep the layer targets at their established positions as the hint copy changes.
        const spacingGuide = document.createElement('span')
        spacingGuide.className = 'tea-tile-label'
        spacingGuide.textContent = 'ARROWS OR SCROLL · SIP'
        spacingGuide.style.visibility = 'hidden'
        pages.after(spacingGuide)
        const reservedWidth = Math.max(spacingGuide.offsetWidth, ...labels.map(node => node.offsetWidth))
        spacingGuide.remove()
        if (pages.offsetWidth + reservedWidth > 520) pages.style.gap = '0px'
        const origin = root.getBoundingClientRect()
        root.querySelectorAll<HTMLElement>('[data-tea-layer]').forEach((section, index) => {
          const boxes: AnchorBox[] = []
          const nodes = [...section.querySelectorAll('[data-fact],.tea-tile-label'), ...root.querySelectorAll('.tea-tile-pages button'), ...labels.filter(node => node.dataset.teaFoot === (index === 3 ? 'return' : 'sip'))]
          nodes.forEach(node => {
            const range = document.createRange(); range.selectNodeContents(node)
            for (const rect of range.getClientRects()) boxes.push({ left: rect.left - origin.left, top: rect.top - origin.top, right: rect.right - origin.left, bottom: rect.bottom - origin.top })
          })
          const key = JSON.stringify(boxes), layer = index as Layer
          if (sent[layer] !== key) { sent[layer] = key; onLines?.(layer, boxes) }
        })
      } finally { root.style.transform = transform }
    }
    void document.fonts.ready.then(() => { if (!cancelled) { measure(); addEventListener('resize', measure) } })
    document.fonts.addEventListener('loadingdone', measure)
    return () => { cancelled = true; removeEventListener('resize', measure); document.fonts.removeEventListener('loadingdone', measure) }
  }, [onLines])
  useEffect(() => {
    const root = host.current
    if (!root || !ready) return
    if (focusAfter.current !== null) root.querySelector<HTMLButtonElement>(`[data-tea-select="${focusAfter.current}"]`)?.focus({ preventScroll: true })
    const turn = (next: number) => {
      if (document.hidden || document.querySelector('.notes[data-contact-open]')) return
      if (next > 3) { onReturn?.(); return }
      const value = Math.max(0, next) as Layer
      focusAfter.current = value
      if (value !== layer) onLayer?.(value)
      root.querySelector<HTMLButtonElement>(`[data-tea-select="${value}"]`)?.focus({ preventScroll: true })
    }
    const key = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || document.querySelector('.notes[data-contact-open]')) return
      if (event.key === 'Tab') {
        const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-tea-select]')]
        const at = buttons.indexOf(document.activeElement as HTMLButtonElement)
        event.preventDefault(); buttons[(at + (event.shiftKey ? 3 : 1)) % 4]?.focus({ preventScroll: true }); return
      }
      if (target?.closest('a,button,input,textarea,select,[contenteditable]') && !target.closest('[data-tea-select]')) return
      if (target?.closest('[data-tea-select]') && ['Enter', ' '].includes(event.key)) return
      const down = ['ArrowDown', 'ArrowRight', 'PageDown', ' ', 'Enter'].includes(event.key)
      if (!down && !['ArrowUp', 'ArrowLeft', 'PageUp'].includes(event.key)) return
      event.preventDefault(); turn(layer + (down ? 1 : -1))
    }
    const wheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < 2 || document.querySelector('.notes[data-contact-open]')) return
      event.preventDefault()
      if (performance.now() < wheelUntil.current) return
      wheelUntil.current = performance.now() + 600
      turn(layer + (event.deltaY > 0 ? 1 : -1))
    }
    const click = (event: MouseEvent) => {
      const target = event.target as Element, select = target.closest<HTMLElement>('[data-tea-select]')
      if (select) turn(Number(select.dataset.teaSelect))
      else if (!target.closest('a,button')) turn(layer + 1)
    }
    window.addEventListener('keydown', key); window.addEventListener('wheel', wheel, { passive: false }); root.addEventListener('click', click)
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('wheel', wheel); root.removeEventListener('click', click) }
  }, [ready, layer, onLayer, onReturn])
  const style = {
    transform: face?.transform ?? 'none', visibility: face ? 'visible' : 'hidden',
  } as CSSProperties
  return <div ref={host} className="tea-tile" data-tea-tile data-tea-text data-layer={layer + 1} data-home={ready} style={style} inert={!ready || undefined} role="region" aria-label="About · sip the tea">
    {([0, 1, 2, 3] as const).map(index => <section key={index} className="tea-tile-layer" data-tea-layer={index + 1} inert={!ready || index !== layer || undefined} style={{ visibility: ready && index === layer ? 'visible' : 'hidden' }}>
      {index === 0 && <header>
        <span className="tea-tile-han" lang="zh-Hans" data-fact="profile.chineseName">{PROFILE.chineseName}</span>
        <h1 data-fact="profile.name">{PROFILE.name}</h1>
        <p className="tea-tile-role" data-fact="profile.targetRole">{PROFILE.targetRole}</p>
      </header>}
      {index === 1 && <><h2 className="tea-tile-label">SKILLS</h2><ul className="tea-tile-capabilities">{PROFILE.capabilities.map((skill, i) => <li key={skill} data-fact={`profile.capabilities.${i}`}>{skill}</li>)}</ul></>}
      {index === 2 && <h2 className="tea-tile-label">NOW</h2>}
      {index < 3 && <p className="tea-tile-paragraph" data-fact={`profile.about.${index}`}>{PROFILE.about?.[index]}</p>}
    </section>)}
    <footer className="tea-tile-foot" style={{ visibility: ready ? 'visible' : 'hidden' }}>
      <nav className="tea-tile-pages" aria-label="Tea layers">{([0, 1, 2, 3] as const).map(index => <button type="button" key={index} data-tea-select={index} aria-current={index === layer} aria-label={index === 3 ? 'Empty cup' : `Tea layer ${index + 1}`}>{index === 3 ? '○' : NUMERALS[index]}</button>)}</nav>
      <span className="tea-tile-label" data-tea-foot="sip" style={{ visibility: ready && layer !== 3 ? 'visible' : 'hidden' }}>↓ / SCROLL TO SIP</span>
      <button type="button" tabIndex={-1} className="tea-tile-label tea-tile-return" data-tea-foot="return" style={{ visibility: ready && layer === 3 ? 'visible' : 'hidden' }} onClick={onReturn}>BACK TO THE DESK</button>
    </footer>
  </div>
}
