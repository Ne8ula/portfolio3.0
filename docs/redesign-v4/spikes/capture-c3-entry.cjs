// Redesign v4, stage 3, Engineer C: the entry (c-entry-1/2/3), the lamp (c-lamp-*),
// the crate states (c-s1-*) and the secondary paths (direct loads, keys, E10 by browser back).
//   node docs/redesign-v4/spikes/capture-c3-entry.cjs [entry|lamp|crate|paths]   (default: all)
const { BASE, launch, open, settle, state, shot, assertGpu } = require('./capture-c3.cjs');

const MODE = process.argv[2] || 'all';
const on = (m) => MODE === 'all' || MODE === m;
const brief = (s) => `url ${s.url} | state ${s.state} | print ${s.print} | h1 ${JSON.stringify(s.h1)} | place "${s.place}" | back "${s.back}" | tab "${s.tab}" | hl "${s.highlighted}" | cue "${s.cue}" | proof "${s.proof}" | scrollY ${s.scrollY}`;

// In-page clock: when data-print and data-feed-entered changed, in ms since navigation start.
const stamps = () => {
  window.__stamps = {};
  new MutationObserver(() => {
    const el = document.querySelector('[data-feed-stage]');
    if (!el) return;
    const key = el.dataset.feedEntered !== undefined ? 'entered' : el.dataset.print || 'flat';
    if (!(key in window.__stamps)) window.__stamps[key] = Math.round(performance.now());
  }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-print', 'data-feed-entered'] });
};

async function entry(browser) {
  // first visit: empty sessionStorage. The page is slowed only by the network being real.
  const { ctx, page } = await open(browser, 1920, 1080, { init: stamps });
  const t0 = Date.now();
  await page.goto(BASE + '/', { waitUntil: 'commit', timeout: 120000 });
  await page.waitForSelector('[data-feed-stage]', { timeout: 60000 });
  await shot(page, 'c-entry-1');
  let s = await state(page);
  console.log(`c-entry-1 (first paint, ${Date.now() - t0} ms after navigation): ${brief(s)}`);
  console.log('   flat page usable: tabs', await page.locator('nav[aria-label="Sheets"] a').count(), '| lip', JSON.stringify(s.lip && s.lip.slice(0, 70)));
  await page.waitForSelector('[data-print="in"]', { timeout: 45000 });
  const tIn = Date.now();
  await page.waitForTimeout(750);
  await shot(page, 'c-entry-2');
  console.log(`c-entry-2 (mid print-in, 750 ms into it; print-in began ${tIn - t0} ms after navigation): --print-y ${await page.evaluate(() => document.querySelector('[data-feed-stage]').style.getPropertyValue('--print-y'))}`);
  await page.waitForSelector('[data-print="live"]', { timeout: 10000 });
  const tLive = Date.now();
  await page.waitForTimeout(280);
  await shot(page, 'c-entry-2b-name-feeding');
  await page.waitForSelector('[data-feed-entered]', { timeout: 10000 });
  const tEnd = Date.now();
  await page.waitForTimeout(350);
  await shot(page, 'c-entry-3');
  s = await state(page);
  assertGpu(s);
  console.log(`c-entry-3 (end): ${brief(s)}`);
  console.log(`   timing (script clock): print-in ${tLive - tIn} ms, name feed ${tEnd - tLive} ms, navigation to rest ${tEnd - t0} ms; renderer ${s.renderer}`);
  console.log(`   timing (page clock, ms since navigation start): ${JSON.stringify(await page.evaluate(() => window.__stamps))}`);

  // repeat visit in the same session: the 450 ms version
  await page.goto(BASE + '/', { waitUntil: 'commit' });
  await page.waitForSelector('[data-print="in"]', { timeout: 45000 });
  const r0 = Date.now();
  await page.waitForSelector('[data-feed-entered]', { timeout: 10000 });
  await page.waitForTimeout(200);
  console.log(`   repeat visit: print-in to rest ${Date.now() - r0} ms by the script clock; page clock ${JSON.stringify(await page.evaluate(() => window.__stamps))}`);
  await ctx.close();

  // E1 ready state: the parked head line and its carriage, only once script runs. The font load
  // the stage waits on is held back 1.5 s here so the frame can be taken; nothing else is changed.
  const held = await open(browser, 1920, 1080, { init: () => { const load = document.fonts.load.bind(document.fonts); document.fonts.load = (...a) => new Promise((r) => setTimeout(r, 1500)).then(() => load(...a)); } });
  await held.page.goto(BASE + '/', { waitUntil: 'commit' });
  await held.page.waitForSelector('[data-feed-js]', { timeout: 45000 });
  await held.page.waitForTimeout(600);
  await shot(held.page, 'c-entry-1b-ready');
  console.log(`c-entry-1b-ready (script running, scene still loading): data-print ${await held.page.evaluate(() => document.querySelector('[data-feed-stage]').dataset.print || null)}, head line display ${await held.page.evaluate(() => getComputedStyle(document.querySelector('[data-feed-stage] main > i')).display)}`);
  await held.ctx.close();

  // skip: any input completes it
  const second = await open(browser, 1920, 1080);
  await second.page.goto(BASE + '/', { waitUntil: 'commit' });
  await second.page.waitForSelector('[data-print="in"]', { timeout: 45000 });
  const k0 = Date.now();
  await second.page.keyboard.press('Shift');
  await second.page.waitForSelector('[data-feed-entered]', { timeout: 5000 });
  console.log(`   skip by a key press: rest ${Date.now() - k0} ms after the key`);
  await second.ctx.close();

  // reduced motion: static and live on the first rendered frame, no print-in
  const reduced = await open(browser, 1920, 1080, { reducedMotion: true });
  await reduced.page.addInitScript(() => { window.__sawIn = false; new MutationObserver(() => { const el = document.querySelector('[data-feed-stage]'); if (el && el.dataset.print === 'in') window.__sawIn = true; }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-print'] }); });
  await settle(reduced.page, '/');
  console.log(`   reduced motion: ${brief(await state(reduced.page))} | print-in seen: ${await reduced.page.evaluate(() => window.__sawIn)}`);
  await shot(reduced.page, 'c-entry-reduced-motion');
  await reduced.ctx.close();

  // no WebGL: the summary sheet
  const none = await open(browser, 1920, 1080, { init: () => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /webgl/.test(type) ? null : get.call(this, type, ...rest); }; } });
  await none.page.goto(BASE + '/', { waitUntil: 'load' });
  await none.page.waitForTimeout(1500);
  console.log(`   no WebGL: stage present ${await none.page.locator('[data-feed-stage]').count()}, place "${await none.page.locator('.place-marker').first().textContent()}", h1 ${JSON.stringify(await none.page.locator('h1').allTextContents())}`);
  await shot(none.page, 'c-entry-no-webgl');
  await none.ctx.close();

  // no JavaScript: the plain flat sheet, nothing waiting and nothing moving
  const nojs = await open(browser, 1920, 1080, { js: false });
  await nojs.page.goto(BASE + '/', { waitUntil: 'load' });
  await nojs.page.waitForTimeout(1500);
  const frameA = await nojs.page.screenshot({ type: 'png' });
  await shot(nojs.page, 'c-nojs-1920x1080');
  await nojs.page.waitForTimeout(1100);
  const frameB = await nojs.page.screenshot({ type: 'png' });
  const facts = await nojs.page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const line = q('[data-feed-stage] main > i'); // the head line: main's only direct <i>
    return {
      js: q('[data-feed-stage]').hasAttribute('data-feed-js'),
      headLine: line ? `display ${getComputedStyle(line).display}` : 'not found',
      h1: [...document.querySelectorAll('h1')].map((h) => h.textContent.trim()),
      place: q('.place-marker').textContent.trim(),
      tabs: document.querySelectorAll('nav[aria-label="Sheets"] a').length,
      lip: q('[data-feed-lip]').textContent.slice(0, 60),
      running: document.getAnimations().length,
    };
  }).catch((e) => `evaluate unavailable without script: ${e.message.slice(0, 80)}`);
  console.log(`   no JavaScript: ${JSON.stringify(facts)} | two frames 1.1 s apart ${frameA.equals(frameB) ? 'are byte-identical (nothing moves)' : 'DIFFER (something is animating)'}`);
  await nojs.ctx.close();
}

