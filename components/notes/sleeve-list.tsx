import { PROJECTS } from '@/lib/projects/catalog'
import { Credit } from './chrome'
import { RecordCover } from './record-cover'

export function SleeveList() {
  return <div className="notes-sleeves" data-device="sleeve-list">{PROJECTS.map((project, i) => <a href={`/projects/${project.slug}`} className="notes-record-row" key={project.slug} data-device="sleeve-unit">
    <RecordCover slug={project.slug} number={i + 1} printed />
    <div className="notes-record-copy">
      <h3 className="notes-record-title" data-fact={`projects.${project.slug}.title`}>{project.title}</h3>
      <div className="notes-record-meta"><Credit label="Role" fact={`projects.${project.slug}.role`}>{project.role}</Credit><Credit label="Date" fact={`projects.${project.slug}.date`}>{project.date}</Credit></div>
      <p className="notes-tagline" data-fact={`projects.${project.slug}.tagline`}>{project.tagline}</p>
    </div>
  </a>)}</div>
}
