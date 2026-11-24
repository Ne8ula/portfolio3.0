// Independent rendered-text check: no glyph line may straddle either scrollport edge at rest.
exports.measure = page => page.locator('[role="tabpanel"]:visible').evaluate(panel => {
  const edge = panel.getBoundingClientRect(), walker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT);
  const cut = []; let lines = 0;
  while (walker.nextNode()) {
    const text = walker.currentNode;
    if (!text.textContent.trim() || text.parentElement.closest('svg')) continue;
    const range = document.createRange(); range.selectNodeContents(text);
    for (const r of range.getClientRects()) {
      if (!r.width || !r.height) continue;
      lines++;
      if ([edge.top, edge.bottom].some(y => r.top < y - .5 && r.bottom > y + .5)) cut.push({ text: text.textContent.trim().slice(0, 50), top: r.top, bottom: r.bottom, edge: edge.bottom });
    }
  }
  return { lines, cut, scroll: panel.scrollTop, height: edge.height };
});
