import { PROJECTS, type Project } from '@/lib/projects/catalog'
import type { CSSProperties } from 'react'
import { Credit } from './chrome'
import { listLayout } from './list-layout'
import { RecordCover } from './record-cover'

export function SleeveList({ catalogue = PROJECTS }: { catalogue?: readonly Project[] } = {}) {
  const { columns } = listLayout(catalogue.length)
  return <div className="notes-sleeves" data-device="sleeve-list" data-expanded={catalogue.length > 6 || undefined} style={{ '--record-columns': columns, '--record-gap-total': (columns - 1) * 28.8 } as CSSProperties}>{catalogue.map((project, i) => <a href={`/projects/${project.slug}`} className="notes-record-row" style={{ '--drop-delay': `${Math.min(120, i * Math.min(30, 150 / Math.max(1, catalogue.length - 1)))}ms` } as CSSProperties} key={project.slug} data-device="sleeve-unit">
    <RecordCover catalogue={catalogue} slug={project.slug} number={i + 1} printed />
    <div className="notes-record-copy">
      <h3 className="notes-record-title" data-fact={`projects.${project.slug}.title`}>{project.title}</h3>
      <div className="notes-record-meta"><Credit label="Role" fact={`projects.${project.slug}.role`}>{project.role}</Credit><Credit label="Date" fact={`projects.${project.slug}.date`}>{project.date}</Credit></div>
      <p className="notes-tagline" data-fact={`projects.${project.slug}.tagline`}>{project.tagline}</p>
    </div>
  </a>)}</div>
}
