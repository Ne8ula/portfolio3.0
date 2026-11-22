/** Amendment 04 §1: first groove at 0.62 D, gaps from 20u, each 1.32 x the last, held at 88u. */
export function leadInRadii(diameter: number, reach: number): number[] {
  const radii: number[] = []
  for (let radius = .62 * diameter, gap = 20; radius <= reach; radius += gap, gap = Math.min(88, gap * 1.32)) radii.push(radius)
  return radii
}
