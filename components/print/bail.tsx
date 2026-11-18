'use client'

import { useEffect, useRef, useState, type MouseEventHandler } from 'react'
import { usePathname } from 'next/navigation'
import { PROFILE } from '@/lib/portfolio/profile'
import { Stub } from './stub'
import { ContactSlip } from './contact-slip'

export type BailProps = {
  place: string
  returnTo?: string | { href: string; label: string; onClick?: MouseEventHandler<HTMLAnchorElement> }
  desk?: boolean
}
export function Bail({ place, returnTo, desk = false }: BailProps) {
  const pathname = usePathname()
  const [contact, setContact] = useState(false)
  const trigger = useRef<HTMLAnchorElement>(null)
  const record = useRef<SVGSVGElement>(null)
  const back = typeof returnTo === 'string' ? { href: returnTo, label: 'Back to the desk' } : returnTo
  useEffect(() => {
    const update = () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const range = document.documentElement.scrollHeight - innerHeight
      if (record.current) record.current.style.transform = `rotate(${range > 0 ? scrollY / range * 360 : 0}deg)`
    }
    window.addEventListener('scroll', update, { passive: true })
    update()
    return () => window.removeEventListener('scroll', update)
  }, [])
  const close = () => { setContact(false); trigger.current?.focus({ preventScroll: true }) }
  return <>
    <header className="bail label">
      <div className="bail-left">
        {!desk && <a className="bail-identity" href="/">{PROFILE.name}<span> · {PROFILE.targetRole}</span></a>}
        <div className="place-marker">
          <svg ref={record} className="record-glyph" aria-hidden="true" viewBox="0 0 16 16" width="16" height="16">
            <circle cx="8" cy="8" r="8" fill="var(--ink)" /><circle cx="8" cy="8" r="3.3" fill="var(--jade)" />
            <path d="M7.2 4.7h1.6v2.2H7.2z" fill="var(--sheet)" />
          </svg>
          <span>{place}</span>
        </div>
        {back && <Stub href={back.href} onClick={back.onClick} icon="back">{back.label}</Stub>}
      </div>
      <nav className="bail-nav" aria-label="Primary">
        <a href="/projects" aria-current={pathname.startsWith('/projects') ? 'page' : undefined}>Projects</a>
        <a href="/about" aria-current={pathname === '/about' ? 'page' : undefined}>About</a>
        <a ref={trigger} href="/about#form-03-contact" onClick={event => { event.preventDefault(); setContact(true) }} aria-haspopup="dialog" aria-expanded={contact}>Contact</a>
        <a href="/summary" aria-current={pathname === '/summary' ? 'page' : undefined}>Summary</a>
      </nav>
    </header>
    {contact && <ContactSlip onClose={close} />}
  </>
}
