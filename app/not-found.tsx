import { LegendPlayer, NotesFrame } from '@/components/notes/chrome'
import { SectionHead } from '@/components/notes/player'
import '@/components/notes/pages.css'

export default function NotFound() {
  return <NotesFrame current="PROJECTS"><main className="notes-document notes-missing">
    <SectionHead word="NOT YET PRESSED" levelOne />
    <h1>No such record</h1>
    <LegendPlayer href="/projects" label="BACK TO THE RECORDS" han="唱片" />
  </main></NotesFrame>
}
