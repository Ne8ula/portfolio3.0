'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'
import { SITE_NAV } from '@/lib/site/navigation'
import { ThemeControl } from './theme'
import './notes.css'

export const NUMERALS = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'] as const
export type Place = 'DESK' | 'CRATE' | 'DECK' | 'TRACK' | 'NOTES' | 'PROJECTS' | 'ABOUT' | 'SUMMARY' | 'ASK'

export function Head() { return <i className="notes-head" data-device="groove-and-stylus" data-part="head" aria-hidden="true" /> }
export function Groove() { return <i className="notes-groove" data-device="groove-and-stylus" data-part="groove" aria-hidden="true" /> }
export function Pair({ label, children }: { label: string; children: ReactNode }) {
  return <span className="notes-pair" data-device="pair"><span className="notes-mono" data-device="pair">{label}</span><Groove /><Head /><span data-device="pair">{children}</span></span>
}
export function Legend({ label, children }: { label: string; children: ReactNode }) {
  return <span className="notes-legend notes-mono" data-device="legend"><Pair label={label}>{children}</Pair></span>
}
export function Control({ href, children, onClick, current = false, className = '' }: { href?: string; children: ReactNode; onClick?: () => void; current?: boolean; className?: string }) {
  const content = <><Groove /><Head /><span data-device="control">{children}</span></>
  return href ? <a className={`notes-control ${className}`} data-device="control" data-current={current} href={href} onClick={onClick}>{content}</a>
    : <button type="button" className={`notes-control ${className}`} data-device="control" data-current={current} onClick={onClick}>{content}</button>
}
export function BandRow({ number, title, fact, children, href, current = false }: { number: number; title: string; fact?: string; children?: ReactNode; href?: string; current?: boolean }) {
  const titleGroup = <span className="notes-band-name" data-group="band" data-device="band-row"><span className="notes-numeral" lang="zh-Hans" data-device="band-row" data-part="numeral" aria-hidden="true">{NUMERALS[number - 1]}</span><span data-device="band-row" data-fact={fact}>{title}</span></span>
  return <div className="notes-band" data-device="band-row" data-current={current}>
    {href ? <a className="notes-band-link" href={href} data-device="band-row">{titleGroup}</a> : titleGroup}
    {children}
  </div>
}
export function SilkText({ text, phone = false }: { text: string; phone?: boolean }) {
  return <span className={`notes-han notes-silk ${phone ? 'notes-silk-phone' : ''}`} lang="zh-Hans" data-device="name-block">
    {[...text].map((char, i) => <span className="notes-glyph" data-device="name-block" data-silk-glyph={char} data-silk-cells="1,3" key={i}>
      <span className="notes-glyph-real" data-device="name-block">{char}</span>
      <span className="notes-glyph-copy" data-device="name-block" aria-hidden="true">{char}</span>
      <i className="notes-silk-edge" data-device="name-block" data-part="groove" aria-hidden="true" />
    </span>)}
  </span>
}
export function HeaderB({ compact = false }: { compact?: boolean }) {
  return <header className={`notes-header-b ${compact ? 'notes-header-compact' : ''}`} data-device="name-block">
    <div data-group="header-b" data-device="name-block">
      <SilkText text="熊浩辰" phone={compact} />
      <h1 className="notes-name" data-fact="profile.name" data-device="name-block">{PROFILE.name}</h1>
    </div>
    <i className="notes-title-rule" data-device="name-block" data-part="groove" aria-hidden="true" />
    <p className="notes-role" data-fact="profile.targetRole" data-device="name-block">{PROFILE.targetRole}</p>
  </header>
}
export function Seal() { return <span className="notes-seal notes-han" lang="zh-Hans" data-device="seal">渝</span> }

