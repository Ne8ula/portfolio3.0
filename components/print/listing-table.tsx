import { PROJECTS } from '@/lib/projects/catalog'
import { CoverPlate } from './cover-plate'
import { Cut } from './sheet'

export function ListingTable({ compact = false, summary = false }: { compact?: boolean; summary?: boolean }) {
  const narrow = compact || summary
  return <ol className={`listing-table ${compact ? 'listing-compact' : ''} ${summary ? 'listing-summary' : ''}`}>
    {PROJECTS.map((project, index) => <li key={project.slug}>
      <Cut label={summary && index === 0 ? '01 Projects' : undefined} />
      <a href={`/projects/${project.slug}`} className="listing-row">
        <div className="listing-cover ticket-cell"><CoverPlate slug={project.slug} size={narrow ? 72 : 96} /></div>
        <div className="listing-copy ticket-cell ticket-wide">
          <span className="listing-number label">{String(index + 1).padStart(2, '0')} / 06</span>
          <h2 className="display">{project.title}</h2>
          {narrow && <p className="listing-tagline">{project.tagline}</p>}
        </div>
        {!narrow && <div className="listing-description ticket-cell ticket-wide"><p className="listing-tagline">{project.tagline}</p></div>}
        <div className="listing-role ticket-cell data">
          <span className="label">Role</span>
          <p>{project.role}</p>
          <p>{project.category} · {project.date} · {project.status.replaceAll('-', ' ')}</p>
        </div>
        <div className="listing-end ticket-cell" aria-hidden="true"><span className="stub label"><span className="listing-open">Open</span><svg width="8" height="8" viewBox="0 0 8 8"><path d="M0 4h7M4 1l3 3-3 3" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg></span></div>
      </a>
    </li>)}
  </ol>
}
