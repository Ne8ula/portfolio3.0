// Redesign v4, Engineer C: the vinyl road with real mouse input at 1920x1080, then by keyboard alone.
//   node docs/redesign-v4/spikes/capture-c3-road.cjs
// rest -> click crate -> hover a sleeve -> click it -> OPEN THE SHEET -> BACK TO THE DESK.
// Writes c-road-NN-*.jpg and c-keyboard-NN-*.jpg in order, and c-log.txt (each input, what
// changed, the URL after it, and for the keyboard run where focus stands).
const path = require('path');
const fs = require('fs');
const { OUT, launch, open, settle, state, shot, assertGpu } = require('./capture-c3.cjs');

const TARGET = 2; // catalogue index of the sleeve the road picks (03)
const lines = [];
const log = (line) => { lines.push(line); console.log(line); };

// What a visitor could see change, as one comparable record.
// `h1`, `cues` and `returns` list every one in the DOM: each must hold exactly one entry (none for S0's return).
const visible = (s) => ({ state: s.state, h1: s.h1.join(' / '), h1count: s.h1.length, place: s.place, returns: s.returns.join(' / ') || null, tab: s.tab, highlighted: s.highlighted, cues: s.cues.join(' / '), proof: s.proof, lip: s.lip && s.lip.slice(0, 90), scrollY: s.scrollY });
function diff(a, b) {
  const out = [];
  for (const k of Object.keys(b)) if (a[k] !== b[k]) out.push(`${k}: ${JSON.stringify(a[k])} -> ${JSON.stringify(b[k])}`);
  return out.length ? out.join('; ') : 'NO DOM CHANGE';
}

