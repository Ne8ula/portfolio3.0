type Line = { top: number; bottom: number }

/** Both edges sit in a gap between glyph rows, including mixed type sizes and columns. */
export function wholeLineWindow(lines: Line[], height: number, scroll: number, content: number) {
  const gap = (edge: number, forward = false) => {
    for (;;) {
      const cut = lines.filter(row => row.top < edge + .5 && row.bottom > edge - .5)
      if (!cut.length) return Math.max(0, edge)
      edge = forward ? Math.max(...cut.map(row => row.bottom)) + 1 : Math.min(...cut.map(row => row.top)) - 1
    }
  }
  const atEnd = content > height && scroll >= content - height - 1
  const top = scroll <= 0 ? 0 : gap(atEnd ? content - height : scroll, atEnd)
  const bottom = Math.min(content, gap(top + height))
  return { top, height: Math.max(1, Math.min(height, bottom - top)) }
}

export function sleeveThumb(height: number, content: number, scroll: number) {
  return content > height + 1 && height > 0 ? { height: height * height / content, top: scroll * height / content } : null
}

export function fitInsertCopy(panel: HTMLElement) {
  const track = panel.parentElement!
  let lines: Line[] = [], content = 0, active = true
  const snap = () => {
    const view = wholeLineWindow(lines, track.clientHeight, panel.scrollTop, content)
    panel.style.height = `${view.height}px`
    panel.scrollTop = view.top
    const mark = sleeveThumb(panel.clientHeight, panel.scrollHeight, panel.scrollTop)
    track.dataset.overflow = String(Boolean(mark))
    track.style.setProperty('--scroll-height', `${panel.clientHeight}px`)
    track.style.setProperty('--thumb-height', `${mark?.height ?? 0}px`)
    track.style.setProperty('--thumb-top', `${mark?.top ?? 0}px`)
    panel.tabIndex = mark ? 0 : -1
  }
  const fit = () => {
    const origin = panel.getBoundingClientRect().top - panel.scrollTop
    const walker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT)
    lines = []
    while (walker.nextNode()) {
      const text = walker.currentNode
      if (!text.textContent?.trim() || text.parentElement?.closest('svg')) continue
      const range = document.createRange(); range.selectNodeContents(text)
      for (const rect of range.getClientRects()) if (rect.width && rect.height) lines.push({ top: rect.top - origin, bottom: rect.bottom - origin })
    }
    content = panel.scrollHeight
    snap()
  }
  panel.scrollTop = 0
  panel.addEventListener('scroll', snap)
  fit()
  const observer = new ResizeObserver(fit); observer.observe(track)
  for (const child of panel.children) observer.observe(child)
  document.fonts.ready.then(() => { if (active) fit() })
  return () => { active = false; observer.disconnect(); panel.removeEventListener('scroll', snap) }
}
