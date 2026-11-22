/** One connected turn per whole contribution, from lead-in toward the label. */
export function spiralBandPath(band: number, count: number): string {
  return Array.from({ length: 97 }, (_, step) => {
    const turn = band + step / 96, angle = turn * Math.PI * 2, radius = 330 - 240 * turn / count
    return `${step ? 'L' : 'M'}${(360 + Math.sin(angle) * radius).toFixed(3)} ${(360 - Math.cos(angle) * radius).toFixed(3)}`
  }).join('')
}
