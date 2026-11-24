'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { PROFILE } from '@/lib/portfolio/profile'
import { NotesFrame } from './chrome'
import { ABOUT_OVER_BUDGET, ABOUT_PARAGRAPHS, ABOUT_STATIC_PAGES, ABOUT_WORDS, packAbout } from './about-fit'
import './about-sheet.css'

function AboutHead() {
  return <header className="tea-head">
    <span className="notes-han" lang="zh-Hans" data-fact="profile.chineseName">{PROFILE.chineseName}</span>
    <h1 data-fact="profile.name">{PROFILE.name}</h1><i aria-hidden="true" />
    <p data-fact="profile.targetRole">{PROFILE.targetRole}</p>
  </header>
}

function AboutExtras() {
  return <>
    <ul className="tea-capabilities">{PROFILE.capabilities.map((title, i) => <li key={title} data-fact={`profile.capabilities.${i}`}>{title}</li>)}</ul>
    <nav className="tea-links" aria-label="Contact">{PROFILE.links.map((link, i) => <a key={link.href} href={link.href} data-fact={`profile.links.${i}.label`}>{link.label}</a>)}
      {PROFILE.email && <a href={`mailto:${PROFILE.email}`} data-fact="profile.email">{PROFILE.email}</a>}
      {PROFILE.resumeUrl && <a href={PROFILE.resumeUrl}>RÉSUMÉ · PDF</a>}
    </nav>
  </>
}

