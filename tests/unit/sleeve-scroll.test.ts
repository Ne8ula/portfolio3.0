import { describe, expect, it } from 'vitest'
import { sleeveThumb } from '@/components/feed/stage/sleeve-insert'

describe('sleeve overflow thumb', () => {
  it('stays visible at rest and reaches the foot at the end', () => {
    expect(sleeveThumb(300, 900, 0)).toEqual({ height: 100, top: 0 })
    expect(sleeveThumb(300, 900, 600)).toEqual({ height: 100, top: 200 })
  })
  it('draws nothing for a fitting or hidden part', () => {
    expect(sleeveThumb(300, 300, 0)).toBeNull()
    expect(sleeveThumb(0, 900, 0)).toBeNull()
  })
})
