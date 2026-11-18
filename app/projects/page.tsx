import type { Metadata } from 'next'
import { DocumentFrame, ListingTable, FormPerf } from '@/components/print'
import { PROFILE } from '@/lib/portfolio/profile'

export const metadata: Metadata = { title: `Projects — ${PROFILE.name}`, alternates: { canonical: '/projects' } }

export default function ProjectsPage() {
  return <DocumentFrame place="Six sheets — projects" wide>
    <header className="listing-head sheet-inset"><h1 className="display">Projects</h1><p className="label">Six sheets — pick one</p></header>
    <ListingTable />
    <footer className="listing-foot"><FormPerf label="End of sheet" /></footer>
  </DocumentFrame>
}
