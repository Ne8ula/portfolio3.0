import { PROJECTS, type Project } from '@/lib/projects/catalog'
import { NUMERALS } from './labels'
import { SectionHead } from './player'
import { SleeveList } from './sleeve-list'
import './pages.css'

/** Shared with the hidden, measured destination of the scene's six-sleeve deal. */
export function ProjectsListing({ catalogue = PROJECTS }: { catalogue?: readonly Project[] }) {
  return <main className="notes-document notes-listing">
    <SectionHead word="RECORDS" han="唱片" levelOne heading="h1" />
    <SleeveList catalogue={catalogue} />
    {catalogue.length < NUMERALS.length && <div className="notes-unpressed" aria-label="Not yet pressed">{NUMERALS.slice(catalogue.length).map(number => <div key={number}><span className="notes-han" lang="zh-Hans">{number}</span><span className="notes-mono">NOT YET PRESSED</span></div>)}</div>}
  </main>
}
