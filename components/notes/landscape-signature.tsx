'use client'

import { useEffect, useRef } from 'react'
import { PROFILE } from '@/lib/portfolio/profile'
import './landscape-signature.css'

export function LandscapeSignature() {
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    const header = root.current
    if (!header) return
    const context = document.createElement('canvas').getContext('2d')
    if (!context) return
    const measure = () => {
      const c = Math.min(innerHeight / 1080, innerWidth / 1500, 1)
      const metrics = (selector: string, text: string) => {
        const node = header.querySelector<HTMLElement>(selector)!, css = getComputedStyle(node)
        context.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`
        const box = node.getBoundingClientRect(), baseline = node.querySelector('[data-baseline]')!.getBoundingClientRect().top - box.top
        return { node, baseline, ink: context.measureText(text), context }
      }
      const han = metrics('.signature-han', PROFILE.chineseName[0])
      han.node.style.top = `${-han.baseline - han.ink.actualBoundingBoxDescent}px`
      const name = metrics('h1', PROFILE.name), cap = context.measureText('A')
      name.node.style.top = `${-name.baseline}px`
      const left = han.ink.width + 16 * c
      header.style.setProperty('--signature-name-x', `${left}px`)
      const role = metrics('p', PROFILE.targetRole), gap = Math.max(4, 6 * c)
      role.node.style.top = `${-cap.actualBoundingBoxAscent - gap - role.baseline - role.ink.actualBoundingBoxDescent}px`
      role.node.style.left = `${-cap.actualBoundingBoxLeft + role.ink.actualBoundingBoxLeft}px`
      const seal = header.querySelector<HTMLElement>('.signature-seal')!, size = seal.getBoundingClientRect().height
      const sealLeft = left + name.ink.actualBoundingBoxRight + Math.max(9, 12 * c)
      const sealTop = (cap.actualBoundingBoxDescent - cap.actualBoundingBoxAscent - size) / 2
      seal.style.left = `${sealLeft}px`
      seal.style.top = `calc(${sealTop}px + var(--signature-name-shore, 0px))`
      const roleRight = left - cap.actualBoundingBoxLeft + role.ink.actualBoundingBoxLeft + role.ink.actualBoundingBoxRight
      if (roleRight + gap > sealLeft) {
        // The seal and heading share the live shoreline offset, preserving their clearance.
        role.node.style.top = `min(${role.node.style.top}, ${sealTop - gap - role.baseline - role.ink.actualBoundingBoxDescent}px)`
      }
      header.dispatchEvent(new Event('shore-metrics', { bubbles: true }))
    }
    measure()
    void document.fonts.ready.then(() => { if (root.current) measure() })
    document.fonts.addEventListener('loadingdone', measure)
    window.addEventListener('resize', measure)
    return () => { document.fonts.removeEventListener('loadingdone', measure); window.removeEventListener('resize', measure) }
  }, [])
  return <header ref={root} className="landscape-signature" data-device="landscape-signature">
    <div className="signature-upright">
      <span className="signature-han" lang="zh-Hans" data-fact-excerpt="profile.chineseName">{PROFILE.chineseName[0]}<i data-baseline aria-hidden="true" /></span>
      <div className="signature-heading">
        <h1 data-fact="profile.name">{PROFILE.name}<i data-baseline aria-hidden="true" /></h1>
        <p data-fact="profile.targetRole">{PROFILE.targetRole}<i data-baseline aria-hidden="true" /></p>
      </div>
      <span className="signature-seal" lang="zh-Hans" data-device="seal">渝</span>
    </div>
  </header>
}