export function AboutText({ home = true, instant = true }: { home?: boolean; instant?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const [pages, setPages] = useState(1)
  useLayoutEffect(() => {
    const root = box.current!
    let current = 0
    let groups: HTMLElement[][] = []
    const turn = (next: number) => {
      current = Math.max(0, Math.min(groups.length - 1, next))
      const shown = new Set(groups[current])
      root.querySelectorAll<HTMLElement>('[data-tea-body] > *').forEach(node => {
        const sentences = [...node.querySelectorAll<HTMLElement>('[data-sentence], a')]
        node.hidden = !shown.has(node) && !sentences.some(span => shown.has(span))
        sentences.forEach(span => { span.hidden = !shown.has(node) && !shown.has(span) })
      })
      root.dataset.page = String(current + 1)
      root.querySelectorAll<HTMLButtonElement>('[data-tea-page]').forEach((button, index) => button.setAttribute('aria-current', String(index === current)))
    }
    const fit = () => {
      const body = root.querySelector<HTMLElement>('[data-tea-body]')!
      const blocks = [...body.children] as HTMLElement[]
      const c = Math.min(innerHeight / 1080, innerWidth / 1500, 1)
      root.dataset.measure = '520'
      blocks.forEach(node => { node.hidden = false; node.querySelectorAll<HTMLElement>('[data-sentence], a').forEach(span => { span.hidden = false }) })
      // Narrow the measure before stepping the body; the head never shrinks.
      const fitsRound = () => {
        const r = root.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + 296 * c
        return blocks.every(node => {
          const b = node.getBoundingClientRect()
          return b.bottom > cy + 212 * c || Math.hypot(Math.max(cx - b.left, b.right - cx), Math.max(cy - b.top, b.bottom - cy)) <= 340 * c
        })
      }
      if (!fitsRound()) root.dataset.measure = '480'
      let heights: number[] = []
      for (const step of [20, 18, 17]) {
        root.dataset.type = String(step)
        heights = blocks.map(node => node.getBoundingClientRect().height / c + 10)
        if (heights.reduce((a, b) => a + b, 0) <= 319) break
      }
      const room = 319
      const units: HTMLElement[] = []
      const sizes: number[] = []
      blocks.forEach((node, i) => {
        if (heights[i] <= room) { units.push(node); sizes.push(heights[i]); return }
        const sentences = [...node.querySelectorAll<HTMLElement>('[data-sentence], a')]
        if (!sentences.length) { units.push(node); sizes.push(heights[i]); return }
        // Only an oversized paragraph breaks, and only at a sentence boundary.
        sentences.forEach(span => { span.hidden = true })
        sentences.forEach(span => { span.hidden = false; units.push(span); sizes.push(node.getBoundingClientRect().height / c + 10); span.hidden = true })
      })
      groups = packAbout(sizes, room).map(page => page.map(i => units[i]))
      root.dataset.pages = String(groups.length)
      root.dataset.fit = !ABOUT_OVER_BUDGET && root.dataset.type === '20' ? 'pass' : 'fail'
      setPages(groups.length)
      turn(current)
      if (process.env.NODE_ENV === 'development' && ABOUT_OVER_BUDGET) console.warn(`about: ${ABOUT_WORDS} words, ${groups.length} pages, over the one-page budget`)
    }
    const key = (event: KeyboardEvent) => {
      if (!home || document.querySelector('.notes[data-contact-open]') || event.target instanceof Element && event.target.closest('a,button,input,textarea')) return
      if (!['ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', ' '].includes(event.key)) return
      event.preventDefault(); turn(current + (['ArrowLeft', 'PageUp'].includes(event.key) ? -1 : 1))
    }
    const click = (event: MouseEvent) => {
      const button = (event.target as Element).closest<HTMLElement>('[data-tea-page]')
      if (button) turn(Number(button.dataset.teaPage))
    }
    fit()
    const observer = new ResizeObserver(fit); observer.observe(root)
    document.fonts.ready.then(() => { if (root.isConnected) fit() })
    window.addEventListener('keydown', key); root.addEventListener('click', click)
    return () => { observer.disconnect(); window.removeEventListener('keydown', key); root.removeEventListener('click', click) }
  }, [home, instant])
  return <div ref={box} className="tea-text" data-tea-text data-type="17" data-home={home} inert={!home || undefined} tabIndex={home ? 0 : -1} role="region" aria-label="About">
    <AboutHead />
    <div data-tea-body>{ABOUT_PARAGRAPHS.map((paragraph, i) => <p key={paragraph} data-fact={PROFILE.about ? `profile.about.${i}` : 'profile.summary'}>{(paragraph.match(/[^.!?]+[.!?]+\s*|[^.!?]+$/g) ?? [paragraph]).map((sentence, n) => <span key={n} data-sentence>{sentence}</span>)}</p>)}<AboutExtras /></div>
    <nav className="tea-pages" aria-label="About pages" hidden={pages < 2}>{Array.from({ length: pages }, (_, i) => <button type="button" key={i} data-tea-page={i} aria-label={`About page ${i + 1}`} aria-current={i === 0}>{i + 1}</button>)}</nav>
  </div>
}

export function AboutSheet({ noWebGL = false }: { noWebGL?: boolean }) {
  const first = ABOUT_OVER_BUDGET ? ABOUT_STATIC_PAGES[0].length : ABOUT_PARAGRAPHS.length
  return <NotesFrame current="ABOUT" noWebGL={noWebGL}>
    <main className="about-sheet" data-about-sheet>
      <div className="about-plate" aria-hidden="true">{(['dark', 'light'] as const).map(theme => <img key={theme} data-about-theme={theme} src={`/v4/plate-about-${theme}.png`} width="960" height="1080" alt="" />)}</div>
      <div className="about-round" data-about-round><div className="tea-text" data-tea-text data-type={ABOUT_OVER_BUDGET ? '17' : '20'} data-fit={ABOUT_OVER_BUDGET ? 'fail' : 'pass'}><AboutHead /><div data-tea-body>{ABOUT_PARAGRAPHS.slice(0, first).map((text, i) => <p key={text} data-fact={PROFILE.about ? `profile.about.${i}` : 'profile.summary'}>{text}</p>)}</div></div></div>
      <div className="about-continuation">{ABOUT_PARAGRAPHS.slice(first).map((text, i) => <p key={text} data-fact={`profile.about.${i + first}`}>{text}</p>)}<AboutExtras /></div>
    </main>
  </NotesFrame>
}
