// URL <-> FeedState (direction.md §7). `record` and `view` are query parameters on `/`.
// A tiny external store instead of next/navigation hooks: the stage must not suspend,
// and native history calls must not re-render anything but the stage.
import { useSyncExternalStore } from 'react'

import type { FeedState } from '@/components/feed/contract'
import { PROJECTS } from '@/lib/projects/catalog'

export const REST: FeedState = { view: 'desk', record: null }

/** Unknown slug -> record null (S0), per §7 "Direct loads". */
export function parseFeedState(search: string): FeedState {
  const params = new URLSearchParams(search)
  const slug = params.get('record')
  const index = slug ? PROJECTS.findIndex((project) => project.slug === slug) : -1
  return {
    view: params.get('view') === 'crate' ? 'crate' : 'desk',
    record: index >= 0 ? index : null,
  }
}

/** S0 `/`, S1 `/?view=crate[&record=]`, S2 `/?record=<slug>`. */
export function feedHref(state: FeedState): string {
  const params = new URLSearchParams()
  if (state.view === 'crate') params.set('view', 'crate')
  if (state.record !== null) params.set('record', PROJECTS[state.record].slug)
  const query = params.toString()
  return query ? `/?${query}` : '/'
}

export function stateName(state: FeedState): 'S0' | 'S1' | 'S2' {
  if (state.view === 'crate') return 'S1'
  return state.record === null ? 'S0' : 'S2'
}

// -- store ---------------------------------------------------------------

const CHANGE = 'feed:urlchange'
let cachedSearch: string | null = null
let cachedState: FeedState = REST

function subscribe(notify: () => void): () => void {
  window.addEventListener('popstate', notify)
  window.addEventListener(CHANGE, notify)
  return () => {
    window.removeEventListener('popstate', notify)
    window.removeEventListener(CHANGE, notify)
  }
}

function snapshot(): FeedState {
  // Off `/` (S3 opened from the deck keeps this tree mounted) the search is empty,
  // so the last on-desk state stays in force: the record keeps turning under the page.
  if (window.location.pathname !== '/') return cachedState
  const search = window.location.search
  if (search !== cachedSearch) {
    cachedSearch = search
    cachedState = parseFeedState(search)
  }
  return cachedState
}

export function useFeedState(): FeedState {
  return useSyncExternalStore(subscribe, snapshot, () => REST)
}

/** Native history write (§14); Next's patched pushState keeps its router in sync. */
export function navigateFeed(state: FeedState, mode: 'push' | 'replace'): void {
  const href = feedHref(state)
  if (href === window.location.pathname + window.location.search) return
  if (mode === 'push') window.history.pushState(null, '', href)
  else window.history.replaceState(null, '', href)
  window.dispatchEvent(new Event(CHANGE))
}
