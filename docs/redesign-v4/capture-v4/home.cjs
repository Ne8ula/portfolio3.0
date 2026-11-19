// capture-v4: the home stage away from the vinyl road. E1-E2 (entry), E3 (rest), E4 (hovers),
// the lamp-off control frame for L2, and E5c by direct load at the ultrawide sizes.
const { BASE, V16, sleep, open, goto, settle, state, brief, checkGpu, shot, crop, note, miss } = require('./lib.cjs');

const tag = ([w, h]) => `${w}x${h}`;
const HOLD_MS = 3000; // how long the scene's own chunks are held back, so E1's ready state can be seen

/** E1 and E2 in one first visit: first paint with every script held, the ready state while the scene module loads, then the print-in. */
async function entry(run, browser) {
  const { ctx, page } = await open(run, browser, V16, { where: 'E1-E2 entry' });
  try {
    let release;
    const gate = new Promise((r) => (release = r));
    let released = false;
    const late = [];
    await page.route(/\.js(\?|$)/, async (route) => {
      const after = released; // asked for after the first scripts ran: a lazy chunk (the scene, three.js)
      await gate;
      if (after && route.request().url().startsWith(BASE)) { late.push(route.request().url().split('/').pop().slice(0, 60)); await sleep(HOLD_MS); }
      await route.continue().catch(() => {});
    });
    const t0 = Date.now();
    await goto(page, '/', { waitUntil: 'commit' });
    await page.waitForSelector('[data-feed-stage]', { timeout: 60000 });
    await page.waitForTimeout(600);
    let s = await state(page);
    await shot(run, page, 'E1-1-first-paint-1920x1080.jpg', 'E1',
      `First paint: the server-rendered flat page, no script has run (data-feed-ready ${s.ready}, data-print ${s.print}, scene ${s.scene}); h1 ${JSON.stringify(s.h1)}, place "${s.place}", ${await page.locator('nav[aria-label="Sheets"] a').count()} tabs`,
      `Direct load of / in a fresh context (first visit); every .js request held; frame ${Date.now() - t0} ms after navigation`, { anyStage: true });
    released = true;
    release();
    await page.waitForTimeout(1300);
    s = await state(page);
    await shot(run, page, 'E1-2-ready-1920x1080.jpg', 'E1',
      `Loading/ready state: page hydrated, scene module still loading (data-feed-ready ${s.ready}, data-print ${s.print}, scene ${s.scene}); the parked head line with its stepping carriage`,
      `Same load; scripts released, the lazily requested chunks held ${HOLD_MS} ms each; frame 1300 ms after release`, { anyStage: true });
    if (s.print || s.ready === 'true') note(run, `E1-2 was taken after the scene was already live (ready ${s.ready}, print ${s.print}): it does not show the loading state`);

    const printY = () => page.evaluate(() => document.querySelector('[data-feed-stage]').style.getPropertyValue('--print-y') || 'unset');
    const foldY = () => page.evaluate(() => getComputedStyle(document.querySelector('[data-feed-stage]')).getPropertyValue('--fold-y').trim());
    await page.waitForSelector('[data-print="in"]', { timeout: 45000 });
    const tIn = Date.now();
    const frames = [];
    for (const [at, file, what] of [[80, 'E2-1-start', 'start'], [780, 'E2-2-middle', 'middle']]) {
      await page.waitForTimeout(Math.max(0, at - (Date.now() - tIn)));
      const y = await printY();
      const ms = Date.now() - tIn;
      frames.push(await shot(run, page, `${file}-1920x1080.jpg`, 'E2', `Entry print-in, ${what}: head line (--print-y) at ${y} on its way to J at ${await foldY()}; desk printed above it, flat sheet below`, `Same load, no input; ${ms} ms after data-print="in"`, { anyStage: true }));
    }
    await page.waitForSelector('[data-print="live"]', { timeout: 15000 });
    const tLive = Date.now();
    await page.waitForTimeout(230);
    await shot(run, page, 'E2-3-name-feeding-1920x1080.jpg', 'E2', 'Entry, late: scene live (data-print="live"), the name feeding out of the bridge onto the fall', `Same load, no input; ${Date.now() - tLive} ms after data-print="live" (${Date.now() - tIn} ms after print-in began)`, { timed: true });
    await page.waitForSelector('[data-feed-entered]', { timeout: 15000 });
    const tEnd = Date.now();
    await page.waitForTimeout(400);
    s = await state(page);
    checkGpu(run, s);
    await shot(run, page, 'E2-4-end-1920x1080.jpg', 'E2', `Entry end: S0 at rest (data-feed-entered); cue "${s.cue}", place "${s.place}"`, `Same load, no input; 400 ms after data-feed-entered`);
    note(run, `Entry timing (script clock, first visit, zero inputs): print-in ${tLive - tIn} ms, name feed ${tEnd - tLive} ms; navigation to rest ${tEnd - t0} ms, of which about ${HOLD_MS + 1900} ms is this script holding requests (600 ms before E1-1, 1300 ms before E1-2, ${HOLD_MS} ms on ${late.length} lazy chunk(s): ${[...new Set(late)].join(', ') || 'none seen'})`);
    if (!late.length) note(run, 'No lazily requested chunk was seen during the entry: the scene module may now be in the first bundle, so E1-2 may not show a loading state');
  } finally {
    await ctx.close();
  }
}

