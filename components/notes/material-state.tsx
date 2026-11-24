import { InsertEmblem } from './insert-emblems'
import './material-state.css'

export function MaterialState({ kind, children }: { kind: 'empty' | 'error'; children: string }) {
  return <div className="notes-material-state" data-material-state={kind} role={kind === 'empty' ? 'status' : 'alert'}>
    <InsertEmblem part={kind === 'empty' ? 0 : 3} />
    {kind === 'empty' ? <p className="notes-mono">{children}</p> : <><h1 className="notes-mono">{children}</h1><a className="notes-control notes-mono" href="/">BACK TO THE DESK</a></>}
  </div>
}
