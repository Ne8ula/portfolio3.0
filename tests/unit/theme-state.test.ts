import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type * as ThemeState from '@/components/notes/theme-state'
let theme: typeof ThemeState
let dataset: { theme: string }
let storage: ReturnType<typeof vi.fn>
let events: EventTarget

beforeEach(async () => {
  vi.resetModules()
  dataset = { theme: 'dark' }
  storage = vi.fn()
  events = new EventTarget()
  vi.stubGlobal('document', { documentElement: { dataset } })
  vi.stubGlobal('localStorage', { setItem: storage })
  vi.stubGlobal('window', events)
  theme = await import('@/components/notes/theme-state')
})
afterEach(() => vi.unstubAllGlobals())

function scene() {
  const requests: { next: 'dark' | 'light'; commit: () => boolean }[] = []
  const detach = theme.attachThemeHandler((next, commit) => { requests.push({ next, commit }) })
  return { requests, detach }
}

describe('latest requested theme and the destination draw', () => {
  it('commits direct documents synchronously, then publishes the same palette once', () => {
    const seen: string[] = []
    theme.subscribeTheme(() => seen.push(`subscriber:${theme.readTheme()}`))
    events.addEventListener('needle-drop:theme', event => seen.push(`event:${(event as CustomEvent).detail}`))
    theme.setTheme('light')
    expect(dataset.theme).toBe('light')
    expect(storage).toHaveBeenCalledExactlyOnceWith('nd-theme', 'light')
    expect(seen).toEqual(['subscriber:light', 'event:light'])
  })

  it('treats an active selection as a true no-op, including subscribers and storage', () => {
    const { requests } = scene(), notify = vi.fn()
    theme.subscribeTheme(notify)
    theme.setTheme('dark')
    expect(requests).toHaveLength(0)
    expect(notify).not.toHaveBeenCalled()
    expect(storage).not.toHaveBeenCalled()
  })

  it('leaves the document unchanged until the first destination draw and ignores duplicate ready calls', () => {
    const { requests } = scene(), notify = vi.fn()
    theme.subscribeTheme(notify)
    theme.setTheme('light'); theme.setTheme('light')
    expect(requests).toHaveLength(1)
    expect(dataset.theme).toBe('dark')
    expect(storage).not.toHaveBeenCalled()
    expect(requests[0].commit()).toBe(true)
    expect(dataset.theme).toBe('light')
    expect(requests[0].commit()).toBe(false)
    expect(notify).toHaveBeenCalledTimes(1)
  })

  it('reverses to the still-visible theme instead of dropping the cancellation as a same-theme request', () => {
    const { requests } = scene(), notify = vi.fn()
    theme.subscribeTheme(notify)
    theme.setTheme('light'); theme.setTheme('dark')
    expect(requests.map(request => request.next)).toEqual(['light', 'dark'])
    expect(requests[0].commit()).toBe(false)
    expect(requests[1].commit()).toBe(true)
    expect(dataset.theme).toBe('dark')
    expect(notify).not.toHaveBeenCalled()
    expect(storage).not.toHaveBeenCalled()
  })

  it('toggles the latest target for T, center, keyboard and physical tassel input', () => {
    const { requests } = scene()
    theme.toggleTheme(); theme.toggleTheme(); theme.toggleTheme()
    expect(requests.map(request => request.next)).toEqual(['light', 'dark', 'light'])
    expect(requests[1].commit()).toBe(false)
    expect(requests[2].commit()).toBe(true)
    expect(requests[0].commit()).toBe(false)
    expect(dataset.theme).toBe('light')
  })

  it('commits the latest request directly on unmount or context loss and rejects late scene callbacks', () => {
    const { requests, detach } = scene()
    theme.setTheme('light'); theme.setTheme('dark'); theme.setTheme('light')
    detach()
    expect(dataset.theme).toBe('light')
    expect(requests.every(request => !request.commit())).toBe(true)
    theme.toggleTheme()
    expect(dataset.theme).toBe('dark')
    expect(requests).toHaveLength(3)
  })

  it('does not detach a newer scene when the previous owner cleans up', () => {
    const old = scene(), current = scene()
    old.detach()
    theme.setTheme('light')
    expect(old.requests).toHaveLength(0)
    expect(current.requests).toHaveLength(1)
    current.requests[0].commit()
    expect(dataset.theme).toBe('light')
  })

  it('supports an instant scene callback and unsubscribes without changing focus or scroll', () => {
    const focused = {}, scrollTo = vi.fn(), notify = vi.fn()
    Object.assign(document, { activeElement: focused })
    Object.assign(events, { scrollY: 320, scrollTo })
    const unsubscribe = theme.subscribeTheme(notify)
    theme.attachThemeHandler((_, commit) => { commit() })
    theme.setTheme('light')
    unsubscribe(); theme.setTheme('dark')
    expect(notify).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(focused)
    expect(window.scrollY).toBe(320)
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('honors the persisted first-paint palette and survives unavailable storage', () => {
    dataset.theme = 'light'
    storage.mockImplementation(() => { throw new Error('Storage unavailable') })
    theme.setTheme('light')
    expect(storage).not.toHaveBeenCalled()
    expect(() => theme.toggleTheme()).not.toThrow()
    expect(dataset.theme).toBe('dark')
  })
})