// The same road by keyboard alone, in a fresh context: no mouse event is sent at any point.
async function keyboard(browser) {
  const { ctx, page } = await open(browser, 1920, 1080);
  let n = 0;
  await settle(page, '/');
  let before = visible(await state(page));
  log(`\nKEYBOARD ROAD (fresh context, no pointer input)\nrest\n    state: ${JSON.stringify(before)}`);
  const key = async (name, waitMs, label) => {
    await page.keyboard.press(name);
    await page.waitForTimeout(waitMs);
    const s = await state(page);
    const after = visible(s);
    const file = label ? `c-keyboard-${String(++n).padStart(2, '0')}-${label}` : '-';
    if (label) await shot(page, file);
    log(`KEY ${name}\n    url after: ${s.url}\n    changed: ${diff(before, after)}\n    focus: ${s.focus}\n    frame: ${file}`);
    before = after;
    return s;
  };
  // Tab until the crate's button has focus
  let presses = 0;
  const order = [];
  let s;
  do {
    await page.keyboard.press('Tab');
    presses++;
    s = await state(page);
    order.push(s.focus.replace(/ \(.*$/, ''));
  } while (!s.focus.startsWith('crate button') && presses < 15);
  await page.waitForTimeout(300);
  await shot(page, `c-keyboard-${String(++n).padStart(2, '0')}-crate-focus`);
  log(`KEY Tab x ${presses}\n    focus order: ${order.join(' > ')}\n    focus: ${s.focus}\n    frame: c-keyboard-01-crate-focus`);
  before = visible(s);

  await key('Enter', 700, 'crate-open');
  await key('ArrowDown', 350);
  await key('ArrowDown', 350, 'sleeve-03');
  await key('ArrowUp', 350);
  await key('ArrowDown', 350);
  s = await key('Enter', 2100, 'picked-03');
  log(`    road check after the pick: state ${s.state}, record url ${s.url}, h1 ${JSON.stringify(s.h1)}`);
  await key('Enter', 1100, 'sheet-open');
  await key('Escape', 1300, 'back-on-deck');
  await key('Escape', 700, 'back-in-crate');
  await key('5', 2100, 'digit-5');
  await key('Escape', 700);
  await key('Escape', 700);

  // from rest with nothing loaded: Escape in the crate returns home
  await page.evaluate(() => sessionStorage.removeItem('feed:last'));
  await settle(page, '/');
  before = visible(await state(page));
  log(`rest again (nothing loaded)\n    state: ${JSON.stringify(before)}`);
  for (let i = 0; i < presses; i++) await page.keyboard.press('Tab');
  await key('Enter', 700);
  await key('Escape', 700, 'home-again');
  await ctx.close();
}

// Does the scene's pick name the sleeve its hover showed? The stage plays the index in the scene's
// pick event as it is (its round-1 correction is removed). The tab highlight is sticky in S1, so
// before each approach the keyboard puts the highlight (and the slide) on a different sleeve.
// Then the pointer rests until the hovered sleeve has slid and clicks without moving.
async function picking(browser) {
  const { ctx, page } = await open(browser, 1920, 1080);
  await settle(page, '/?view=crate');
  const crate = (await state(page)).anchors.objects.crate;
  const highlighted = () => page.evaluate(() => { const t = document.querySelector('nav[aria-label="Sheets"] .is-highlighted'); return t && t.textContent.trim(); });
  const away = () => page.mouse.move(crate.x - 400, crate.y + 300);
  // sweep the fanned stair (amendment 02 §B5): at every point where the scene reports a sleeve under
  // the pointer (data-hot), the highlighted tab is that sleeve
  const points = {};
  const under = () => page.evaluate(() => { const t = document.querySelector('nav[aria-label="Sheets"] .is-highlighted'); return document.querySelector('[data-feed-stage]').dataset.hot === 'sleeve' && t ? t.textContent.trim() : null; });
  for (let dy = -300; dy <= 10; dy += 10) {
    for (let dx = -30; dx <= 300; dx += 10) {
      await page.mouse.move(crate.x + dx, crate.y + dy);
      await page.waitForTimeout(20);
      const now = await under();
      if (now) (points[now] = points[now] || []).push({ x: crate.x + dx, y: crate.y + dy });
    }
  }
  const names = Object.keys(points).sort();
  log(`\nHOVER / PICK AGREEMENT IN THE SCENE (fanned crate, mouse; the stage plays the scene's pick as it is)\n    sleeves the scene reported under the pointer in a sweep: ${names.map((k) => `${k} (${points[k].length} points)`).join(', ') || 'none'}`);
  let bad = 0;
  let tested = 0;
  for (const name of names) {
    // four points across the sleeve's region (its band and its strip)
    const list = points[name];
    let here = 0;
    for (const p of [1, 3, 5, 7].map((k) => list[Math.floor((k * list.length) / 8)])) {
      // highlight and slide another sleeve first: 01, or 02 when 01 is the one under test
      await away();
      for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowUp');
      if (name.startsWith('01')) await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(300);
      const from = await highlighted();
      await page.mouse.move(p.x, p.y, { steps: 4 });
      await page.waitForTimeout(450); // the slide has finished; the pointer has not moved since
      const hovered = await highlighted();
      if (hovered !== name) continue; // approached from here the point belongs to another sleeve
      await page.mouse.click(p.x, p.y);
      await page.waitForTimeout(1900);
      const s = await state(page);
      const ok = s.state === 'S2' && s.tab === hovered;
      if (!ok) bad++;
      here++;
      log(`    at (${p.x.toFixed(0)}, ${p.y.toFixed(0)}), arriving with "${from}" highlighted: hover showed "${hovered}", the click played "${s.state === 'S2' ? s.tab : `nothing (state ${s.state})`}" ${ok ? 'AGREE' : 'DISAGREE'}`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(600);
    }
    if (here) tested++;
    else log(`    ${name}: no point reported it again on a second approach (not tested)`);
  }
  log(`    result: ${tested} of 6 sleeves tested, ${bad ? `${bad} DISAGREEMENT(S)` : 'hover and pick agree on each'}`);
  await ctx.close();
  return { tested, bad };
}

(async () => {
  const browser = await launch();
  try {
    if (process.argv[2] === 'picking') return await picking(browser);
    if (process.argv[2] === 'keyboard') return await keyboard(browser);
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
    // the fanned stair stands above and to the right of the crate's anchor (amendment 02 §B5)
    for (let dy = -300; dy <= 10 && !hit; dy += 10) {
      for (let dx = -30; dx <= 300 && !hit; dx += 10) {
        await page.mouse.move(crate.x + dx, crate.y + dy);
        await page.waitForTimeout(30);
        // a sleeve counts only while the scene reports one under the pointer (the highlight itself is sticky)
        const now = await page.evaluate(() => { const t = document.querySelector('nav[aria-label="Sheets"] .is-highlighted'); return document.querySelector('[data-feed-stage]').dataset.hot === 'sleeve' && t ? t.textContent.trim() : null; });
        if (now) hits[now] = (hits[now] || 0) + 1;
        if (now === want) hit = { x: crate.x + dx + 10, y: crate.y + dy + 5 };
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
    log(`    ROAD CHECK: the hover showed "${want}", the click ${s.tab === want ? 'played it' : `PLAYED "${s.tab}" INSTEAD`}`);

    // 4. open the sheet
    const openBox = await page.locator('[data-feed-open]').boundingBox();
    const t1 = Date.now();
    await page.mouse.click(openBox.x + openBox.width / 2, openBox.y + openBox.height / 2);
    await page.waitForTimeout(Math.max(0, 280 - (Date.now() - t1)));
    const mid = await page.evaluate(() => Math.round(scrollY));
    const midFrame = await frame('open-mid');
    s = await step('INPUT 3: mouse click on OPEN THE SHEET', async () => {}, 800, 'open-end');
    log(`    mid-scroll frame ${midFrame}: scrollY ${mid}; J - bail - 96u = ${Math.round(s.anchors.foldY - 48 - 96)} (the scroll's target: J under the bail and the held head)`);

    // 5. back to the desk
    const backBox = await page.locator('.bail-left > .stub').boundingBox();
    s = await step('INPUT 4 (return): mouse click on BACK TO THE DESK', () => page.mouse.click(backBox.x + backBox.width / 2, backBox.y + backBox.height / 2), 1100, 'back-end');
    log(`    E10 check: url ${s.url}, scrollY ${s.scrollY}, tab "${s.tab}", place "${s.place}", proof plate ${s.proof ? 'SHOWN' : 'absent'}, state ${s.state}`);

    await keyboard(browser);
    await picking(browser);
    fs.writeFileSync(path.join(OUT, 'c-log.txt'), lines.join('\n') + '\n');
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(3); });
