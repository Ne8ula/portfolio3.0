import type { Project } from '@/lib/projects/catalog'
import { PROJECTS } from '@/lib/projects/catalog'
import { Credit, LegendPlayer, NotesFrame, Seal } from './chrome'
import { NUMERALS, TRACKS } from './labels'
import { RecordCover } from './record-cover'
import { ProjectIndex, RecordNeighbours } from './project-navigation'
import { Arm, Player, Side } from './player'
import { ContributionBands } from './project-bands'
import './pages.css'

/** Plain upright rows in catalogue order (amendment 04 §2); from skips what the gatefold already prints. */
function FactRows({ project, field, from = 0 }: { project: Project; field: 'contributions' | 'outcomes' | 'tools' | 'skills' | 'constraints'; from?: number }) {
  const values = project[field]?.slice(from) ?? []
  return values.length ? <ul className="liner-rows">{values.map((value, i) => <li key={value} data-fact={`projects.${project.slug}.${field}.${i + from}`}>{value}</li>)}</ul> : null
}
function ProjectLinks({ project }: { project: Project }) {
  return <div className="liner-links">{project.links.map((link, i) => <LegendPlayer key={link.href} href={link.href} label={link.label} fact={`projects.${project.slug}.links.${i}.label`} />)}</div>
}

/** Song of Maka keeps round 4's gatefold; the other records have their own silhouettes. */
function Gatefold({ project }: { project: Project }) {
  const text = project.outcomes[0]
  // shortcut: "past four lines" is judged by length (the 464u column holds about 17 characters a line at cap 34u); measure the lines if the face or the measure changes.
  return <figure className="liner-gatefold" id="element" data-own="songofmaka" data-gatefold-figure={project.slug}>
    <RecordCover slug={project.slug} gatefold />
    <p className="liner-gatefold-string" data-display data-long={text.length > 68 ? '' : undefined} data-fact={`projects.${project.slug}.outcomes.0`}>{text}</p>
  </figure>
}

function RecordElement({ project }: { project: Project }) {
  const fact = (field: string) => `projects.${project.slug}.${field}`
  switch (project.slug) {
    case 'songofmaka': return <Gatefold project={project} />
    case 'chuyuhong': return <div className="liner-own-context" data-own={project.slug} id="element"><Player size={200} margin={32} han="贰">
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
      <svg viewBox="0 0 520 420" aria-hidden="true"><Side size={400} /><Arm size={400} radius={224} /></svg>
      <figcaption className="liner-own-display" data-display data-fact={fact('outcomes.0')}>{project.outcomes[0]}</figcaption>
    </figure>
    case 'procgendungeon': return <ContributionBands slug={project.slug} rows={project.contributions} />
    default: return null
  }
}

export function ProjectSheet({ project, askSheet, backHref, backLabel }: { project: Project; askSheet?: boolean; backHref?: string; backLabel?: string }) {
  const number = PROJECTS.findIndex(item => item.slug === project.slug) + 1
  const fact = (field: string) => `projects.${project.slug}.${field}`
  return <NotesFrame current="NOTES" backHref={backHref ?? `/?record=${project.slug}`} backLabel={backLabel} askSheet={askSheet}>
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
          {i === 1 && <>{project.slug === 'chuyuhong' && <RecordElement project={project} />}<p data-fact={fact('problem')}>{project.problem}</p>{!['chuyuhong', 'tencentgames'].includes(project.slug) && <><FactRows project={project} field="constraints" />{project.team && <p data-fact={fact('team')}>{project.team}</p>}</>}</>}
          {i === 2 && <>{['tencentgames', 'procgendungeon'].includes(project.slug) && <RecordElement project={project} />}<FactRows project={project} field="contributions" from={project.slug === 'tencentgames' ? 3 : project.slug === 'procgendungeon' ? project.contributions.length : 0} /></>}
          {i === 3 && <>{['songofmaka', 'nyuwelcome', 'shanghainoir'].includes(project.slug) && <RecordElement project={project} />}<FactRows project={project} field="outcomes" from={project.slug === 'songofmaka' || project.slug === 'shanghainoir' ? 1 : project.slug === 'nyuwelcome' ? 2 : 0} /></>}
          {i === 4 && <><FactRows project={project} field="tools" /><FactRows project={project} field="skills" /><ProjectLinks project={project} /></>}
        </section>)}
      </div>
      <footer className="liner-foot"><RecordNeighbours slug={project.slug} /></footer>
    </main>
  </NotesFrame>
}
