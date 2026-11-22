'use client'

import { useState } from 'react'
import { PROFILE } from '@/lib/portfolio/profile'
import { BackPlayer, ContactLinks, Destinations } from '../chrome'
import { ThemeControl } from '../theme'
import { ListPlayer, LooseSide, Player, ScrollSide, SectionHead, type PlayerState } from '../player'
import './specimen.css'

const states: PlayerState[] = ['rest', 'hover', 'focus', 'present', 'unavailable']
export function Bakeoff() {
  const [progress, setProgress] = useState(.4)
  return <main className="notes bakeoff">
    <header className="bo-toolbar"><h1 className="notes-mono">SIDE · ARM · PLINTH / 1u = 1px</h1></header>
    <div className="bo-grid">
      <section className="bo-cell"><div className="bo-subject" data-crop-subject="1"><Destinations /></div></section>
      <section className="bo-cell"><div className="bo-subject" data-crop-subject="2"><BackPlayer /></div></section>
      <section className="bo-cell"><div className="bo-subject" data-crop-subject="3"><SectionHead word="RECORDS" han="唱片" levelOne section={false} /></div></section>
      <section className="bo-cell"><div className="bo-subject bo-wide" data-crop-subject="4"><ListPlayer han="熊浩辰" rows={PROFILE.capabilities.map((title, i) => ({ title, fact: `profile.capabilities.${i}` }))} section={false} /></div></section>
      <section className="bo-cell"><div className="bo-subject bo-wide" data-crop-subject="5"><ContactLinks /></div></section>
      <section className="bo-cell"><div className="bo-subject" data-crop-subject="6"><ThemeControl /></div></section>
      <section className="bo-cell"><div className="bo-subject" data-crop-subject="7"><ScrollSide progress={progress} labels={['熊浩辰', '唱片', '联系']} active={Math.min(2, Math.floor(progress * 3))} onChange={setProgress} /></div></section>
    </div>
    <section className="bo-state-strip" data-state-strip aria-label="Five states">
      {states.map(state => <div className="bo-state-row" key={state}>
        <h2 className="notes-mono">{state.toUpperCase()}</h2>
        <LooseSide han="唱片" caption="PROJECTS" state={state} />
        <Player size={96} margin={16} className="player-back" state={state}><span className="player-mono" data-control-text="legend">BACK TO THE DESK{state === 'unavailable' && ' · NOT YET PRESSED'}</span><span className="player-key player-mono" data-control-text="legend">ESC</span></Player>
        <Player size={132} margin={20} han="唱片" state={state}><h2 data-control-text="legend">RECORDS</h2>{state === 'unavailable' && <span className="player-mono" data-control-text="legend">NOT YET PRESSED</span>}</Player>
      </div>)}
    </section>
  </main>
}
