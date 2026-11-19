// capture-v4: the vinyl road with REAL mouse input (E3 -> E5a -> E5b -> E5c -> E5d -> E10)
// and its input log (L1). The feed runs at real speed: window.__feedStepScale is never set.
const { open, settle, state, checkGpu, boxOf, shot, crop, note, step } = require('./lib.cjs');
const { restFrame } = require('./home.cjs');

const tag = ([w, h]) => `${w}x${h}`;
const TABS = 'nav[aria-label="Sheets"] a';

// What a visitor could see change, as one comparable record.
const visible = (s) => ({ state: s.state, h1: s.h1.join(' / '), place: s.place, back: s.back, tab: s.tab, highlighted: s.highlighted, cue: s.cue, proof: s.proof, lip: s.lip && s.lip.slice(0, 90), scrollY: s.scrollY });
function diff(a, b) {
  const out = [];
  for (const k of Object.keys(b)) if (a[k] !== b[k]) out.push(`${k}: ${JSON.stringify(a[k])} -> ${JSON.stringify(b[k])}`);
  return out.length ? out.join('; ') : 'NO DOM CHANGE';
}

/** Tab labels and slugs in catalogue order, read from the page's own tabs (index 0 is the desk). */
const sheets = (page) => page.evaluate((sel) => [...document.querySelectorAll(sel)].slice(1).map((a) => ({ label: a.textContent.trim(), slug: new URL(a.href).searchParams.get('record') })), TABS);
const highlightedNow = (page) => page.evaluate((sel) => { const t = document.querySelector(`${sel}.is-highlighted`); return t && t.textContent.trim(); }, TABS);
/**
 * The sleeve the scene reports under the pointer right now. The highlight alone is not enough:
 * in the crate it stays on the last sleeve after the pointer has left it. `data-hot="sleeve"`
 * is the stage's echo of the scene's own hover report for the current pointer position.
 */
const pointedNow = (page) => page.evaluate((sel) => { const t = document.querySelector(`${sel}.is-highlighted`); return document.querySelector('[data-feed-stage]').dataset.hot === 'sleeve' && t ? t.textContent.trim() : null; }, TABS);

/**
 * Move the pointer over the fanned crate, row by row, until the scene reports the wanted
 * sleeve under it; then come to rest in the middle of the stretch of that row where it does,
 * not on its first edge pixel. The pointer is left there, on the lifted sleeve.
 */
async function findSleeve(page, anchors, want, u) {
  const o = anchors.objects;
  const [x0, x1] = o.crateMin && o.crateMax ? [o.crateMin.x - 20 * u, o.crateMax.x + 20 * u] : [o.crate.x - 160 * u, o.crate.x + 160 * u];
  const [y0, y1] = o.crateMin && o.crateMax ? [o.crateMin.y - 60 * u, o.crateMax.y] : [o.crate.y - 190 * u, o.crate.y + 80 * u];
  const hits = {};
  const pace = Math.max(6, 9 * u);
  const at = async (x, y) => {
    await page.mouse.move(x, y);
    await page.waitForTimeout(25);
    const now = await pointedNow(page);
    if (now) hits[now] = (hits[now] || 0) + 1;
    return now;
  };
  let first = null; // where the highlight first turned to the wanted sleeve: a report from the scene even if data-hot is not offered
  let last = await highlightedNow(page);
  for (let y = y0; y <= y1; y += pace) {
    for (let x = x0; x <= x1; x += pace) {
      const now = await at(x, y);
      const lit = await highlightedNow(page);
      if (!first && lit === want && last !== want) first = { x, y };
      last = lit;
      if (now !== want) continue;
      let end = x;
      while (end + pace <= x1 && (await at(end + pace, y)) === want) end += pace;
      for (const p of [{ x: (x + end) / 2, y: y + pace / 2 }, { x: (x + end) / 2, y }, { x, y }]) {
        await page.mouse.move(p.x, p.y, { steps: 3 });
        await page.waitForTimeout(350);
        if ((await pointedNow(page)) === want) return { hit: p, hits, by: 'data-hot="sleeve" with that tab highlighted' };
      }
    }
  }
  if (first) {
    await page.mouse.move(first.x - pace, first.y);
    await page.mouse.move(first.x, first.y, { steps: 2 });
    await page.waitForTimeout(350);
    if ((await highlightedNow(page)) === want) return { hit: first, hits, by: 'the highlight turning to that tab as the pointer arrived (the stage did not echo data-hot)' };
  }
  return { hit: null, hits, by: null };
}

/**
 * The road at one size. `prefix` names the files ('' for the evidence pass, 'X-' for the extra
 * pass); `only` limits which frames are written; `until: 'E5c'` stops on the deck.
 * Returns { lines, slug, inputsToInfo, inputsToSheet }.
 */
