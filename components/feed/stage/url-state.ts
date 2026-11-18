// URL <-> stage state (direction.md §7, amendment §A4). `record` and `view` are query
// parameters on `/`; `/projects/<slug>` reached by the stage's own pushState is S3 on the
// same mounted tree. A tiny external store instead of next/navigation hooks: the stage
// must not suspend, and native history calls must not re-render anything but the stage.
import { useSyncExternalStore } from 'react'

import type { FeedState } from '@/components/feed/contract'
import { PROJECTS } from '@/lib/projects/catalog'

/** `open`: the sheet is opened as the project page (S3 from the deck). */
export type StageState = FeedState & { open: boolean }
export type StateName = 'S0' | 'S1' | 'S2' | 'S3'

export const REST: StageState = { view: 'desk', record: null, open: false }

const indexOfSlug = (slug: string | null | undefined) => (slug ? PROJECTS.findIndex((project) => project.slug === slug) : -1)

/** Unknown slug -> record null (S0), per §7 "Direct loads". */
export function parseStageState(pathname: string, search: string): StageState {
  const opened = indexOfSlug(pathname.match(/^\/projects\/([^/]+)\/?$/)?.[1])
  if (opened >= 0) return { view: 'desk', record: opened, open: true }
  const params = new URLSearchParams(search)
  const index = indexOfSlug(params.get('record'))
  return { view: params.get('view') === 'crate' ? 'crate' : 'desk', record: index >= 0 ? index : null, open: false }
}

/** S0 `/`, S1 `/?view=crate[&record=]`, S2 `/?record=<slug>`, S3 `/projects/<slug>`. */
export function stageHref(state: FeedState & { open?: boolean }): string {
  if (state.open && state.record !== null) return `/projects/${PROJECTS[state.record].slug}`
  const params = new URLSearchParams()
  if (state.view === 'crate') params.set('view', 'crate')
  if (state.record !== null) params.set('record', PROJECTS[state.record].slug)
  const query = params.toString()
  return query ? `/?${query}` : '/'
}

export function stateName(state: StageState): StateName {
  if (state.open) return 'S3'
  if (state.view === 'crate') return 'S1'
  return state.record === null ? 'S0' : 'S2'
}

// -- store ---------------------------------------------------------------

const CHANGE = 'feed:urlchange'
let cachedKey: string | null = null
let cachedState: StageState = REST

function subscribe(notify: () => void): () => void {
  window.addEventListener('popstate', notify)
  window.addEventListener(CHANGE, notify)
  return () => {
    window.removeEventListener('popstate', notify)
    window.removeEventListener(CHANGE, notify)
  }
}

function snapshot(): StageState {
  const key = window.location.pathname + window.location.search
  if (key !== cachedKey) {
    cachedKey = key
    // Any other path (a route change in flight) keeps the last on-desk state in force.
    if (window.location.pathname === '/' || window.location.pathname.startsWith('/projects/')) {
      cachedState = parseStageState(window.location.pathname, window.location.search)
    }
  }
  return cachedState
}

export function useStageState(): StageState {
  return useSyncExternalStore(subscribe, snapshot, () => REST)
}

/** Native history write (§14); Next's patched pushState keeps its router in sync. */
export function navigateStage(state: FeedState & { open?: boolean }, mode: 'push' | 'replace'): void {
  const href = stageHref(state)
  if (href === window.location.pathname + window.location.search) return
  if (mode === 'push') window.history.pushState(null, '', href)
  else window.history.replaceState(null, '', href)
  window.dispatchEvent(new Event(CHANGE))
}
