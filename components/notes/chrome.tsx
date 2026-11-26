'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { clearPosition } from '@/components/feed/stage/header-layout'
import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS, type Project } from '@/lib/projects/catalog'
import { SITE_NAV } from '@/lib/site/navigation'
import { Mist } from './mist'
import { ContactCard } from './contact-card'
export { ContactCard } from './contact-card'
import { RecordBar, type BarWeather } from './record-bar'
import { AskSheet } from './ask-sheet'
import { ListPlayer, LooseSide, Player } from './player'
import { fitTitleRules } from './title-rule'
import { canPlayRecords } from './project-route'
import { NameBlock } from './name-block'
import './notes.css'

import { NUMERALS, numeralAt } from './labels'
import { RecordNumeral } from './record-numeral'
export { NUMERALS } from './labels'
export type Place = 'DESK' | 'CRATE' | 'DECK' | 'TRACK' | 'NOTES' | 'PROJECTS' | 'ABOUT' | 'SUMMARY' | 'ASK' | 'CONTACT'

// Compatibility export: the fused drawing is retired; body heads are plain words.
export function FusedWord({ word }: { word: string; han: string }) {
  return <span data-device="plain-head">{word}</span>
}
export function Credit({ label, fact, children }: { label: 'Role' | 'Date' | 'Category' | 'Status'; fact: string; children: ReactNode }) {
  return <span className="notes-credit" data-device="credits"><span className="notes-visually-hidden" data-device="credits">{label}</span><span data-device="credits" data-fact={fact}>{children}</span></span>
}
export function Control({ href, children, onClick, current = false, className = '', keyHint }: { href?: string; children: ReactNode; onClick?: () => void; current?: boolean; className?: string; keyHint?: string }) {
  const content = <><span data-device="control">{children}</span>{keyHint && <span className="notes-key notes-mono" data-device="control">{keyHint}</span>}</>
  return href ? <a className={`notes-control ${className}`} data-device="control" data-current={current} href={href} onClick={onClick}>{content}</a>
    : <button type="button" className={`notes-control ${className}`} data-device="control" data-current={current} onClick={onClick}>{content}</button>
}
/** numeral="end" (amendment 04 §1, for rows whose record is on their right): words right-aligned to the numeral. */
export function BandRow({ number, title, fact, children, href, current = false, unpressed = false, numeral = 'start' }: { number: number; title: string; fact?: string; children?: ReactNode; href?: string; current?: boolean; unpressed?: boolean; numeral?: 'start' | 'end' }) {
  const titleGroup = <span className="notes-band-name" data-group="band" data-device="track-row"><span className="notes-numeral" lang="zh-Hans" data-device="track-row" data-part="numeral" aria-hidden="true">{NUMERALS[number - 1]}</span><span className="notes-band-word" data-device="track-row" data-fact={unpressed ? undefined : fact}>{unpressed ? 'NOT YET PRESSED' : title}</span></span>
  return <div className="notes-band" data-device="track-row" data-current={current} data-unpressed={unpressed} data-numeral={numeral === 'end' ? 'end' : undefined}>
    {href && !unpressed ? <a className="notes-band-link" href={href} data-device="track-row">{titleGroup}</a> : titleGroup}
    {children}
  </div>
}
// Keep the export and sizing hook used by the stage; the Silk treatment is retired.
export function SilkText({ text }: { text: string; phone?: boolean }) {
  return <span className="notes-han notes-silk" lang="zh-Hans" data-device="name-block">{text}</span>
}
export function HeaderB({ compact = false, main = false }: { compact?: boolean; main?: boolean }) {
  if (main) return <NameBlock />
  return <header className={`notes-header-b ${compact ? 'notes-header-compact' : ''}`} data-device="name-block">
    <div data-group="header-b" data-device="name-block" data-part="name">
      <span data-fact="profile.chineseName"><SilkText text={PROFILE.chineseName} phone={compact} /></span>
      <h1 className="notes-name" data-fact="profile.name" data-device="name-block">{PROFILE.name}</h1>
    </div>
    <i className="notes-title-rule" data-device="name-block" aria-hidden="true" />
    <p className="notes-role" data-fact="profile.targetRole" data-device="name-block">{PROFILE.targetRole}</p>
  </header>
}
export function Seal() { return <span className="notes-seal notes-han" lang="zh-Hans" data-device="seal" data-part="seal">渝</span> }

