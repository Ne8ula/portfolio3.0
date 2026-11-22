/** Amendment 04 §1: the jade rule is as long as its line's ink, seal included. CSS alone gives the
 *  line's advance width (within about 10u); this trims it to the ink once the faces are in. */
function inkSpan(line: Element, ctx: CanvasRenderingContext2D): [number, number] | null {
  let left = Infinity, right = -Infinity
  const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT)
  for (let node; (node = walker.nextNode());) {
    const text = node.textContent ?? '', parent = node.parentElement
    if (!text.trim() || !parent) continue
    const range = document.createRange(); range.selectNodeContents(node)
    // shortcut: one line only (level-1 lines are set nowrap); a wrapped line keeps the CSS width.
    if (range.getClientRects().length !== 1) return null
    const style = getComputedStyle(parent)
    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    const box = range.getBoundingClientRect(), ink = ctx.measureText(text)
    left = Math.min(left, box.left - ink.actualBoundingBoxLeft); right = Math.max(right, box.left + ink.actualBoundingBoxRight)
  }
  return right > left ? [left, right] : null
}

export function fitTitleRules(root: ParentNode): void {
  const ctx = document.createElement('canvas').getContext('2d')
  if (!ctx) return
  // Each rule with the line it underlines; the name's rule is drawn by its h1, so that one is set through variables.
  const pairs: [HTMLElement, Element | null][] = [
    ...[...root.querySelectorAll<HTMLElement>('.player-title-rule, .liner-title-block > .notes-title-rule')].map(rule => [rule, rule.previousElementSibling] as [HTMLElement, Element | null]),
    ...[...root.querySelectorAll<HTMLElement>('.notes-ask h1 > .notes-title-rule, .notes-document-frame .notes-name')].map(node => [node, node.matches('.notes-name') ? node : node.parentElement] as [HTMLElement, Element | null]),
  ]
  for (const [rule, line] of pairs) {
    const span = line?.checkVisibility() ? inkSpan(line, ctx) : null, origin = (rule === line ? rule : rule.parentElement!).getBoundingClientRect().left
    rule.style.setProperty('--rule-left', span ? `${span[0] - origin}px` : '')
    rule.style.setProperty('--rule-width', span ? `${span[1] - span[0]}px` : '')
  }
}
