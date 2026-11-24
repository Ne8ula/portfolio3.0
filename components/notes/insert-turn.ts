import { INSERT_BANDS } from './insert-emblems'
import { NUMERALS } from './labels'
import './insert-turn.css'

export const LEAF_MS = 420
export const LEAF_STAGGER = 70

export function leafAngle(ms: number) {
  if (ms <= 60) return 4 * Math.max(0, ms) / 60
  if (ms >= 360) return 88 + 2 * Math.min(1, (ms - 360) / 60)
  const t = (ms - 60) / 300
  return 4 + 84 * (t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
}

/** Copy only the turning body; the real panel retains its focus and accessible name. */
export function snapshotBody(panel: HTMLElement) {
  const copy = panel.cloneNode(true) as HTMLElement
  copy.hidden = false
  for (const node of [copy, ...copy.querySelectorAll<HTMLElement>('[id],[role],[aria-labelledby]')]) {
    node.removeAttribute('id'); node.removeAttribute('role'); node.removeAttribute('aria-labelledby')
  }
  const sources = panel.querySelectorAll('canvas')
  copy.querySelectorAll('canvas').forEach((canvas, i) => canvas.getContext('2d')?.drawImage(sources[i], 0, 0))
  copy.dataset.scroll = String(panel.scrollTop)
  return copy
}

/** All ground and shadow changes are opaque token steps, never an overlay on lettering. */
export function turnInsertBody(host: HTMLElement, outgoing: HTMLElement, incoming: HTMLElement, from: number, to: number) {
  const backwards = to < from, count = Math.abs(to - from), layers: HTMLElement[] = [], animations: Animation[] = []
  const style = getComputedStyle(host), ground = style.getPropertyValue('--insert-sheet'), shade = style.getPropertyValue('--insert-shade')
  const toneAt = (60 + 300 * Math.sqrt(41 / 168)) / LEAF_MS
  host.classList.add('insert-turning')
  const layer = (body: HTMLElement, name: string) => {
    const wrap = document.createElement('div')
    wrap.className = name; wrap.inert = true; wrap.setAttribute('aria-hidden', 'true')
    wrap.append(body); host.append(wrap)
    body.scrollTop = Number(body.dataset.scroll || 0)
    layers.push(wrap)
    return wrap
  }
  if (backwards) layer(outgoing, 'insert-leaf-base')
  const shadow = document.createElement('i'); shadow.className = 'insert-leaf-shadow'; shadow.setAttribute('aria-hidden', 'true'); host.append(shadow)
  for (let index = count - 1; index >= 0; index--) {
    const part = backwards ? to + index : from + index
    const delay = (backwards ? count - 1 - index : index) * LEAF_STAGGER
    let body: HTMLElement
    if (index === 0) body = backwards ? snapshotBody(incoming) : outgoing
    else {
      body = document.createElement('div'); body.className = 'insert-leaf-band'
      const numeral = document.createElement('span'); numeral.className = 'notes-han'; numeral.lang = 'zh-Hans'; numeral.textContent = NUMERALS[part]
      const title = document.createElement('span'); title.textContent = INSERT_BANDS[part]
      body.append(numeral, title)
    }
    const leaf = layer(body, 'insert-leaf')
    leaf.style.zIndex = String(10 + count - index)
    const frames: Keyframe[] = []
    for (let ms = 0; ms <= LEAF_MS; ms += 10) {
      const angle = leafAngle(backwards ? LEAF_MS - ms : ms)
      // Amendment 08 fallback: perspective lifted the free edge over the fixed head.
      frames.push({ offset: ms / LEAF_MS, transform: `scaleX(${Math.cos(angle * Math.PI / 180)})` })
    }
    const animation = leaf.animate(frames, { duration: LEAF_MS, delay, fill: 'both' })
    animations.push(animation)
    animations.push(leaf.animate([
      { '--insert-sheet': ground, offset: 0 },
      { '--insert-sheet': ground, offset: toneAt },
      { '--insert-sheet': shade, offset: toneAt },
      { '--insert-sheet': shade, offset: 1 },
    ], { duration: LEAF_MS, delay, direction: backwards ? 'reverse' : 'normal', fill: 'both' }))
  }
  const shadowFrames: Keyframe[] = []
  for (let ms = 0; ms <= LEAF_MS; ms += 10) {
    const angle = leafAngle(backwards ? LEAF_MS - ms : ms) * Math.PI / 180
    shadowFrames.push({ offset: ms / LEAF_MS, left: `${Math.cos(angle) * 100}%`, width: `calc(${24 * Math.sin(angle)} * var(--c))` })
  }
  animations.push(shadow.animate(shadowFrames, { duration: LEAF_MS, fill: 'both' }))
  let ended = false
  const finish = () => {
    if (ended) return
    ended = true
    animations.forEach(animation => animation.cancel())
    layers.forEach(node => node.remove()); shadow.remove(); host.classList.remove('insert-turning')
    window.removeEventListener('keydown', finish, true); window.removeEventListener('click', finish, true)
  }
  Promise.all(animations.map(animation => animation.finished)).then(finish, () => {})
  window.addEventListener('keydown', finish, true); window.addEventListener('click', finish, true)
  return finish
}
