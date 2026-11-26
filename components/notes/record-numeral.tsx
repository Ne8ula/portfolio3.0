import { recordNumberParts } from '@/lib/projects/record-number'

export function RecordNumeral({ index }: { index: number }) {
  const { han, figures } = recordNumberParts(index)
  if (!figures) return han
  return <span className="notes-record-number"><span>{han}</span><span className="notes-record-figures">{figures}</span></span>
}
