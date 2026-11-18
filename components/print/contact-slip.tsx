'use client'

import { useEffect, useRef } from 'react'
import { PROFILE } from '@/lib/portfolio/profile'
import { ContactLinks } from './contact-links'
import { FormPerf } from './sheet'
import { Stub } from './stub'

export function ContactSlip({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const closing = useRef(false)
  useEffect(() => {
    const element = dialog.current
    const sheet = document.querySelector<HTMLElement>('.print-sheet')
    const frame = document.querySelector<HTMLElement>('.document-frame')
    const savedScroll = window.scrollY
    const savedOverflow = document.documentElement.style.overflow
    let inset = false
    const align = () => {
      if (!element) return
      const edge = sheet?.getBoundingClientRect().right ?? innerWidth / 2
      const bail = document.querySelector('.bail')?.getBoundingClientRect().bottom ?? 48
      const fits = edge + element.offsetWidth <= innerWidth - 12
      element.dataset.dock = fits ? 'edge' : 'feed'
      element.style.left = `${fits ? edge : Math.max(12, edge - element.offsetWidth)}px`
      const tabs = sheet?.querySelector('.sheet-tabs')?.getBoundingClientRect()
      const top = fits ? Math.max(bail, (tabs?.bottom ?? bail) + 16) : bail
      element.style.top = `${top}px`
      element.style.maxHeight = `${innerHeight - top - 12}px`
      if (frame && !fits) {
        frame.style.setProperty('--contact-reserve', `${element.offsetHeight + 24}px`)
        if (!inset) window.scrollTo(0, 0)
        document.documentElement.style.overflow = 'hidden'
        inset = true
      } else {
        frame?.style.removeProperty('--contact-reserve')
        document.documentElement.style.overflow = savedOverflow
        if (inset) window.scrollTo(0, savedScroll)
        inset = false
      }
    }
    element?.showModal()
    align()
    const observer = new ResizeObserver(align)
    if (sheet) observer.observe(sheet)
    window.addEventListener('resize', align)
    window.addEventListener('scroll', align, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', align)
      window.removeEventListener('scroll', align)
      frame?.style.removeProperty('--contact-reserve')
      document.documentElement.style.overflow = savedOverflow
      if (inset) window.scrollTo(0, savedScroll)
      element?.close()
    }
  }, [])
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
