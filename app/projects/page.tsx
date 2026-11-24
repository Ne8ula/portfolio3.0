import type { Metadata } from 'next'
import { NotesFrame } from '@/components/notes/chrome'
import { ProjectsListing } from '@/components/notes/projects-listing'
import { PROFILE } from '@/lib/portfolio/profile'

export const metadata: Metadata = { title: `Projects — ${PROFILE.name}`, alternates: { canonical: '/projects' } }

export default function ProjectsPage() {
  return <NotesFrame current="PROJECTS"><ProjectsListing /></NotesFrame>
}