async function lamp(browser) {
  const { ctx, page } = await open(browser, 1920, 1080);
  await settle(page, '/');
  const button = page.locator('[data-feed-lamp-button]');
  const box = await button.boundingBox();
  console.log(`lamp button box ${JSON.stringify(box)}; aria-pressed ${await button.getAttribute('aria-pressed')}`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 6 });
  await page.waitForTimeout(350);
  await shot(page, 'c-lamp-hover');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(450);
  await shot(page, 'c-lamp-off');
  console.log(`after one click: aria-pressed ${await button.getAttribute('aria-pressed')}, sessionStorage feed:lamp ${await page.evaluate(() => sessionStorage.getItem('feed:lamp'))}`);
  await page.mouse.move(200, 900);
  await page.waitForTimeout(300);
  await shot(page, 'c-lamp-off-pointer-away');
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('[data-feed-entered]', { timeout: 45000 });
  console.log(`after reload: aria-pressed ${await button.getAttribute('aria-pressed')}`);
  await ctx.close();
}

async function crate(browser) {
  for (const [w, h] of [[1920, 1080], [1280, 720]]) {
    const { ctx, page } = await open(browser, w, h);
    await settle(page, '/');
    // S0: a tab hover lifts that sleeve and shows its proof plate
    const tab = await page.locator('nav[aria-label="Sheets"] a').nth(4).boundingBox();
    await page.mouse.move(tab.x + 40, tab.y + tab.height / 2, { steps: 5 });
    await page.waitForTimeout(450);
    await shot(page, `c-s0-tab-hover-${w}x${h}`);
    console.log(`S0 tab hover ${w}x${h}: ${brief(await state(page))}`);
    await page.mouse.move(300, h - 100);
    await page.goto(BASE + '/?view=crate', { waitUntil: 'load' });
    await page.waitForSelector('[data-feed-entered]', { timeout: 45000 });
    await page.waitForTimeout(700);
    await shot(page, `c-s1-${w}x${h}`);
    let s = await state(page);
    console.log(`S1 direct load ${w}x${h}: ${brief(s)}`);
    const proof = await page.locator('[data-feed-proof]').boundingBox();
    console.log(`   proof plate box ${JSON.stringify(proof)}; sheetRight ${s.anchors && s.anchors.sheetRight}`);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(400);
    s = await state(page);
    console.log(`   after two ArrowDown: ${brief(s)}`);
    const y0 = s.scrollY;
    await page.mouse.move(w / 2, h / 2);
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(400);
    s = await state(page);
    console.log(`   after one wheel step: hl "${s.highlighted}", scrollY ${y0} -> ${s.scrollY}`);
    await shot(page, `c-s1-highlight-${w}x${h}`);
    await ctx.close();
  }
}

