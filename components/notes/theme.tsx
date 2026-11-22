'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { ChoiceArm, LooseSide } from './player'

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
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable], [aria-modal="true"]')) return
      if (event.key.toLowerCase() === 't') { event.preventDefault(); setTheme(readTheme() === 'dark' ? 'light' : 'dark') }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return <div className="notes-theme" data-device="theme-control" data-subject="6" aria-label="Theme">
    {(['dark', 'light'] as const).map(value => <span key={value} data-theme-choice={value}><LooseSide pressing={value} word={value === 'dark' ? 'NIGHT' : 'DAY'} caption={theme === value ? 'T' : undefined} current={theme === value} arm={false} onClick={() => setTheme(value)} /></span>)}
    <ChoiceArm index={theme === 'dark' ? 0 : 1} />
  </div>
}