export function TopLine({ current, record, noWebGL = false, onRecord }: { current: Place; record?: string; noWebGL?: boolean; onRecord?: (slug: string) => void }) {
  const [hovered, setHovered] = useState<string | undefined>()
  const [phone, setPhone] = useState(false)
  useEffect(() => {
    const query = matchMedia('(max-width: 767px)')
    const change = () => setPhone(query.matches)
    change(); query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  return <header className="notes-topline" data-device="top-line">
    <div className="notes-phone-name" data-device="name-block"><HeaderB compact /></div>
    <nav className="notes-sides" data-device="top-line" aria-label="Main navigation">
      {SITE_NAV.map((item, i) => {
        const word = item.label.toUpperCase(), active = current === word
        const han = item.label === 'Contact' ? '联系' : item.label === 'Ask' ? '问' : null
        return <a href={item.kind === 'contact' ? '#contact' : item.href} className="notes-side" key={item.label} data-group={`side-${i}`} data-device="top-line" data-current={active} aria-current={active ? 'page' : undefined}>
          <span className="notes-side-mark notes-mono" data-device="top-line"><Head />{`A${i + 1}`}</span>
          {han && <span className="notes-side-han notes-han" lang="zh-Hans" data-device="top-line" data-part="numeral" aria-hidden="true">{han}</span>}
          <span className="notes-side-word" data-device="top-line">{word}</span>
        </a>
      })}
    </nav>
    <nav className="notes-record-index" data-device="records-index" aria-label="Records">
      <span className="notes-index-label" data-device="records-index"><span className="notes-mono" data-device="records-index">RECORDS</span><span className="notes-han" lang="zh-Hans" data-device="records-index">唱片</span></span>
      {NUMERALS.map((numeral, i) => {
        const project = PROJECTS[i], active = project && (hovered ?? record) === project.slug
        const content = <><span className="notes-han" lang="zh-Hans" data-device="records-index" data-part="numeral">{numeral}</span><span className="notes-index-tag notes-mono" data-device="records-index" data-fact={project ? `projects.${project.slug}.title` : undefined}>{project?.title ?? 'NOT YET PRESSED'}</span></>
        return project ? <a key={numeral} data-device="records-index" data-current={active} href={phone || noWebGL ? `/projects/${project.slug}` : `/?record=${project.slug}`} aria-label={project.title} onPointerEnter={() => setHovered(project.slug)} onPointerLeave={() => setHovered(undefined)} onFocus={() => setHovered(project.slug)} onBlur={() => setHovered(undefined)} onClick={onRecord ? event => { event.preventDefault(); onRecord(project.slug) } : undefined}>{content}</a>
          : <button type="button" key={numeral} data-device="records-index" aria-label={`${numeral} · NOT YET PRESSED`} aria-disabled="true">{content}</button>
      })}
    </nav>
    <ThemeControl />
  </header>
}

export function ArmScale({ current, stops, backHref = '/', backLabel = 'BACK TO THE DESK' }: { current: Place; stops?: readonly { name: Place; href?: string }[]; backHref?: string; backLabel?: string }) {
  const road = stops ?? [{ name: 'DESK' as const, href: '/' }, { name: current }]
  const present = road.findIndex(stop => stop.name === current)
  return <nav className="notes-arm" data-device="arm-scale" aria-label="Place">
    <Control href={backHref}>{backLabel}</Control><Legend label="ESC">BACK</Legend>
    <ol className="notes-stops" data-device="arm-scale">
      {road.map((stop, i) => <li key={`${stop.name}-${i}`} data-device="arm-scale" data-played={i < present} data-current={i === present}>
        {i < present && stop.href ? <a className="notes-mono" href={stop.href} data-device="arm-scale">{stop.name}</a> : <span className="notes-mono" data-device="arm-scale" aria-current={i === present ? 'location' : undefined}>{stop.name}</span>}
        <i className="notes-stop-line" data-device="arm-scale" data-part="groove" aria-hidden="true" /><i className="notes-tick" data-device="arm-scale" aria-hidden="true" />{i === present && <Head />}
      </li>)}
    </ol>
  </nav>
}

export function DeskPlate() {
  const plate = useRef<HTMLDivElement>(null)
  useEffect(() => {
    plate.current?.querySelectorAll('img').forEach(image => {
      if (image.complete && image.naturalWidth === 0) image.style.visibility = 'hidden'
    })
  }, [])
  return <div ref={plate} className="notes-plate" data-device="desk-plate" aria-hidden="true">
    {(['dark', 'light'] as const).map(theme => <picture key={theme} data-plate-theme={theme} data-device="desk-plate">
      <source data-device="desk-plate" media="(max-width: 767px)" srcSet={`/v4/plate-phone-${theme}.png`} width="1560" height="1170" />
      {/* Native picture preserves the exact plate crop and intrinsic dimensions. */}
      <img src={`/v4/plate-summary-${theme}.png`} srcSet={`/v4/plate-summary-${theme}.png 3840w, /v4/plate-summary-${theme}@2x.png 7680w`} sizes="max(100vw, calc(3840 * min(100vh / 1080, 100vw / 1500)))" width="3840" height="560" alt="" data-device="desk-plate" fetchPriority="high" onError={event => { event.currentTarget.style.visibility = 'hidden' }} onLoad={event => { event.currentTarget.style.visibility = 'visible' }} />
    </picture>)}
  </div>
}

export function ContactLinks({ card = false }: { card?: boolean }) {
  return <div className="notes-links" data-device="groove-and-stylus">
    {PROFILE.links.map((link, i) => <Control key={link.href} href={link.href}><span data-device="control" data-fact={`profile.links.${i}.label`}>{link.label}</span></Control>)}
    {PROFILE.email && (card ? <a className="notes-email-pair" href={`mailto:${PROFILE.email}`} data-device="pair"><Pair label="EMAIL"><span data-device="pair" data-fact="profile.email">{PROFILE.email}</span></Pair></a> : <Control href={`mailto:${PROFILE.email}`}><span data-device="control" data-fact="profile.email">{PROFILE.email}</span></Control>)}
    {PROFILE.resumeUrl && <Control href={PROFILE.resumeUrl}>RÉSUMÉ · PDF</Control>}
  </div>
}

export function ContactCard() {
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    const card = section.current!, frame = card.closest<HTMLElement>('.notes')!, page = frame.querySelector<HTMLElement>('.notes-page')!
    let priorFocus: HTMLElement | null = null, scroll = 0, openedHere = false
    const close = () => {
      if (openedHere) history.back()
      else { history.replaceState(history.state, '', location.pathname + location.search); sync() }
    }
    const sync = () => {
      const open = location.hash === '#contact'
      if (open === frame.hasAttribute('data-contact-open')) return
      frame.toggleAttribute('data-contact-open', open)
      page.inert = open
      if (open) {
        priorFocus = document.activeElement as HTMLElement; scroll = scrollY
        card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true')
        document.body.style.overflow = 'hidden'
        card.querySelector<HTMLElement>('a,button')?.focus({ preventScroll: true })
      } else {
        card.removeAttribute('role'); card.removeAttribute('aria-modal')
        document.body.style.overflow = ''
        window.scrollTo(0, scroll); priorFocus?.focus({ preventScroll: true }); openedHere = false
      }
    }
    const click = (event: MouseEvent) => {
      const target = (event.target as Element).closest<HTMLAnchorElement>('a[href="#contact"]')
      if (target) { event.preventDefault(); openedHere = true; history.pushState(history.state, '', '#contact'); sync() }
      if ((event.target as Element).closest('[data-contact-close]')) { event.preventDefault(); close() }
    }
    const key = (event: KeyboardEvent) => {
      if (!frame.hasAttribute('data-contact-open')) return
      if (event.key === 'Escape') { event.preventDefault(); close() }
      if (event.key === 'Tab') {
        const items = [...card.querySelectorAll<HTMLElement>('a[href],button')]
        const index = items.indexOf(document.activeElement as HTMLElement)
        if (event.shiftKey && index <= 0) { event.preventDefault(); items.at(-1)?.focus() }
        if (!event.shiftKey && index === items.length - 1) { event.preventDefault(); items[0]?.focus() }
      }
    }
    frame.dataset.enhanced = 'true'; sync()
    frame.addEventListener('click', click); window.addEventListener('keydown', key)
    window.addEventListener('popstate', sync); window.addEventListener('hashchange', sync)
    return () => { frame.removeEventListener('click', click); window.removeEventListener('keydown', key); window.removeEventListener('popstate', sync); window.removeEventListener('hashchange', sync); frame.removeAttribute('data-contact-open'); frame.removeAttribute('data-enhanced'); card.removeAttribute('role'); card.removeAttribute('aria-modal'); page.inert = false; document.body.style.overflow = '' }
  }, [])
  return <section id="contact" ref={section} className="notes-contact" aria-labelledby="notes-contact-title" data-device="insert-card">
    <h2 id="notes-contact-title" data-group="contact" data-device="insert-card"><SilkText text="联系" /><span data-device="insert-card">CONTACT</span></h2>
    <ContactLinks card />
    <a className="notes-control notes-contact-close" href="#" data-contact-close data-device="legend"><Head /><span data-device="legend">CLOSE</span><Legend label="ESC">BACK</Legend></a>
  </section>
}

