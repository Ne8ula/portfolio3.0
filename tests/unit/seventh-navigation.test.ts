import { describe, expect, it } from 'vitest'
import { dealGap, fanPlace, rowPitch } from '@/components/feed/scene/record-layout'
import { needleHref, readNeedle, recordDigit } from '@/components/feed/stage/needle-state'
import { makeCatalogue } from './fixtures/seventh-project'

describe('amendment 13 record geometry and navigation', () => {
  for (const count of [1,5,6,7,8,9,12]) {
    it('keeps the closed row and open fan within their bounds at '+count, () => {
      const pitch = rowPitch(count)
      expect(pitch*(count-1)).toBeCloseTo(Math.min(220,44*(count-1)))
      expect(pitch).toBeGreaterThan(0)
      expect(pitch).toBeLessThanOrEqual(44)
      const landing = 300 + (count-1)*dealGap(count)
      expect(landing).toBeCloseTo(Math.min(700,300+(count-1)*80))
      for (let place=0; place<count; place++) {
        const position = fanPlace(place,count)
        expect(position.packed).toBe(place>=6)
        if (place<6) {
          expect(position.lift).toBe(20+36*place)
          expect(position.x).toBe(22*place)
        } else {
          expect(position.lift).toBeCloseTo(200+(place-5)*Math.min(6,30/(count-6)))
          expect(position.x).toBeCloseTo(110+(place-5)*Math.min(4,20/(count-6)))
          expect(position.lift).toBeLessThanOrEqual(230)
        }
      }
    })
  }

  for (const count of [6,7,8,9,12]) {
    it('supports each available single-digit key and bounds the saved cursor at '+count, () => {
      const catalogue = makeCatalogue(count)
      for (let n=1;n<=9;n++) expect(recordDigit(String(n),count)).toEqual({kind:n<=count?'play':'shake',index:n-1})
      for (const key of ['0','10','12','A','ArrowDown']) expect(recordDigit(key,count)).toBeNull()
      expect(readNeedle('?view=crate',{raised:count-1},0,catalogue).raised).toBe(count-1)
      expect(readNeedle('?view=crate',{raised:count},1,catalogue).raised).toBe(1)
      for (const [index,project] of catalogue.entries()) {
        const search = '?record='+project.slug+'&track=3'
        const state = readNeedle(search,null,0,catalogue)
        expect(state).toMatchObject({shot:'SLEEVE',raised:index,record:index,band:2})
        expect(needleHref(state,catalogue)).toBe('/'+search)
      }
    })
  }
})
