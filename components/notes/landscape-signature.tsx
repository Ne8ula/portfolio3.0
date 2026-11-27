'use client'

import { useEffect, useRef, useState } from 'react'
import { PROFILE } from '@/lib/portfolio/profile'
import './landscape-signature.css'

export function LandscapeSignature() {
  const root = useRef<HTMLElement>(null)
  const [ink, setInk] = useState({ han: 5, tail: 8, prefix: 150.08, width: 173.28 })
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
      const prefix = context.measureText(PROFILE.name.slice(0, -1)).width
      const tail = context.measureText(PROFILE.name.slice(-1)).actualBoundingBoxDescent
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
      setInk({ han: han.ink.actualBoundingBoxDescent / c, tail: tail / c, prefix: prefix / c, width: name.ink.width / c })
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
    <div className="signature-reflection" aria-hidden="true">
      {/* Coordinates are final c units: the inverted 熊's four paws, paired stems and open counters. */}
      <svg className="signature-mirror-han" viewBox="-22 0 128 160" aria-hidden="true" focusable="false" fill="currentColor" fillRule="evenodd">
        <svg x="-22" width="128" height="12" viewBox="-22 0 128 12" overflow="hidden"><text className="signature-contact-han" transform={`translate(0 ${ink.han}) scale(1 -1)`}>{PROFILE.chineseName[0]}</text></svg>
        <svg x="-22" y="12" width="128" height="148" viewBox="-22 12 128 148" overflow="hidden">
        <g opacity=".54">
          <path d="M14 2 C14 6 18 8 20 11 C16 12 12 11 10 10 C12 7 13 5 14 2Z M31 1 C32 5 36 8 37 11 C33 12 30 11 28 10 C30 6 30 4 31 1Z M49 3 C49 6 53 8 55 12 C51 13 47 11 45 11 C47 8 48 6 49 3Z M66 2 C67 7 72 9 74 13 C70 12 66 14 63 11 C65 7 65 5 66 2Z" />
          <path d="M9 16 C14 14 20 16 24 15 L21 18 C17 17 12 19 9 16Z M28 15 C32 14 37 15 40 17 L29 18Z M46 17 C51 15 54 17 58 17 L54 19Z M65 17 C70 16 75 18 78 17 L73 20Z" />
          <path d="M12 24 C17 22 20 23 23 24 C19 29 20 34 14 38 L7 39 C12 34 13 29 12 24Z M34 23 C38 23 42 24 43 26 C40 30 40 36 39 39 C46 38 51 40 56 41 C43 44 25 42 9 44 L2 43 C14 39 23 39 32 39 C33 34 34 28 34 23Z" />
          <path d="M52 24 C58 28 64 26 74 26 L78 30 C72 33 62 31 57 32 L58 38 L49 39 C53 34 51 28 52 24Z M49 44 C56 45 59 48 71 46 L77 50 C68 52 58 51 54 52 L56 57 L47 57 C49 53 50 48 49 44Z" />
          <path d="M8 48 C21 45 29 48 39 46 L37 52 C28 49 17 51 6 51Z M10 55 C20 53 27 55 36 54 L33 58 C23 56 17 58 10 55Z" />
        </g>
        <path opacity=".30" d="M-5 60 C10 58 22 60 31 59 C23 62 10 61 -5 60Z M58 60 C65 58 72 60 78 59 L72 62Z" />
        <g className="signature-ink-drift signature-ink-gather">
          <path className="signature-ink-swath" opacity=".96" d="M-12 70 C1 66 16 69 26 66 C38 63 48 68 60 66 C72 64 82 68 96 66 L88 70 L99 72 L84 73 L87 75 L70 75 L72 74 L56 75 L45 75 L43 73 L31 75 L14 75 L17 74 L-6 74 L6 72Z M27 69 L44 68 L40 72 L29 72Z" />
          <path className="signature-ink-swath" opacity=".92" d="M-19 84 L-5 82 L-8 80 L18 79 C31 77 42 81 55 80 L77 78 L94 79 L85 82 L97 82 L89 84 L103 85 L83 87 L87 89 L66 88 L60 91 C44 92 30 88 18 89 L-16 90 L-9 86Z M34 83 L57 82 L51 87 L36 87Z" />
          <path opacity=".22" d="M-21 77 C-17 75 -12 76 -9 77 L-17 79Z M88 91 C94 89 98 92 104 90 L99 94Z" />
        </g>
        <path opacity=".24" d="M-13 96 C6 92 26 97 45 94 C32 98 6 97 -13 96Z M64 96 C75 94 86 97 97 95 C88 99 74 97 64 96Z" />
        <g className="signature-ink-drift signature-ink-lower">
          <path className="signature-ink-swath" opacity=".90" d="M-6 105 C6 101 16 105 28 102 C41 99 47 104 57 103 C69 100 79 104 91 102 L83 106 L99 107 L72 109 L64 112 L49 111 L44 109 L29 112 C17 114 11 109 1 110 L10 107Z M22 104 L41 104 L35 109 L24 108Z" />
          <path opacity=".18" d="M-9 113 C-4 111 0 113 4 112 L0 115Z M79 115 C84 113 87 115 91 114 L86 117Z" />
        </g>
        <path className="signature-ink-swath" opacity=".48" d="M9 122 C19 118 28 122 38 121 L34 125 L26 126 L8 126 L20 124Z M49 121 C58 119 64 122 72 120 L66 123 L83 124 L64 126 L50 130 L43 128Z" />
        <g opacity=".25">
          <path d="M22 135 C32 132 42 136 50 133 C56 132 59 134 64 134 C52 137 38 138 22 135Z M17 131 C20 130 24 131 27 130 L23 133Z" />
          <path d="M31 145 C37 142 43 145 52 143 C46 147 38 147 31 145Z M59 139 C62 137 65 139 68 138 L64 141Z" />
        </g>
        <path opacity=".14" d="M37 155 C39 152 42 153 45 153 L42 156Z" />
        </svg>
      </svg>
      <svg className="signature-mirror-name" viewBox="0 0 234 51" aria-hidden="true" focusable="false" fill="currentColor">
        <svg x="-2" width={ink.prefix + 2} height="12" viewBox={`-2 0 ${ink.prefix + 2} 12`} overflow="hidden"><text className="signature-contact-name" transform="scale(1 -1)">{PROFILE.name.slice(0, -1)}</text></svg>
        <svg x={ink.prefix} y={ink.tail} width={ink.width - ink.prefix + 2} height="12" viewBox={`${ink.prefix} ${ink.tail} ${ink.width - ink.prefix + 2} 12`} overflow="hidden"><text className="signature-contact-name" x={ink.prefix} transform={`translate(0 ${2 * ink.tail}) scale(1 -1)`}>{PROFILE.name.slice(-1)}</text></svg>
        {/* The first 12c use the loaded face's actual feet; the broken drawing continues below. */}
        <svg y="12" width="234" height="39" viewBox="0 12 234 39" overflow="hidden">
        <g className="signature-name-contact" fillRule="evenodd">
          <path d="M1 1 L7 1 L9 7 L4 9 L0 8Z M15 2 L20 1 L23 11 L17 9Z M7 12 C12 10 16 13 21 12 L24 15 L15 16 L12 21 L7 20 L10 15 L3 15Z" />
          <path d="M24 0 L29 0 C28 4 30 7 28 10 L23 13 L21 11 C25 8 23 4 24 0Z M20 17 C27 14 31 17 36 15 L32 19 L24 18 L17 20Z" />
          <path d="M35 3 C40 0 46 3 49 6 L46 9 C43 5 39 5 37 8 L38 12 L33 11 C32 8 33 5 35 3Z M34 15 C40 12 44 15 47 13 L50 14 L43 18 L34 17Z" />
          <path d="M52 2 L58 3 L62 8 L58 12 L55 8 L50 7Z M65 1 L70 2 L65 7 L61 6Z M62 12 C66 15 65 18 72 18 L68 22 L60 17 L53 20 L49 18 L58 14Z" />
          <path d="M78 0 L85 1 L89 8 L85 9 L82 5 L77 5Z M92 2 L98 0 L94 7 L89 10 L87 6Z M82 12 L88 11 L93 15 L97 14 L99 17 L88 17 L84 15 L75 18 L78 14Z" />
          <path d="M101 4 L106 3 L105 10 L100 12 L98 10Z M99 16 L104 14 L103 20 L99 21Z M103 24 L110 22 L107 26 L100 25Z" />
          <path d="M113 2 C119 -1 125 1 129 5 L128 10 L123 9 L123 5 C119 3 116 5 115 8 L114 14 L109 12 C109 7 110 4 113 2Z M119 14 C123 12 127 15 131 13 L128 17 L119 18 L115 21 L108 20 L114 17Z" />
          <path d="M133 1 L138 2 L137 9 L132 7Z M145 4 L150 3 L151 12 L147 14 L144 10Z M134 11 C139 12 139 16 145 15 L155 13 L151 17 L140 19 L130 15 L128 16Z" />
          <path d="M156 5 C162 7 167 5 168 1 L173 2 C173 7 169 10 163 10 L154 8Z M158 13 C163 10 169 12 172 15 L170 21 L164 23 L154 21 L151 18 L157 18 L162 20 L167 18 L166 15 L160 15 L155 16Z M169 25 L177 22 L174 26 L167 27Z" />
        </g>
        <g transform="translate(0 8)"><g className="signature-ink-drift signature-ink-english" opacity=".50">
          <path d="M0 15 C5 13 11 15 15 14 L10 17 L0 18Z M18 14 C22 15 24 17 28 16 L23 19Z M29 14 C33 13 36 15 39 15 L34 18 L29 17Z M40 15 C45 13 51 15 56 14 L52 18 C46 17 43 19 38 18Z M58 14 C63 16 67 14 71 14 L67 18 L62 17 L57 19Z" />
          <path d="M80 15 C86 13 91 16 95 15 L90 19 L79 18Z M99 14 C102 16 107 17 111 16 L105 19Z M114 15 C121 13 128 16 134 14 L131 18 C124 17 118 20 112 18Z M139 14 C144 16 151 13 156 15 L154 18 L146 17 L139 19Z M160 15 C165 13 174 15 177 14 L172 18 C166 18 163 17 159 19Z" />
          <path d="M4 23 C14 20 21 24 29 22 L25 25 C17 25 11 24 4 23Z M34 24 C43 21 53 24 62 22 L57 26 L47 24 L39 26Z M66 22 C68 21 72 23 75 22 L71 25Z M84 24 C93 21 101 24 108 22 L103 26 C97 25 90 26 84 24Z M118 23 C127 20 137 24 145 22 L142 26 C133 24 127 26 118 23Z M151 24 C159 22 168 24 173 22 L168 26 L158 25Z" />
        </g></g>
        <g opacity=".26" transform="translate(0 8)">
          <path d="M14 31 C23 29 31 32 39 30 L34 33Z M48 31 C54 29 62 31 68 30 L63 33Z M90 32 C99 29 109 33 119 30 C112 34 101 33 90 32Z M132 31 C141 29 150 32 159 30 L153 33Z" />
          <path d="M27 39 C34 37 41 39 48 38 L42 40Z M99 41 C105 38 113 40 119 39 L114 42Z M140 37 C145 36 149 38 154 37 L149 39Z" />
        </g>
        </svg>
      </svg>
    </div>
  </header>
}
