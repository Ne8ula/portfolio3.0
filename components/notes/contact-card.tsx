'use client'

import { useEffect, useRef, useState } from 'react'
import type { AnchorBox, SceneEvent } from '@/components/feed/contract'
import { PROFILE } from '@/lib/portfolio/profile'
import { NUMERALS } from './labels'
import './contact-card.css'

/** One cartridge for the scene, direct pages and the renderer-free route. */
export function ContactCard({ onOpenChange }: { onOpenChange?: (open: boolean) => void }) {
  const node = useRef<HTMLElement>(null)
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(copyTimer.current), [])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email!)
      setCopied(true); clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopied(false), 1200)
    } catch { node.current?.querySelector<HTMLElement>('[data-address]')?.focus() }
  }
  useEffect(() => {
    const card = node.current!, frame = card.closest<HTMLElement>('.notes')!
    const scene = () => frame.hasAttribute('data-nd-stage') ? window.__nd?.scene : undefined
    const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
    let open = false, ready = false, openedHere = false, waitingAsk = false, priorFocus: HTMLElement | null = null
    let animation: Animation | undefined, previousOverflow = '', scroll = 0
    let ejectTimer: ReturnType<typeof setTimeout> | undefined, pressTimer: ReturnType<typeof setTimeout> | undefined
    let pressed: HTMLElement | null = null, activating = false
    const inerted = new Map<HTMLElement, boolean>()
    let box: AnchorBox = { left: 0, top: 0, right: 0, bottom: 0 }
    const fit = () => {
      const c = Math.min(1, innerHeight / 1080, innerWidth / 1500), stack = innerWidth < 1100 || c < .7
      card.dataset.stack = String(stack)
      const width = stack ? Math.min(innerWidth - 32, 520) : 1000 * c
      const bar = frame.querySelector('.notes-topline')?.getBoundingClientRect()
      const top = stack ? Math.max(16, (bar?.bottom ?? 0) + 16) : Math.max((bar?.bottom ?? 144 * c) + 88 * c, (innerHeight - 680 * c) / 2 + 32 * c)
      card.style.left = Math.round(stack || !scene() ? (innerWidth - width) / 2 : 80 * c) + 'px'
      card.style.top = Math.round(top) + 'px'; card.style.width = Math.round(width) + 'px'
      card.style.setProperty('--card-room', Math.max(160, innerHeight - top - 16) + 'px')
      if (stack) card.style.top = Math.max(16, Math.min(top, innerHeight - card.getBoundingClientRect().height - 16)) + 'px'
      const rect = card.getBoundingClientRect(), origin = frame.querySelector('canvas')?.getBoundingClientRect()
      box = { left: rect.left - (origin?.left ?? 0), top: rect.top - (origin?.top ?? 0), right: rect.right - (origin?.left ?? 0), bottom: rect.bottom - (origin?.top ?? 0) }
    }
    const handoff = () => {
      if (!open || ready) return
      ready = true; card.dataset.ready = 'true'; card.inert = false
      card.focus({ preventScroll: true })
    }
    const fly = (instant = false) => {
      card.dataset.instant = String(instant); waitingAsk = false
      if (scene()?.setContact) scene()!.setContact!(true, { card: box, instant })
      else if (instant) handoff()
      else {
        card.dataset.ready = 'true'; card.dataset.writing = 'true'
        const bar = frame.querySelector('.notes-topline')?.getBoundingClientRect()
        animation = card.animate([{ top: `${bar?.bottom ?? 0}px`, height: '10px', overflow: 'hidden' }, { top: card.style.top, height: `${card.getBoundingClientRect().height}px`, overflow: 'hidden' }], { duration: 300, easing: 'ease-out' })
        animation.onfinish = () => { delete card.dataset.writing; handoff() }
      }
    }
    const hide = (instant = false) => {
      if (!open) return
      open = false; ready = false; waitingAsk = false; animation?.cancel()
      clearTimeout(ejectTimer); clearTimeout(pressTimer); delete card.dataset.ejecting
      if (pressed) { delete pressed.dataset.pressed; pressed = null }
      const retract = !scene() && !instant && card.dataset.ready === 'true'
      card.inert = true; card.removeAttribute('data-writing')
      if (retract) {
        const bar = frame.querySelector('.notes-topline')?.getBoundingClientRect()
        animation = card.animate([{ transform: 'translateY(0)', clipPath: 'inset(-100px -24px 0)' }, { transform: `translateY(${(bar?.bottom ?? 0) - card.getBoundingClientRect().bottom}px)`, clipPath: 'inset(100% -24px 0)' }], { duration: 240, easing: 'ease-in' })
        animation.onfinish = () => { card.dataset.ready = 'false' }
      } else card.dataset.ready = 'false'
      // The DOM and mesh trade ownership in this task, including on Back.
      scene()?.setContact?.(false, { card: box, instant })
      frame.removeAttribute('data-contact-open'); frame.removeAttribute('data-contact-scene')
      for (const [item, wasInert] of inerted) item.inert = wasInert
      inerted.clear(); document.body.style.overflow = previousOverflow; window.scrollTo(0, scroll)
      onOpenChange?.(false); priorFocus?.focus({ preventScroll: true }); openedHere = false
    }
    const sync = (instant = reduced()) => {
      const next = new URLSearchParams(location.search).get('contact') === '1'
      if (next === open) return
      if (!next) { hide(instant); return }
      animation?.cancel(); delete card.dataset.ejecting
      open = true; ready = false; priorFocus = document.activeElement as HTMLElement
      previousOverflow = document.body.style.overflow; scroll = scrollY; document.body.style.overflow = 'hidden'
      frame.setAttribute('data-contact-open', ''); frame.toggleAttribute('data-contact-scene', !!scene())
      onOpenChange?.(true); fit()
      frame.querySelectorAll<HTMLElement>('.notes-page > *, .record-bar-weather').forEach(item => {
        if (item.matches('.needle-chrome, .notes-topline, .needle-canvas') || item.contains(card)) return
        inerted.set(item, item.inert); item.inert = true
      })
      if (scene()?.info?.().shot === 'ASK' && !instant) { waitingAsk = true; scene()?.setAsk?.(false) }
      else { if (scene()?.info?.().shot === 'ASK') scene()?.setAsk?.(false, { over: null, instant: true }); fly(instant) }
    }
    const close = () => {
      if (openedHere && history.state?.ndContact) history.back()
      else { const url = new URL(location.href); url.searchParams.delete('contact'); history.replaceState(history.state, '', url); sync() }
    }
    const show = () => {
      if (open) return
      const url = new URL(location.href); url.searchParams.set('contact', '1'); url.hash = ''
      history.pushState({ ...history.state, ndContact: true }, '', url); openedHere = true; sync()
    }
    const cut = () => { animation?.cancel(); delete card.dataset.writing; if (waitingAsk) scene()?.setAsk?.(false, { over: null, instant: true }); fly(true) }
    const click = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null
      if (open && !ready) { event.preventDefault(); event.stopImmediatePropagation(); cut(); return }
      if (target?.closest('a[href="#contact"], [data-contact-open-trigger]')) { event.preventDefault(); show(); return }
      if (!open) return
      const control = target?.closest<HTMLElement>('[data-control]')
      if (control && card.contains(control) && !activating && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
        event.preventDefault(); event.stopImmediatePropagation()
        if (pressed) return
        pressed = control; control.dataset.pressed = 'true'
        pressTimer = setTimeout(() => {
          delete control.dataset.pressed; pressed = null; activating = true
          try { control.click() } finally { activating = false }
        }, 90)
        return
      }
      if (target?.closest('[data-eject]') && !reduced()) { event.preventDefault(); event.stopImmediatePropagation(); if (!card.dataset.ejecting) { card.dataset.ejecting = 'true'; ejectTimer = setTimeout(close, 120) } return }
      if (target?.closest('[data-contact-close]')) { event.preventDefault(); event.stopImmediatePropagation(); close(); return }
      if (target?.closest('.notes-topline a[href]:not([href="#contact"])')) {
        const url = new URL(location.href); url.searchParams.delete('contact'); history.replaceState(history.state, '', url); hide(true)
      }
    }
    const key = (event: KeyboardEvent) => {
      if (!open || event.ctrlKey || event.metaKey || event.altKey) return
      if (!ready) { event.preventDefault(); event.stopImmediatePropagation(); cut(); return }
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); close(); return }
      if (/^[1-5]$/.test(event.key)) { event.preventDefault(); event.stopImmediatePropagation(); card.querySelectorAll<HTMLElement>('[data-control]')[Number(event.key) - 1]?.click(); return }
      if (event.key === 'Tab') {
        const items = [...card.querySelectorAll<HTMLElement>('[data-control], [data-eject]')], at = items.indexOf(document.activeElement as HTMLElement)
        event.preventDefault(); items[at < 0 ? event.shiftKey ? items.length - 1 : 0 : (at + (event.shiftKey ? items.length - 1 : 1)) % items.length]?.focus()
      }
    }
    const sceneEvent = (event: Event) => {
      const detail = (event as CustomEvent<SceneEvent>).detail
      if (detail.type === 'contact' && detail.phase === 'handoff') handoff()
      if (detail.type === 'ask' && detail.phase === 'closed' && waitingAsk) fly(reduced())
      if (detail.type === 'pick' && detail.target === 'slot') show()
      if (detail.type === 'pick' && detail.target === 'gourd' && open) close()
    }
    const pop = () => sync()
    const resize = () => { if (open) { fit(); if (ready) scene()?.setContact?.(true, { card: box, instant: true }) } }
    card.inert = true
    addEventListener('click', click, true); addEventListener('keydown', key, true); addEventListener('popstate', pop)
    addEventListener('resize', resize); addEventListener('needle-drop:scene', sceneEvent); sync(true)
    return () => {
      removeEventListener('click', click, true); removeEventListener('keydown', key, true); removeEventListener('popstate', pop)
      removeEventListener('resize', resize); removeEventListener('needle-drop:scene', sceneEvent); clearTimeout(ejectTimer); animation?.cancel(); hide(true)
    }
  }, [onOpenChange])
  return <section ref={node} className="contact-cartridge" data-contact-card data-ready="false" role="dialog" aria-modal="true" aria-label="Contact" tabIndex={-1}>
    <svg className="cartridge-shell" viewBox="0 0 1000 680" preserveAspectRatio="none" aria-hidden="true"><path d="M20 1H928L999 72V220H991V256H999V402H991V438H999V660Q999 679 980 679H20Q1 679 1 660V20Q1 1 20 1Z" /><path className="cartridge-edge" d="M2 660V20Q2 2 20 2H928L998 72" /><path className="cartridge-grip" d="M80 640H920V650H80Z" /><path className="cartridge-ridges" d="M200 600H800M200 612H800M200 624H800" /><path className="cartridge-triangle" d="m28 36 10-18 10 18Z" /></svg>
    <div className="cartridge-label" aria-hidden="true" />
    <header className="cartridge-name"><span className="notes-han" lang="zh-Hans" data-fact="profile.chineseName">{PROFILE.chineseName}</span><span data-fact="profile.name">{PROFILE.name}</span><i />
      <svg viewBox="0 0 160 200" aria-hidden="true"><path d="M68 10h24v14c0 13 22 19 22 41 0 16-10 23-10 32 0 10 38 24 38 57 0 30-27 36-62 36s-62-6-62-36c0-33 38-47 38-57 0-9-10-16-10-32 0-22 22-28 22-41ZM65 10V4h30v6M57 92c16 6 30 6 46 0M53 100c18 8 37 8 54 0M108 98c8 13 4 25 15 35M48 188v8h64v-8" /><path className="cartridge-slot-mark" d="M57 155h46" /></svg>
    </header>
    <div className="cartridge-keys">
      <a className="cartridge-key" data-control="1" data-form="key" href={PROFILE.links[0].href} target="_blank" rel="noreferrer"><i aria-hidden="true" /><span className="notes-han" aria-hidden="true">{NUMERALS[0]}</span><svg viewBox="0 0 60 70" aria-hidden="true"><rect x="12" y="4" width="28" height="40" rx="14" /><rect x="22" y="26" width="28" height="40" rx="14" /></svg><span data-fact="profile.links.0.label">{PROFILE.links[0].label}</span></a>
      <a className="cartridge-key" data-control="2" data-form="key" href={PROFILE.links[1].href} target="_blank" rel="noreferrer"><i aria-hidden="true" /><span className="notes-han" aria-hidden="true">{NUMERALS[1]}</span><svg viewBox="0 0 60 70" aria-hidden="true"><path d="M30 62C10 48 8 23 10 8C26 24 31 43 30 62ZM30 62C31 34 41 18 54 12C52 36 43 52 30 62ZM30 62C17 56 7 53 3 40C17 39 26 49 30 62Z" /></svg><span data-fact="profile.links.1.label">{PROFILE.links[1].label}</span></a>
      <a className="cartridge-key" data-control="3" data-form="key" href={PROFILE.links[2].href}><i aria-hidden="true" /><span className="notes-han" aria-hidden="true">{NUMERALS[2]}</span><svg viewBox="0 0 60 70" aria-hidden="true"><path d="M3 14H57V56H3ZM3 14L30 36L57 14M3 56L22 32M57 56L38 32" /></svg><span data-fact="profile.links.2.label">{PROFILE.links[2].label}</span></a>
      <button className="cartridge-key" data-control="4" data-form="key" onClick={() => void copy()}><i aria-hidden="true" /><span className="notes-han" aria-hidden="true">{NUMERALS[3]}</span><svg viewBox="0 0 60 70" aria-hidden="true"><path d="M12 8H51V55H12ZM12 18H3V64H42V55" /></svg><span data-address data-fact="profile.email" tabIndex={-1}>{PROFILE.email}</span><span className="copy-tag notes-mono" aria-live="polite">{copied ? 'COPIED' : 'COPY'}</span></button>
      <a className="cartridge-key" data-control="5" data-form="key" href={PROFILE.resumeUrl} target="_blank" rel="noreferrer"><i aria-hidden="true" /><span className="notes-han" aria-hidden="true">{NUMERALS[4]}</span><svg viewBox="0 0 60 70" aria-hidden="true"><path d="M9 3H36L51 18V66H9ZM36 3V18H51M18 31H42M18 41H42M18 51H35" /></svg><span data-word>RÉSUMÉ · PDF</span></a>
    </div>
    <button className="cartridge-eject" data-eject data-contact-close data-form="eject-switch"><i /><span>EJECT</span><small>ESC</small></button>
  </section>
}
