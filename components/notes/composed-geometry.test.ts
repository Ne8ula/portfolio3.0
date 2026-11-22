import { expect, it } from 'vitest'
import { spiralBandPath } from './composed-geometry'

it('joins all eight whole-string bands into one inward spiral', () => {
  for (let band = 0; band < 7; band++) expect(spiralBandPath(band, 8).split('L').at(-1)).toBe(spiralBandPath(band + 1, 8).slice(1).split('L')[0])
  expect(spiralBandPath(0, 8).startsWith('M360.000 30.000')).toBe(true)
  expect(spiralBandPath(7, 8).endsWith('L360.000 270.000')).toBe(true)
})
