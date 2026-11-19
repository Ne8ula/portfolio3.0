import type { CSSProperties } from 'react'
import { PROJECTS, type Project } from '@/lib/projects/catalog'
import { CoverPlate } from './cover-plate'
import { Sheet } from './sheet'

export type RunHeadRows = 0 | 1 | 2 | 3 | 4

/** All distances are CSS px; threshold is d when the printed title reaches the bail. */
export function getRunHeadRows(distanceBelowBail: number, threshold: number, u: number, reducedMotion = false): RunHeadRows {
  if (!Number.isFinite(distanceBelowBail) || !Number.isFinite(threshold) || !Number.isFinite(u) || u <= 0) return 0
  // Fractional u at 720px must not turn an exact row boundary into an extra row.
  const rows = Math.max(0, Math.min(4, Math.ceil((threshold - distanceBelowBail) / (24 * u) - 1e-9)))
  return (reducedMotion && rows > 0 ? 4 : rows) as RunHeadRows
}

export function RunHead({ project, rows }: { project: Project; rows: RunHeadRows }) {
  const index = PROJECTS.findIndex(item => item.slug === project.slug)
  return <div className="run-head" data-rows={rows} aria-hidden="true" style={{ '--run-head-height': `calc(${rows * 24} * var(--u))` } as CSSProperties}>
    <Sheet className="run-head-sheet">
      <CoverPlate slug={project.slug} size={72} mode="poster" lettering={false} />
      <p className="run-head-number label">{String(index + 1).padStart(2, '0')} / 06</p>
      <p className="run-head-title display">{project.title}</p>
    </Sheet>
  </div>
}
