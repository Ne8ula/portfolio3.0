// Redesign v4, stage 3, Engineer C: the vinyl road with real mouse input at 1920x1080.
//   node docs/redesign-v4/spikes/capture-c3-road.cjs
// rest -> click crate -> hover a sleeve -> click it -> OPEN THE SHEET -> BACK TO THE DESK.
// Writes c-road-NN-*.jpg in order and c-log.txt (each input, what changed, the URL after it).
const path = require('path');
const fs = require('fs');
const { OUT, launch, open, settle, state, shot, assertGpu } = require('./capture-c3.cjs');

const TARGET = 2; // catalogue index of the sleeve the road picks (03)
const lines = [];
const log = (line) => { lines.push(line); console.log(line); };

// What a visitor could see change, as one comparable record.
const visible = (s) => ({ state: s.state, h1: s.h1.join(' / '), place: s.place, back: s.back, tab: s.tab, highlighted: s.highlighted, cue: s.cue, proof: s.proof, lip: s.lip && s.lip.slice(0, 90), scrollY: s.scrollY });
function diff(a, b) {
  const out = [];
  for (const k of Object.keys(b)) if (a[k] !== b[k]) out.push(`${k}: ${JSON.stringify(a[k])} -> ${JSON.stringify(b[k])}`);
  return out.length ? out.join('; ') : 'NO DOM CHANGE';
}

(async () => {
  const browser = await launch();
  try {
    const { page } = await open(browser, 1920, 1080);
    let n = 0;
    const frame = async (label) => { const name = `c-road-${String(++n).padStart(2, '0')}-${label}`; await shot(page, name); return name; };
    let before;
    const step = async (input, act, waitMs, label) => {
      await act();
      await page.waitForTimeout(waitMs);
      const s = await state(page);
      const after = visible(s);
      const file = label ? await frame(label) : '-';
      log(`${input}\n    url after: ${s.url}\n    changed: ${diff(before, after)}\n    frame: ${file}`);
      before = after;
      return s;
    };

    await settle(page, '/');
    let s = await state(page);
    assertGpu(s);
    before = visible(s);
    log(`renderer: ${s.renderer}; scene module: ${s.scene}; viewport 1920x1080; device scale factor 1`);
    log(`rest (no input)\n    url: ${s.url}\n    state: ${JSON.stringify(before)}\n    frame: ${await frame('rest')}`);

    // 1. the crate: move onto it (hover response), then click
    const crate = s.anchors.objects.crate;
    await step(`mouse move to the crate (${crate.x.toFixed(0)}, ${crate.y.toFixed(0)})`, () => page.mouse.move(crate.x, crate.y, { steps: 8 }), 350, 'crate-hover');
    s = await step('INPUT 1: mouse click on the crate', () => page.mouse.click(crate.x, crate.y), 600, 'crate-fanned');

    // 2. a sleeve: sweep the pointer over the crate until the scene reports the target sleeve
    //    (the stage turns the scene's hover into the inverted tab); else fall back to its tab.
    const want = await page.evaluate((i) => document.querySelectorAll('nav[aria-label="Sheets"] a')[i + 1].textContent.trim(), TARGET);
    let hit = null;
    const hits = {};
    for (let dy = -150; dy <= 60 && !hit; dy += 10) {
      for (let dx = -140; dx <= 140 && !hit; dx += 10) {
        await page.mouse.move(crate.x + dx, crate.y + dy);
        await page.waitForTimeout(30);
        const now = await page.evaluate(() => { const t = document.querySelector('nav[aria-label="Sheets"] .is-highlighted'); return t && t.textContent.trim(); });
        if (now) hits[now] = (hits[now] || 0) + 1;
        // entering S1 highlights 01, so 03 can only come from the scene answering the pointer
        if (now === want) hit = { x: crate.x + dx, y: crate.y + dy };
      }
    }
    log(`sweep over the crate: sleeves the scene reported under the pointer: ${JSON.stringify(hits)}`);
    let viaScene = Boolean(hit);
    if (hit) {
      // confirm the scene is answering the pointer, not the entry default: leave and come back
      await page.mouse.move(crate.x - 400, crate.y + 300);
      await page.waitForTimeout(150);
      s = await step(`mouse move onto sleeve ${want} in the crate (${hit.x.toFixed(0)}, ${hit.y.toFixed(0)})`, () => page.mouse.move(hit.x, hit.y, { steps: 6 }), 400, 'sleeve-hover');
      viaScene = s.highlighted === want;
    }
    if (!viaScene) {
      log(`THE SCENE DID NOT REPORT A SLEEVE UNDER THE POINTER: using the tab ${want} (the DOM alternative) for hover and pick`);
      const tab = await page.locator('nav[aria-label="Sheets"] a').nth(TARGET + 1).boundingBox();
      hit = { x: tab.x + tab.width / 2, y: tab.y + tab.height / 2 };
      s = await step(`mouse move onto tab ${want}`, () => page.mouse.move(hit.x, hit.y, { steps: 6 }), 400, 'sleeve-hover');
    }

    // 3. click it: frames through the feed
    const t0 = Date.now();
    await page.mouse.click(hit.x, hit.y);
    const during = [];
    for (const at of [200, 500, 900]) {
      await page.waitForTimeout(Math.max(0, at - (Date.now() - t0)));
      const feedStep = await page.evaluate(() => document.querySelector('[data-feed-stage]').dataset.feedStep || 'none');
      const ms = Date.now() - t0;
      during.push(`${await frame(`feed-${at}ms`)} (taken ${ms} ms after the click, feed step ${feedStep})`);
    }
    await page.waitForFunction(() => !document.querySelector('[data-feed-stage]').dataset.feedStep, null, { timeout: 5000 }).catch(() => {});
    const feedMs = Date.now() - t0;
    s = await step(`INPUT 2: mouse click on ${viaScene ? 'the sleeve' : 'the tab'} ${want}`, async () => {}, 500, 'feed-end');
    log(`    feed frames: ${during.join('; ')}; the feed's step counter cleared ${feedMs} ms after the click`);
    log(`    project content on screen after input 2: h1 ${JSON.stringify(s.h1)}; lip "${s.lip}"`);

    // 4. open the sheet
    const openBox = await page.locator('[data-feed-open]').boundingBox();
    const t1 = Date.now();
    await page.mouse.click(openBox.x + openBox.width / 2, openBox.y + openBox.height / 2);
    await page.waitForTimeout(Math.max(0, 280 - (Date.now() - t1)));
    const mid = await page.evaluate(() => Math.round(scrollY));
    const midFrame = await frame('open-mid');
    s = await step('INPUT 3: mouse click on OPEN THE SHEET', async () => {}, 800, 'open-end');
    log(`    mid-scroll frame ${midFrame}: scrollY ${mid}; J - bail = ${Math.round(s.anchors.foldY - 48)} (the scroll's target)`);

    // 5. back to the desk
    const backBox = await page.locator('.bail-left > .stub').boundingBox();
    s = await step('INPUT 4 (return): mouse click on BACK TO THE DESK', () => page.mouse.click(backBox.x + backBox.width / 2, backBox.y + backBox.height / 2), 1100, 'back-end');
    log(`    E10 check: url ${s.url}, scrollY ${s.scrollY}, tab "${s.tab}", place "${s.place}", proof plate ${s.proof ? 'SHOWN' : 'absent'}, state ${s.state}`);

    fs.writeFileSync(path.join(OUT, 'c-log.txt'), lines.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(3); });
