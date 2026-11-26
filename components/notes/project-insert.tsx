import { PROJECTS, type Project } from '@/lib/projects/catalog'
import { Credit, Seal } from './chrome'
import { NUMERALS, numeralAt } from './labels'
import { hasOwnCover } from './covers'
import { RecordCover } from './record-cover'
import { RecordNeighbours } from './project-navigation'
import { Player, Side } from './player'
import { ContributionBands } from './project-bands'
import { INSERT_BANDS, InsertEmblem } from './insert-emblems'
import { MaterialState } from './material-state'
import { PrintedParts } from './printed-parts'
import './project-insert.css'

function FactRows({ project, field, from = 0 }: { project: Project; field: 'contributions' | 'outcomes' | 'tools' | 'skills' | 'constraints'; from?: number }) {
  const values = project[field]?.slice(from) ?? []
  return values.length ? <ul className="liner-rows">{values.map((value, i) => <li key={value} data-fact={`projects.${project.slug}.${field}.${i + from}`}>{value}</li>)}</ul> : null
}
function ProjectLinks({ project }: { project: Project }) {
  if (!project.links?.length && !hasOwnCover(project.slug)) return null
  return <div className="insert-links">{project.links.map((link, i) => <a key={link.href} href={link.href}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="2" /></svg><span data-fact={`projects.${project.slug}.links.${i}.label`}>{link.label}</span></a>)}</div>
}

/** Each project's existing composed element, now beside its work. */
function RecordElement({ project, catalogue }: { project: Project; catalogue: readonly Project[] }) {
  const fact = (field: string) => `projects.${project.slug}.${field}`
  switch (project.slug) {
    case 'songofmaka': return <figure className="liner-gatefold" id="element" data-own="songofmaka" data-gatefold-figure={project.slug}>
      <RecordCover catalogue={catalogue} slug={project.slug} gatefold printed />
      <p className="liner-gatefold-string" data-display data-long={project.outcomes[0].length > 68 ? '' : undefined} data-fact={fact('outcomes.0')}>{project.outcomes[0]}</p>
    </figure>
    case 'chuyuhong': return <div className="liner-own-context" data-own={project.slug} id="element"><Player size={200} margin={32} han={numeralAt(catalogue.findIndex(item => item.slug === project.slug))}>
      <p className="liner-own-display" data-display data-control-text="legend" data-fact={fact('constraints.0')}>{project.constraints?.[0]}</p>
      <p data-control-text="legend" data-fact={fact('team')}>{project.team}</p>
    </Player></div>
    case 'tencentgames': return <div className="liner-own-public" data-own={project.slug} id="element">
      <div className="liner-sealed-display">
        <svg viewBox="0 0 872 320" aria-hidden="true">
          <path data-sealed-sleeve d="M.75 .75H319.25V136a24 24 0 0 0 0 48V319.25H.75Z" />
          {[2, 1, 0].map(i => <g key={i} transform={`translate(${312 + 168 * i} 48)`}><Side size={224} han={NUMERALS[i]} hanSize={52} /></g>)}
        </svg>
        <p className="notes-mono" data-fact={fact('constraints.0')}>{project.constraints?.[0]}</p>
      </div>
      <ol className="liner-public-rows">{project.contributions.slice(0, 3).map((text, i) => <li key={text}><span className="notes-han" lang="zh-Hans" aria-hidden="true">{NUMERALS[i]}</span><span data-fact={fact(`contributions.${i}`)}>{text}</span></li>)}</ol>
    </div>
    case 'nyuwelcome': return <div className="liner-own-pair" data-own={project.slug} id="element">{project.outcomes.slice(0, 2).map((text, i) => <figure className="player-loose" key={text}>
      <svg className="player-loose-picture" viewBox="0 0 320 320" aria-hidden="true"><Side size={320} /></svg>
      <figcaption data-fact={fact(`outcomes.${i}`)}>{text}</figcaption>
    </figure>)}</div>
    case 'shanghainoir': return <figure className="player-loose liner-own-noir" data-own={project.slug} id="element">
      <svg viewBox="0 0 520 420" aria-hidden="true"><Side size={400} /></svg>
      <figcaption className="liner-own-display" data-display data-fact={fact('outcomes.0')}>{project.outcomes[0]}</figcaption>
    </figure>
    case 'procgendungeon': return <ContributionBands slug={project.slug} rows={project.contributions} />
    default: {
      const first = project.contributions[0]
      if (!first) return null
      const place = catalogue.findIndex(item => item.slug === project.slug)
      return <figure className="player-loose liner-own-default" data-own="default" id="element" data-long={first.length > 68 || undefined}>
        <svg viewBox="0 0 200 200" aria-hidden="true"><Side size={200} han={numeralAt(place)} hanSize={34} /></svg>
        <figcaption>
          <p className="liner-own-display" data-display data-long={first.length > 68 || undefined} data-fact={fact('contributions.0')}>{first}</p>
          <FactRows project={project} field="contributions" from={1} />
        </figcaption>
      </figure>
    }
  }
}

