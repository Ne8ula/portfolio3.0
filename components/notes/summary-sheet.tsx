import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'
import { BandRow, ContactLinks, Credit, FusedWord, HeaderB, NotesFrame } from './chrome'
import { RecordCover } from './record-cover'

export function SummarySheet({ rendererFailure = false }: { rendererFailure?: boolean }) {
  return <NotesFrame current="SUMMARY" plate noWebGL={rendererFailure}>
    {rendererFailure && <p className="notes-renderer-failure notes-mono" data-device="renderer-status">THE DECK NEEDS WEBGL · THIS IS THE SUMMARY</p>}
    <main className="notes-summary" data-device="liner-notes">
      <div className="notes-summary-name" data-device="name-block"><HeaderB /></div>
      <p className="notes-summary-copy" data-fact="profile.summary">{PROFILE.summary}</p>
      <section className="notes-capabilities" aria-label="Capabilities" data-device="track-list">
        {PROFILE.capabilities.map((capability, i) => <BandRow key={capability} number={i + 1} title={capability} fact={`profile.capabilities.${i}`} />)}
      </section>
      <section id="records" className="notes-records" aria-labelledby="notes-records-title" data-device="sleeve-list">
        <h2 id="notes-records-title" className="notes-section-head" data-device="fused-word"><FusedWord word="RECORDS" han="唱片" /><i className="notes-title-rule" data-device="title-rule" aria-hidden="true" /></h2>
        <div className="notes-sleeves" data-device="sleeve-list">
          {PROJECTS.map((project, i) => <a href={`/projects/${project.slug}`} className="notes-record-row" key={project.slug} data-device="sleeve-unit">
            <RecordCover slug={project.slug} number={i + 1} />
            <div className="notes-record-copy" data-device="credits">
              <h3 className="notes-record-title" data-device="credits" data-fact={`projects.${project.slug}.title`}>{project.title}</h3>
              <div className="notes-record-meta" data-device="credits"><Credit label="Role" fact={`projects.${project.slug}.role`}>{project.role}</Credit><Credit label="Date" fact={`projects.${project.slug}.date`}>{project.date}</Credit></div>
              <p className="notes-tagline" data-fact={`projects.${project.slug}.tagline`}>{project.tagline}</p>
            </div>
          </a>)}
        </div>
      </section>
      <section className="notes-summary-links" aria-label="Contact and résumé" data-device="record-controls"><h2 className="notes-section-head" data-device="fused-word"><FusedWord word="CONTACT" han="联系" /></h2><ContactLinks /></section>
    </main>
  </NotesFrame>
}
