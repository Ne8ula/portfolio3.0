import { flushSync } from 'react-dom'

type Theme = 'dark' | 'light'
type ThemeHandler = (theme: Theme, commit: () => boolean) => void
const listeners = new Set<() => void>()
let handler: ThemeHandler | undefined
let pending: { theme: Theme; commit: (sync?: boolean) => boolean } | undefined

export const readTheme = (): Theme => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
export function subscribeTheme(notify: () => void) {
  listeners.add(notify)
  return () => { listeners.delete(notify) }
}

/** A scene owns the frame boundary only while it is mounted and usable. */
export function attachThemeHandler(next: ThemeHandler) {
  handler = next
  return () => {
    if (handler !== next) return
    handler = undefined
    pending?.commit(false) // React may be unmounting; there is no live canvas frame to flush.
  }
}

export function setTheme(theme: Theme) {
  if (theme === (pending?.theme ?? readTheme())) return
  const request = { theme, commit: (sync = true) => {
    if (pending !== request) return false
    pending = undefined
    if (readTheme() !== theme) {
      document.documentElement.dataset.theme = theme
      try { localStorage.setItem('nd-theme', theme) } catch { /* The choice still works without storage. */ }
      // React's selected state and imperative ink subscribers must precede the destination paint.
      const notify = () => { listeners.forEach(listener => listener()) }
      if (sync) flushSync(notify)
      else notify()
      window.dispatchEvent(new CustomEvent('needle-drop:theme', { detail: theme }))
    }
    return true
  } }
  pending = request
  if (handler) handler(theme, request.commit)
  else request.commit()
}

export function toggleTheme() {
  setTheme((pending?.theme ?? readTheme()) === 'dark' ? 'light' : 'dark')
}
