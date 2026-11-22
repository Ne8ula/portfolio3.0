'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'
import { SITE_NAV } from '@/lib/site/navigation'
import { ThemeControl } from './theme'
import { RecordMark } from './record-mark'
import './notes.css'

export const NUMERALS = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'] as const
export type Place = 'DESK' | 'CRATE' | 'DECK' | 'TRACK' | 'NOTES' | 'PROJECTS' | 'ABOUT' | 'SUMMARY' | 'ASK'

export function FusedWord({ word, han }: { word: string; han: string }) {
  return <span className="notes-fused" data-device="fused-word" data-part="fused" data-group="fused"><span className="notes-fused-han notes-han" lang="zh-Hans" data-device="fused-word" aria-hidden="true">{han}</span><span className="notes-fused-word" data-device="fused-word">{word}</span></span>
}
export function Credit({ label, fact, children }: { label: 'Role' | 'Date' | 'Category' | 'Status'; fact: string; children: ReactNode }) {
  return <span className="notes-credit" data-device="credits"><span className="notes-visually-hidden" data-device="credits">{label}</span><span data-device="credits" data-fact={fact}>{children}</span></span>
}
export function Control({ href, children, onClick, current = false, className = '', keyHint }: { href?: string; children: ReactNode; onClick?: () => void; current?: boolean; className?: string; keyHint?: string }) {
  const content = <><RecordMark state={current ? 'present' : 'rest'} /><span data-device="control">{children}</span>{keyHint && <span className="notes-key notes-mono" data-device="control">{keyHint}</span>}</>
  return href ? <a className={`notes-control ${className}`} data-device="control" data-current={current} href={href} onClick={onClick}>{content}</a>
    : <button type="button" className={`notes-control ${className}`} data-device="control" data-current={current} onClick={onClick}>{content}</button>
}
export function BandRow({ number, title, fact, children, href, current = false, unpressed = false }: { number: number; title: string; fact?: string; children?: ReactNode; href?: string; current?: boolean; unpressed?: boolean }) {
  const titleGroup = <span className="notes-band-name" data-group="band" data-device="track-row"><span className="notes-numeral" lang="zh-Hans" data-device="track-row" data-part="numeral" aria-hidden="true">{NUMERALS[number - 1]}</span><span className="notes-band-word" data-device="track-row" data-fact={unpressed ? undefined : fact}>{unpressed ? 'NOT YET PRESSED' : title}</span></span>
  return <div className="notes-band" data-device="track-row" data-current={current} data-unpressed={unpressed}>
    {href && !unpressed ? <a className="notes-band-link" href={href} data-device="track-row">{titleGroup}</a> : titleGroup}
    {children}
  </div>
}
export function SilkText({ text, phone = false }: { text: string; phone?: boolean }) {
  return <span className={`notes-han notes-silk ${phone ? 'notes-silk-phone' : ''}`} lang="zh-Hans" data-device="name-block">
    {[...text].map((char, i) => <span className="notes-glyph" data-device="name-block" data-silk-glyph={char} data-silk-cells="1,3" key={i}>
      <span className="notes-glyph-real" data-device="name-block">{char}</span>
      <span className="notes-glyph-copy" data-device="name-block" aria-hidden="true">{char}</span>
      <i className="notes-silk-edge" data-device="name-block" aria-hidden="true" />
    </span>)}
  </span>
}
export function HeaderB({ compact = false }: { compact?: boolean }) {
  return <header className={`notes-header-b ${compact ? 'notes-header-compact' : ''}`} data-device="name-block">
    <div data-group="header-b" data-device="name-block" data-part="name">
      <SilkText text="熊浩辰" phone={compact} />
      <h1 className="notes-name" data-fact="profile.name" data-device="name-block">{PROFILE.name}</h1>
    </div>
    <i className="notes-title-rule" data-device="name-block" aria-hidden="true" />
    <p className="notes-role" data-fact="profile.targetRole" data-device="name-block">{PROFILE.targetRole}</p>
  </header>
}
export function Seal() { return <span className="notes-seal notes-han" lang="zh-Hans" data-device="seal" data-part="seal">渝</span> }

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
        const han = ['唱片', '熊浩辰', '联系', '问'][i]
        return <a href={item.kind === 'contact' ? '#contact' : item.href} className="notes-side" key={item.label} data-group={`side-${i}`} data-device="top-line" data-current={active} aria-current={active ? 'page' : undefined}>
          <span className="notes-side-mark notes-mono" data-device="top-line">{`A${i + 1}`}<RecordMark compact state="present" /></span>
          <FusedWord word={word} han={han} />
        </a>
      })}
    </nav>
    <nav className="notes-record-index" data-device="records-index" aria-label="Records">
      <span className="notes-index-label notes-mono" data-device="records-index">RECORDS</span>
      {NUMERALS.map((numeral, i) => {
        const project = PROJECTS[i], active = project && (hovered ?? record) === project.slug
        const content = <><span className="notes-han" lang="zh-Hans" data-device="records-index" data-part="numeral">{numeral}</span><span className="notes-index-tag notes-mono" data-device="records-index" data-fact={project ? `projects.${project.slug}.title` : undefined}>{project?.title ?? 'NOT YET PRESSED'}</span></>
        return project ? <a key={numeral} data-device="records-index" data-current={active} href={phone || noWebGL ? `/projects/${project.slug}` : `/?record=${project.slug}`} aria-label={project.title} onPointerEnter={() => setHovered(project.slug)} onPointerLeave={() => setHovered(undefined)} onFocus={() => setHovered(project.slug)} onBlur={() => setHovered(undefined)} onClick={onRecord ? event => { event.preventDefault(); onRecord(project.slug) } : undefined}>{content}</a>
          : <button type="button" key={numeral} data-device="records-index" aria-label={`${numeral} · NOT YET PRESSED`} aria-disabled="true" tabIndex={-1}>{content}</button>
      })}
    </nav>
    <ThemeControl />
  </header>
}