export function InsertHead({ project }: { project: Project }) {
  const fact = (field: string) => `projects.${project.slug}.${field}`
  return <header className="insert-head">
    <div className="liner-title-block"><div className="liner-title"><h1 data-fact={fact('title')}>{project.title}</h1><Seal /></div><i className="notes-title-rule" aria-hidden="true" /></div>
    <div className="liner-meta"><Credit label="Category" fact={fact('category')}>{project.category}</Credit><Credit label="Status" fact={fact('status')}>{project.status}</Credit><Credit label="Date" fact={fact('date')}>{project.date}</Credit></div>
    <Credit label="Role" fact={fact('role')}>{project.role}</Credit>
    <ProjectLinks project={project} />
  </header>
}

export function InsertPart({ project, part, frontispiece = false, catalogue = PROJECTS }: { project: Project; part: number; frontispiece?: boolean; catalogue?: readonly Project[] }) {
  const fact = (field: string) => `projects.${project.slug}.${field}`
  const content = [project.tagline || project.summary, project.problem || project.constraints?.length || project.team, true, project.outcomes.some(Boolean), project.tools.some(Boolean) || project.skills.some(Boolean) || project.links?.length]
  if (!content[part]) return <MaterialState kind="empty">NOTHING PRESSED YET</MaterialState>
  switch (part) {
    case 0: return <><div className={frontispiece ? 'insert-frontispiece' : undefined} data-cover-size={frontispiece && !['songofmaka', 'tencentgames'].includes(project.slug) ? '176' : undefined}>{frontispiece && <RecordCover catalogue={catalogue} slug={project.slug} number={catalogue.findIndex(item => item.slug === project.slug) + 1} />}<p className="insert-tagline" data-fact={fact('tagline')}>{project.tagline}</p></div><p data-fact={fact('summary')}>{project.summary}</p></>
    case 1: return <><p data-fact={fact('problem')}>{project.problem}</p>{!['chuyuhong', 'tencentgames'].includes(project.slug) && <><FactRows project={project} field="constraints" />{project.team && <p data-fact={fact('team')}>{project.team}</p>}</>}</>
    case 2: return <><RecordElement project={project} catalogue={catalogue} />{hasOwnCover(project.slug) && <FactRows project={project} field="contributions" from={project.slug === 'tencentgames' ? 3 : project.slug === 'procgendungeon' ? project.contributions.length : 0} />}</>
    case 3: return <FactRows project={project} field="outcomes" />
    case 4: return <><FactRows project={project} field="tools" /><FactRows project={project} field="skills" /><ProjectLinks project={project} /></>
    default: return null
  }
}

/** The whole pressing is readable in server HTML; the sleeve uses these same head and parts. */
export function ProjectInsert({ project, catalogue = PROJECTS }: { project: Project; catalogue?: readonly Project[] }) {
  return <article className="project-insert" data-insert={project.slug}>
    <InsertHead project={project} />
    <nav className="insert-index" aria-label="Project parts">{INSERT_BANDS.map((title, i) => <a key={title} href={`#track-${i + 1}`}><InsertEmblem part={i} /><span className="notes-han" lang="zh-Hans">{NUMERALS[i]}</span><span className="insert-band-name">{title}</span></a>)}</nav>
    <PrintedParts whole={!hasOwnCover(project.slug)}>{INSERT_BANDS.map((title, i) => <section className="insert-part" id={`track-${i + 1}`} key={title} data-track={i} data-section-han={NUMERALS[i]}>
      <h2 className="insert-part-title"><InsertEmblem part={i} /><span className="notes-han" lang="zh-Hans">{NUMERALS[i]}</span><span>{title}</span></h2>
      <div className="insert-copy"><InsertPart catalogue={catalogue} project={project} part={i} /></div>
    </section>)}</PrintedParts>
    <footer className="insert-foot"><RecordNeighbours catalogue={catalogue} slug={project.slug} insert /></footer>
  </article>
}