async function road(run, browser, size, wantSlug, { prefix = '', only = null, until = 'E10', restOptions = {} } = {}) {
  const lines = [];
  const log = (line) => { lines.push(line); console.log(line); };
  const pass = prefix ? `${prefix.replace(/-$/, '')} pass ` : '';
  const { ctx, page } = await open(run, browser, size, { where: `${prefix}road` });
  try {
    await settle(page, '/');
    let before;
    let inputs = 0;
    const name = (stem) => `${prefix}${stem}-${tag(size)}.jpg`;
    const frame = async (key, stem, id, what, how, options) => (only && !only.includes(key) ? '-' : shot(run, page, name(stem), prefix ? `X (${id})` : id, what, how, options));
    // a click where the pointer already rests: press and release, with no extra move
    const press = async () => { await page.mouse.down(); await page.mouse.up(); };
    const act = async (input, fn, waitMs, key, stem, id, what) => {
      await fn();
      await page.waitForTimeout(waitMs);
      const s = await state(page);
      const after = visible(s);
      const change = diff(before, after);
      const file = key ? await frame(key, stem, id, `${what} (state ${s.state}, url ${s.url}, place "${s.place}", tab "${s.tab}", highlighted "${s.highlighted}", proof "${s.proof}", cue "${s.cue}", hovered ${s.hover || s.hot}, scrollY ${s.scrollY})`, `Real mouse, ${pass}vinyl road: ${input}; frame ${waitMs} ms later`) : '-';
      log(`${input}\n    url after: ${s.url}\n    changed: ${change}\n    frame: ${file}`);
      before = after;
      return s;
    };

    // E3: the rest frame the road starts from
    const rest = await restFrame(run, page, size, { prefix: `${prefix}E3`, id: prefix ? 'X (E3)' : 'E3', ...restOptions });
    let s = rest.state;
    before = visible(s);
    log(`renderer: ${s.renderer}; scene module: ${s.scene}; viewport ${tag(size)}; device scale factor 1; feed at real speed`);
    log(`rest, 10 s idle (no input)\n    url: ${s.url}\n    state: ${JSON.stringify(before)}\n    frame: ${rest.file}`);
    const u = (await page.locator('[data-feed-sheet]').boundingBox()).width / 760;
    const all = await sheets(page);
    const target = all.find((p) => p.slug === wantSlug) || all[2];
    const want = target.label;

    // 1. the crate: hover, then click
    const crate = s.anchors.objects.crate;
    s = await act(`mouse move to the crate (${crate.x.toFixed(0)}, ${crate.y.toFixed(0)})`, () => page.mouse.move(crate.x, crate.y, { steps: 8 }), 400, 'crate-hover', 'E5a-1-crate-hover', 'E5a', 'Pointer on the crate before the click');
    inputs++;
    s = await act(`INPUT ${inputs}: mouse click on the crate`, press, 700, 'fanned', 'E5a-2-crate-fanned', 'E5a', 'Crate browsing: sleeves fanned, the entry default highlighted, its proof plate in the right field');
    step(run, `${pass}crate click -> crate browsing (S1)`, s.state === 'S1', `state ${s.state}, url ${s.url}, highlighted "${s.highlighted}", proof plate ${s.proof ? 'shown' : 'absent'}`);

    // 2. a sleeve: the scene must report it under the pointer (entering S1 highlights 01, so any other label comes from the scene)
    const found = await findSleeve(page, s.anchors, want, u);
    log(`sweep over the crate: sleeves the scene reported under the pointer: ${JSON.stringify(found.hits)}`);
    let hit = found.hit;
    let viaScene = false;
    if (hit) {
      s = await act(`mouse moved over the crate, row by row, until the scene reported sleeve ${want} under the pointer (read as ${found.by}); it rests on that sleeve at (${hit.x.toFixed(0)}, ${hit.y.toFixed(0)})`, async () => {}, 300, 'highlighted', 'E5a-3-sleeve-highlighted', 'E5a', 'Crate browsing: the sleeve under the resting pointer lifted and highlighted, its tab inverted, its proof plate shown');
      viaScene = s.highlighted === want;
    }
    step(run, `${pass}sleeve hover in the crate -> that sleeve highlighted`, viaScene, viaScene ? `highlighted "${s.highlighted}", proof "${s.proof}"` : `the scene never reported sleeve ${want} under the pointer; fell back to its tab`);
    if (!viaScene) {
      log(`THE SCENE DID NOT REPORT SLEEVE ${want} UNDER THE POINTER: using its tab (the DOM alternative) for hover and pick`);
      const tb = await boxOf(page, TABS, all.indexOf(target) + 1);
      hit = { x: tb.cx, y: tb.cy };
      s = await act(`mouse move onto tab ${want}`, () => page.mouse.move(hit.x, hit.y, { steps: 6 }), 450, 'highlighted', 'E5a-3-sleeve-highlighted', 'E5a', 'Crate browsing: the tab hovered (fallback), its sleeve highlighted and proof plate shown');
    }

    // 3. click it: frames through the feed, then the settled deck
    inputs++;
    const t0 = Date.now();
    await press();
    const during = [];
    for (const [at, stem, what] of [[110, 'E5b-1-disc-leaving', 'the disc leaves the sleeve (0-200 ms)'], [420, 'E5b-2-disc-over', 'the disc arcs over to the deck (200-500 ms)'], [800, 'E5b-3-on-platter-tape-moving', 'the disc is on the platter (from 600 ms) and the tape is still feeding (to 1200 ms)'], [1040, 'E5b-4-tape-late', 'the feed is in its last steps']]) {
      await page.waitForTimeout(Math.max(0, at - (Date.now() - t0)));
      const feedStep = await page.evaluate(() => document.querySelector('[data-feed-stage]').dataset.feedStep || 'none');
      const ms = Date.now() - t0;
      const file = await frame('feed', stem, 'E5b', `Record chosen: frame ${ms} ms after the click, tape feed step ${feedStep} (40 ms per step). By the design's timetable (amendment A3) this is where ${what}`, `Real mouse click on ${viaScene ? 'the sleeve' : 'the tab'} ${want} (press and release where the pointer rested); frame ${ms} ms after it`, { timed: true });
      during.push({ file, ms, feedStep, stem });
    }
    await page.waitForFunction(() => !document.querySelector('[data-feed-stage]').dataset.feedStep, null, { timeout: 8000 }).catch(() => {});
    const feedMs = Date.now() - t0;
    s = await act(`INPUT ${inputs}: mouse click on ${viaScene ? 'the sleeve' : 'the tab'} ${want}`, async () => {}, 500, 'feed', 'E5b-5-feed-end', 'E5b', 'Record chosen, end of the feed');
    log(`    feed frames: ${during.map((d) => `${d.file} (taken ${d.ms} ms after the click, feed step ${d.feedStep})`).join('; ')}; the feed's step counter cleared ${feedMs} ms after the click`);
    log(`    project content on screen after input ${inputs}: h1 ${JSON.stringify(s.h1)}; lip "${s.lip}"`);
    const inputsToInfo = inputs;
    const slug = new URLSearchParams(s.url.split('?')[1] || '').get('record');
    const onDeck = s.state === 'S2' && slug === target.slug && s.tab === want && (s.place || '').toUpperCase().includes(want.replace(/^\d+\s*/, '').toUpperCase());
    step(run, `${pass}sleeve click -> record on the deck (S2) for that record`, onDeck, `state ${s.state}, url ${s.url}, tab "${s.tab}", place "${s.place}", h1 ${JSON.stringify(s.h1)}`);
    if (!onDeck) throw new Error(`the sleeve click did not put ${want} on the deck (state ${s.state}, url ${s.url}); the E5b frames of this attempt show whatever the page did instead`);
    if (during.every((d) => d.feedStep === 'none')) note(run, `${pass || 'evidence pass '}vinyl road at ${tag(size)}: no tape feed step was read in the ${during.length} samples after the sleeve click (the record still ended on the deck); the feed may not have run`);
    const moving = during.find((d) => d.stem.includes('on-platter'));
    if (!prefix && (moving.feedStep === 'none' || moving.ms < 640)) note(run, `E5b-3 was taken ${moving.ms} ms after the click with feed step ${moving.feedStep}: it may not show the disc on the platter with the tape moving`);
    await page.mouse.move(4, size[1] - 4, { steps: 10 });
    await page.waitForTimeout(1300);
    s = await state(page);
    const deckFile = await frame('E5c', `E5c-${target.slug}`, 'E5c', `Record on the deck, settled: project head printed on the fall, lip rows "${s.lip}" (state ${s.state}, url ${s.url}, place "${s.place}", tab "${s.tab}", return "${s.back}")`, `Real mouse, ${pass}vinyl road: after the feed ended the pointer was moved off the crate to the bottom-left corner (no click); frame 1.8 s after the feed ended`);
    log(`settled on the deck (pointer moved to the bottom-left corner, no click)\n    url: ${s.url}\n    frame: ${deckFile}`);
    if (!prefix) {
      await crop(run, page, 'crop-E5c-1.jpg', 'E5c chrome', ['.bail-left'], 'E5c chrome: the bail with the place marker and the return stub', 'Clip of the E5c 1920x1080 page, same moment of the road', 'start');
      await crop(run, page, 'crop-E5c-2.jpg', 'E5c chrome', ['[data-feed-open]'], 'E5c chrome: the lip stubs (OPEN THE SHEET and the link stub) on the lip rows', 'Clip of the E5c 1920x1080 page, same moment of the road');
    }
    if (until === 'E5c') return { lines, slug: target.slug, inputsToInfo, inputsToSheet: null, clip: rest.clip, restFile: rest.file };

    // 4. open the sheet
    inputs++;
    const ob = await boxOf(page, '[data-feed-open]');
    const t1 = Date.now();
    await page.mouse.click(ob.cx, ob.cy);
    await page.waitForTimeout(Math.max(0, 280 - (Date.now() - t1)));
    const mid = await page.evaluate(() => Math.round(scrollY));
    const midFile = await frame('E5d', 'E5d-1-open-mid', 'E5d', `Project opening from the deck, mid-scroll: scrollY ${mid}, ${Date.now() - t1} ms after the click`, 'Real mouse click on the OPEN THE SHEET stub', { timed: true });
    s = await act(`INPUT ${inputs}: mouse click on OPEN THE SHEET`, async () => {}, 900, 'E5d', 'E5d-2-open-end', 'E5d', 'Project opened from the deck, scroll ended');
    log(`    mid-scroll frame ${midFile}: scrollY ${mid}; end scrollY ${s.scrollY}`);
    step(run, `${pass}OPEN THE SHEET -> that record's project page (S3)`, s.state === 'S3' && s.url === `/projects/${target.slug}` && s.scrollY > 0, `state ${s.state}, url ${s.url}, scrollY ${s.scrollY}, place "${s.place}", return "${s.back}"`);
    const inputsToSheet = inputs;

    // 5. back to the desk: E10
    inputs++;
    const bb = await boxOf(page, '.bail-left > .stub');
    s = await act(`INPUT ${inputs} (return): mouse click on ${(s.back || 'the return stub').toUpperCase()}`, () => page.mouse.click(bb.cx, bb.cy), 1300, 'E10', 'E10-back-to-deck', 'E10', 'Back from the opened project to the main view; the pointer is still on the return stub');
    const e10 = `url ${s.url}, scrollY ${s.scrollY}, current tab "${s.tab}", place marker "${s.place}", state ${s.state}, h1 ${JSON.stringify(s.h1)}, proof plate ${s.proof ? 'SHOWN' : 'absent'}`;
    log(`    E10 state read from the DOM: ${e10}`);
    step(run, `${pass}return stub -> back on the deck with the same record (E10)`, s.state === 'S2' && s.url === `/?record=${target.slug}` && s.scrollY === 0 && s.tab === want, e10);
    return { lines, slug: target.slug, inputsToInfo, inputsToSheet, e10, clip: rest.clip, restFile: rest.file };
  } finally {
    await ctx.close();
  }
}

