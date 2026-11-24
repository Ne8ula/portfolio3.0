import { NotesFrame } from '@/components/notes/chrome'
import { MaterialState } from '@/components/notes/material-state'
import '@/components/notes/pages.css'

export default function NotFound() {
  return <NotesFrame current="PROJECTS"><main className="notes-document notes-missing">
    <MaterialState kind="error">NO SUCH RECORD</MaterialState>
  </main></NotesFrame>
}