export function ScrollThumb() {
  const thumb = useRef<HTMLElement>(null)
  useEffect(() => {
    const update = () => {
      const span = document.documentElement.scrollHeight - innerHeight
      if (thumb.current) thumb.current.style.top = `${span > 0 ? scrollY / span * 100 : 0}%`
    }
    update(); window.addEventListener('scroll', update, { passive: true }); window.addEventListener('resize', update)
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update) }
  }, [])
  return <div className="notes-scroll" data-device="scroll-thumb" data-part="groove" aria-hidden="true"><i ref={thumb} data-device="scroll-thumb" data-part="head" /></div>
}

export function NotesFrame({ children, current, plate = false, noWebGL = false, backHref, backLabel, stops }: { children: ReactNode; current: Place; plate?: boolean; noWebGL?: boolean; backHref?: string; backLabel?: string; stops?: readonly { name: Place; href?: string }[] }) {
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('.notes[data-contact-open]') || event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) return
      const href = event.key === 'Escape' ? backHref ?? '/' : ({ p: '/projects', q: '/?ask=1', c: '#contact' } as Record<string, string>)[event.key.toLowerCase()]
      if (!href) return
      event.preventDefault()
      if (href === '#contact') document.querySelector<HTMLAnchorElement>('.notes a[href="#contact"]')?.click()
      else location.assign(href)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [backHref])
  return <div className="notes" data-device="liner-notes">
    <div className="notes-page" data-device="liner-notes">
      {plate && <DeskPlate />}<TopLine current={current} noWebGL={noWebGL} /><ArmScale current={current} backHref={backHref} backLabel={backLabel} stops={stops} />
      {children}
      <footer className="notes-foot" data-device="groove-and-stylus"><Control href="/">BACK TO THE DESK</Control><Legend label="T">NIGHT · DAY</Legend></footer>
    </div>
    <ContactCard /><ScrollThumb />
  </div>
}
