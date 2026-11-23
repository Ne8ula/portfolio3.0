import { PROFILE } from '@/lib/portfolio/profile'
import { ContactLinks, HeaderB, NotesFrame } from './chrome'
import { ListPlayer, LooseSide, SectionHead } from './player'
import { SleeveList } from './sleeve-list'

export function SummarySheet({ rendererFailure = false, initialDesk = false }: { rendererFailure?: boolean; initialDesk?: boolean }) {
  return <NotesFrame current={initialDesk ? 'DESK' : 'SUMMARY'} plate noWebGL={rendererFailure}>
    <main className="notes-summary" data-device="liner-notes">
      <div className="notes-summary-name" data-device="name-block"><HeaderB main />{rendererFailure && <div className="notes-renderer-failure" data-device="renderer-status"><LooseSide size={52} state="unavailable" caption={<>THE DECK NEEDS WEBGL<br />THIS IS THE SUMMARY</>} /></div>}</div>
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
