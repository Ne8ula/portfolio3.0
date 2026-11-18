import { PROJECTS } from '@/lib/projects/catalog'
import { CoverPlate } from './cover-plate'

export function ListingTable({ compact = false, summary = false }: { compact?: boolean; summary?: boolean }) {
  return <ol className={`listing-table ${compact ? 'listing-compact' : ''} ${summary ? 'listing-summary' : ''}`}>
    {PROJECTS.map((project, index) => <li key={project.slug}>
      <a href={`/projects/${project.slug}`} className="listing-row">
        <CoverPlate slug={project.slug} size={compact ? 64 : summary ? 96 : 108} />
        <span className="listing-number label">{String(index + 1).padStart(2, '0')}</span>
        <div className="listing-copy">
          <h2 className="display">{project.title}</h2>
          <p className="listing-role data">{project.role}</p>
          <p className="data">{project.category} · {project.date} · {project.status.replaceAll('-', ' ')}</p>
          <p className="listing-tagline">{project.tagline}</p>
        </div>
      </a>
    </li>)}
  </ol>
}
