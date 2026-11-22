import type { Project } from '@/lib/projects/catalog'
import { PROJECTS } from '@/lib/projects/catalog'
import { Credit, LegendPlayer, NotesFrame, Seal } from './chrome'
import { NUMERALS, TRACKS } from './labels'
import { RecordCover } from './record-cover'
import { ProjectIndex, RecordNeighbours } from './project-navigation'
import './pages.css'

/** Plain upright rows in catalogue order (amendment 04 §2); from skips what the gatefold already prints. */
function FactRows({ project, field, from = 0 }: { project: Project; field: 'contributions' | 'outcomes' | 'tools' | 'skills' | 'constraints'; from?: number }) {
  const values = project[field]?.slice(from) ?? []
  return values.length ? <ul className="liner-rows">{values.map((value, i) => <li key={value} data-fact={`projects.${project.slug}.${field}.${i + from}`}>{value}</li>)}</ul> : null
}
function ProjectLinks({ project }: { project: Project }) {
  return <div className="liner-links">{project.links.map((link, i) => <LegendPlayer key={link.href} href={link.href} label={link.label} fact={`projects.${project.slug}.links.${i}.label`} />)}</div>
}

/** One gatefold per record, heading OUTCOMES: the cover's motif cut as an aperture beside the first outcome, whole. */
function Gatefold({ project }: { project: Project }) {
  const text = project.outcomes[0]
  // shortcut: "past four lines" is judged by length (the 464u column holds about 17 characters a line at cap 34u); measure the lines if the face or the measure changes.
  return <figure className="liner-gatefold" id="element" data-gatefold-figure={project.slug}>
    <RecordCover slug={project.slug} gatefold />
    <p className="liner-gatefold-string" data-long={text.length > 68 ? '' : undefined} data-fact={`projects.${project.slug}.outcomes.0`}>{text}</p>
  </figure>
}

export function ProjectSheet({ project, askSheet }: { project: Project; askSheet?: boolean }) {
  const number = PROJECTS.findIndex(item => item.slug === project.slug) + 1
  const fact = (field: string) => `projects.${project.slug}.${field}`
  return <NotesFrame current="NOTES" backHref={`/?record=${project.slug}`} askSheet={askSheet}>
    <main className="notes-document liner" data-project={project.slug}>
      <aside className="liner-record">
        <div className="liner-artwork">
          {/* No bare control: the sleeve itself opens its artwork. */}
          {project.cover.kind === 'image' ? <details className="liner-artwork-toggle"><summary aria-label="ARTWORK"><RecordCover slug={project.slug} number={number} /></summary><img data-artwork src={project.cover.src} alt={project.cover.alt} width="440" height="440" /></details> : <RecordCover slug={project.slug} number={number} />}
        </div>
        <RecordNeighbours slug={project.slug} first />
        <ProjectIndex number={number} />
      </aside>
      <header className="liner-head">
        <div className="liner-title-block"><div className="liner-title"><h1 data-fact={fact('title')}>{project.title}</h1><Seal /></div><i className="notes-title-rule" aria-hidden="true" /></div>
        <div className="liner-meta"><Credit label="Category" fact={fact('category')}>{project.category}</Credit><Credit label="Status" fact={fact('status')}>{project.status}</Credit><Credit label="Date" fact={fact('date')}>{project.date}</Credit></div>
        <p className="liner-tagline" data-fact={fact('tagline')}>{project.tagline}</p>
        <Credit label="Role" fact={fact('role')}>{project.role}</Credit>
        <ProjectLinks project={project} />
      </header>
      <div className="liner-body">
        {TRACKS.map((title, i) => <section className="liner-track" id={`track-${i + 1}`} key={title} data-track={i} data-section-han={NUMERALS[i]}>
          <h2 className="liner-track-head"><span className="notes-han" lang="zh-Hans">{NUMERALS[i]}</span><span>{title}</span></h2>
          {i === 0 && <p data-fact={fact('summary')}>{project.summary}</p>}
          {i === 1 && <><p data-fact={fact('problem')}>{project.problem}</p>{project.constraints && <FactRows project={project} field="constraints" />}{project.team && <p data-fact={fact('team')}>{project.team}</p>}</>}
          {i === 2 && <FactRows project={project} field="contributions" />}
          {i === 3 && <><Gatefold project={project} /><FactRows project={project} field="outcomes" from={1} /></>}
          {i === 4 && <><FactRows project={project} field="tools" /><FactRows project={project} field="skills" /><ProjectLinks project={project} /></>}
        </section>)}
      </div>
      <footer className="liner-foot"><RecordNeighbours slug={project.slug} /></footer>
    </main>
  </NotesFrame>
}