export function Destinations({ current = 'PROJECTS', askHref }: { current?: Place; askHref?: string }) {
  return <nav className="notes-sides" data-device="destinations" data-subject="1" aria-label="Main navigation">{SITE_NAV.map((item, i) => <LooseSide key={item.label} size={64} caption={item.label.toUpperCase()} han={['唱片', '', '联系', '问'][i]} hanSize={[24, 24, 24, 33][i]} href={item.kind === 'contact' ? '#contact' : item.label === 'Ask' && askHref ? askHref : item.href} current={current === item.label.toUpperCase()} />)}</nav>
}
export function TopLine({ current, record, noWebGL = false, onRecord, documentPage = false, backHref, backLabel, weather, catalogue = PROJECTS }: { catalogue?: readonly Project[]; current: Place; record?: string; noWebGL?: boolean; onRecord?: (slug: string) => void; documentPage?: boolean; backHref?: string; backLabel?: string; mainRest?: boolean; weather?: BarWeather }) {
  const band = useRef<HTMLElement>(null)
  const [contact, setContact] = useState(false)
  useEffect(() => {
    const frame = band.current?.closest('.notes')
    const update = () => setContact(!!frame?.hasAttribute('data-contact-open'))
    const observer = new MutationObserver(update)
    if (frame) observer.observe(frame, { attributes: true, attributeFilter: ['data-contact-open'] })
    update()
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!documentPage) return
    const header = band.current!, frame = header.closest<HTMLElement>('.notes')!
    const update = () => {
      const c = Math.min(1, innerHeight / 1080, innerWidth / 1500)
      frame.style.setProperty('--bar-ground-alpha', String(Math.min(1, scrollY / (24 * c))))
    }
    update(); addEventListener('scroll', update, { passive: true })
    return () => removeEventListener('scroll', update)
  }, [documentPage])
  const [hovered, setHovered] = useState<string | undefined>()
  const [phone, setPhone] = useState(false), [webGL, setWebGL] = useState(false)
  useEffect(() => setWebGL(canPlayRecords()), [])
  useEffect(() => {
    const query = matchMedia('(max-width: 767px)')
    const change = () => setPhone(query.matches)
    change(); query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  const index = ['DECK', 'TRACK', 'NOTES'].includes(current) ? <nav className="notes-record-index" data-device="records-index" aria-label="Records">
      <span className="notes-index-label notes-mono" data-device="records-index">RECORDS</span>
      {Array.from({ length: Math.max(NUMERALS.length, catalogue.length) }, (_, i) => {
        const numeral = numeralAt(i)
        const project = catalogue[i], active = project && (hovered ?? record) === project.slug
        const content = <><span className="notes-han" lang="zh-Hans" data-device="records-index" data-part="numeral" data-figures={i >= NUMERALS.length || undefined}><RecordNumeral index={i} /></span><span className="notes-index-tag notes-mono" data-device="records-index" data-fact={project ? `projects.${project.slug}.title` : undefined}>{project?.title ?? 'NOT YET PRESSED'}</span></>
        return project ? <a key={numeral} data-device="records-index" data-current={active} href={phone || noWebGL || !webGL ? `/projects/${project.slug}` : `/?record=${project.slug}`} aria-label={project.title} onPointerEnter={() => setHovered(project.slug)} onPointerLeave={() => setHovered(undefined)} onFocus={() => setHovered(project.slug)} onBlur={() => setHovered(undefined)} onClick={onRecord ? event => { event.preventDefault(); onRecord(project.slug) } : undefined}>{content}</a>
          : <button type="button" key={numeral} data-device="records-index" aria-label={`${numeral} · NOT YET PRESSED`} aria-disabled="true">{content}</button>
      })}
    </nav> : null
  return <header ref={band} className="notes-topline" data-device="top-line" data-chrome="band">
    <RecordBar current={current} contact={contact} backHref={backHref} backLabel={backLabel} askHref={documentPage ? '?ask=1#ask' : undefined} aboutHref={phone || noWebGL || !webGL ? '/about' : '/?about=1'} weather={weather}>{index}</RecordBar>
  </header>
}

/** One link as a small Player: its word on the label (or its characters), one legend on the plinth. */
export function LegendPlayer({ href, label, word, han, fact, device = 'legend-control', size = 96, margin = 16, className = '' }: { href: string; label: string; word?: string; han?: string; fact?: string; device?: string; size?: number; margin?: number; className?: string }) {
  const [focused, setFocused] = useState(false)
  return <a href={href} className="notes-back-link" data-device={device} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}><Player size={size} margin={margin} word={word} han={han} hanSize={22} className={`player-back ${className}`} current={focused}><span className="player-mono" data-control-text="legend" data-fact={fact}>{label}</span></Player></a>
}
/** Amendment 04 §1: the label prints ESC; one legend. §3: plinth 88u high, m 12u. */
export function BackPlayer({ href = '/', label = 'BACK TO THE DESK' }: { href?: string; label?: string }) {
  return <LegendPlayer href={href} label={label} word="ESC" device="way-back-control" size={64} margin={12} className="player-way-back" />
}
export function WayBack({ current = 'DESK', href = '/', label = 'BACK TO THE DESK', active = true }: { current?: Place; href?: string; label?: string; active?: boolean }) {
  const desk = current === 'DESK'
  const [focused, setFocused] = useState(false)
  const player = <Player size={64} margin={12} word="ESC" current={focused} className="player-back player-way-back player-place"><span className="player-place-word" data-control-text="legend">{current === 'TRACK' ? 'DECK' : current}</span><span className="player-mono player-place-return" data-control-text="legend">{label}</span></Player>
  return <nav className="notes-way-back" data-device="way-back" data-chrome="back" data-place={active ? current === 'TRACK' ? 'DECK' : current : undefined} data-contact-close={current === 'CONTACT' ? '' : undefined} aria-label="Current place and way back">{desk ? <LooseSide size={64} caption="DESK" current arm={false} /> : <a className="notes-back-link" href={href} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>{player}</a>}</nav>
}

