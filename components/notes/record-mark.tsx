export type MarkState = 'rest' | 'hover' | 'focus' | 'present' | 'unpressed'

/** Compatibility only: amendment 03 retires the miniature mark, not its callers. */
export function RecordMark(props: { compact?: boolean; state?: MarkState; playing?: boolean; angle?: number }) {
  void props
  return null
}
