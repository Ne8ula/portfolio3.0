import type { ReactNode } from 'react'
import { PROJECTS, type Project } from '@/lib/projects/catalog'
import { CoverPlate } from './cover-plate'
import { Cut, FormPerf, Keyline, PunchedProse } from './sheet'
import { Stub } from './stub'

export function ProjectSheet({ project, mode }: { project: Project; mode: 'lip' | 'page' }) {
  const index = PROJECTS.findIndex(item => item.slug === project.slug)
  const firstLink = project.links[0]
  return <article className={`project-sheet project-sheet-${mode}`} data-project={mode === 'page' ? project.slug : undefined}>
    <header className="project-head sheet-inset">
      <Cut className="head-top-cut" />
      {project.slug !== 'tencentgames' && <><CoverPlate slug={project.slug} size={216} lettering={false} /><span className="cut-v head-cut-v" aria-hidden="true" /></>}
      <div className="project-head-copy">
        {project.slug === 'tencentgames' && <Keyline className="head-keyline" aria-hidden="true" />}
        <div className="project-number-row label"><span>{String(index + 1).padStart(2, '0')} / 06</span>{mode === 'page' && <span>Scroll to read</span>}</div>
        <h1 className="display">{project.title}</h1>
      </div>
      <Cut className="head-title-cut" />
      <div className="project-head-detail">
        <p className="lead">{project.tagline}</p>
        <div className="project-actions">
          {mode === 'lip' && <Stub href={`/projects/${project.slug}`}>Open the sheet</Stub>}
          {firstLink && <Stub href={firstLink.href}>{firstLink.label}</Stub>}
        </div>
      </div>
      {project.slug !== 'tencentgames' && <Cut className="head-meta-cut" />}
      <dl className="project-ticket data">
        {([['Category', project.category], ['Date', project.date], ['Status', project.status.replaceAll('-', ' ')], ['Role', project.role]] as const).map(([label, value]) => <div key={label} className={`ticket-cell ${label === 'Role' ? 'project-ticket-role' : ''}`}><dt className="label">{label}</dt><dd>{value}</dd></div>)}
      </dl>
    </header>
    {mode === 'page' && <ProjectForms project={project} />}
  </article>
}

export function ProjectForms({ project, showReturn = true }: { project: Project; showReturn?: boolean }) {
  const index = PROJECTS.findIndex(item => item.slug === project.slug)
  const previous = PROJECTS[(index + PROJECTS.length - 1) % PROJECTS.length]!
  const next = PROJECTS[(index + 1) % PROJECTS.length]!
  return <div className="project-forms" data-project={project.slug}>
    <ProjectForm label="01 Summary"><ProjectImpression project={project} /></ProjectForm>
    <ProjectForm label="02 Problem"><PunchedProse className="problem-pull lead">{project.problem}</PunchedProse></ProjectForm>
    <ProjectForm label="03 Contributions"><FormRows values={project.contributions} numbered cutAfter={project.slug === 'chuyuhong' ? [3, 5] : undefined} /></ProjectForm>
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
      {showReturn && <Stub href={`/?record=${project.slug}`} icon="back">Back to the desk</Stub>}
    </footer>
    <FormPerf label="End of sheet" />
  </div>
}

function ProjectImpression({ project }: { project: Project }) {
  if (project.cover.kind !== 'image') return <div className="type-impression">
    <p className="display">{project.skills[0]}</p>
    <PunchedProse className="impression-summary">{project.summary}</PunchedProse>
  </div>
  return <Keyline className={`artwork-aperture project-impression impression-${project.slug}`}>
    <div className="impression-image">
      <img src={project.cover.src} alt={project.cover.alt} width="672" height="378" />
    </div>
    <div className="impression-copy">
      <p className="impression-category label">{project.category}</p>
      <PunchedProse className="impression-summary">{project.summary}</PunchedProse>
    </div>
    {project.slug === 'chuyuhong' && <><span className="cut-v cut-v-right impression-cut-v" aria-hidden="true" /><Cut className="impression-text-cut" /></>}
  </Keyline>
}

export function ProjectForm({ label, children }: { label: string; children: ReactNode }) {
  const id = `form-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  return <section className="project-form" data-form={label.slice(0, 2)} aria-labelledby={id}>
    <FormPerf label={label} id={id} />
    <div className="sheet-inset form-content">{children}</div>
  </section>
}

export function FormRows({ values, numbered = false, data = false, cutAfter }: { values: readonly string[]; numbered?: boolean; data?: boolean; cutAfter?: readonly number[] }) {
  return <ol className={`form-rows ${numbered ? 'numbered' : ''} ${data ? 'data' : ''}`}>
    {values.map((value, index) => <li key={value} className={cutAfter?.includes(index + 1) ? 'row-with-cut' : undefined}>{numbered && <span className="row-number display" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>}<span>{value}</span>{cutAfter?.includes(index + 1) && <Cut className="row-cut" />}</li>)}
  </ol>
}
