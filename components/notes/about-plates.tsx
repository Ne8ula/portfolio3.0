import type { CSSProperties } from 'react'
import { TEA_PLATE, TEA_TILE, TEA_TILE_K, teaPlateSrc, type TeaPlate } from '@/components/feed/scene/tea-box'
import { cartridgeFace, type FaceQuad } from './cartridge-face'
import { NotesFrame } from './chrome'
import { NUMERALS } from './labels'
import { TeaLayer } from './tea-layer'
import './about-sheet.css'

const tile = TEA_PLATE.tile
const corners = TEA_TILE.map(([x, y]) => ({ x: x * tile.width / tile.pxPerK, y: y * tile.height / tile.pxPerK })) as FaceQuad
const face = cartridgeFace(corners, ...TEA_TILE_K)!
// Scale the projected coordinates in CSS, not the face's 600 × 400 layout or its perspective denominator.
const transform = `matrix3d(${face.matrix.map((value, i) => [0, 1, 4, 5, 12, 13].includes(i) ? `calc(${value} * var(--about-scale))` : value).join(',')})`

function Plate({ which }: { which: TeaPlate }) {
  const { width, height } = TEA_PLATE[which]
  return <>{(['dark', 'light'] as const).map(theme => <img key={theme} data-about-theme={theme} src={teaPlateSrc(theme, which)} width={width} height={height} alt="" />)}</>
}

export function AboutSheet({ noWebGL = false }: { noWebGL?: boolean }) {
  return <NotesFrame current="ABOUT" noWebGL={noWebGL}>
    <main className="about-sheet" data-about-sheet>
      {[0, 1, 2].map(index => <div className="about-tea-row" key={index}>
        <div className="about-tea-tile" style={{ '--plate-width': tile.width / tile.pxPerK, '--plate-height': tile.height / tile.pxPerK } as CSSProperties}>
          <Plate which="tile" />
          <section className="about-tile-face" data-tea-layer={index + 1} style={{ transform }}>
            <TeaLayer index={index} />
            <span className="about-tile-number" lang="zh-Hans" aria-hidden="true">{NUMERALS[index]}</span>
          </section>
        </div>
        {index === 0 && <div className="about-tea-cup" aria-hidden="true" style={{ '--plate-width': TEA_PLATE.cup.width / TEA_PLATE.cup.pxPerK, '--plate-height': TEA_PLATE.cup.height / TEA_PLATE.cup.pxPerK } as CSSProperties}><Plate which="cup" /></div>}
      </div>)}
    </main>
  </NotesFrame>
}