/**
 * E3 on an already settled page: 10 s idle, the mouse never moved. The vinyl road starts from
 * this same frame, so L1 really runs E3 -> E5d -> E10 in one session.
 */
async function restFrame(run, page, size, { prefix = 'E3', id = 'E3', png = false, crops = false, clipFile = null } = {}) {
  await page.waitForTimeout(10000);
  const s = await state(page);
  checkGpu(run, s);
  if (s.state !== 'S0' || s.scene !== 'live') note(run, `${prefix} ${tag(size)}: expected S0 on the live scene, got state ${s.state}, scene ${s.scene}`);
  const what = `Main view at rest (${brief(s)}; lamp pressed ${s.lamp})`;
  const how = 'Direct load of / in a fresh context, entry left to finish, then 10 s idle; the mouse was never moved (no pointer in the window)';
  const file = await shot(run, page, `${prefix}-rest-${tag(size)}.jpg`, id, what, how);
  if (png) await shot(run, page, `${prefix}-rest-${tag(size)}.png`, id, `${what}. Lossless copy for L2`, `${how}; taken straight after the JPEG`);
  if (crops) {
    await crop(run, page, 'crop-E3-1.jpg', 'E3 chrome', ['nav[aria-label="Sheets"]'], 'E3 chrome: the tabs on the cut edge of the lip', 'Clip of the E3 1920x1080 page, same load, mouse never moved', 'start');
    await crop(run, page, 'crop-E3-2.jpg', 'E3 chrome', ['[data-feed-cue]'], 'E3 chrome: the cue callout and its leader', 'Clip of the E3 1920x1080 page, same load, mouse never moved');
  }
  const canvas = await page.locator('[data-feed-stage] canvas').first().boundingBox();
  const clip = plateClip(s, canvas, size);
  // the 200% crop is enlarged from this lossless clip of the desk region
  if (clipFile) await page.screenshot({ path: clipFile, type: 'png', clip, style: 'nextjs-portal{display:none!important}' });
  return { file, clip, state: s };
}

/** E3 at one size in its own fresh context. */
async function rest(run, browser, size, options) {
  const { ctx, page } = await open(run, browser, size, { where: 'E3 rest' });
  try {
    await settle(page, '/');
    return await restFrame(run, page, size, options);
  } finally {
    await ctx.close();
  }
}

/** The stage's margin callouts (cue, lamp tag) that are actually shown. */
const visibleCallouts = (page) => page.evaluate(() => [...document.querySelectorAll('[data-feed-stage] p.label')].filter((p) => p.parentElement.parentElement.tagName === 'MAIN' && getComputedStyle(p).visibility === 'visible').map((p) => p.textContent.trim()));

