import type { AnchorBox, Anchors } from '../contract'

/** Legacy scenes still get a finite reading box; new scenes own the quiet core. */
export function askTextBox(objects: Anchors['objects'], answer: boolean, width: number, height: number, barBottom: number): AnchorBox {
  const u = Math.min(height / 1080, width / 1500)
  const offset = Math.max(0, (width - 1920 * u) / 2)
  const min = objects[answer ? 'askAnswerMin' : 'askTextMin'], max = objects[answer ? 'askAnswerMax' : 'askTextMax']
  const inset = 16, ceiling = Math.max(inset, Math.min(barBottom + 16, height - 240))
  if (min && max && [min.x, min.y, max.x, max.y].every(Number.isFinite)) {
    const box = { left: Math.max(inset, min.x), top: Math.max(ceiling, min.y), right: Math.min(width - inset, max.x), bottom: Math.min(height - inset, max.y) }
    // A small projected core needs reflow, not a larger rectangle outside the light.
    if (box.right > box.left && box.bottom > box.top) return box
  }
  const left = Math.max(inset, Math.min(offset + (answer ? 300 : 348) * u, width - 256))
  const top = Math.max(ceiling, Math.min(208 * u, height - 216))
  return { left, top, right: Math.max(left + 240, Math.min(width - inset, offset + (answer ? 868 : 852) * u)), bottom: Math.max(top + 200, Math.min(height - inset, (answer ? 836 : 728) * u)) }
}
