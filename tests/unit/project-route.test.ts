import { afterEach, describe, expect, it, vi } from 'vitest'
import { canPlayRecords, projectHref } from '@/components/notes/project-route'

afterEach(() => vi.unstubAllGlobals())
describe('project links follow the same renderer gate as the stage', () => {
  it('keeps server HTML and phones on the complete plain insert', () => {
    expect(projectHref('songofmaka')).toBe('/projects/songofmaka')
    vi.stubGlobal('window', {}); vi.stubGlobal('innerWidth', 390)
    expect(canPlayRecords()).toBe(false)
  })
  it('does not probe GL on the six-record list', () => {
    const createElement = vi.fn(() => { throw Error('GL before a click') })
    vi.stubGlobal('window', { location: { pathname: '/projects' } }); vi.stubGlobal('innerWidth', 1920)
    vi.stubGlobal('document', { createElement })
    expect(canPlayRecords()).toBe(true)
    expect(createElement).not.toHaveBeenCalled()
  })
  it('uses the sleeve with WebGL and releases the probe', () => {
    const loseContext = vi.fn()
    vi.stubGlobal('window', {}); vi.stubGlobal('innerWidth', 1920)
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ getExtension: () => ({ loseContext }) }) }) })
    expect(projectHref('songofmaka')).toBe('/?record=songofmaka')
    expect(loseContext).toHaveBeenCalledOnce()
  })
  it('keeps unavailable and throwing renderers on the plain insert', () => {
    vi.stubGlobal('window', {}); vi.stubGlobal('innerWidth', 1920)
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) })
    expect(projectHref('songofmaka')).toBe('/projects/songofmaka')
    vi.stubGlobal('document', { createElement: () => { throw Error('unavailable') } })
    expect(canPlayRecords()).toBe(false)
  })
})
