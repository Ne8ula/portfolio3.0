'use client'

import { PROJECTS } from '@/lib/projects/catalog'

export type TabsProps = {
  current?: string | number | null
  onPick?: (index: number | null) => void
  hrefFor?: (index: number | null) => string
  onHover?: (index: number | null) => void
  highlighted?: number | null
  compact?: boolean
}
export function Tabs({ current = null, onPick, hrefFor, onHover, highlighted = null, compact = false }: TabsProps) {
  const selected = typeof current === 'number' ? PROJECTS[current]?.slug : current
  const entries = [{ slug: null, title: 'Desk' }, ...PROJECTS]
  return <nav className={`sheet-tabs${compact ? ' sheet-tabs-compact' : ''}`} aria-label="Sheets">
    {entries.map((entry, index) => {
      const isCurrent = entry.slug === selected
      const content = <><span className="tab-number">{String(index).padStart(2, '0')}</span><span className="tab-title">{entry.title}</span><i className="tab-hinge" aria-hidden="true" /></>
      const record = index === 0 ? null : index - 1
      return <a key={entry.slug ?? 'desk'}
        href={hrefFor ? hrefFor(record) : entry.slug ? `/projects/${entry.slug}` : '/'}
        className={`sheet-tab label ${isCurrent ? 'is-current' : ''} ${record !== null && record === highlighted ? 'is-highlighted' : ''}`}
        aria-current={isCurrent ? 'page' : undefined}
        onClick={event => {
          if (!onPick || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          onPick(record)
        }}
        onPointerEnter={() => onHover?.(record)} onPointerLeave={() => onHover?.(null)}
        onFocus={() => onHover?.(record)} onBlur={() => onHover?.(null)}
      >{content}</a>
    })}
  </nav>
}
