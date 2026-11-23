'use client'

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { barFoot } from './bar-geometry'
import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'
import { SITE_NAV } from '@/lib/site/navigation'
import { ThemeControl } from './theme'
import { RecordBar, type BarWeather } from './record-bar'
import { AskSheet } from './ask-sheet'
import { ListPlayer, LooseSide, Player, ScrollSide, Side } from './player'
import { fitTitleRules } from './title-rule'
import { FocusRing } from './focus-ring'
import './notes.css'

import { NUMERALS } from './labels'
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
  return <header className={`notes-header-b ${compact ? 'notes-header-compact' : ''} ${main ? 'notes-header-main' : ''}`} data-device="name-block">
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
export function TopLine({ current, record, noWebGL = false, onRecord, documentPage = false, backHref, backLabel, mainRest = false, weather }: { current: Place; record?: string; noWebGL?: boolean; onRecord?: (slug: string) => void; documentPage?: boolean; backHref?: string; backLabel?: string; mainRest?: boolean; weather?: BarWeather }) {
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
  const [hovered, setHovered] = useState<string | undefined>()
  const [phone, setPhone] = useState(false)
  useEffect(() => {
    const query = matchMedia('(max-width: 767px)')
    const change = () => setPhone(query.matches)
    change(); query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  const rest = mainRest
  const index = !rest && !documentPage && !['SUMMARY', 'ABOUT', 'PROJECTS'].includes(current) ? <nav className="notes-record-index" data-device="records-index" aria-label="Records">
      <span className="notes-index-label notes-mono" data-device="records-index">RECORDS</span>
      {NUMERALS.map((numeral, i) => {
        const project = PROJECTS[i], active = project && (hovered ?? record) === project.slug
        const content = <><span className="notes-han" lang="zh-Hans" data-device="records-index" data-part="numeral">{numeral}</span><span className="notes-index-tag notes-mono" data-device="records-index" data-fact={project ? `projects.${project.slug}.title` : undefined}>{project?.title ?? 'NOT YET PRESSED'}</span></>
        return project ? <a key={numeral} data-device="records-index" data-current={active} href={phone || noWebGL ? `/projects/${project.slug}` : `/?record=${project.slug}`} aria-label={project.title} onPointerEnter={() => setHovered(project.slug)} onPointerLeave={() => setHovered(undefined)} onFocus={() => setHovered(project.slug)} onBlur={() => setHovered(undefined)} onClick={onRecord ? event => { event.preventDefault(); onRecord(project.slug) } : undefined}>{content}</a>
          : <button type="button" key={numeral} data-device="records-index" aria-label={`${numeral} · NOT YET PRESSED`} aria-disabled="true" tabIndex={-1}>{content}</button>
      })}
    </nav> : null
  const place = contact ? 'CONTACT' : current, href = contact ? '#' : backHref
  const label = contact ? `BACK TO THE ${current === 'TRACK' ? 'DECK' : current}` : backLabel
  return <header ref={band} className="notes-topline" data-device="top-line" data-chrome="band">
    {!phone && <RecordBar current={place} backHref={href} backLabel={label} askHref={documentPage ? '?ask=1#ask' : undefined} weather={weather}>{index}</RecordBar>}
    <div className="notes-phone-topline"><Destinations current={place} askHref={documentPage ? '?ask=1#ask' : undefined} /><WayBack current={place} href={href} label={label} active={phone} /><ThemeControl /></div>
    <FocusRing />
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
  const plate = useRef<HTMLDivElement>(null), clip = useId()
  const [size, setSize] = useState({ width: 1176, height: 928 })
  useEffect(() => {
    const node = plate.current!
    node.querySelectorAll('img').forEach(image => {
      if (image.complete && image.naturalWidth === 0) image.style.visibility = 'hidden'
    })
    const fit = () => {
      const box = node.getBoundingClientRect(), c = Math.min(1, innerHeight / 1080, innerWidth / 1500)
      if (box.width && box.height) setSize({ width: box.width / c, height: box.height / c })
    }
    const observer = new ResizeObserver(fit)
    observer.observe(node); fit()
    return () => observer.disconnect()
  }, [])
  const { width, height } = size
  return <div ref={plate} className="notes-plate" data-device="desk-plate" data-part="plate" aria-hidden="true" style={{ '--plate-left': `url(#${clip}-left)`, '--plate-foot': `url(#${clip}-foot)` } as CSSProperties}>
    <svg width="0" height="0" style={{ position: 'absolute' }}><defs>
      <clipPath id={`${clip}-left`} clipPathUnits="objectBoundingBox"><path transform={`scale(${1 / width} ${1 / height}) translate(${width} 0) rotate(90)`} d={barFoot(height, width)} /></clipPath>
      <clipPath id={`${clip}-foot`} clipPathUnits="objectBoundingBox"><path transform={`scale(${1 / width} ${1 / height})`} d={barFoot(width, height)} /></clipPath>
    </defs></svg>
    {(['dark', 'light'] as const).map(theme => <picture key={theme} data-plate-theme={theme} data-device="desk-plate">
      <source data-device="desk-plate" media="(max-width: 767px)" srcSet={`/v4/plate-phone-${theme}.png`} width="1560" height="1170" />
      {/* Native picture preserves the exact plate crop and intrinsic dimensions. */}
      <img src={`/v4/plate-summary-${theme}.png`} srcSet={`/v4/plate-summary-${theme}.png 3840w, /v4/plate-summary-${theme}@2x.png 8064w`} sizes="(max-width: 767px) 100vw, calc(8064 * min(1px, 100vh / 1080, 100vw / 1500))" width="3840" height="560" alt="" data-device="desk-plate" fetchPriority="high" onError={event => { event.currentTarget.style.visibility = 'hidden' }} onLoad={event => { event.currentTarget.style.visibility = 'visible' }} />
    </picture>)}
  </div>
}

export function ContactLinks({ section = false, tight = false, insert = false }: { section?: boolean; tight?: boolean; insert?: boolean }) {
  const rows = [...PROFILE.links.map((link, i) => ({ title: link.label, href: link.href, fact: `profile.links.${i}.label` })), ...(PROFILE.email ? [{ title: PROFILE.email, href: `mailto:${PROFILE.email}`, fact: 'profile.email' }] : []), ...(PROFILE.resumeUrl ? [{ title: 'RÉSUMÉ · PDF', href: PROFILE.resumeUrl }] : [])]
  return <ListPlayer title="CONTACT" han="联系" rows={rows} section={section} compact tight={tight || insert} size={insert ? 96 : 200} footer={insert && <a className="notes-contact-foot" href="#" data-contact-close><svg width="40" height="40" viewBox="0 0 40 40"><Side size={40} word="ESC" /></svg><span className="player-mono" data-control-text="legend">CLOSE</span></a>} />
}

export function ContactCard() {
  const [desktop, setDesktop] = useState(false)
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    const card = section.current!, frame = card.closest<HTMLElement>('.notes')!, page = frame.querySelector<HTMLElement>('.notes-page')!
    const media = matchMedia('(min-width: 768px)'), fitDevice = () => setDesktop(media.matches)
    fitDevice(); media.addEventListener('change', fitDevice)
    // Keep the place band usable while the document behind the contact slip is inert.
    const background = () => [...[...page.children].filter((node): node is HTMLElement => node instanceof HTMLElement && !node.matches('.notes-topline,.needle-chrome')), ...page.querySelectorAll<HTMLElement>('.notes-sides,.notes-theme,.notes-record-index,.needle-weather,[data-bar-band]:not([data-place])')]
    // Reapply inert when the bar changes place.
    const observer = new MutationObserver(() => { if (frame.hasAttribute('data-contact-open')) background().forEach(node => { node.inert = true }) })
    observer.observe(page, { childList: true, subtree: true })
    let priorFocus: HTMLElement | null = null, scroll = 0, openedHere = false, wantedOpen = false, step = 0
    let timer: ReturnType<typeof setInterval> | undefined
    const reduced = () => matchMedia('(prefers-reduced-motion: reduce), (max-width: 767px)').matches
    const draw = (value: number) => {
      step = value; card.dataset.contactStep = String(step)
      card.style.setProperty('--contact-draw', String((4 - step) * -25) + '%')
    }
    const finishClose = () => {
      frame.removeAttribute('data-contact-open')
      background().forEach(node => { node.inert = false })
      card.removeAttribute('role'); card.removeAttribute('aria-modal')
      document.body.style.overflow = ''
      window.scrollTo(0, scroll); priorFocus?.focus({ preventScroll: true }); openedHere = false
    }
    const animate = () => {
      clearInterval(timer)
      if (reduced()) { draw(wantedOpen ? 4 : 0); if (!wantedOpen) finishClose(); return }
      timer = setInterval(() => {
        // The card starts only once the moving head has actually landed.
        if (wantedOpen && frame.querySelector('[data-bar-head]')?.getAttribute('data-band') !== 'contact') return
        draw(Math.max(0, Math.min(4, step + (wantedOpen ? 1 : -1))))
        if (step === (wantedOpen ? 4 : 0)) { clearInterval(timer); if (!wantedOpen) finishClose() }
      }, 1000 / 24)
    }
    const fit = () => {
      const post = frame.querySelector('[data-bar-band="contact"]')?.getBoundingClientRect()
      const c = Math.min(1, innerHeight / 1080, innerWidth / 1500)
      if (post) card.style.setProperty('--contact-left', (post.x - 40 * c) + 'px')
    }
    const close = () => {
      if (openedHere) history.back()
      else { history.replaceState(history.state, '', location.pathname + location.search); sync() }
    }
    const sync = () => {
      const open = location.hash === '#contact'
      if (open === wantedOpen) return
      wantedOpen = open
      if (open) {
        if (!frame.hasAttribute('data-contact-open')) { priorFocus = document.activeElement as HTMLElement; scroll = scrollY; draw(0) }
        frame.setAttribute('data-contact-open', ''); fit()
        background().forEach(node => { node.inert = true })
        card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true')
        document.body.style.overflow = 'hidden'
        card.querySelector<HTMLElement>('a,button')?.focus({ preventScroll: true })
      }
      animate()
    }
    const click = (event: MouseEvent) => {
      const target = (event.target as Element).closest<HTMLAnchorElement>('a[href="#contact"]')
      if (target) { event.preventDefault(); openedHere = true; history.pushState(history.state, '', '#contact'); sync() }
      if ((event.target as Element).closest('[data-contact-close]')) { event.preventDefault(); close() }
    }
    const key = (event: KeyboardEvent) => {
      if (!frame.hasAttribute('data-contact-open')) return
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); close() }
      if (event.key === 'Tab') {
        const items = [...frame.querySelectorAll<HTMLElement>('.notes-way-back a,a.notes-way-back'), ...card.querySelectorAll<HTMLElement>('a[href],button')].filter(node => node.checkVisibility())
        const index = items.indexOf(document.activeElement as HTMLElement)
        if (event.shiftKey && index <= 0) { event.preventDefault(); items.at(-1)?.focus() }
        if (!event.shiftKey && index === items.length - 1) { event.preventDefault(); items[0]?.focus() }
      }
    }
    // Overflow locking alone still lets a late #contact fragment scroll the document.
    const holdScroll = () => { if (frame.hasAttribute('data-contact-open') && scrollY !== scroll) window.scrollTo(0, scroll) }
    // A direct contact URL opens the overlay, not the SSR contact section at the document's foot.
    if (location.hash === '#contact') window.scrollTo(0, 0)
    frame.dataset.enhanced = 'true'; draw(0); sync()
    window.addEventListener('resize', fit)
    frame.addEventListener('click', click); window.addEventListener('keydown', key)
    window.addEventListener('popstate', sync); window.addEventListener('hashchange', sync); window.addEventListener('scroll', holdScroll, { passive: true })
    return () => { media.removeEventListener('change', fitDevice); clearInterval(timer); window.removeEventListener('resize', fit); observer.disconnect(); frame.removeEventListener('click', click); window.removeEventListener('keydown', key); window.removeEventListener('popstate', sync); window.removeEventListener('hashchange', sync); window.removeEventListener('scroll', holdScroll); frame.removeAttribute('data-contact-open'); frame.removeAttribute('data-enhanced'); card.removeAttribute('role'); card.removeAttribute('aria-modal'); background().forEach(node => { node.inert = false }); document.body.style.overflow = '' }
  }, [])
  return <section id="contact" ref={section} className="notes-contact" aria-label="Contact" data-device="insert-card">
    <div className="notes-contact-draw"><ContactLinks insert={desktop} />
      <div className="notes-contact-close" data-contact-close><BackPlayer href="#" label="CLOSE" /></div>
    </div>
  </section>
}

