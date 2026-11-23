import type { AnchorBox } from '../contract'

export const LANDING = { steps: 12, ms: 1000 / 24 }
export type Landing = { k: number; box: AnchorBox; record: AnchorBox | null }
const ramp = (k: number, start: number, end: number) => Math.max(0, Math.min(1, (k - start) / (end - start)))

export function landingParts({ k, box, record }: Landing, width: number, height: number, band: number) {
  const size = box.right - box.left, diameter = .92 * size
  const out = ramp(k, 3, 6), seat = ramp(k, 6, 9), unfold = ramp(k, 10, 12)
  const x = box.right - diameter + out * diameter / 2, y = box.top + (size - diameter) / 2
  const disc = { left: x + ((record?.left ?? x) - x) * seat, top: y + ((record?.top ?? y) - y) * seat, size: diameter + ((record ? record.right - record.left : diameter) - diameter) * seat }
  const sheet = { left: box.left * (1 - unfold), top: box.top + (band - box.top) * unfold, right: box.right + (width - box.right) * ramp(k, 3, 10), bottom: box.bottom + (height - box.bottom) * unfold }
  return { disc, sheet, thumb: .12 * size * (1 - unfold), text: k === 12 }
}
