// Redesign v4 round 3, Engineer C: the carriage between runs (amendment 03 item 5).
//   node docs/redesign-v4/spikes/capture-c3-carriage.cjs
// 1. A feed started while the carriage is still going home from the previous one: every
//    placement of the carriage (<html data-feed-carriage>, written by runs.ts) is logged; no
//    two consecutive placements may be further apart than a quarter of the bridge (one tick of
//    a crossing). Frames c-carriage-NN.jpg: the last tick of the first feed, the trip home when
//    the second feed starts, and its first three ticks.
// 2. The entry: `data-feed-entered` may not be set before the carriage is home.
// Appends its lines to c-log.txt.
const path = require('path');
const fs = require('fs');
const { OUT, BASE, launch, open, settle, state, shot, assertGpu } = require('./capture-c3.cjs');

const SCALE = 10;
const lines = [];
const log = (line) => { lines.push(line); console.log(line); };

// In the page, before any script: every carriage placement, feed step and the entry's end, with the page's clock.
const trace = () => {
  window.__trace = [];
  new MutationObserver((records) => {
    for (const r of records) {
      const el = r.target;
      const name = r.attributeName;
      if (name === 'data-feed-carriage') window.__trace.push({ t: Math.round(performance.now()), carriage: Number(el.getAttribute(name)), step: (document.querySelector('[data-feed-stage]') || el).dataset.feedStep ?? null });
      else if (name === 'data-feed-entered' && el.hasAttribute(name)) window.__trace.push({ t: Math.round(performance.now()), entered: true });
    }
  }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-feed-carriage', 'data-feed-entered'] });
};

async function interrupted(browser) {
  const { ctx, page } = await open(browser, 1920, 1080, { init: trace });
  await settle(page, '/');
  const s = await state(page);
  assertGpu(s);
  log(`\nCARRIAGE (amendment 03 item 5); 1920x1080; renderer: ${s.renderer}; ticks slowed x${SCALE} (${40 * SCALE} ms)`);
  await page.evaluate((k) => { window.__feedStepScale = k; window.__trace.length = 0; }, SCALE);
  const tabs = page.locator('nav[aria-label="Sheets"] a');
  // find a feed that leaves the carriage at the left end: try arrivals until one ends away from 0
  let first = null;
  for (const tab of [3, 4, 1, 5, 2, 6]) {
    await page.evaluate(() => { window.__trace.length = 0; });
    await tabs.nth(tab).click();
    await page.mouse.move(300, 1000);
    await page.waitForFunction(() => document.querySelector('[data-feed-stage]').dataset.feedStep !== undefined, null, { timeout: 15000, polling: 16 });
    await page.waitForFunction(() => document.querySelector('[data-feed-stage]').dataset.feedStep === undefined, null, { timeout: 60000, polling: 16 });
    const end = await page.evaluate(() => window.__trace.filter((e) => e.step !== null).pop());
    if (end && end.carriage > 0.5) { first = tab; break; }
    await page.waitForTimeout(40 * SCALE * 5); // home, at rest
  }
  if (first === null) { log('   no arrival left the carriage at the left end: the interrupted trip home cannot be tested'); await ctx.close(); return; }
  await shot(page, 'c-carriage-01-first-feed-over');
  // one and a half ticks into the trip home (it is at 0.75 of the bridge), start the next feed by keyboard-free tab click
  await page.waitForTimeout(40 * SCALE * 1.5);
  const second = first === 6 ? 5 : first + 1;
  await shot(page, 'c-carriage-02-going-home');
  await tabs.nth(second).click();
  await page.mouse.move(300, 1000);
  for (let k = 1; k <= 3; k++) {
    await page.waitForFunction((n) => Number(document.querySelector('[data-feed-stage]').dataset.feedStep) >= n, k, { timeout: 15000, polling: 16 });
    await page.waitForTimeout(120);
    await shot(page, `c-carriage-0${2 + k}-second-feed-tick-${k}`);
  }
  await page.waitForFunction(() => document.querySelector('[data-feed-stage]').dataset.feedStep === undefined, null, { timeout: 60000, polling: 16 });
  await page.waitForTimeout(40 * SCALE * 6);
  const t = await page.evaluate(() => window.__trace);
  let worst = 0;
  t.forEach((e, i) => { if (i) worst = Math.max(worst, Math.abs(e.carriage - t[i - 1].carriage)); });
  log(`   feed to tab ${first}, then a feed to tab ${second} started 1.5 ticks into the carriage's trip home`);
  log(`   every placement, ms:place(step of its feed, h = going home): ${t.map((e) => `${e.t - t[0].t}:${e.carriage}(${e.step ?? 'h'})`).join(' ')}`);
  log(`   largest move between two consecutive placements: ${worst.toFixed(3)} of the bridge ${worst <= 0.2501 ? '(a quarter at most: no snap)' : 'SNAP'}; last placement ${t[t.length - 1].carriage} ${t[t.length - 1].carriage === 0 ? '(parked)' : 'NOT PARKED'}`);
  await ctx.close();
}

async function entry(browser) {
  const { ctx, page } = await open(browser, 1920, 1080, { init: `(${trace.toString()})(); window.__feedStepScale = ${SCALE};` });
  await page.goto(BASE + '/', { waitUntil: 'commit', timeout: 120000 });
  await page.waitForSelector('[data-feed-entered]', { timeout: 90000 });
  await page.waitForTimeout(40 * SCALE * 6);
  const t = await page.evaluate(() => window.__trace);
  const entered = t.findIndex((e) => e.entered);
  const after = t.slice(entered + 1).filter((e) => e.carriage !== undefined);
  const before = t.slice(0, entered).filter((e) => e.carriage !== undefined);
  log(`   entry (first visit, name feed slowed x${SCALE}): placements ${before.map((e) => e.carriage).join(' ')} | ENTERED at ${t[entered].t - t[0].t} ms after the first placement | placements after it: ${after.map((e) => e.carriage).join(' ') || 'none'}`);
  log(`   the entry is marked finished ${before.length && before[before.length - 1].carriage === 0 && !after.length ? 'after the carriage is home, and the carriage does not move again' : 'BEFORE THE CARRIAGE IS HOME'}`);
  // the skip rule still completes it at once, trip home included
  const { ctx: ctx2, page: page2 } = await open(browser, 1920, 1080, { init: `(${trace.toString()})(); window.__feedStepScale = ${SCALE};` });
  await page2.goto(BASE + '/', { waitUntil: 'commit', timeout: 120000 });
  await page2.waitForSelector('[data-print="live"]', { timeout: 90000 });
  await page2.waitForTimeout(40 * SCALE * 2.5);
  const t0 = Date.now();
  await page2.keyboard.press('Shift');
  await page2.waitForSelector('[data-feed-entered]', { timeout: 5000 });
  const k = await page2.evaluate(() => window.__trace.filter((e) => e.carriage !== undefined).pop());
  log(`   entry skipped by a key two ticks into the name feed: entered ${Date.now() - t0} ms after the key (script clock); carriage at ${k ? k.carriage : 'no placement'}; h1 ${JSON.stringify((await state(page2)).h1)}`);
  await ctx2.close();
  await ctx.close();
}

(async () => {
  const browser = await launch();
  try {
    await interrupted(browser);
    await entry(browser);
    fs.appendFileSync(path.join(OUT, 'c-log.txt'), `${lines.join('\n')}\n`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(3); });
