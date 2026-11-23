import { PROFILE } from '@/lib/portfolio/profile'
import { ContactLinks, HeaderB, NotesFrame } from './chrome'
import { ListPlayer, SectionHead } from './player'
import { SleeveList } from './sleeve-list'

export function SummarySheet({ rendererFailure = false }: { rendererFailure?: boolean }) {
  return <NotesFrame current="SUMMARY" plate noWebGL={rendererFailure}>
    {rendererFailure && <p className="notes-renderer-failure notes-mono" data-device="renderer-status">THE DECK NEEDS WEBGL · THIS IS THE SUMMARY</p>}
    <main className="notes-summary" data-device="liner-notes">
      <div className="notes-summary-name" data-device="name-block"><HeaderB /></div>
      <p className="notes-summary-copy" data-fact="profile.summary">{PROFILE.summary}</p>
      <section id="records" className="notes-records" aria-labelledby="notes-records-title" data-device="sleeve-list">
        <SectionHead id="notes-records-title" word="RECORDS" han="唱片" levelOne />
        <SleeveList />
      </section>
      <section className="notes-capabilities" aria-label="Capabilities" data-device="track-list">
        <ListPlayer han={PROFILE.chineseName} labelFact="profile.chineseName" rows={PROFILE.capabilities.map((title, i) => ({ title, fact: `profile.capabilities.${i}` }))} />
      </section>
      <section className="notes-summary-links" aria-label="Contact and résumé" data-device="record-controls"><ContactLinks section /></section>
    </main>
  </NotesFrame>
}