export function ScrollThumb() {
  const [position, setPosition] = useState({ progress: 0, labels: [''], active: 0 })
  useEffect(() => {
    const update = () => {
      const span = document.documentElement.scrollHeight - innerHeight
      const heads = [...document.querySelectorAll<HTMLElement>('.notes-page [data-track], .notes-page [data-section-player]')].filter(node => node.checkVisibility())
      const active = Math.max(0, heads.filter(node => node.getBoundingClientRect().top <= innerHeight * .4).length - 1)
      setPosition({ progress: span > 0 ? scrollY / span : 0, labels: heads.map(node => node.dataset.sectionHan ?? ''), active })
    }
    const observer = new MutationObserver(update), frame = document.querySelector('.notes-document-frame')
    if (frame) observer.observe(frame, { attributes: true, attributeFilter: ['data-ask-open'] })
    update(); addEventListener('scroll', update, { passive: true }); addEventListener('resize', update)
    return () => { removeEventListener('scroll', update); removeEventListener('resize', update); observer.disconnect() }
  }, [])
  return <div className="notes-scroll" data-device="scroll-thumb" data-chrome="scroll"><ScrollSide {...position} onChange={progress => window.scrollTo(0, progress * (document.documentElement.scrollHeight - innerHeight))} /></div>
}

