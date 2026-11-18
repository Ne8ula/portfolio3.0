import type { ReactNode } from 'react'
import { PROJECTS, type Project } from '@/lib/projects/catalog'
import { CoverPlate } from './cover-plate'
import { FormPerf, Keyline } from './sheet'
import { Stub } from './stub'

export function ProjectSheet({ project, mode }: { project: Project; mode: 'lip' | 'page' }) {
  const index = PROJECTS.findIndex(item => item.slug === project.slug)
  const previous = PROJECTS[(index + PROJECTS.length - 1) % PROJECTS.length]!
  const next = PROJECTS[(index + 1) % PROJECTS.length]!
  const firstLink = project.links[0]
  return <article className={`project-sheet project-sheet-${mode}`}>
    <header className="project-head sheet-inset">
      <CoverPlate slug={project.slug} size={240} />
      <div className="project-head-copy">
        <p className="label">{String(index + 1).padStart(2, '0')} / 06</p>
        <h1 className="display">{project.title}</h1>
        <p className="project-meta data">{project.category} · {project.date} · {project.status.replaceAll('-', ' ')}</p>
        <p className="project-role data"><span className="label">Role</span> {project.role}</p>
        <p className="lead">{project.tagline}</p>
        <div className="project-actions">
          {mode === 'lip' && <Stub href={`/projects/${project.slug}`}>Open the sheet</Stub>}
          {firstLink && <Stub href={firstLink.href}>{firstLink.label}</Stub>}
        </div>
      </div>
    </header>
    {mode === 'page' && <>
      <p className="project-cue label sheet-inset">Scroll to read</p>
      <ProjectForm label="01 Summary"><ProjectImpression project={project} /></ProjectForm>
      <ProjectForm label="02 Problem"><p className="problem-pull display">{project.problem}</p></ProjectForm>
      <ProjectForm label="03 Contributions"><FormRows values={project.contributions} numbered /></ProjectForm>
      <ProjectForm label="04 Outcomes"><dl className="outcome-ledger">
        {project.outcomes.map(outcome => <div key={outcome}><dt className="label">Outcome</dt><dd>{outcome}</dd></div>)}
      </dl></ProjectForm>
      <ProjectForm label="05 Tools · Skills"><div className="data-columns specification">
        <div><h3 className="label">Tools</h3><FormRows values={project.tools} data /></div>
        <div><h3 className="label">Skills</h3><FormRows values={project.skills} data /></div>
      </div></ProjectForm>
      {(project.constraints?.length || project.team) && <ProjectForm label="06 Constraints · Team"><dl className="margin-notes">
        {project.constraints?.map(constraint => <div key={constraint}><dt className="label">Constraint</dt><dd>{constraint}</dd></div>)}
        {project.team && <div><dt className="label">Team</dt><dd className="data">{project.team}</dd></div>}
      </dl></ProjectForm>}
      <ProjectForm label="07 Links"><div className="contact-links">{project.links.map(link => <Stub key={link.href} href={link.href}>{link.label}</Stub>)}</div></ProjectForm>
      <footer className="sheet-inset project-foot">
        <nav aria-label="Adjacent sheets" className="project-pagination">
          <Stub href={`/projects/${previous.slug}`} icon="back">Prev · {previous.title}</Stub>
          <Stub href={`/projects/${next.slug}`}>Next · {next.title}</Stub>
        </nav>
        <Stub href={`/?record=${project.slug}`} icon="back">Back to the desk</Stub>
      </footer>
      <FormPerf label="End of sheet" />
    </>}
  </article>
}

function ProjectImpression({ project }: { project: Project }) {
  if (project.cover.kind !== 'image') return <div className="type-impression">
    <p className="display">{project.skills[0]}</p>
    <p className="impression-summary">{project.summary}</p>
  </div>
  return <Keyline className={`artwork-aperture project-impression impression-${project.slug}`}>
    {project.slug === 'procgendungeon' && <svg className="impression-mask" aria-hidden="true" width="0" height="0">
      <defs><clipPath id="dungeon-tiles" clipPathUnits="objectBoundingBox">
        {Array.from({ length: 16 }, (_, i) => [1, 6, 11, 12].includes(i) ? null :
          <rect key={i} x={(i % 4) * .25} y={Math.floor(i / 4) * .25} width=".22" height=".22" />)}
      </clipPath></defs>
    </svg>}
    <div className="impression-image">
      <img src={project.cover.src} alt={project.cover.alt} width="672" height="378" />
    </div>
    <div className="impression-copy">
      <p className="impression-category label">{project.category}</p>
      <p className="impression-summary">{project.summary}</p>
    </div>
  </Keyline>
}

export function ProjectForm({ label, children }: { label: string; children: ReactNode }) {
  const id = `form-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  return <section className="project-form" aria-labelledby={id}>
    <FormPerf label={label} id={id} />
    <div className="sheet-inset form-content">{children}</div>
  </section>
}

export function FormRows({ values, numbered = false, data = false }: { values: readonly string[]; numbered?: boolean; data?: boolean }) {
  return <ol className={`form-rows ${numbered ? 'numbered' : ''} ${data ? 'data' : ''}`}>
    {values.map((value, index) => <li key={value}>{numbered && <span className="row-number display" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>}<span>{value}</span></li>)}
  </ol>
}
