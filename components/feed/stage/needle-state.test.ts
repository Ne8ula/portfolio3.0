import { describe, expect, it } from 'vitest'
import { PROJECTS } from '@/lib/projects/catalog'
import { MAIN, needleHref, parentNeedle, readNeedle, returnLabel } from './needle-state'

describe('Needle Drop URL state', () => {
  it('round trips tea and returns to MAIN with the same front record', () => {
    const tea = readNeedle('?about=1', undefined, 3)
    expect(tea).toMatchObject({ shot: 'TEA', record: null, raised: 3 })
    expect(needleHref(tea)).toBe('/?about=1')
    expect(readNeedle(needleHref(tea).slice(1), tea)).toEqual(tea)
    expect(parentNeedle(tea)).toEqual({ ...MAIN, raised: 3 })
    expect(returnLabel(parentNeedle(tea))).toBe('BACK TO THE DESK')
    expect(readNeedle('?about=0').shot).toBe('MAIN')
    expect(readNeedle('?about=1&ask=1').shot).toBe('ASK')
  })
  it('round trips every record, band and Ask scope', () => {
    for (const [record, project] of PROJECTS.entries()) {
      expect(readNeedle(`?record=${project.slug}`).band).toBe(0)
      for (let track = 1; track <= 5; track++) {
        const state = readNeedle(`?record=${project.slug}&track=${track}`)
        expect(state.record).toBe(record)
        expect(state.shot).toBe('SLEEVE')
        expect(state.band).toBe(track - 1)
        expect(readNeedle(needleHref(state).slice(1))).toEqual(state)
        expect(parentNeedle(state).shot).toBe('CRATE')
      }
      expect(readNeedle(`?ask=1&record=${project.slug}&q=7`).question).toBe(7)
    }
  })
  it('names the same parent used by Escape, including Ask answers and its origin', () => {
    const answer = readNeedle('?ask=1&q=2')
    expect(returnLabel(parentNeedle(answer))).toBe('BACK TO THE QUESTIONS')
    const track = `/?record=${PROJECTS[0].slug}&track=3`
    expect(returnLabel(parentNeedle(readNeedle('?ask=1'), track))).toBe('BACK TO THE DECK')
    expect(needleHref(parentNeedle(readNeedle('?ask=1'), track))).toBe(track)
    expect(returnLabel(readNeedle(`?record=${PROJECTS[0].slug}`))).toBe('BACK TO THE DECK')
  })
  it('rejects untrusted slugs, tracks and history cursors', () => {
    expect(needleHref(readNeedle('?record=7'))).toBe('/?view=crate')
    for (const track of ['0', '6', '1.5', '01', 'NaN']) expect(readNeedle(`?record=${PROJECTS[0].slug}&track=${track}`).shot).toBe('SLEEVE')
    expect(readNeedle('', { raised: 100, band: -1, bar: NaN })).toEqual(MAIN)
    expect(readNeedle('?ask=1&q=7').question).toBeNull()
  })
  it('returns level by level with the selected sleeve and band', () => {
    const track = readNeedle(`?record=${PROJECTS[3].slug}&track=4`, { bar: 2 })
    const crate = parentNeedle(track), main = parentNeedle(crate)
    expect(track.band).toBe(3)
    expect(crate.band).toBe(0)
    expect(crate).toMatchObject({ shot: 'CRATE', raised: 3, record: null })
    expect(main).toMatchObject({ shot: 'MAIN', raised: 3 })
  })
})
