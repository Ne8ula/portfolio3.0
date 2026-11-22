import { PROFILE } from '@/lib/portfolio/profile'
import { PROJECTS } from '@/lib/projects/catalog'
import { BandRow, ContactLinks, Groove, Head, HeaderB, NotesFrame, Pair } from './chrome'
import { RecordCover } from './record-cover'

export function SummarySheet({ rendererFailure = false }: { rendererFailure?: boolean }) {
  return <NotesFrame current="SUMMARY" plate noWebGL={rendererFailure}>
    {rendererFailure && <p className="notes-renderer-failure notes-mono" data-device="legend">THE DECK NEEDS WEBGL · THIS IS THE SUMMARY</p>}
    <main className="notes-summary" data-device="liner-notes">
      <div className="notes-summary-name" data-device="name-block"><HeaderB /></div>
      <p className="notes-summary-copy" data-fact="profile.summary">{PROFILE.summary}</p>
      <section className="notes-capabilities" aria-label="Capabilities" data-device="band-list">
        {PROFILE.capabilities.map((capability, i) => <BandRow key={capability} number={i + 1} title={capability} fact={`profile.capabilities.${i}`} />)}
      </section>
      <section id="records" className="notes-records" aria-label="Records" data-device="band-list">
        {PROJECTS.map((project, i) => <a href={`/projects/${project.slug}`} className="notes-record-row" key={project.slug} data-device="band-row">
          <span className="notes-cover-link" data-device="sleeve"><RecordCover slug={project.slug} number={i + 1} /></span>
          <BandRow number={i + 1} title={project.title} fact={`projects.${project.slug}.title`}>
            <div className="notes-record-meta" data-device="pair"><Pair label="ROLE"><span data-fact={`projects.${project.slug}.role`}>{project.role}</span></Pair><Pair label="DATE"><span data-fact={`projects.${project.slug}.date`}>{project.date}</span></Pair></div>
            <p className="notes-tagline" data-fact={`projects.${project.slug}.tagline`}>{project.tagline}</p>
            <span className="notes-control" data-device="control"><Groove /><Head /><span data-device="control">LINER NOTES</span></span>
          </BandRow>
        </a>)}
      </section>
      <section className="notes-summary-links" aria-label="Contact and résumé" data-device="groove-and-stylus"><ContactLinks /></section>
    </main>
  </NotesFrame>
}
