import type { CSSProperties } from 'react'

export type MarkState = 'rest' | 'hover' | 'focus' | 'present' | 'unpressed'

export function RecordMark({ compact = false, state = 'rest', playing = false, angle = 0 }: { compact?: boolean; state?: MarkState; playing?: boolean; angle?: number }) {
  return <span className="notes-mark" data-device="record-mark" data-part="mark" data-size={compact ? 'compact' : 'standard'} data-state={playing ? 'present' : state} data-playing={playing} aria-hidden="true" style={{ '--mark-angle': `${angle}deg` } as CSSProperties}>
    {!compact && <i className="notes-mark-ring" data-device="record-mark" />}
    <i className="notes-mark-label" data-device="record-mark" /><i className="notes-mark-hole" data-device="record-mark" />
    {playing && <i className="notes-mark-tick" data-device="record-mark" />}
  </span>
}
