// Stage input that is not a click on a DOM control: keys and the wheel (§7, amendment §A2),
// plus the small browser stores the stage reads (WebGL probe, sessionStorage).
import { useEffect } from 'react'
import type { RefObject } from 'react'

import { PROJECTS } from '@/lib/projects/catalog'

import type { StateName } from './url-state'

// -- WebGL probe (copied from components/cockpit/cockpit-entry.tsx) ----------
let webglProbe: boolean | null = null
export function probeWebGL(): boolean {
  if (webglProbe === null) {
    try {
      const canvas = document.createElement('canvas')
      webglProbe = Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
    } catch {
      webglProbe = false
    }
  }
  return webglProbe
}

/** sessionStorage that never throws (private modes, blocked storage): the page works without it. */
export const session = {
  get(key: string): string | null {
    try {
      return window.sessionStorage.getItem(key)
    } catch {
      return null
    }
  },
  set(key: string, value: string) {
    try {
      window.sessionStorage.setItem(key, value)
    } catch {}
  },
  remove(key: string) {
    try {
      window.sessionStorage.removeItem(key)
    } catch {}
  },
}

/** A lip under 200 px tall takes the compact tabs (amendment 02 §B2); the library's CSS makes them compact under 1400 px wide by itself. */
const COMPACT_TABS = '(max-height: 899px), (max-width: 1249px)'
export function subscribeCompactTabs(notify: () => void): () => void {
  const query = window.matchMedia(COMPACT_TABS)
  query.addEventListener('change', notify)
  return () => query.removeEventListener('change', notify)
}
export const compactTabs = () => window.matchMedia(COMPACT_TABS).matches

export const LAMP_EVENT = 'feed:lamp'
export function subscribeLamp(notify: () => void): () => void {
  window.addEventListener(LAMP_EVENT, notify)
  return () => window.removeEventListener(LAMP_EVENT, notify)
}

type Live = {
  name: StateName
  highlight: number | null
  pick(record: number | null): void
  openSheet(): void
  back(): void
  setHighlight(update: (current: number | null) => number): void
}

const WHEEL_STEP_MS = 120

/**
 * S1: ↑ ↓ and the wheel step the highlighted sleeve (the page does not move), Enter and the
 * digits 1–6 pick. S2: Enter opens the sheet. Escape is every non-home state's return.
 */
export function useStageKeys(live: RefObject<Live>) {
  useEffect(() => {
    const step = (by: number) => live.current.setHighlight((current) => Math.min(PROJECTS.length - 1, Math.max(0, (current ?? 0) + by)))

    const onKey = (event: KeyboardEvent) => {
      // the contact slip is modal and owns its keys
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || document.querySelector('dialog[open]')) return
      const now = live.current
      const onControl = event.target instanceof Element && event.target.closest('a, button, input, textarea, select, [contenteditable]')
      if (event.key === 'Escape') {
        if (now.name === 'S0') return
        event.preventDefault()
        now.back()
      } else if (now.name === 'S1') {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault()
          step(event.key === 'ArrowDown' ? 1 : -1)
        } else if (/^[1-9]$/.test(event.key) && Number(event.key) <= PROJECTS.length) {
          now.pick(Number(event.key) - 1)
        } else if (event.key === 'Enter' && !onControl && now.highlight !== null) {
          now.pick(now.highlight)
        }
      } else if (now.name === 'S2' && event.key === 'Enter' && !onControl) {
        now.openSheet()
      }
    }

    let lastWheel = 0
    const onWheel = (event: WheelEvent) => {
      if (live.current.name !== 'S1' || document.querySelector('dialog[open]')) return
      event.preventDefault()
      if (!event.deltaY || event.timeStamp - lastWheel < WHEEL_STEP_MS) return
      lastWheel = event.timeStamp
      step(Math.sign(event.deltaY))
    }

    window.addEventListener('keydown', onKey)
    window.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('wheel', onWheel)
    }
  }, [live])
}