export function DeskPlate() {
  const plate = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = plate.current!
    node.querySelectorAll('img').forEach(image => {
      if (image.complete && image.naturalWidth === 0) image.style.visibility = 'hidden'
    })
  }, [])
  return <div ref={plate} className="notes-plate" data-device="desk-plate" data-part="plate" aria-hidden="true">
    {(['dark', 'light'] as const).map(theme => <picture key={theme} data-plate-theme={theme} data-device="desk-plate">
      <source data-device="desk-plate" media="(max-width: 767px)" srcSet={`/v4/plate-phone-${theme}.png`} width="1560" height="1170" />
      {/* Native picture preserves the exact plate crop and intrinsic dimensions. */}
      <img src={`/v4/plate-summary-${theme}.png`} srcSet={`/v4/plate-summary-${theme}.png 3840w, /v4/plate-summary-${theme}@2x.png 8064w`} sizes="(max-width: 767px) 100vw, calc(8064 * min(1px, 100vh / 1080, 100vw / 1500))" width="3840" height="560" alt="" data-device="desk-plate" fetchPriority="high" onError={event => { event.currentTarget.style.visibility = 'hidden' }} onLoad={event => { event.currentTarget.style.visibility = 'visible' }} />
    </picture>)}
  </div>
}

export function ContactLinks({ section = false, tight = false, insert = false }: { section?: boolean; tight?: boolean; insert?: boolean }) {
  const rows: { title: string; href: string; fact?: string }[] = [...PROFILE.links.map((link, i) => ({ title: link.label, href: link.href, fact: `profile.links.${i}.label` })), ...(PROFILE.email ? [{ title: PROFILE.email, href: `mailto:${PROFILE.email}`, fact: 'profile.email' }] : []), ...(PROFILE.resumeUrl ? [{ title: 'RÉSUMÉ · PDF', href: PROFILE.resumeUrl }] : [])]
  if (insert) return <div className="notes-contact-rows">{rows.map((row, i) => <a key={row.fact ?? row.href} href={row.href}><span className="notes-han" lang="zh-Hans" aria-hidden="true">{NUMERALS[i]}</span><span data-fact={row.fact}>{row.title}</span></a>)}<button type="button" className="notes-mono" data-contact-close>ESC CLOSE</button></div>
  return <ListPlayer title="CONTACT" han="联系" rows={rows} section={section} compact tight={tight} />
}

