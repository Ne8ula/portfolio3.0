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
  const blanks = useRef<HTMLDivElement>(null)
  const [blankCount, setBlankCount] = useState(1)
  useEffect(() => {
    const element = blanks.current
    if (!element) return
    const observer = new ResizeObserver(() => {
      const width = element.clientWidth
      setBlankCount(Math.max(1, Math.min(Math.floor(width / 144), Math.ceil(width / 240))))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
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
        <div className="bail-cell place-marker">
          <svg ref={record} className="record-glyph" aria-hidden="true" viewBox="0 0 16 16" width="16" height="16">
            <circle cx="8" cy="8" r="8" fill="var(--ink)" /><circle cx="8" cy="8" r="3.3" fill="var(--sheet)" />
            <path d="M7.2 4.7h1.6v2.2H7.2z" fill="var(--ink)" />
          </svg>
          <span>{place}</span>
        </div>
        {!desk && <a className="bail-cell bail-identity" href="/">{PROFILE.name}<span> · {PROFILE.targetRole}</span></a>}
        {back && <><span className="bail-cell bail-return-divider" aria-hidden="true" /><Stub className="bail-return" href={back.href} onClick={back.onClick} icon="back">{back.label}</Stub></>}
      </div>
      <div className="bail-blanks" ref={blanks} aria-hidden="true">{Array.from({ length: blankCount }, (_, i) => <span className="bail-cell" key={i} />)}</div>
      <nav className="bail-nav" aria-label="Primary">
        <a className="bail-cell" href="/projects" aria-current={pathname.startsWith('/projects') ? 'page' : undefined}>Projects</a>
        <a className="bail-cell" href="/about" aria-current={pathname === '/about' ? 'page' : undefined}>About</a>
        <a className="bail-cell" ref={trigger} href="/about#form-03-contact" onClick={event => { event.preventDefault(); setContact(true) }} aria-haspopup="dialog" aria-expanded={contact}>Contact{contact && <span className="bail-open"> · Open</span>}</a>
        <a className="bail-cell" href="/summary" aria-current={pathname === '/summary' ? 'page' : undefined}>Summary</a>
      </nav>
    </header>
    {contact && <ContactSlip onClose={close} anchor={trigger} />}
  </>
}
