'use client'

import { PROJECTS } from '@/lib/projects/catalog'

export type TabsProps = {
  current?: string | number | null
  onPick?: (index: number | null) => void
}
export function Tabs({ current = null, onPick }: TabsProps) {
  const selected = typeof current === 'number' ? PROJECTS[current]?.slug : current
  const entries = [{ slug: null, title: 'Desk' }, ...PROJECTS]
  return <nav className="sheet-tabs" aria-label="Sheets">
    {entries.map((entry, index) => {
      const isCurrent = entry.slug === selected
      const content = <><span>{String(index).padStart(2, '0')}</span> {entry.title}</>
      const common = { className: `sheet-tab label ${isCurrent ? 'is-current' : ''}`, 'aria-current': isCurrent ? 'page' as const : undefined }
      return onPick ? <button key={entry.slug ?? 'desk'} type="button" {...common} onClick={() => onPick(index === 0 ? null : index - 1)}>{content}</button>
        : <a key={entry.slug ?? 'desk'} href={entry.slug ? `/projects/${entry.slug}` : '/'} {...common}>{content}</a>
    })}
  </nav>
}
