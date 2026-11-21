'use client'

import { useId, useLayoutEffect, useRef } from 'react'

import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'
import { SITE_NAV } from '@/lib/site/navigation'
import { SONG, type DiscMenuState, type MenuInput } from './disc-menu'
import { Han, type GetAnchors } from './han'
import { LABELS, NUMERALS, type HeadVariant } from './labels'
import { fogPatches, type Box, type Point } from './silk'

export function Masthead({ state, head, onInput }: { state: DiscMenuState; head: HeadVariant; onInput: (input: MenuInput) => void }) {
  const index = state.shot === 'CRATE' ? state.highlight : state.record ?? SONG
  const project = PROJECTS[index]
  return <header className="nd-masthead" data-chrome>
    <nav className="nd-site-nav" aria-label="Site">
      {SITE_NAV.map(item => <a key={item.label} href={item.href} className="nd-nav-word" data-nav={item.label}><span className="nd-nav-ink">{item.label}</span>{head === 'b' && item.label === 'Contact' && <span className="nd-han nd-addition nd-contact-han" lang="zh-Hans" aria-hidden="true">联系</span>}</a>)}
    </nav>
    <div className="nd-record-nav">
      <button className="nd-records-word" onClick={() => onInput({ type: 'scene', event: { type: 'pick', target: 'crate' } })}>{head === 'b' && <span className="nd-han nd-addition nd-records-han" lang="zh-Hans" aria-hidden="true">唱片</span>}<span className="nd-nav-ink">{LABELS.records}</span></button>
      <div className="nd-record-index" aria-label={LABELS.records}>
        {NUMERALS.map((numeral, n) => PROJECTS[n] ? <button className="nd-index-slot" key={numeral} aria-pressed={n === index}
          onClick={() => onInput({ type: 'scene', event: { type: 'pick', target: 'sleeve', index: n } })}>
          <span className="nd-index-glyph nd-han" lang="zh-Hans">{numeral}</span>
        </button> : <span className="nd-index-slot" key={numeral}><span className="nd-index-glyph nd-han" lang="zh-Hans">{numeral}</span></span>)}
      </div>
      {project && (head !== 'b' || state.shot === 'MAIN') && <span className={`nd-current-title ${head === 'b' ? '' : 'nd-bracket nd-label'}`} data-fact="title" data-record={project.slug}>{project.title}</span>}
    </div>
    <span className="nd-theme-slot" aria-hidden="true" />
  </header>
}

