'use client'

import { useEffect, useRef, type RefObject } from 'react'
import { PROFILE } from '@/lib/portfolio/profile'
import { ContactLinks } from './contact-links'
import { FormPerf } from './sheet'
import { Stub } from './stub'

export function ContactSlip({ onClose, anchor }: { onClose: () => void; anchor?: RefObject<HTMLElement | null> }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const closing = useRef(false)
  useEffect(() => {
    const element = dialog.current
    const trigger = anchor?.current ?? document.querySelector<HTMLElement>('.bail [aria-haspopup="dialog"]')
    const align = () => {
      if (!element) return
      const left = trigger?.getBoundingClientRect().left ?? Math.max(12, innerWidth - 332)
      const top = trigger?.closest('.bail')?.getBoundingClientRect().bottom ?? 48
      element.style.left = `${left}px`
      element.style.top = `${top}px`
      // The open CONTACT cell leaves 276px to the viewport edge, not a 320px sheet.
      element.style.width = `${Math.min(320, innerWidth - left - 12)}px`
      element.style.maxHeight = `${Math.max(0, innerHeight - top - 12)}px`
    }
    element?.showModal()
    align()
    const observer = new ResizeObserver(align)
    if (trigger?.parentElement) observer.observe(trigger.parentElement)
    window.addEventListener('resize', align)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', align)
      element?.close()
    }
  }, [anchor])
  const tearOff = () => {
    if (closing.current) return
    closing.current = true
    const finish = () => {
      dialog.current?.close()
      onClose()
    }
    if (!dialog.current || matchMedia('(prefers-reduced-motion: reduce)').matches) { finish(); return }
    void dialog.current.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(40px)' }], { duration: 120, easing: 'steps(4, end)', fill: 'forwards' }).finished.then(finish, finish)
  }
  return <dialog ref={dialog} className="contact-slip" aria-labelledby="contact-title" onCancel={event => { event.preventDefault(); tearOff() }}>
    <span className="sheet-edge sheet-edge-left" aria-hidden="true" />
    <FormPerf label="Contact" id="contact-title" />
    <div className="contact-slip-content">
      {PROFILE.email && <div className="contact-email"><span className="label">Email</span><a className="data" href={`mailto:${PROFILE.email}`}>{PROFILE.email}</a></div>}
      <ContactLinks />
      <p className="label">Tear off — Esc</p>
      <Stub icon="cross" onClick={tearOff}>Tear off</Stub>
    </div>
  </dialog>
}