/** The desk region of a frame in viewport px: the stage's plate box (desk and what stands on it) plus 24 px. */
function plateClip(s, canvas, [w, h]) {
  const p = s.anchors && s.anchors.plate;
  if (!p) throw new Error('the stage reports no plate box (data-anchors.plate)');
  const x = Math.max(0, Math.floor(canvas.x + p.left - 24));
  const y = Math.max(0, Math.floor(canvas.y + p.top - 24));
  return { x, y, width: Math.min(w - x, Math.ceil(p.right - p.left + 48)), height: Math.min(h - y, Math.ceil(p.bottom - p.top + 48)) };
}

/** E4: crate, tab and lamp hovers with a real mouse; then the lamp pulled (L2's control frame). */
async function hovers(run, browser) {
  const { ctx, page } = await open(run, browser, V16, { where: 'E4 hovers' });
  try {
    await settle(page, '/');
    let s = await state(page);
    checkGpu(run, s);
    const crate = s.anchors.objects.crate;
    await page.mouse.move(crate.x, crate.y, { steps: 8 });
    await page.waitForTimeout(450);
    s = await state(page);
    await shot(run, page, 'E4-1-crate-hover-1920x1080.jpg', 'E4', `Pointer over the crate at rest (the crate's DOM target matches :hover: ${s.hover === 'crate' ? 'yes' : 'NO'}; ${brief(s)})`, `Real mouse move to the crate's projected anchor (${crate.x.toFixed(0)}, ${crate.y.toFixed(0)}) from a settled /`);
    if (s.hover !== 'crate') note(run, `E4-1: the crate's DOM target did not match :hover with the pointer on the crate anchor (hover ${s.hover}, data-hot ${s.hot})`);

    const tab = page.locator('nav[aria-label="Sheets"] a').nth(5);
    const tb = await tab.boundingBox();
    await page.mouse.move(tb.x + 40, tb.y + tb.height / 2, { steps: 6 });
    await page.waitForTimeout(500);
    s = await state(page);
    await shot(run, page, 'E4-2-tab-hover-1920x1080.jpg', 'E4', `Pointer over tab "${(await tab.textContent()).trim()}" at rest: highlighted tab "${s.highlighted}", proof plate "${s.proof}" (${brief(s)})`, 'Real mouse move from the crate onto the tab; nothing clicked');
    if (!s.proof) note(run, 'E4-2: no proof plate in the DOM while the tab is hovered');

    const button = page.locator('[data-feed-lamp-button]');
    const lb = await button.boundingBox();
    const [lx, ly] = [lb.x + lb.width / 2, lb.y + lb.height / 2];
    await page.mouse.move(lx, ly, { steps: 8 });
    await page.waitForTimeout(450);
    s = await state(page);
    await shot(run, page, 'E4-3-lamp-hover-1920x1080.jpg', 'E4', `Pointer over the lamp (the lamp button matches :hover: ${s.hover === 'lamp' ? 'yes' : 'NO'}; lamp pressed ${s.lamp}); callout text with computed visibility "visible": ${JSON.stringify(await visibleCallouts(page))}`, `Real mouse move onto the lamp's button (${lx.toFixed(0)}, ${ly.toFixed(0)}); nothing clicked`);
    if (s.hover !== 'lamp') note(run, `E4-3: the lamp button did not match :hover (hover ${s.hover}, data-hot ${s.hot})`);

    // L2 control: pull the chain, park the pointer in the bottom-left corner of the bed
    await page.mouse.click(lx, ly);
    await page.waitForTimeout(500);
    await shot(run, page, 'L2-lamp-off-pointer-on-lamp-1920x1080.jpg', 'L2 / E4', `Lamp switched off, pointer still on it (lamp pressed ${(await state(page)).lamp})`, 'Real mouse click on the lamp\'s button, 500 ms later');
    await page.mouse.move(4, 1076, { steps: 10 });
    await page.waitForTimeout(700);
    s = await state(page);
    await shot(run, page, 'L2-lamp-off-1920x1080.png', 'L2', `Control frame, lamp off (aria-pressed ${s.lamp}, sessionStorage feed:lamp ${await page.evaluate(() => sessionStorage.getItem('feed:lamp'))}), nothing hovered (hover ${s.hover}, data-hot ${s.hot}); lossless`, 'Same page: after the click the mouse was moved to (4, 1076), the bottom-left corner of the bed, and left 700 ms');
    if (s.lamp !== 'false') miss(run, 'L2 control', `the lamp button did not switch the lamp off (aria-pressed ${s.lamp})`);
  } finally {
    await ctx.close();
  }
}

