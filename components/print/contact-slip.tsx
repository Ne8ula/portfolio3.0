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
    element?.showModal()
    return () => element?.close()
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
