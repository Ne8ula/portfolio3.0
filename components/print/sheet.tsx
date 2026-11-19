import type { HTMLAttributes, ReactNode } from 'react'

export function Sheet({ children, wide = false, className = '', ...props }: HTMLAttributes<HTMLDivElement> & { children: ReactNode; wide?: boolean }) {
  return <div className={`print-sheet ${wide ? 'print-sheet-wide' : ''} ${className}`} {...props}>
    <span className="sheet-edge sheet-edge-left" aria-hidden="true" />
    <span className="sheet-edge sheet-edge-right" aria-hidden="true" />
    {children}
  </div>
}

export function FormPerf({ label, id }: { label: string; id?: string }) {
  return <div className="form-perf"><span className="perf-punches" aria-hidden="true" /><h2 className="label" id={id}>{label}</h2></div>
}

export function PunchedProse({ children, className = '', ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={`punched-prose ${className}`} {...props}>{children}<span className="prose-perfs" aria-hidden="true"><i /><i /><i /><i /></span></p>
}

export function Keyline({ children, className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`keyline ${className}`} {...props}>
    {children}
    <i className="tick tick-tl" aria-hidden="true" /><i className="tick tick-tr" aria-hidden="true" />
    <i className="tick tick-bl" aria-hidden="true" /><i className="tick tick-br" aria-hidden="true" />
  </div>
}