export function LegacyContactCard() {
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    const card = section.current!, frame = card.closest<HTMLElement>('.notes')!, page = frame.querySelector<HTMLElement>('.notes-page')!
    let priorFocus: HTMLElement | null = null, scroll = 0, openedHere = false, open = false
    const fit = () => {
      const post = frame.querySelector('[data-bar-band="contact"]')?.getBoundingClientRect()
      const c = Math.min(1, innerHeight / 1080, innerWidth / 1500)
      const left = Math.max(20, Math.min(post ? post.x - 40 * c : 20, innerWidth - 680 * c - 20))
      card.style.setProperty('--contact-left', left + 'px')
      card.style.translate = 'none'
      const preferred = card.getBoundingClientRect(), objects = window.__nd?.scene.anchors().objects
      if (open && objects) {
        const subjects = ['deck', 'lantern'].flatMap(name => {
          const a = objects[`${name}Min`], b = objects[`${name}Max`]
          return a && b ? [{ left: Math.min(a.x, b.x), top: Math.min(a.y, b.y), right: Math.max(a.x, b.x), bottom: Math.max(a.y, b.y) }] : []
        })
        const name = frame.querySelector('.needle-name')?.getBoundingClientRect()
        const obstacles = name ? [...subjects, name] : subjects
        const bounds = { left: 20, top: preferred.top, right: innerWidth - 20, bottom: innerHeight - 20 }
        // Keep the solid mist and its feather off both subjects before relaxing to the card's 32c gap.
        const next = clearPosition(preferred, obstacles, bounds, 80 * c) ?? clearPosition(preferred, obstacles, bounds, 32 * c) ?? clearPosition(preferred, subjects, bounds, 32 * c) ?? clearPosition(preferred, subjects.slice(0, 1), bounds, 32 * c)
        if (next) card.style.translate = `${next.left - preferred.left}px ${next.top - preferred.top}px`
      }
      const box = card.getBoundingClientRect()
      frame.style.setProperty('--mist-x', (box.left + box.width / 2) + 'px')
      frame.style.setProperty('--mist-y', (box.top + box.height / 2) + 'px')
      frame.style.setProperty('--mist-width', (box.width + 96 * c) + 'px')
      frame.style.setProperty('--mist-height', (box.height + 96 * c) + 'px')
    }
    const sync = () => {
      const next = location.hash === '#contact'
      if (next === open) return
      open = next
      if (open) {
        priorFocus = document.activeElement as HTMLElement; scroll = scrollY
        frame.setAttribute('data-contact-open', ''); page.inert = true
        card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true')
        document.body.style.overflow = 'hidden'; fit()
        card.querySelector<HTMLElement>('a,button')?.focus({ preventScroll: true })
      } else {
        frame.removeAttribute('data-contact-open'); page.inert = false
        card.removeAttribute('role'); card.removeAttribute('aria-modal')
        document.body.style.overflow = ''; window.scrollTo(0, scroll)
        priorFocus?.focus({ preventScroll: true }); openedHere = false
      }
    }
    const close = () => {
      if (openedHere) history.back()
      else { history.replaceState(history.state, '', location.pathname + location.search); sync() }
    }
    const click = (event: MouseEvent) => {
      if ((event.target as Element).closest('a[href="#contact"]')) { event.preventDefault(); openedHere = true; history.pushState(history.state, '', '#contact'); sync() }
      if (open && (event.target as Element).closest('[data-contact-close], [data-mist]')) { event.preventDefault(); close() }
    }
    const key = (event: KeyboardEvent) => {
      if (!open) return
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); close() }
      if (event.key === 'Tab') {
        const items = [...card.querySelectorAll<HTMLElement>('a[href],button')]
        const index = items.indexOf(document.activeElement as HTMLElement)
        if (event.shiftKey && index <= 0) { event.preventDefault(); items.at(-1)?.focus() }
        if (!event.shiftKey && index === items.length - 1) { event.preventDefault(); items[0]?.focus() }
      }
    }
    const holdScroll = () => { if (open && scrollY !== scroll) window.scrollTo(0, scroll) }
    if (location.hash === '#contact') window.scrollTo(0, 0)
    frame.dataset.enhanced = 'true'; sync()
    addEventListener('resize', fit); frame.addEventListener('click', click); addEventListener('keydown', key)
    addEventListener('popstate', sync); addEventListener('hashchange', sync); addEventListener('scroll', holdScroll, { passive: true })
    return () => {
      removeEventListener('resize', fit); frame.removeEventListener('click', click); removeEventListener('keydown', key)
      removeEventListener('popstate', sync); removeEventListener('hashchange', sync); removeEventListener('scroll', holdScroll)
      frame.removeAttribute('data-contact-open'); frame.removeAttribute('data-enhanced'); page.inert = false; document.body.style.overflow = ''
    }
  }, [])
  return <section id="contact" ref={section} className="notes-contact" aria-label="Contact" data-device="insert-card"><div className="notes-contact-draw"><ContactLinks insert /></div></section>
}

