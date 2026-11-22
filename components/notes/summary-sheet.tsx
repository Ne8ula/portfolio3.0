import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'
import { ContactLinks, Credit, HeaderB, NotesFrame } from './chrome'
import { ListPlayer, SectionHead } from './player'
import { RecordCover } from './record-cover'

export function SummarySheet({ rendererFailure = false }: { rendererFailure?: boolean }) {
  return <NotesFrame current="SUMMARY" plate noWebGL={rendererFailure}>
    {rendererFailure && <p className="notes-renderer-failure notes-mono" data-device="renderer-status">THE DECK NEEDS WEBGL · THIS IS THE SUMMARY</p>}
    <main className="notes-summary" data-device="liner-notes">
      <div className="notes-summary-name" data-device="name-block"><HeaderB /></div>
      <p className="notes-summary-copy" data-fact="profile.summary">{PROFILE.summary}</p>
      <section className="notes-capabilities" aria-label="Capabilities" data-device="track-list">
        <ListPlayer han="熊浩辰" rows={PROFILE.capabilities.map((title, i) => ({ title, fact: `profile.capabilities.${i}` }))} />
      </section>
      <section className="notes-summary-links" aria-label="Contact and résumé" data-device="record-controls"><ContactLinks section tight /></section>
      <section id="records" className="notes-records" aria-labelledby="notes-records-title" data-device="sleeve-list">
        <SectionHead id="notes-records-title" word="RECORDS" han="唱片" levelOne />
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
    </main>
  </NotesFrame>
}
