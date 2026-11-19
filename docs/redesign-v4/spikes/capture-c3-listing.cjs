// Redesign v4 round 3, Engineer C: the home sheet's compact listing under the lip (amendment 03
// C2, the library's punched ticket rows) in S0 at 1920x1080 and 1280x720.
//   node docs/redesign-v4/spikes/capture-c3-listing.cjs
// Measures the `01 PROJECTS` perforation's row (L8), every row's box against the sheet's tear
// perforations, text that overflows or wraps, and whether each row's stub can be reached by the
// pointer. Writes c-s0-listing-<size>.jpg (the listing scrolled into view) and appends to c-log.txt.
const path = require('path');
const fs = require('fs');
const { OUT, launch, open, settle, state, shot, assertGpu } = require('./capture-c3.cjs');

const lines = [];
const log = (line) => { lines.push(line); console.log(line); };

const measure = () => {
  const q = (s) => document.querySelector(s);
  const sheet = q('[data-feed-sheet]').getBoundingClientRect();
  const u = sheet.width / 760;
  const perf = q('[data-feed-sheet] .form-perf');
  const rows = [...document.querySelectorAll('[data-feed-sheet] .listing-row')].map((row) => {
    row.scrollIntoView({ block: 'center' });
    const b = row.getBoundingClientRect();
    const cells = [...row.children].map((c) => { const r = c.getBoundingClientRect(); return `${((r.left - sheet.left) / u).toFixed(0)}..${((r.right - sheet.left) / u).toFixed(0)}`; });
    // any text or box that leaves its row, or is clipped inside its cell
    const out = [...row.querySelectorAll('*')].filter((el) => { const r = el.getBoundingClientRect(); return r.width && (r.right > b.right + 0.5 || r.left < b.left - 0.5 || r.bottom > b.bottom + 0.5 || el.scrollWidth > el.clientWidth + 1); }).map((el) => `${el.tagName.toLowerCase()}.${String(el.className.baseVal ?? el.className).split(' ')[0]}`);
    const h2 = row.querySelector('h2');
    const lineCount = Math.round(h2.getBoundingClientRect().height / (parseFloat(getComputedStyle(h2).fontSize) * 0.86));
    const stub = row.querySelector('.stub').getBoundingClientRect();
    const hit = document.elementFromPoint(stub.left + stub.width / 2, stub.top + stub.height / 2);
    return { title: h2.textContent, x: [(b.left - sheet.left) / u, (b.right - sheet.left) / u].map((v) => +v.toFixed(1)), h: +(b.height / u).toFixed(1), cells, out, lineCount, stub: [+(stub.width).toFixed(1), +(stub.height).toFixed(1)], reach: Boolean(hit && row.contains(hit)), href: row.getAttribute('href') };
  });
  scrollTo(0, 0);
  const p = perf.getBoundingClientRect();
  return { u, vw: innerWidth, perfLabel: perf.textContent, perfRow: (p.top - sheet.top) / u / 24, rows, overflowX: document.documentElement.scrollWidth > innerWidth, sheetScroll: q('[data-feed-sheet]').scrollWidth > q('[data-feed-sheet]').clientWidth + 1 };
};

(async () => {
  const browser = await launch();
  try {
    log('\nHOME SHEET LISTING (amendment 03 C2, item 6): S0');
    for (const [w, h] of [[1920, 1080], [1280, 720]]) {
      const { ctx, page } = await open(browser, w, h);
      await settle(page, '/');
      const s = await state(page);
      assertGpu(s);
      const m = await page.evaluate(measure);
      await page.waitForTimeout(200);
      log(`== ${w}x${h} (u ${m.u.toFixed(4)}); renderer: ${s.renderer}`);
      log(`   "${m.perfLabel}" perforation at row ${m.perfRow.toFixed(2)} under J (L8 is rows 8..9, its middle 8.50) ${Math.abs(m.perfRow - 8.5) < 0.05 ? 'ok' : 'NOT AT L8'}; page overflows sideways: ${m.overflowX}; sheet overflows sideways: ${m.sheetScroll}`);
      for (const r of m.rows) log(`   ${r.title}: row x ${r.x[0]}u..${r.x[1]}u (tear perforations 28u..732u) ${r.x[0] >= 27.5 && r.x[1] <= 732.5 ? 'ok' : 'OUTSIDE'}, ${r.h}u tall; cells ${r.cells.join(' | ')}; title lines ${r.lineCount}${r.lineCount > 1 ? ' WRAPS' : ''}; overflowing parts: ${r.out.join(', ') || 'none'}; stub ${r.stub[0]} x ${r.stub[1]} px, reachable by pointer: ${r.reach}; href ${r.href}`);
      // the listing in view, and the first row's hover state
      await page.evaluate(() => { const p = document.querySelector('[data-feed-sheet] .form-perf').getBoundingClientRect(); scrollTo(0, p.top + scrollY - 160); });
      await page.waitForTimeout(300);
      await shot(page, `c-s0-listing-${w}x${h}`);
      const row = page.locator('[data-feed-sheet] .listing-row').nth(2);
      await row.hover();
      await page.waitForTimeout(200);
      await shot(page, `c-s0-listing-hover-${w}x${h}`);
      // the row is a link out of the stage, by pointer on its stub
      await row.locator('.stub').click();
      await page.waitForURL('**/projects/**', { timeout: 20000 }).catch(() => {});
      log(`   click on row 03's stub: url ${new URL(page.url()).pathname}`);
      await ctx.close();
    }
    fs.appendFileSync(path.join(OUT, 'c-log.txt'), `${lines.join('\n')}\n`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(3); });
