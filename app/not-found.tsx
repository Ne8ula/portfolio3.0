import { NotesFrame } from '@/components/notes/chrome'
import { SectionHead } from '@/components/notes/player'
import '@/components/notes/pages.css'

export default function NotFound() {
  return <NotesFrame current="PROJECTS"><main className="notes-document notes-missing">
    <SectionHead word="NOT YET PRESSED" levelOne />
    <h1>No such record</h1>
    <a className="notes-control" href="/projects">BACK TO THE RECORDS</a>
  </main></NotesFrame>
}