/** askSheet={false}: mounted over the stage, which has its own Ask (and its own h1). */
export function NotesFrame({ children, current, plate = false, noWebGL = false, backHref, backLabel, askSheet = true }: { children: ReactNode; current: Place; plate?: boolean; noWebGL?: boolean; backHref?: string; backLabel?: string; askSheet?: boolean }) {
  const [ask, setAsk] = useState(false), [phone, setPhone] = useState(false)
  useEffect(() => {
    const query = matchMedia('(max-width: 767px)'), change = () => setPhone(query.matches)
    change(); query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  // Direction 03 §7: a return is named for the level it leads to; with no deck (a phone) the notes return to the records.
  const noDeck = current === 'NOTES' && phone
  const returnHref = ask ? '?' : noDeck ? '/projects' : backHref, returnLabel = ask ? `BACK TO THE ${current}` : backLabel ?? (noDeck ? 'BACK TO THE RECORDS' : current === 'NOTES' ? 'BACK TO THE DECK' : undefined)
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
  return <div ref={frame} className="notes notes-document-frame" data-device="liner-notes" data-ask-open={ask ? '' : undefined}>
    <div className="notes-page" data-device="liner-notes">
      {plate ? <DeskPlate /> : <div className="notes-phone-plate"><DeskPlate /></div>}<TopLine current={ask ? 'ASK' : current} noWebGL={noWebGL} documentPage backHref={returnHref} backLabel={returnLabel} />
      {children}
      {askSheet && <AskSheet slug={backHref?.split('record=')[1]} open={ask} />}
    </div>
    <ContactCard /><ScrollThumb />
  </div>
}