export function WayBack({ href = '/', label = 'BACK TO THE DESK' }: { href?: string; label?: string }) {
  return <nav className="notes-way-back" data-device="way-back" aria-label="Way back"><Control href={href} keyHint="ESC">{label}</Control></nav>
}

export function DeskPlate() {
  const plate = useRef<HTMLDivElement>(null)
  useEffect(() => {
    plate.current?.querySelectorAll('img').forEach(image => {
      if (image.complete && image.naturalWidth === 0) image.style.visibility = 'hidden'
    })
  }, [])
  return <div ref={plate} className="notes-plate" data-device="desk-plate" data-part="plate" aria-hidden="true">
    {(['dark', 'light'] as const).map(theme => <picture key={theme} data-plate-theme={theme} data-device="desk-plate">
      <source data-device="desk-plate" media="(max-width: 767px)" srcSet={`/v4/plate-phone-${theme}.png`} width="1560" height="1170" />
      {/* Native picture preserves the exact plate crop and intrinsic dimensions. */}
      <img src={`/v4/plate-summary-${theme}.png`} srcSet={`/v4/plate-summary-${theme}.png 3840w, /v4/plate-summary-${theme}@2x.png 7680w`} sizes="max(100vw, calc(3840 * min(100vh / 1080, 100vw / 1500)))" width="3840" height="560" alt="" data-device="desk-plate" fetchPriority="high" onError={event => { event.currentTarget.style.visibility = 'hidden' }} onLoad={event => { event.currentTarget.style.visibility = 'visible' }} />
    </picture>)}
  </div>
}

export function ContactLinks() {
  return <div className="notes-links" data-device="record-controls">
    {PROFILE.links.map((link, i) => <Control key={link.href} href={link.href} className="notes-link"><span data-device="control" data-fact={`profile.links.${i}.label`}>{link.label}</span></Control>)}
    {PROFILE.email && <Control href={`mailto:${PROFILE.email}`} className="notes-link"><span data-device="control" data-fact="profile.email">{PROFILE.email}</span></Control>}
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
    <h2 id="notes-contact-title" className="notes-section-head" data-device="insert-card"><FusedWord word="CONTACT" han="联系" /></h2>
    <ContactLinks />
    <a className="notes-control notes-contact-close" href="#" data-contact-close data-device="control"><RecordMark /><span data-device="control">CLOSE</span><span className="notes-key notes-mono" data-device="control">ESC</span></a>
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
  return <div className="notes-scroll" data-device="scroll-thumb" aria-hidden="true"><span ref={thumb} data-device="scroll-thumb"><RecordMark compact state="present" /></span></div>
}

export function NotesFrame({ children, current, plate = false, noWebGL = false, backHref, backLabel }: { children: ReactNode; current: Place; plate?: boolean; noWebGL?: boolean; backHref?: string; backLabel?: string }) {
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
      {plate && <DeskPlate />}<TopLine current={current} noWebGL={noWebGL} /><WayBack href={backHref} label={backLabel} />
      {children}
      <footer className="notes-foot" data-device="record-controls"><Control href="/" keyHint="ESC">BACK TO THE DESK</Control></footer>
    </div>
    <ContactCard /><ScrollThumb />
  </div>
}
