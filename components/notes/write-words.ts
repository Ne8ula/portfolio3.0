/** Temporary word wrappers leave the original text nodes (and React's ownership) intact. */
export function writeWords(root: HTMLElement, delay: number, duration: number) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const texts: Text[] = []
  while (walker.nextNode()) if (walker.currentNode.textContent?.trim() && !walker.currentNode.parentElement?.closest('svg,[hidden]')) texts.push(walker.currentNode as Text)
  const count = texts.reduce((n, text) => n + text.data.trim().split(/\s+/).length, 0)
  let word = 0
  const undo = texts.map(text => {
    const wrapper = document.createElement('span')
    for (const value of text.data.split(/(\s+)/)) {
      if (!value.trim()) { wrapper.append(value); continue }
      const span = document.createElement('span'); span.textContent = value; wrapper.append(span)
      span.animate([{ visibility: 'hidden' }, { visibility: 'visible' }], { duration: 1, delay: delay + duration * word++ / count, fill: 'backwards' })
    }
    text.replaceWith(wrapper)
    return () => wrapper.replaceWith(text)
  })
  return () => undo.forEach(restore => restore())
}
