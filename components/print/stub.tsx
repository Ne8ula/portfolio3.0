import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'

type Common = { children: ReactNode; icon?: 'arrow' | 'back' | 'cross'; disabled?: boolean; plain?: boolean }
type StubProps = Common & (AnchorHTMLAttributes<HTMLAnchorElement> & { href: string } | ButtonHTMLAttributes<HTMLButtonElement> & { href?: never })

export function Stub({ children, icon = 'arrow', plain = false, className = '', ...props }: StubProps) {
  const content = <>{children}<svg aria-hidden="true" width="8" height="8" viewBox="0 0 8 8" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d={icon === 'cross' ? 'M1 1l6 6M7 1L1 7' : icon === 'back' ? 'M7 4H1m3-3L1 4l3 3' : 'M1 4h6M4 1l3 3-3 3'} />
  </svg></>
  const classes = `stub label ${plain ? 'stub-plain' : ''} ${className}`
  if (props.href !== undefined) {
    const { disabled, ...anchor } = props as AnchorHTMLAttributes<HTMLAnchorElement> & { disabled?: boolean }
    return <a className={classes} {...anchor} aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : anchor.tabIndex}>{content}</a>
  }
  return <button type="button" className={classes} {...props as ButtonHTMLAttributes<HTMLButtonElement>}>{content}</button>
}
