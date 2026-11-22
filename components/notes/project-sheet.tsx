import type { Project } from '@/lib/projects/catalog'
import { PROJECTS } from '@/lib/projects/catalog'
import { Credit, NotesFrame, Seal } from './chrome'
import { NUMERALS, TRACKS } from './labels'
import { RecordCover } from './record-cover'
import { ProjectIndex, RecordNeighbours } from './project-navigation'
import { spiralBandPath } from './composed-geometry'
import './pages.css'

function FactRows({ project, field }: { project: Project; field: 'contributions' | 'outcomes' | 'tools' | 'skills' | 'constraints' }) {
  return <ul className="liner-rows">{project[field]?.map((value, i) => <li key={value} data-fact={`projects.${project.slug}.${field}.${i}`}>{value}</li>)}</ul>
}
function ProjectLinks({ project }: { project: Project }) {
  return <div className="liner-links">{project.links.map((link, i) => <a key={link.href} href={link.href} data-fact={`projects.${project.slug}.links.${i}.label`}>{link.label}</a>)}</div>
}

/** Whole catalogue strings; the ordinary track rows remain the primary reading. */
export function ComposedRecord({ project }: { project: Project }) {
  const slug = project.slug
  if (slug === 'procgendungeon') return <figure className="liner-composed liner-cells" id="element" data-composition={slug} aria-label="Tools and skills">{(['tools', 'skills'] as const).flatMap(field => project[field].map((value, i) => <p key={value} data-fact={`projects.${slug}.${field}.${i}`}>{value}</p>))}</figure>
  if (slug === 'chuyuhong') return <figure className="liner-composed liner-sash" id="element" data-composition={slug}><div className="liner-sash-copy"><p data-fact={`projects.${slug}.constraints.0`}>{project.constraints?.[0]}</p><p data-fact={`projects.${slug}.team`}>{project.team}</p></div><RecordCover slug={slug} number={2} /></figure>
  const fields = slug === 'tencentgames' ? [...project.contributions.slice(0, 3).map((text, i) => ({ text, field: `contributions.${i}` })), { text: project.constraints![0]!, field: 'constraints.0' }]
    : (slug === 'nyuwelcome' ? project.contributions : project.outcomes).map((text, i) => ({ text, field: `${slug === 'nyuwelcome' ? 'contributions' : 'outcomes'}.${i}` }))
  return <figure className={`liner-composed liner-composed-${slug}`} id="element" data-composition={slug} aria-label="A record of the work">
    <svg viewBox="0 0 720 720" role="img" aria-label={project.title}>
      <circle cx="360" cy="360" r="352" fill="var(--nd-top)" />
      <circle cx="360" cy="360" r={slug === 'shanghainoir' ? 230 : 62} fill="var(--nd-sheet)" />
      <circle cx="360" cy="360" r="6" fill="var(--nd-ink)" />
      {fields.map(({ text, field }, i) => {
        const r = slug === 'shanghainoir' ? 270 : 326 - i * (slug === 'nyuwelcome' ? 32 : slug === 'tencentgames' ? 59 : 44)
        const id = `${slug}-ring-${i}`
        const path = slug === 'nyuwelcome' ? spiralBandPath(i, fields.length) : `M360 ${360 - r}a${r} ${r} 0 1 1 -0.01 0`
        return <g key={field}><defs><path id={id} d={path} /></defs>{slug === 'nyuwelcome' ? <path d={path} fill="none" stroke="var(--nd-ink)" strokeWidth="2" /> : !field.startsWith('constraints') && <circle cx="360" cy="360" r={r + 9} fill="none" stroke="var(--nd-ink)" strokeWidth="2" />}<text fill="var(--nd-letter)" fontSize={20} data-fact={`projects.${slug}.${field}`}><textPath href={`#${id}`} textLength={Math.min(text.length * 9, 2 * Math.PI * r * .94)} lengthAdjust="spacingAndGlyphs">{text}</textPath></text></g>
      })}
    </svg>
  </figure>
}

export function ProjectSheet({ project }: { project: Project }) {
  const number = PROJECTS.findIndex(item => item.slug === project.slug) + 1
  const fact = (field: string) => `projects.${project.slug}.${field}`
  return <NotesFrame current="NOTES" backHref={`/?record=${project.slug}`}>
    <main className="notes-document liner" data-project={project.slug}>
      <aside className="liner-record">
        <div className="liner-artwork">
          <RecordCover slug={project.slug} number={number} />
          {project.cover.kind === 'image' && <details className="liner-artwork-toggle"><summary>ARTWORK</summary><img data-artwork src={project.cover.src} alt={project.cover.alt} width="440" height="440" /></details>}
        </div>
        <ProjectIndex number={number} />
      </aside>
      <header className="liner-head">
        <div className="liner-title"><h1 data-fact={fact('title')}>{project.title}</h1><Seal /></div>
        <i className="notes-title-rule" aria-hidden="true" />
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
          {i === 3 && <FactRows project={project} field="outcomes" />}
          {i === 4 && <><FactRows project={project} field="tools" /><FactRows project={project} field="skills" /><ProjectLinks project={project} /></>}
        </section>)}
      </div>
      <ComposedRecord project={project} />
      <footer className="liner-foot"><RecordNeighbours slug={project.slug} /></footer>
    </main>
  </NotesFrame>
}