// Compatibility export; the native scrollbar replaces the gutter device.
export function ScrollThumb() { return null }

/** askSheet={false}: mounted over the stage, which has its own Ask (and its own h1). */
export function NotesFrame({ children, current, plate = false, noWebGL = false, backHref, backLabel, askSheet = true, catalogue = PROJECTS }: { catalogue?: readonly Project[]; children: ReactNode; current: Place; plate?: boolean; noWebGL?: boolean; backHref?: string; backLabel?: string; askSheet?: boolean }) {
  const [ask, setAsk] = useState(false), [phone, setPhone] = useState(false), [webGL, setWebGL] = useState(false)
  useEffect(() => setWebGL(canPlayRecords()), [])
  useEffect(() => {
    const query = matchMedia('(max-width: 767px)'), change = () => setPhone(query.matches)
    change(); query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  // Direction 03 §7: a return is named for the level it leads to; with no deck (a phone) the notes return to the records.
  const noDeck = current === 'NOTES' && (phone || noWebGL || !webGL)
  const returnHref = ask ? '/' : noDeck ? '/projects' : backHref, returnLabel = ask ? 'BACK TO THE DESK' : backLabel ?? (noDeck ? 'BACK TO THE RECORDS' : current === 'NOTES' ? 'BACK TO THE DECK' : undefined)
  useEffect(() => {
    const sync = () => setAsk(new URLSearchParams(location.search).get('ask') === '1')
    sync(); addEventListener('popstate', sync)
    return () => removeEventListener('popstate', sync)
  }, [])
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('.notes[data-contact-open]') || event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) return
      const href = event.key === 'Escape' ? returnHref ?? '/' : ({ p: '/projects', q: '?ask=1#ask', c: '#contact' } as Record<string, string>)[event.key.toLowerCase()]
      if (!href) return
      event.preventDefault()
      if (href === '#contact') document.querySelector<HTMLAnchorElement>('.notes a[href="#contact"]')?.click()
      else location.assign(href)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [returnHref])
  const frame = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const fit = () => { if (frame.current) fitTitleRules(frame.current) }
    fit(); void document.fonts.ready.then(fit); addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [ask])
  useEffect(() => {
    if (current === 'PROJECTS') return
    const live = !noWebGL && canPlayRecords()
    frame.current?.querySelectorAll<HTMLAnchorElement>('a[href]').forEach(link => {
      if (link.getAttribute('href')?.startsWith('#')) return
      const url = new URL(link.href, location.href)
      if (url.origin !== location.origin) return
      const project = catalogue.find(p => url.pathname === `/projects/${p.slug}` || url.pathname === '/' && url.searchParams.get('record') === p.slug && !url.searchParams.has('ask'))
      if (project) link.href = live ? `/?record=${project.slug}` : `/projects/${project.slug}`
    })
  }, [ask, noWebGL, current, catalogue])
  return <div ref={frame} className="notes notes-document-frame" data-device="liner-notes" data-ask-open={ask ? '' : undefined}>
    <div className="notes-page" data-device="liner-notes">
      {plate ? <DeskPlate /> : <div className="notes-phone-plate"><DeskPlate /></div>}<TopLine catalogue={catalogue} current={ask ? 'ASK' : current} noWebGL={noWebGL} documentPage backHref={returnHref} backLabel={returnLabel} />
      <div inert={ask || undefined} className="notes-document-content">{children}</div>
      {askSheet && <AskSheet catalogue={catalogue} slug={backHref?.split('record=')[1]} open={ask} />}
    </div>
    <Mist ask={ask} onClose={() => location.assign('/')} /><ContactCard />
  </div>
}
