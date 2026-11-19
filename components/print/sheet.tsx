import type { HTMLAttributes, ReactNode } from 'react'

export function Sheet({ children, wide = false, className = '', ...props }: HTMLAttributes<HTMLDivElement> & { children: ReactNode; wide?: boolean }) {
  return <div className={`print-sheet ${wide ? 'print-sheet-wide' : ''} ${className}`} {...props}>
    <span className="sheet-edge sheet-edge-left" aria-hidden="true" />
    <span className="sheet-edge sheet-edge-right" aria-hidden="true" />
    {children}
  </div>
}

export function Cut({ label, id, className = '' }: { label?: string; id?: string; className?: string }) {
  return <div className={`cut ${className}`} aria-hidden={label ? undefined : true} data-sheet-foot={label === 'End of sheet' ? '' : undefined}><span className="cut-join" aria-hidden="true" />{label && <h2 className="label" id={id}>{label}</h2>}</div>
}

// Keep the shared callers' API; the perforation is now a labelled cut.
export function FormPerf({ label, id }: { label: string; id?: string }) {
  return <Cut label={label} id={id} />
}

export function PunchedProse({ children, className = '', ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={className} {...props}>{children}</p>
}

export function Keyline({ children, className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`keyline ${className}`} {...props}>
    {children}
    <i className="tick tick-tl" aria-hidden="true" /><i className="tick tick-tr" aria-hidden="true" />
    <i className="tick tick-bl" aria-hidden="true" /><i className="tick tick-br" aria-hidden="true" />
  </div>
}
