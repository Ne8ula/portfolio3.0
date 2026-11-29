'use client'

import { useEffect, useRef, useState } from 'react'
import type { AnchorBox, Anchors, SceneEvent } from '@/components/feed/contract'
import { CARTRIDGE_PLATE, CARTRIDGE_FACES, CARTRIDGE_FACE_K, cartridgePlateSrc, type CartFace } from '@/components/feed/scene/cartridge-box'
import { PROFILE } from '@/lib/portfolio/profile'
import { NUMERALS } from './labels'
import { cartridgeFace, cartridgeQuad, type FaceQuad } from './cartridge-face'
import { subscribeTheme } from './theme-state'
import './contact-card.css'

// Registered rectangles of the isolated hover/down sprites, in rest-plate pixels.
const KEY_PATCHES = [[228, 437, 375, 380], [490, 420, 365, 366], [732, 404, 356, 352], [959, 377, 508, 347], [1327, 364, 332, 321]] as const
const printedQuad = (key: CartFace, travel = 0): FaceQuad => CARTRIDGE_FACES.up[key].map(([x, y], i) => ({
  x: x + (CARTRIDGE_FACES.down[key][i][0] - x) * travel,
  y: y + (CARTRIDGE_FACES.down[key][i][1] - y) * travel,
})) as FaceQuad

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
    let pressed: HTMLElement | null = null, hovered: HTMLElement | null = null, pressPointer: number | null = null, activating = false
    const inerted = new Map<HTMLElement, boolean>()
    let box: AnchorBox = { left: 0, top: 0, right: 0, bottom: 0 }
    let faceFrame = 0, followUntil = 0, flightAt = 0, hitBasis = ''
    let hitPlane: DOMMatrix | undefined
    const onScene = () => card.dataset.ground === 'scene'
    const projected = () => onScene() || card.dataset.ground === 'plate'
    const plate = card.querySelector<HTMLElement>('[data-cart-plate]')!
    const patches = [...card.querySelectorAll<HTMLElement>('[data-cart-patch]')]
    const faces = [...card.querySelectorAll<HTMLElement>('[data-cart-face]')]
    const controls = [...card.querySelectorAll<HTMLElement>('[data-control], [data-eject]')]
    const textRange = document.createRange()
    const hideFaces = () => { for (const face of faces) face.style.visibility = 'hidden' }
    const placeFaces = () => {
      faceFrame = 0
      const handle = scene(), cartridge = handle?.cartridge?.()
      if (!open || !projected() || (onScene() && !cartridge?.home)) { hideFaces(); return }
      const c = Math.min(1, innerHeight / 1080, innerWidth / 1500)
      const origin = onScene() ? frame.querySelector('canvas')!.getBoundingClientRect() : card.getBoundingClientRect()
      const objects: Anchors['objects'] = onScene() ? handle!.anchors().objects : { cardMin: { x: 0, y: 0 }, cardMax: { x: origin.width, y: origin.height } }
      if (!onScene()) for (const face of faces) {
        const name = face.dataset.cartFace!, key = (name[4].toLowerCase() + name.slice(5)) as CartFace
        const travel = face.dataset.keyState === 'down' ? 1 : face.dataset.keyState === 'hover' ? .25 : 0
        printedQuad(key, travel).forEach(({ x, y }, i) => { objects[name + ['TL', 'TR', 'BR', 'BL'][i]] = { x: x * origin.width, y: y * origin.height } })
      }
      const min = objects.cardMin, max = objects.cardMax
      if (!min || !max) { hideFaces(); return }
      const snap = (n: number) => Math.round(n * devicePixelRatio) / devicePixelRatio
      const left = snap(min.x + origin.left), top = snap(min.y + origin.top)
      Object.assign(card.style, { left: `${left}px`, top: `${top}px`, width: `${max.x - min.x}px`, height: `${max.y - min.y}px` })
      card.style.setProperty('--cc', `${c}px`)
      card.style.setProperty('--cart-words', cartridge?.rung === 2 ? 'var(--nd-letter)' : 'var(--nd-ink)')
      // EJECT is on the shell, not on the paper governed by rung.
      card.style.setProperty('--cart-eject', document.documentElement.dataset.theme === 'light' ? 'var(--nd-sheet)' : 'var(--nd-letter)')
      card.dataset.rung = String(cartridge?.rung ?? 1)
      const localQuad = (quad: FaceQuad): FaceQuad => quad.map(p => ({ x: p.x + origin.left - left, y: p.y + origin.top - top })) as FaceQuad
      if (onScene()) {
        const basis = JSON.stringify([origin.left - left, origin.top - top, cartridgeQuad(objects, 'cartLabel')])
        const up = cartridge?.keys.findIndex(height => height === 44) ?? -1
        // Any raised key registers the common rest plane; only a camera/size change invalidates it.
        if (up >= 0 && (!hitPlane || hitBasis !== basis)) {
          const quad = cartridgeQuad(objects, `cartKey${up + 1}`)
          const from = cartridgeFace(printedQuad(`key${up + 1}` as CartFace), 1, 1)
          const to = quad && cartridgeFace(localQuad(quad), 1, 1)
          if (from && to) { hitPlane = new DOMMatrix(to.matrix).multiply(new DOMMatrix(from.matrix).inverse()); hitBasis = basis }
        }
      } else hitPlane = new DOMMatrix().translate(origin.left - left, origin.top - top).scale(origin.width, origin.height)
      for (const face of faces) {
        const name = face.dataset.cartFace!, quad = cartridgeQuad(objects, name), index = Number(face.dataset.control)
        const key = (name[4].toLowerCase() + name.slice(5)) as CartFace
        const [w, h] = CARTRIDGE_FACE_K[key], width = w * c, height = h * c
        const projection = quad && cartridgeFace(localQuad(quad), width, height)
        if (!projection) { face.style.visibility = 'hidden'; continue }
        if (index && hitPlane) {
          const rest = cartridgeFace(printedQuad(key), width, height)!
          const hit = new DOMMatrix(projection.matrix).inverse().multiply(hitPlane).multiply(new DOMMatrix(rest.matrix))
          face.style.setProperty('--key-hit', hit.toString())
        }
        Object.assign(face.style, { width: `${width}px`, height: `${height}px`, transform: 'none' })
        face.dataset.scale = String(projection.scale)
        face.style.setProperty('--hit-pad', `${Math.max(0, (44 / projection.scale - Math.min(width, height)) / 2)}px`)
        const wordPad = Math.max(12 * c, 7 / projection.scale)
        // When pressed, the adjacent raised key occludes the left edge in this camera.
        const leftPad = onScene() && index > 1 ? Math.max(32 * c, wordPad) : wordPad
        face.style.setProperty('--word-pad', `${wordPad}px`)
        face.style.setProperty('--word-left-pad', `${leftPad}px`)
        let fits = true
        const words = name === 'cartEject' ? [face] : name === 'cartSlider' ? [] : [...face.querySelectorAll<HTMLElement>('span')]
        for (const word of words) {
          const small = word.matches('.notes-han, .copy-tag, .cartridge-eject-word')
          const base = word.dataset.fact === 'profile.name' ? 64 : word.dataset.fact === 'profile.chineseName' ? 44 : word.classList.contains('notes-han') ? 30 : word.hasAttribute('data-address') ? 17 : small ? 13 : 22
          const floor = (name === 'cartLabel' || !small && !word.hasAttribute('data-address') ? 13 : 11) / projection.scale
          let size = Math.max(base * c, floor)
          word.style.fontSize = `${size}px`; delete word.dataset.wrap
          const available = name === 'cartLabel' ? width - 240 * c : name === 'cartEject' ? width - 2 * c : width - leftPad - wordPad
          textRange.selectNodeContents(word)
          const measure = () => textRange.getBoundingClientRect().width
          const measured = measure()
          if (measured > available) { size = Math.max(floor, size * available / measured); word.style.fontSize = `${size}px` }
          if (measure() > available && !small && name !== 'cartLabel') word.dataset.wrap = 'true'
          if (measure() > available + .5) fits = false
        }
        // Wrapped words take space from the mark, never from the type floor.
        const footer = face.querySelector<HTMLElement>('[data-address], [data-word]'), mark = face.querySelector<SVGElement>('svg')
        if (footer && mark) {
          const top = (footer.hasAttribute('data-address') ? 12 : 46) * c
          const available = height - 16 * c - footer.getBoundingClientRect().height - top - 4 * c
          const size = Math.max(0, Math.min(56 * c, available))
          Object.assign(mark.style, { top: `${top}px`, width: `${size}px`, height: `${size}px`, left: `${(width - size) / 2}px` })
        }
        face.style.transform = projection.transform
        face.dataset.words = fits ? 'shown' : 'hidden'
        const risen = !onScene() || !index || card.dataset.instant === 'true' || performance.now() >= flightAt + 1820 + (index - 1) * 45
        face.style.visibility = risen && ready ? 'visible' : 'hidden'
        if (name === 'cartEject' && !fits) face.style.visibility = 'hidden'
      }
      if (handle?.busy?.() || performance.now() < followUntil) faceFrame = requestAnimationFrame(placeFaces)
    }
    const follow = (duration = 0) => { followUntil = Math.max(followUntil, performance.now() + duration); if (!faceFrame && onScene() && open) faceFrame = requestAnimationFrame(placeFaces) }
    const restingKey = (control: HTMLElement) => control === hovered || control.matches(':focus-visible') ? 'hover' : 'rest'
    const setKey = (control: HTMLElement, state: 'rest' | 'hover' | 'down') => {
      control.dataset.keyState = state
      const n = control.hasAttribute('data-eject') ? 'eject' : Number(control.dataset.control) as 1 | 2 | 3 | 4 | 5
      if (onScene()) { scene()?.setCartridgeKey?.(n, state); follow(reduced() ? 0 : 300) }
      else if (projected() && n !== 'eject') {
        const patch = patches[n - 1]
        patch.style.backgroundPosition = state === 'down' ? '0 100%' : '0 0'
        patch.style.display = state === 'rest' ? 'none' : 'block'
        placeFaces()
      }
    }
    const cancelKeys = () => {
      clearTimeout(pressTimer)
      if (pressed) delete pressed.dataset.pressed
      pressed = null; hovered = null; pressPointer = null
      for (const control of controls) setKey(control, 'rest')
    }
    const fit = () => {
      if (onScene()) { hideFaces(); scene()?.resize(0); follow(); return }
      const c = Math.min(1, innerHeight / 1080, innerWidth / 1500), stack = innerWidth < 1100 || c < .7
      card.dataset.stack = String(stack)
      if (!scene() && !stack) {
        card.dataset.ground = 'plate'
        const bar = frame.querySelector('.notes-topline')?.getBoundingClientRect()
        const top = (bar?.bottom ?? 144 * c) + 24 * c
        const width = Math.min(1230 * c, innerWidth - 32, (innerHeight - top - 16) * CARTRIDGE_PLATE.aspect)
        Object.assign(card.style, { left: `${Math.round((innerWidth - width) / 2)}px`, top: `${Math.round(top)}px`, width: `${width}px`, height: `${width / CARTRIDGE_PLATE.aspect}px` })
        const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
        plate.style.backgroundImage = `url("${cartridgePlateSrc(theme)}")`; plate.style.display = 'block'
        patches.forEach((patch, i) => { patch.style.backgroundImage = `url("/v4/contact-keys/key-${theme === 'light' ? 'day' : 'night'}-${i + 1}.webp")` })
        for (const control of controls) setKey(control, control === pressed ? 'down' : restingKey(control))
        placeFaces(); return
      }
      delete card.dataset.ground
      card.style.removeProperty('height'); card.style.removeProperty('--cc')
      for (const face of faces) { face.removeAttribute('style'); delete face.dataset.words; for (const word of face.querySelectorAll<HTMLElement>('span, svg')) { word.removeAttribute('style'); delete word.dataset.wrap } }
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
      // The scene's home event is already a frame boundary; do not add another frame or restart the rise clock.
      cancelAnimationFrame(faceFrame); faceFrame = 0
      if (projected()) placeFaces()
      follow(320)
      card.focus({ preventScroll: true })
    }
    const fly = (instant = false) => {
      card.dataset.instant = String(instant); waitingAsk = false
      const handle = scene()
      if (typeof handle?.cartridge === 'function' && handle.cartridge()) {
        card.dataset.ground = 'scene'; card.dataset.stack = 'false'; card.dataset.ready = 'false'; ready = false
        hideFaces(); frame.setAttribute('data-contact-scene', '')
        flightAt = performance.now(); handle.setContact?.(true, { instant }); follow(320)
      } else if (handle?.setContact) handle.setContact(true, { card: box, instant })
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
      hitPlane = undefined; hitBasis = ''
      clearTimeout(ejectTimer); cancelKeys(); delete card.dataset.ejecting
      const retract = !scene() && !instant && card.dataset.ready === 'true'
      card.inert = true; card.removeAttribute('data-writing')
      if (retract) {
        const bar = frame.querySelector('.notes-topline')?.getBoundingClientRect()
        animation = card.animate([{ transform: 'translateY(0)', clipPath: 'inset(-100px -24px 0)' }, { transform: `translateY(${(bar?.bottom ?? 0) - card.getBoundingClientRect().bottom}px)`, clipPath: 'inset(100% -24px 0)' }], { duration: 240, easing: 'ease-in' })
        animation.onfinish = () => { card.dataset.ready = 'false' }
      } else card.dataset.ready = 'false'
      // Closing the scene-owned object never supplies a DOM destination.
      scene()?.setContact?.(false, onScene() ? { instant } : { card: box, instant })
      if (onScene()) hideFaces()
      cancelAnimationFrame(faceFrame); faceFrame = 0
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
      frame.querySelectorAll<HTMLElement>('.notes-page > *').forEach(item => {
        if (item.matches('.needle-chrome, .notes-topline, .needle-canvas') || item.contains(card)) return
        inerted.set(item, item.inert); item.inert = true
      })
      if (scene()?.info?.().shot === 'ASK' && !instant) { waitingAsk = true; scene()?.setAsk?.(false) }
      else { if (scene()?.info?.().shot === 'ASK') scene()?.setAsk?.(false, { over: null, instant: true }); fly(instant) }
    }
    const closeNow = () => {
      if (openedHere && history.state?.ndContact) history.back()
      else { const url = new URL(location.href); url.searchParams.delete('contact'); history.replaceState(history.state, '', url); sync() }
    }
    const close = () => {
      if (!onScene() || reduced()) { closeNow(); return }
      if (card.dataset.ejecting) return
      card.dataset.ejecting = 'true'; scene()?.setCartridgeKey?.('eject', 'down'); follow(120)
      ejectTimer = setTimeout(closeNow, 120)
    }
    const activateKey = (control: HTMLElement) => {
      if (pressed) return
      pressed = control; control.dataset.pressed = 'true'; setKey(control, 'down')
      pressTimer = setTimeout(() => {
        delete control.dataset.pressed; pressed = null; setKey(control, restingKey(control)); activating = true
        try { control.click() } finally { activating = false }
      }, 160)
    }
    const targetControl = (target: EventTarget | null) => target instanceof Element ? target.closest<HTMLElement>('[data-control], [data-eject]') : null
    const pointer = (event: PointerEvent) => {
      if (!open || !ready) return
      const control = targetControl(event.target)
      if (event.pointerType === 'touch' && hovered) {
        const previous = hovered; hovered = null
        if (previous !== pressed) setKey(previous, 'rest')
      }
      if (event.type === 'pointercancel' && hovered === control) hovered = null
      if (event.type === 'pointerup' || event.type === 'pointercancel') {
        if (pressed && pressPointer === event.pointerId) {
          setKey(pressed, event.type === 'pointercancel' || event.pointerType === 'touch' ? 'rest' : restingKey(pressed))
          pressed = null; pressPointer = null
        }
      } else if (control && card.contains(control)) {
        if (event.type === 'pointerdown' && event.button === 0 && !control.hasAttribute('data-eject') && !pressed) { pressed = control; pressPointer = event.pointerId; setKey(control, 'down') }
        if (event.type === 'pointerover' && event.pointerType !== 'touch' && !control.contains(event.relatedTarget as Node | null)) {
          hovered = control
          if (pressed !== control) setKey(control, 'hover')
        }
        if (event.type === 'pointerout' && !control.contains(event.relatedTarget as Node | null)) {
          if (hovered === control) hovered = null
          if (pressed !== control) setKey(control, restingKey(control))
        }
      }
    }
    const focus = (event: FocusEvent) => {
      const control = targetControl(event.target)
      if (open && control && card.contains(control) && pressed !== control) setKey(control, event.type === 'focusout' ? control === hovered ? 'hover' : 'rest' : restingKey(control))
    }
    const show = () => {
      if (open) return
      const url = new URL(location.href); url.searchParams.set('contact', '1'); url.hash = ''
      history.pushState({ ...history.state, ndContact: true }, '', url); openedHere = true; sync()
    }
    const cut = () => { animation?.cancel(); delete card.dataset.writing; if (waitingAsk) scene()?.setAsk?.(false, { over: null, instant: true }); fly(true) }
    const click = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null
      if (target?.closest('[data-theme-window]')) return
      if (open && !ready) { event.preventDefault(); event.stopImmediatePropagation(); cut(); return }
      if (target?.closest('a[href="#contact"], [data-contact-open-trigger]')) { event.preventDefault(); show(); return }
      if (!open) return
      if (target?.closest('[data-gourd-hit]')) { event.preventDefault(); event.stopImmediatePropagation(); close(); return }
      const control = target?.closest<HTMLElement>('[data-control]')
      if (control && card.contains(control) && !projected() && !activating && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
        event.preventDefault(); event.stopImmediatePropagation()
        if (pressed) return
        pressed = control; control.dataset.pressed = 'true'; setKey(control, 'down')
        pressTimer = setTimeout(() => {
          delete control.dataset.pressed; pressed = null; setKey(control, restingKey(control)); activating = true
          try { control.click() } finally { activating = false }
        }, 90)
        return
      }
      if (target?.closest('[data-eject]') && !onScene() && !reduced()) { event.preventDefault(); event.stopImmediatePropagation(); if (!card.dataset.ejecting) { card.dataset.ejecting = 'true'; ejectTimer = setTimeout(close, 120) } return }
      if (target?.closest('[data-contact-close]')) { event.preventDefault(); event.stopImmediatePropagation(); close(); return }
      if (target?.closest('.notes-topline a[href]:not([href="#contact"])')) {
        const link = target.closest<HTMLAnchorElement>('a')!
        const leave = () => {
          const url = new URL(location.href); url.searchParams.delete('contact'); history.replaceState(history.state, '', url); hide(true)
          link.click()
        }
        if (onScene() && !reduced()) {
          event.preventDefault(); event.stopImmediatePropagation()
          if (!card.dataset.ejecting) { card.dataset.ejecting = 'true'; scene()?.setCartridgeKey?.('eject', 'down'); follow(120); ejectTimer = setTimeout(leave, 120) }
        } else {
          const url = new URL(location.href); url.searchParams.delete('contact'); history.replaceState(history.state, '', url); hide(true)
        }
      }
    }
    const key = (event: KeyboardEvent) => {
      if (!open || event.ctrlKey || event.metaKey || event.altKey || event.key.toLowerCase() === 't' || ['Enter', ' '].includes(event.key) && event.target instanceof Element && event.target.closest('[data-theme-window]')) return
      if (!ready) { event.preventDefault(); event.stopImmediatePropagation(); cut(); return }
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); close(); return }
      if (/^[1-5]$/.test(event.key) || (projected() && ['Enter', ' '].includes(event.key))) {
        const control = /^[1-5]$/.test(event.key) ? card.querySelector<HTMLElement>(`[data-control="${event.key}"]`) : targetControl(document.activeElement)
        if (control && card.contains(control)) {
          event.preventDefault(); event.stopImmediatePropagation()
          if (!event.repeat) { if (control.hasAttribute('data-eject')) close(); else if (projected()) activateKey(control); else control.click() }
        }
        return
      }
      if (event.key === 'Tab') {
        const items = [...card.querySelectorAll<HTMLElement>('[data-control], [data-eject]')], at = items.indexOf(document.activeElement as HTMLElement)
        event.preventDefault(); items[at < 0 ? event.shiftKey ? items.length - 1 : 0 : (at + (event.shiftKey ? items.length - 1 : 1)) % items.length]?.focus()
      }
    }
    const sceneEvent = (event: Event) => {
      const detail = (event as CustomEvent<SceneEvent>).detail
      if (detail.type === 'ready' && open) fly(true)
      if (detail.type === 'cartridge') { if (detail.home) handoff(); else { hideFaces(); card.dataset.ready = 'false' } }
      if (detail.type === 'busy' && open && onScene()) follow(320)
      if (detail.type === 'contact' && detail.phase === 'handoff') handoff()
      if (detail.type === 'ask' && detail.phase === 'closed' && waitingAsk) fly(reduced())
      if (detail.type === 'pick' && detail.target === 'slot') show()
      if (detail.type === 'pick' && detail.target === 'gourd' && open) close()
    }
    const pop = () => {
      if (open && onScene() && !reduced() && !card.dataset.ejecting && new URLSearchParams(location.search).get('contact') !== '1') {
        card.dataset.ejecting = 'true'; scene()?.setCartridgeKey?.('eject', 'down'); follow(120); ejectTimer = setTimeout(() => sync(), 120)
      } else sync()
    }
    const resize = () => { if (open) { fit(); if (ready && !onScene()) scene()?.setContact?.(true, { card: box, instant: true }) } }
    const unsubscribeTheme = subscribeTheme(() => {
      if (!open) return
      if (onScene()) { cancelAnimationFrame(faceFrame); placeFaces() }
      else fit()
    })
    const pointerEvents = ['pointerover', 'pointerout', 'pointerdown', 'pointerup', 'pointercancel'] as const
    for (const type of pointerEvents) addEventListener(type, pointer, true)
    addEventListener('blur', cancelKeys)
    card.addEventListener('focusin', focus); card.addEventListener('focusout', focus)
    card.inert = true
    addEventListener('click', click, true); addEventListener('keydown', key, true); addEventListener('popstate', pop)
    addEventListener('resize', resize); addEventListener('needle-drop:scene', sceneEvent); sync(true)
    return () => {
      unsubscribeTheme(); cancelAnimationFrame(faceFrame)
      for (const type of pointerEvents) removeEventListener(type, pointer, true)
      removeEventListener('blur', cancelKeys)
      card.removeEventListener('focusin', focus); card.removeEventListener('focusout', focus)
      removeEventListener('click', click, true); removeEventListener('keydown', key, true); removeEventListener('popstate', pop)
      removeEventListener('resize', resize); removeEventListener('needle-drop:scene', sceneEvent); clearTimeout(ejectTimer); animation?.cancel(); hide(true)
    }
  }, [onOpenChange])
  return <section ref={node} className="contact-cartridge" data-contact-card data-ready="false" role="dialog" aria-modal="true" aria-label="Contact" tabIndex={-1}>
    <i data-cart-plate aria-hidden="true" />
    {KEY_PATCHES.map(([left, top, width, height], i) => <i key={i} data-cart-patch={i + 1} aria-hidden="true" style={{ left: `${left / CARTRIDGE_PLATE.width * 100}%`, top: `${top / CARTRIDGE_PLATE.height * 100}%`, width: `${width / CARTRIDGE_PLATE.width * 100}%`, height: `${height / CARTRIDGE_PLATE.height * 100}%` }} />)}
    <svg className="cartridge-shell" viewBox="0 0 1000 680" preserveAspectRatio="none" aria-hidden="true"><path d="M20 1H928L999 72V220H991V256H999V402H991V438H999V660Q999 679 980 679H20Q1 679 1 660V20Q1 1 20 1Z" /><path className="cartridge-edge" d="M2 660V20Q2 2 20 2H928L998 72" /><path className="cartridge-grip" d="M80 640H920V650H80Z" /><path className="cartridge-ridges" d="M200 600H800M200 612H800M200 624H800" /><path className="cartridge-triangle" d="m28 36 10-18 10 18Z" /></svg>
    <div className="cartridge-label" aria-hidden="true" />
    <header className="cartridge-name" data-cart-face="cartLabel"><span className="notes-han" lang="zh-Hans" data-fact="profile.chineseName">{PROFILE.chineseName}</span><span data-fact="profile.name">{PROFILE.name}</span><i /><svg className="cartridge-name-rule" viewBox="0 0 240 4" aria-hidden="true"><path d="M0 2H240" /></svg>
      <svg viewBox="0 0 160 200" aria-hidden="true"><path d="M68 10h24v14c0 13 22 19 22 41 0 16-10 23-10 32 0 10 38 24 38 57 0 30-27 36-62 36s-62-6-62-36c0-33 38-47 38-57 0-9-10-16-10-32 0-22 22-28 22-41ZM65 10V4h30v6M57 92c16 6 30 6 46 0M53 100c18 8 37 8 54 0M108 98c8 13 4 25 15 35M48 188v8h64v-8" /><path className="cartridge-slot-mark" d="M57 155h46" /></svg>
    </header>
    <div className="cartridge-keys">
      <a className="cartridge-key" data-control="1" data-cart-face="cartKey1" data-form="key" href={PROFILE.links[0].href} target="_blank" rel="noreferrer"><i aria-hidden="true" /><span className="notes-han" aria-hidden="true">{NUMERALS[0]}</span><svg viewBox="0 0 60 70" aria-hidden="true"><rect x="12" y="4" width="28" height="40" rx="14" /><rect x="22" y="26" width="28" height="40" rx="14" /></svg><span data-fact="profile.links.0.label">{PROFILE.links[0].label}</span></a>
      <a className="cartridge-key" data-control="2" data-cart-face="cartKey2" data-form="key" href={PROFILE.links[1].href} target="_blank" rel="noreferrer"><i aria-hidden="true" /><span className="notes-han" aria-hidden="true">{NUMERALS[1]}</span><svg viewBox="0 0 60 70" aria-hidden="true"><path d="M30 62C10 48 8 23 10 8C26 24 31 43 30 62ZM30 62C31 34 41 18 54 12C52 36 43 52 30 62ZM30 62C17 56 7 53 3 40C17 39 26 49 30 62Z" /></svg><span data-fact="profile.links.1.label">{PROFILE.links[1].label}</span></a>
      <a className="cartridge-key" data-control="3" data-cart-face="cartKey3" data-form="key" href={PROFILE.links[2].href}><i aria-hidden="true" /><span className="notes-han" aria-hidden="true">{NUMERALS[2]}</span><svg viewBox="0 0 60 70" aria-hidden="true"><path d="M3 14H57V56H3ZM3 14L30 36L57 14M3 56L22 32M57 56L38 32" /></svg><span data-fact="profile.links.2.label">{PROFILE.links[2].label}</span></a>
      <button className="cartridge-key" data-control="4" data-cart-face="cartKey4" data-form="key" onClick={() => void copy()}><i aria-hidden="true" /><span className="notes-han" aria-hidden="true">{NUMERALS[3]}</span><svg viewBox="0 0 60 70" aria-hidden="true"><path d="M12 8H51V55H12ZM12 18H3V64H42V55" /></svg><span data-address data-fact="profile.email" tabIndex={-1}>{PROFILE.email?.split('@')[0]}<wbr />{PROFILE.email?.includes('@') ? `@${PROFILE.email.split('@')[1]}` : ''}</span><span className="copy-tag notes-mono" aria-live="polite">{copied ? 'COPIED' : 'COPY'}</span></button>
      <a className="cartridge-key" data-control="5" data-cart-face="cartKey5" data-form="key" href={PROFILE.resumeUrl} target="_blank" rel="noreferrer"><i aria-hidden="true" /><span className="notes-han" aria-hidden="true">{NUMERALS[4]}</span><svg viewBox="0 0 60 70" aria-hidden="true"><path d="M9 3H36L51 18V66H9ZM36 3V18H51M18 31H42M18 41H42M18 51H35" /></svg><span data-word>RÉSUMÉ · PDF</span></a>
    </div>
    <button className="cartridge-eject" data-eject data-cart-face="cartSlider" aria-label="EJECT" data-contact-close data-form="eject-switch"><i /><span>EJECT</span><small>ESC</small></button>
    <span className="cartridge-eject-word" data-cart-face="cartEject" aria-hidden="true">EJECT</span>
  </section>
}
