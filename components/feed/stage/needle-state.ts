import { PROJECTS, type Project } from '@/lib/projects/catalog'
import type { ShotName } from '../contract'

export type NeedleState = {
  shot: ShotName; record: number | null; raised: number; band: number; bar: number; question: number | null
}
export const MAIN: NeedleState = { shot: 'MAIN', record: null, raised: 0, band: 0, bar: 0, question: null }
const index = (value: unknown, max: number, fallback = 0) => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < max ? value : fallback

export function recordDigit(key: string, count: number) {
  if (!/^[1-9]$/.test(key)) return null
  const index = Number(key) - 1
  return { kind: index < count ? 'play' as const : 'shake' as const, index }
}

/** URL owns the level; history may restore only the cursor within that level. */
export function readNeedle(search: string, saved?: Partial<NeedleState> | null, last = 0, catalogue: readonly Project[] = PROJECTS): NeedleState {
  const q = new URLSearchParams(search)
  const state = { ...MAIN, raised: index(saved?.raised, catalogue.length, index(last, catalogue.length)), band: index(saved?.band, 5), bar: index(saved?.bar, 1000) }
  const record = catalogue.findIndex(p => p.slug === q.get('record'))
  if (q.has('record') && record < 0) return { ...state, shot: 'CRATE' }
  if (record >= 0) { state.record = record; state.raised = record; state.shot = 'SLEEVE'; state.band = 0 }
  else if (q.get('view') === 'crate') state.shot = 'CRATE'
  if (record >= 0 && q.has('track') && /^[1-5]$/.test(q.get('track') ?? '')) {
    state.band = Number(q.get('track')) - 1
  }
  if (q.get('about') === '1') { state.shot = 'TEA'; state.record = null; state.band = 0 }
  if (q.has('ask')) {
    state.shot = 'ASK'
    const id = Number(q.get('q'))
    if (Number.isInteger(id) && (record >= 0 ? id >= 6 && id <= 8 : id >= 1 && id <= 5)) state.question = id
  }
  return state
}
export function needleHref(s: NeedleState, catalogue: readonly Project[] = PROJECTS): string {
  const q = new URLSearchParams()
  if (s.shot === 'TEA') return '/?about=1'
  if (s.shot === 'ASK') q.set('ask', '1')
  if (s.record !== null) q.set('record', catalogue[s.record].slug)
  if (s.shot === 'CRATE') q.set('view', 'crate')
  if (s.shot === 'SLEEVE' && s.band > 0) q.set('track', String(s.band + 1))
  if (s.shot === 'ASK' && s.question !== null) q.set('q', String(s.question))
  return q.size ? `/?${q}` : '/'
}
export function returnLabel(s: NeedleState): string {
  return s.shot === 'CRATE' ? 'BACK TO THE CRATE' : s.shot === 'SLEEVE' ? 'BACK TO THE DECK' : s.shot === 'ASK' ? 'BACK TO THE QUESTIONS' : /^T[1-5]$/.test(s.shot) ? 'BACK TO THE TRACK' : 'BACK TO THE DESK'
}
export function parentNeedle(s: NeedleState, askFrom?: string, catalogue: readonly Project[] = PROJECTS): NeedleState {
  if (s.shot === 'ASK' && s.question !== null) return { ...s, question: null, bar: 0 }
  if (s.shot === 'ASK' && askFrom) return readNeedle(askFrom.split('?')[1] ?? '', undefined, s.raised, catalogue)
  if (s.shot === 'ASK') return { ...s, shot: s.record === null ? 'MAIN' : 'SLEEVE', question: null, bar: 0 }
  if (s.shot === 'SLEEVE') return { ...s, shot: 'CRATE', raised: s.record ?? s.raised, record: null, band: 0, bar: 0 }
  return { ...MAIN, raised: s.raised }
}