/** A second project's E5c, reached from rest by one real click on its tab (the two-input road). */
async function viaTab(run, browser, size, slug) {
  const lines = [];
  const log = (line) => { lines.push(line); console.log(line); };
  const { ctx, page } = await open(run, browser, size, { where: 'E5c second project' });
  try {
    await settle(page, '/');
    let s = await state(page);
    checkGpu(run, s);
    const before = visible(s);
    const all = await sheets(page);
    const index = Math.max(0, all.findIndex((p) => p.slug === slug));
    const tb = await boxOf(page, TABS, index + 1);
    await page.mouse.move(tb.cx, tb.cy, { steps: 6 });
    await page.waitForTimeout(300);
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForTimeout(300);
    await page.waitForFunction(() => !document.querySelector('[data-feed-stage]').dataset.feedStep, null, { timeout: 8000 }).catch(() => {});
    await page.mouse.move(4, size[1] - 4, { steps: 8 });
    await page.waitForTimeout(1800);
    s = await state(page);
    const file = await shot(run, page, `E5c-${all[index].slug}-${tag(size)}.jpg`, 'E5c', `Second project on the deck, settled: head on the fall, lip rows "${s.lip}" (state ${s.state}, url ${s.url}, place "${s.place}", tab "${s.tab}")`, `Real mouse: from a settled / one click on tab ${all[index].label}; feed left to finish, pointer then parked at the bottom-left corner, 1.8 s`);
    log(`second project, from rest by its tab\nINPUT 1: mouse click on tab ${all[index].label}\n    url after: ${s.url}\n    changed: ${diff(before, visible(s))}\n    frame: ${file}`);
    step(run, 'tab click from rest -> second record on the deck (S2)', s.state === 'S2' && s.url === `/?record=${all[index].slug}`, `state ${s.state}, url ${s.url}, tab "${s.tab}", place "${s.place}"`);
    return { lines, slug: all[index].slug };
  } finally {
    await ctx.close();
  }
}

module.exports = { road, viaTab };