export function NameBlock({ head, anchors, reducedMotion }: { head: HeadVariant; anchors: GetAnchors; reducedMotion: boolean }) {
  const ref = useRef<HTMLDivElement>(null), copies = useRef<HTMLDivElement>(null)
  const mask = useRef<SVGPathElement>(null), outline = useRef<SVGPathElement>(null), id = useId()
  useLayoutEffect(() => {
    const node = ref.current, host = copies.current
    if (!node || !host) return
    const test = location.pathname === '/v4-lettering' && new URLSearchParams(location.search).get('fogtest') === '1'
    const groups = [...node.querySelectorAll<HTMLElement>('.nd-name,.nd-name-han .nd-han-real')].map(source => {
      const copy = source.cloneNode(true) as HTMLElement
      copy.className = 'nd-fog-copy'
      copy.removeAttribute('data-profile')
      host.append(copy)
      return { source, copy }
    })
    const typography = ['font-family', 'font-size', 'font-weight', 'font-variation-settings', 'font-style', 'line-height', 'letter-spacing', 'text-transform', 'text-box-trim', 'text-box-edge', 'white-space']
    const box = (b: DOMRect): Box => ({ left: b.left, top: b.top, right: b.right, bottom: b.bottom })
    const path = (ps: Point[][], origin: Box) => ps.map(p => `M${p.map(q => `${q.x - origin.left},${q.y - origin.top}`).join('L')}Z`).join(' ')
    let frame = 0, live = true, last = -Infinity
    const start = performance.now()
    const update = () => {
      if (!live) return
      cancelAnimationFrame(frame)
      const now = performance.now()
      if (now - last >= 100) {
        last = now
        const elapsed = reducedMotion ? 2000 : now - start, origin = node.getBoundingClientRect()
        const boxes = groups.map(g => box(g.source.getBoundingClientRect()))
        const name = { left: Math.min(...boxes.map(b => b.left)), top: Math.min(...boxes.map(b => b.top)), right: Math.max(...boxes.map(b => b.right)), bottom: Math.max(...boxes.map(b => b.bottom)) }
        const sceneFog = anchors()?.fog
        const polygons: Point[][] = (Array.isArray(sceneFog) ? sceneFog : []).filter(p => Array.isArray(p.points) && p.points.length >= 6 && p.points.length % 2 === 0 && p.points.every(Number.isFinite)).map(p => Array.from({ length: p.points.length / 2 }, (_, i) => ({ x: p.points[i * 2], y: p.points[i * 2 + 1] })))
        if (test) {
          const w = name.right - name.left, h = name.bottom - name.top
          const x = name.left - w * .6 + (elapsed % 5000) / 5000 * w * 1.8, y = name.top - h * .15
          polygons.push([{ x, y }, { x: x + w * .55, y: y + h * .1 }, { x: x + w * .65, y: y + h * .8 }, { x: x + w * .4, y: y + h * 1.3 }, { x: x - w * .05, y: y + h * 1.15 }])
        }
        const characters: Array<{ text: string; box: Box; group: number }> = []
        groups.forEach(({ source, copy }, group) => {
          const css = getComputedStyle(source), b = boxes[group]
          for (const property of typography) copy.style.setProperty(property, css.getPropertyValue(property))
          copy.style.left = `${b.left - origin.left}px`; copy.style.top = `${b.top - origin.top}px`
          copy.style.width = `${b.right - b.left}px`; copy.style.height = `${b.bottom - b.top}px`
          // Preserve FLOOR's two lines without letting the copy participate in layout.
          for (let i = 0; i < source.children.length; i++) (copy.children[i] as HTMLElement).style.cssText = (source.children[i] as HTMLElement).matches('span') ? 'display:block;width:max-content;text-box-trim:trim-both;text-box-edge:cap alphabetic' + (i ? ';margin-top:calc(8 * var(--nd-u))' : '') : ''
          const walker = document.createTreeWalker(source, NodeFilter.SHOW_TEXT)
          let text: Node | null
          while ((text = walker.nextNode())) {
            const range = document.createRange()
            for (let i = 0; i < (text.textContent?.length ?? 0); i++) {
              if (!text.textContent![i].trim()) continue
              range.setStart(text, i); range.setEnd(text, i + 1)
              const r = range.getBoundingClientRect()
              characters.push({ text: text.textContent![i], group, box: { left: Math.max(b.left, r.left), top: Math.max(b.top, r.top), right: Math.min(b.right, r.right), bottom: Math.min(b.bottom, r.bottom) } })
            }
          }
        })
        const patches = fogPatches(polygons, characters.map(c => c.box), name, reducedMotion ? null : elapsed)
        groups.forEach(({ copy }, group) => {
          const d = path(patches.filter((_, i) => characters[i].group === group).flat(), boxes[group])
          copy.style.clipPath = d ? `path("${d}")` : 'inset(100%)'
        })
        mask.current?.setAttribute('d', path(patches.flat(), origin))
        outline.current?.setAttribute('d', path(polygons, origin))
        node.dataset.fog = JSON.stringify({ present: sceneFog !== undefined, synthetic: test, elapsed, name, polygons, characters: characters.map((c, i) => ({ ...c, patches: patches[i] })) })
      }
      if (!reducedMotion) frame = requestAnimationFrame(update)
    }
    const invalidate = () => { last = -Infinity; update() }
    update(); void document.fonts.ready.then(invalidate)
    window.addEventListener('needle-drop:layout', invalidate)
    window.addEventListener('needle-drop:scene', invalidate)
    window.addEventListener('resize', invalidate)
    return () => { live = false; cancelAnimationFrame(frame); host.replaceChildren(); window.removeEventListener('needle-drop:layout', invalidate); window.removeEventListener('needle-drop:scene', invalidate); window.removeEventListener('resize', invalidate) }
  }, [anchors, head, reducedMotion])
  return <div ref={ref} className="nd-name-block" data-name-block>
    <h1 className="nd-display nd-name" data-profile="name">{head === 'c'
      ? <>{PROFILE.name.split(' ').map((part, i) => <span key={part}>{i > 0 && ' '}{part}</span>)}</>
      : PROFILE.name}</h1>
    <Han anchors={anchors} className="nd-name-han" silk={head !== 'c'}>熊浩辰</Han>
    <p className="nd-body nd-role" data-profile="targetRole">{PROFILE.targetRole}</p>
    <div ref={copies} className="nd-name-fog" aria-hidden="true" />
    <svg className="nd-name-fog nd-fog-outline" aria-hidden="true"><defs><clipPath id={id}><path ref={mask} /></clipPath></defs><path ref={outline} clipPath={`url(#${id})`} /></svg>
  </div>
}
