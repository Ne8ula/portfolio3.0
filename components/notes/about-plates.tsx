import { NotesFrame } from './chrome'
import { NUMERALS } from './labels'
import { TeaLayer } from './tea-layer'
import './about-sheet.css'

export function AboutSheet({ noWebGL = false }: { noWebGL?: boolean }) {
  return <NotesFrame current="ABOUT" noWebGL={noWebGL}>
    <main className="about-sheet" data-about-sheet>
      <div className="about-sheet-heading"><span>ABOUT · READING SHEET</span><a href="/?about=1">RETURN TO THE TEA SET</a></div>
      {[0, 1, 2].map(index => <section className="about-passage" key={index} data-tea-layer={index + 1}>
        <figure className="about-vessel">
          <span className="about-passage-number" lang="zh-Hans" aria-hidden="true">{NUMERALS[index]}</span>
          {/* Profiles follow tea.ts: flared handleless cup, shallow rectangular tray, round pot with an overhead bail. */}
          <svg viewBox="0 0 180 140" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
            {index === 0 && <><path d="M54 61 65 96 71 112Q90 120 109 112L115 96 126 61" /><ellipse cx="90" cy="61" rx="36" ry="10" /><path d="M60 68Q90 79 120 68M72 111Q90 117 108 111" /></>}
            {index === 1 && <><path d="m10 66 117-25 43 38-117 27ZM10 66v9l43 31v9l117-27v-9M10 75l43 40M53 106l117-27" /><path d="m24 67 100-21 32 29-100 23Z" /></>}
            {index === 2 && <><path d="M60 68C56 27 66 14 92 14s36 13 32 54M66 67C62 32 70 20 92 20s30 12 26 47M55 84 25 58l-6 6 32 39M51 92Q50 73 70 65L114 65Q134 76 133 93L128 109 115 121H69L55 110Z" /><path d="M67 65 72 58 84 55h16l12 3 5 7M69 68Q92 73 115 68M57 108Q90 122 128 108" /><circle cx="92" cy="50" r="5" /></>}
          </svg>
          <figcaption>{['CUP · INTRODUCTION', 'BROAD TRAY · SKILLS', 'TEAPOT · NOW'][index]}</figcaption>
        </figure>
        <div><TeaLayer index={index} /></div>
      </section>)}
    </main>
  </NotesFrame>
}