async function paths(browser) {
  const { ctx, page } = await open(browser, 1920, 1080);
  await settle(page, '/?view=crate');
  await page.evaluate(() => { document.querySelector('[data-feed-stage]').__tag = 'stage-A'; document.querySelector('[data-feed-stage] canvas').__tag = 'canvas-A'; });
  const mounted = () => page.evaluate(() => `${(document.querySelector('[data-feed-stage]') || {}).__tag || 'REMOUNTED'}/${(document.querySelector('[data-feed-stage] canvas') || {}).__tag || 'REMOUNTED'}`);
  const act = async (label, fn, wait = 1700) => { await fn(); await page.waitForTimeout(wait); console.log(`${label}\n    ${brief(await state(page))} | mounted ${await mounted()}`); };
  await act('S1 direct load', async () => {}, 0);
  await act('key 5 in S1 (pick)', () => page.keyboard.press('5'));
  await act('Enter in S2 (open)', () => page.keyboard.press('Enter'));
  await act('click NEXT at the foot of the sheet (swap in place)', async () => { await page.locator('.project-pagination a').nth(1).scrollIntoViewIfNeeded(); await page.locator('.project-pagination a').nth(1).click(); });
  await act('click tab 02 in S3 (swap in place)', () => page.locator('nav[aria-label="Sheets"] a').nth(2).click());
  await act('browser back', () => page.goBack());
  await act('browser back', () => page.goBack());
  await act('browser back (S3 -> S2: E10)', () => page.goBack());
  await shot(page, 'c-e10-browser-back');
  await act('Escape in S2 (-> S1)', () => page.keyboard.press('Escape'));
  await act('Escape in S1 (-> S2, record loaded)', () => page.keyboard.press('Escape'));
  await act('click tab 00 DESK (-> S0, the name feeds)', () => page.locator('nav[aria-label="Sheets"] a').nth(0).click());
  await shot(page, 'c-s0-after-return');
  await act('click tab 04 (S0 -> S2)', () => page.locator('nav[aria-label="Sheets"] a').nth(4).click());
  console.log('    sessionStorage feed:last', await page.evaluate(() => sessionStorage.getItem('feed:last')));
  await act('load / in the same session (feed:last restores S2)', () => page.goto(BASE + '/', { waitUntil: 'load' }), 2500);
  await act('direct load /?record=nope (unknown slug -> S0)', () => page.goto(BASE + '/?record=nope', { waitUntil: 'load' }), 2500);
  // context lost: data-print goes, the flat sheet (the twin) returns
  await settle(page, '/?record=tencentgames');
  await page.evaluate(() => { document.querySelector('[data-feed-stage]').__tag = 'stage-B'; document.querySelector('[data-feed-stage] canvas').__tag = 'canvas-B'; });
  const flags = () => page.evaluate(() => { const el = document.querySelector('[data-feed-stage]'); return `data-print ${el.dataset.print || null} | data-feed-lost ${el.dataset.feedLost !== undefined} | same mount ${el.__tag === 'stage-B' && document.querySelector('[data-feed-stage] canvas').__tag === 'canvas-B'}`; });
  // how much of the plate the canvas has drawn: opaque pixels in the plate box, read back from the page's own canvas
  const drawn = () => page.evaluate(() => { const c = document.querySelector('[data-feed-stage] canvas'); const t = document.createElement('canvas'); t.width = 96; t.height = 54; const x = t.getContext('2d'); x.drawImage(c, 0, 0, 96, 54); const d = x.getImageData(0, 0, 96, 54).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++; return n; });
  const before = await drawn();
  await act('WEBGL_lose_context.loseContext() in S2', () => page.evaluate(() => { const c = document.querySelector('[data-feed-stage] canvas'); const gl = c.getContext('webgl2') || c.getContext('webgl'); window.__lose = gl.getExtension('WEBGL_lose_context'); window.__lose.loseContext(); }), 600);
  console.log('   ', await flags());
  await shot(page, 'c-context-lost-s2');
  await act('WEBGL_lose_context.restoreContext()', () => page.evaluate(() => window.__lose.restoreContext()), 1200);
  console.log('   ', await flags(), `| canvas cells drawn: ${before} before the loss, ${await drawn()} after the restore (of 5184)`);
  await shot(page, 'c-context-restored');
  await act('click tab 04 after the restore (the road still feeds)', () => page.locator('nav[aria-label="Sheets"] a').nth(4).click(), 2100);
  await shot(page, 'c-context-restored-next-record');
  await ctx.close();
}

(async () => {
  const browser = await launch();
  try {
    if (on('entry')) await entry(browser);
    if (on('lamp')) await lamp(browser);
    if (on('crate')) await crate(browser);
    if (on('paths')) await paths(browser);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(3); });
