import type { Project } from '@/lib/projects/catalog'
import { PROJECTS } from '@/lib/projects/catalog'
import { NotesFrame } from './chrome'
import { RecordCover } from './record-cover'
import { ProjectInsert } from './project-insert'
import './pages.css'

export function ProjectSheet({ project, askSheet, backHref, backLabel, catalogue = PROJECTS }: { project: Project; askSheet?: boolean; backHref?: string; backLabel?: string; catalogue?: readonly Project[] }) {
  const number = catalogue.findIndex(item => item.slug === project.slug) + 1
  return <NotesFrame catalogue={catalogue} current="NOTES" backHref={backHref ?? `/?record=${project.slug}`} backLabel={backLabel} askSheet={askSheet}>
    <main className="notes-document liner liner-printed" data-project={project.slug}>
      <aside className="liner-record">
        <div className="liner-artwork">
          {project.cover.kind === 'image' ? <details className="liner-artwork-toggle"><summary aria-label="ARTWORK"><RecordCover catalogue={catalogue} slug={project.slug} number={number} printed /></summary><img data-artwork src={project.cover.src} alt={project.cover.alt} width="440" height="440" /></details> : <RecordCover catalogue={catalogue} slug={project.slug} number={number} printed />}
        </div>
      </aside>
      <ProjectInsert catalogue={catalogue} project={project} />
    </main>
  </NotesFrame>
}
