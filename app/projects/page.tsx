import type { Metadata } from 'next'
import { NotesFrame } from '@/components/notes/chrome'
import { NUMERALS } from '@/components/notes/labels'
import { SectionHead } from '@/components/notes/player'
import { SleeveList } from '@/components/notes/sleeve-list'
import { PROFILE } from '@/lib/portfolio/profile'
import '@/components/notes/pages.css'

export const metadata: Metadata = { title: `Projects — ${PROFILE.name}`, alternates: { canonical: '/projects' } }

export default function ProjectsPage() {
  return <NotesFrame current="PROJECTS"><main className="notes-document notes-listing">
    <SectionHead word="RECORDS" han="唱片" levelOne heading="h1" />
    <SleeveList />
    <div className="notes-unpressed" aria-label="Not yet pressed">{NUMERALS.slice(6).map(number => <div key={number}><span className="notes-han" lang="zh-Hans">{number}</span><span className="notes-mono">NOT YET PRESSED</span></div>)}</div>
  </main></NotesFrame>
}
