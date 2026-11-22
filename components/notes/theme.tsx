'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { RecordMark } from './record-mark'

const readTheme = () => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
const subscribe = (notify: () => void) => {
  const observer = new MutationObserver(notify)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}
export function setTheme(theme: 'dark' | 'light') {
  document.documentElement.dataset.theme = theme
  try { localStorage.setItem('nd-theme', theme) } catch { /* The choice still works without storage. */ }
  window.dispatchEvent(new CustomEvent('needle-drop:theme', { detail: theme }))
}
export function ThemeControl() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => 'dark')
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable], [aria-modal="true"]')) return
      if (event.key.toLowerCase() === 't') { event.preventDefault(); setTheme(readTheme() === 'dark' ? 'light' : 'dark') }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return <div className="notes-theme notes-mono" data-device="theme-control" aria-label="Theme">
    {(['dark', 'light'] as const).map((value, i) => <span key={value} data-device="theme-control">
      {i > 0 && <span aria-hidden="true" data-device="theme-control">·</span>}
      <button type="button" data-device="control" data-theme-choice={value} aria-pressed={theme === value} onClick={() => setTheme(value)}>
        {theme === value && <RecordMark state="present" />}
        <span data-device="theme-control">{value === 'dark' ? 'NIGHT' : 'DAY'}</span>
      </button>
    </span>)}
    <span className="notes-key" data-device="theme-control">T</span>
  </div>
}
