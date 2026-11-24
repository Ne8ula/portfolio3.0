'use client'

import { NotesFrame } from '@/components/notes/chrome'
import { MaterialState } from '@/components/notes/material-state'
import '@/components/notes/pages.css'

export default function ErrorPage() {
  return <NotesFrame current="DESK"><main className="notes-document notes-missing">
    <MaterialState kind="error">UNABLE TO PLAY THIS RECORD</MaterialState>
  </main></NotesFrame>
}
