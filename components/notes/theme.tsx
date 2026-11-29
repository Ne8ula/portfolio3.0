'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { LooseSide } from './player'

import { readTheme, setTheme, subscribeTheme, toggleTheme } from './theme-state'
export { setTheme, toggleTheme } from './theme-state'
export function useTheme() {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => 'dark')
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]')) return
      if (event.key.toLowerCase() === 't') { event.preventDefault(); toggleTheme() }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return theme
}
export function ThemeControl() {
  const theme = useTheme()
  return <div className="notes-theme" data-device="theme-control" data-subject="6" aria-label="Theme">
    {(['dark', 'light'] as const).map(value => <span key={value} data-theme-choice={value}><LooseSide size={64} pressing={value} caption={value === 'dark' ? 'NIGHT' : 'DAY'} current={theme === value} arm={false} onClick={() => setTheme(value)} /></span>)}
  </div>
}