/** E5c by direct load of /?record=<slug> (used at the ultrawide sizes). */
async function deckDirect(run, browser, size, slugs, prefix = 'E5c', id = 'E5c') {
  const { ctx, page } = await open(run, browser, size, { where: `${id} direct` });
  try {
    for (const slug of slugs) {
      await settle(page, `/?record=${slug}`);
      await page.waitForTimeout(1500);
      const s = await state(page);
      checkGpu(run, s);
      await shot(run, page, `${prefix}-${slug}-direct-${tag(size)}.jpg`, id, `Record on the deck, project head on the fall (${brief(s)}); lip: "${s.lip}"`, `Direct load of /?record=${slug} (short entry), settled 2.2 s; no pointer input`);
      if (s.state !== 'S2') miss(run, `${prefix} ${slug} ${tag(size)}`, `direct load ended in state ${s.state}, not S2`);
    }
  } finally {
    await ctx.close();
  }
}

/**
 * The entry once more with nothing held or delayed: a first visit, no input, timed in the page
 * (performance.now(), 0 = navigation start) by an observer installed before any page script.
 * Returns the lines for L1.
 */
async function entryUnheld(run, browser) {
  const init = () => {
    const t = (window.__entryT = {});
    const look = () => {
      const s = document.querySelector('[data-feed-stage]');
      if (!s) return;
      if (t.stage === undefined) t.stage = performance.now();
      if (s.dataset.print && t[s.dataset.print] === undefined) t[s.dataset.print] = performance.now();
      if (s.dataset.feedEntered !== undefined && t.entered === undefined) t.entered = performance.now();
    };
    new MutationObserver(look).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-print', 'data-feed-entered'] });
  };
  const { ctx, page } = await open(run, browser, V16, { init, where: 'L1 unheld entry' });
  try {
    await goto(page, '/', { waitUntil: 'commit' });
    const reached = await page.waitForSelector('[data-feed-entered]', { timeout: 45000 }).then(() => true, () => false);
    const r = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0] || {};
      const fcp = performance.getEntriesByName('first-contentful-paint')[0];
      const s = document.querySelector('[data-feed-stage]');
      return { ...window.__entryT, responseEnd: nav.responseEnd, dcl: nav.domContentLoadedEventEnd, load: nav.loadEventEnd, fcp: fcp && fcp.startTime, now: performance.now(), print: s ? s.dataset.print || 'none' : 'no stage' };
    });
    const ms = (v) => (typeof v === 'number' && v > 0 ? `${Math.round(v)} ms` : 'not reached');
    if (!reached) miss(run, 'L1 unheld entry timing', `the stage had not reached rest (data-feed-entered) ${ms(r.now)} after navigation; data-print was "${r.print}"`);
    return [
      'entry with nothing held (first visit, 1920x1080, zero inputs, no request held, delayed or routed)',
      `    navigation start to the stage in the DOM: ${ms(r.stage)}`,
      `    navigation start to data-print="in" (print-in begins): ${ms(r.in)}`,
      `    navigation start to data-print="live" (the stage reports the live print): ${ms(r.live)}`,
      `    navigation start to rest (data-feed-entered): ${ms(r.entered)}`,
      `    for scale, same load: response end ${ms(r.responseEnd)}, first contentful paint ${ms(r.fcp)}, DOMContentLoaded ${ms(r.dcl)}, load ${ms(r.load)}`,
      '    clock: performance.now() in the page (0 = navigation start), stamped by a MutationObserver on data-print and data-feed-entered installed before any page script',
      '    this is the dev server (unminified, compiled on demand, no production caching): it is not the shipped timing',
    ];
  } finally {
    await ctx.close();
  }
}

module.exports = { entry, entryUnheld, rest, restFrame, hovers, deckDirect };
