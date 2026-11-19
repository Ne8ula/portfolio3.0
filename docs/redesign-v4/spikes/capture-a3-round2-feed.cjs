// Redesign v4 round 2 — Engineer A: a feed on the real page `/`, frame by frame (defect 7), and the
// odds and ends that must keep working (context restore, reduced motion, carriage parking).
// Run through capture-a3-round2.cjs (`feed`, `misc`).
const { call, open, harness, jpg, OUT, SOFTWARE, sharp, path, crop200, pixels, PALETTE } = require('./capture-a3-round2.cjs');

const TABS = 'nav[aria-label="Sheets"] a';
const STEPS = [18, 20, 22, 24, 26, 28];
const NAMED = [18, 22, 26];

// The feed is slowed with the stage's own capture knob (window.__feedStepScale; the product never sets it), so
// each step is a still. The carriage and the tape are placed per step, not per ms, so the frames are the real ones.
async function feed(browser) {
  const { ctx, page } = await open(browser, 1920, 1080, '', '/');
  await page.waitForSelector('[data-feed-ready="true"]', { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(6000); // the entry print-in
  const m = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const stage = document.querySelector('[data-feed-stage]');
    return { renderer: gl && dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'no webgl', scene: stage.dataset.scene, anchors: JSON.parse(stage.dataset.anchors) };
  });
  if (SOFTWARE.test(m.renderer)) { console.error('Software/absent WebGL renderer:', m.renderer); process.exit(2); }
  console.log(`== feed on / at 1920x1080: scene=${m.scene}, renderer: ${m.renderer}`);
  await page.evaluate(() => { window.__feedStepScale = 30; }); // 1.2 s per step
  const tab = page.locator(TABS).nth(3); // 03 TENCENT GAMES: the darkest cover, the worst case under the bridge
  const box = await tab.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.up();
  const step = () => page.evaluate(() => Number(document.querySelector('[data-feed-stage]').dataset.feedStep || -1));
  const a = m.anchors;
  // the paper just under the bridge: sheet columns from the lip down 120 px, read off the frame
  const lip = { left: Math.round(a.sheetLeft) - 60, top: Math.round(a.foldY) - 560, width: 760, height: 300 };
  for (const want of STEPS) {
    await page.waitForFunction((n) => Number(document.querySelector('[data-feed-stage]').dataset.feedStep || -1) >= n, want, { timeout: 60000, polling: 50 });
    await page.waitForTimeout(150); // the frame of that step is printed on the next animation frame
    const got = await step();
    const png = await page.screenshot({ type: 'png' });
    const stem = `a-feed-step-${String(want).padStart(2, '0')}`;
    if (NAMED.includes(want)) await sharp(png).jpeg({ quality: 80 }).toFile(path.join(OUT, `${stem}-1920x1080.jpg`));
    await crop200(png, lip, `${stem}-crop200`);
    // the carriage's box on screen: the ink run on the bridge's top, by its sheet stripe's row. Reported, not asserted.
    const { hex } = await pixels(png);
    let inkOnPaper = 0;
    for (let y = lip.top; y < lip.top + lip.height; y++) for (let x = lip.left; x < lip.left + lip.width; x += 4) if (PALETTE[hex(x, y)] === 'ink') inkOnPaper++;
    console.log(`   ${stem}: page reports feed step ${got}; ink samples in the lip crop ${inkOnPaper}`);
  }
  await page.waitForFunction(() => !document.querySelector('[data-feed-stage]').dataset.feedStep, null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  const png = await page.screenshot({ type: 'png' });
  await sharp(png).jpeg({ quality: 80 }).toFile(path.join(OUT, 'a-feed-end-1920x1080.jpg'));
  await crop200(png, lip, 'a-feed-end-crop200');
  console.log('   a-feed-end-1920x1080.jpg: the feed has ended, carriage parked');
  await ctx.close();
}

async function misc(browser) {
  // 1. context loss and restore, in the harness: the scene alone must print a whole frame again
  {
    const { ctx, page, info } = await harness(browser, 1920, 1080, 'lip=1&record=2');
    const before = await page.screenshot({ type: 'png' });
    await page.evaluate(() => {
      const gl = window.__feedScene.scene && document.querySelector('canvas').getContext('webgl2');
      window.__lose = gl.getExtension('WEBGL_lose_context');
      window.__lose.loseContext();
    });
    await page.waitForTimeout(400);
    await page.evaluate(() => window.__lose.restoreContext());
    await page.waitForTimeout(1200);
    const after = await page.screenshot({ type: 'png' });
    const [p, q] = [await pixels(before), await pixels(after)];
    let differ = 0;
    for (let y = 0; y < p.height; y += 2) for (let x = 0; x < p.width; x += 2) if (p.hex(x, y) !== q.hex(x, y)) differ++;
    await sharp(after).jpeg({ quality: 80 }).toFile(path.join(OUT, 'a-context-restored-1920x1080.jpg'));
    console.log(`== context restore (harness, record 03 playing; renderer ${info.renderer}): ${differ} of ${(p.width * p.height) / 4} sampled pixels differ from the frame before the loss (the platter turns: its box may differ)`);
    await ctx.close();
  }
  // 2. carriage parking: the last step of either run is the park
  {
    const { ctx, page, info } = await harness(browser, 1920, 1080);
    const { H, F } = info.rows;
    const x = async (s) => { await call(page, 'carriage', s); return Math.round(await page.evaluate(() => window.__feedScene.info().state.carriageX)); };
    const park = await x(0);
    for (const [name, n] of [['feed', H + F + 11], ['entry', H]]) {
      const xs = [];
      for (let s = 1; s <= n; s++) xs.push(await x(s));
      console.log(`== carriage, ${name} (${n} steps), park at ${park}: ${xs.join(' ')}; last step ${xs[n - 1] === park ? 'is the park' : 'IS NOT the park'}`);
    }
    await ctx.close();
  }
  // 3. reduced motion: fan and highlight are instant swaps
  {
    const { ctx, page } = await harness(browser, 1920, 1080, 'lip=1&rm=1');
    await call(page, 'setFan', true);
    await call(page, 'setHighlight', 3);
    await page.waitForTimeout(120);
    const s = await page.evaluate(() => window.__feedScene.info().state);
    await page.screenshot(jpg('a-fan-reduced-motion-1920x1080'));
    console.log(`== reduced motion: 120 ms after setFan(true) + setHighlight(3): ${JSON.stringify(s)}`);
    await ctx.close();
  }
}

// The carriage at both ends of the bridge and half way, over a printed head (amendment 02 §B9): at the ends it
// stands outside the sheet's width; nowhere does it change a pixel of the fall.
async function carriage(browser) {
  const { ctx, page, info } = await harness(browser, 1920, 1080, 'lip=1&record=2');
  const a = info.anchors;
  const u = info.canvas.u;
  const c = (p) => ({ x: p.x * u + 960, y: p.y * u });
  // the fall on screen: bridge lip to landing perforation, between the cut edges
  const quad = [c(info.sheetU.lip[0]), c(info.sheetU.lip[1]), c(info.sheetU.perforation[1]), c(info.sheetU.perforation[0])];
  const inside = (x, y) => quad.every((p, i) => { const q = quad[(i + 1) % 4]; return (q.x - p.x) * (y - p.y) - (q.y - p.y) * (x - p.x) >= 0; });
  const shots = [];
  for (const t of [0, 0.5, 1]) {
    await page.evaluate((v) => window.__feedScene.scene.carriageAt(v), t);
    await page.waitForTimeout(250);
    shots.push({ t, png: await page.screenshot({ type: 'png' }), x: await page.evaluate(() => window.__feedScene.info().state.carriageX) });
  }
  const px = await Promise.all(shots.map((s) => pixels(s.png)));
  for (const [i, s] of shots.entries()) {
    if (!i) continue;
    // against the parked frame: what changed, and how much of it lies on the fall (2 px inside its outline)
    const box = { left: Infinity, top: Infinity, right: -1, bottom: -1 };
    let onFall = 0, changed = 0;
    for (let y = 0; y < px[0].height; y++) for (let x = 0; x < px[0].width; x++) {
      if (px[0].hex(x, y) === px[i].hex(x, y)) continue;
      changed++;
      box.left = Math.min(box.left, x); box.right = Math.max(box.right, x); box.top = Math.min(box.top, y); box.bottom = Math.max(box.bottom, y);
      if ([[2, 2], [-2, 2], [2, -2], [-2, -2]].every(([dx, dy]) => inside(x + dx, y + dy))) onFall++;
    }
    console.log(`   carriageAt(${s.t}): carriage at x ${s.x} mm; ${changed} px differ from the parked frame, box x ${box.left}..${box.right}, y ${box.top}..${box.bottom}; of them on the fall: ${onFall}`);
  }
  console.log(`== carriage ends (1920x1080, record 03's head printed; renderer ${info.renderer}): t 0 at x ${shots[0].x} mm, t 1 at x ${shots[2].x} mm; the sheet is x -650..650 mm, the 100 mm carriage +-50 about its centre`);
  // one picture: the bridge at t = 0, 0.5 and 1, stacked
  const crop = { left: Math.max(0, Math.round(a.plate.left) - 10), top: Math.round(quad[1].y) - 150, width: 1040, height: 420 };
  const rows = await Promise.all(shots.map((s) => sharp(s.png).extract(crop).toBuffer()));
  await sharp({ create: { width: crop.width, height: crop.height * 3, channels: 3, background: '#E9E5D6' } })
    .composite(rows.map((input, i) => ({ input, left: 0, top: i * crop.height })))
    .jpeg({ quality: 80 }).toFile(path.join(OUT, 'a-carriage-ends.jpg'));
  console.log('   a-carriage-ends.jpg: rows t = 0, 0.5, 1');
  // the stage's old call still works, and ends parked
  const xs = [];
  for (const s of [1, 4, 7, 14, 0]) { await call(page, 'carriage', s); xs.push(await page.evaluate(() => window.__feedScene.info().state.carriageX)); }
  console.log(`   carriage(step) for steps 1, 4, 7, 14, 0: x ${xs.map((x) => Math.round(x)).join(' ')} mm`);
  await ctx.close();
}

// The lamp plate and reprint() still answer (harness), and the fanned crate on the real page `/?view=crate`
// under the real bail: where the back sleeve's corners stand, and a pointer on a band reaching the stage.
async function live(browser) {
  {
    const { ctx, page, info } = await harness(browser, 1920, 1080);
    const hexAt = async (p) => (await pixels(await page.screenshot({ type: 'png' }))).hex(Math.round(p.x), Math.round(p.y));
    const on = await hexAt(info.probes.light);
    await call(page, 'setLamp', false);
    await page.waitForTimeout(400);
    const off = await hexAt(info.probes.light);
    await call(page, 'setLamp', true);
    await page.waitForTimeout(400);
    console.log(`== lamp (harness): the light patch prints #${on} lit, #${off} with the chain pulled, #${await hexAt(info.probes.light)} lit again`);
    const before = await page.screenshot({ type: 'png' });
    await page.evaluate(() => window.__feedScene.panel(2));
    await page.waitForTimeout(300);
    const [p, q] = [await pixels(before), await pixels(await page.screenshot({ type: 'png' }))];
    let differ = 0;
    for (let y = 0; y < p.height; y += 2) for (let x = 0; x < p.width; x += 2) if (p.hex(x, y) !== q.hex(x, y)) differ++;
    console.log(`== reprint (harness): after the tape is repainted with record 03's head, ${differ} sampled pixels of the frame changed`);
    await ctx.close();
  }
  for (const [w, h] of [[1920, 1080], [1280, 720]]) {
    // where sleeve 05's label row is with the fan up: from the harness (the stage's own anchors are read when it
    // lays out, before the fan; the plate is the same size and place on both pages)
    const probe = await harness(browser, w, h);
    await call(probe.page, 'setFan', true);
    await probe.page.waitForTimeout(600);
    const fanned = (await probe.page.evaluate(() => window.__feedScene.scene.anchors())).objects;
    await probe.ctx.close();
    const { ctx, page } = await open(browser, w, h, 'view=crate', '/');
    await page.waitForSelector('[data-feed-ready="true"]', { timeout: 30000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(3000);
    const read = () => page.evaluate(() => {
      const stage = document.querySelector('[data-feed-stage]');
      const canvas = stage.querySelector('canvas').getBoundingClientRect();
      const bail = document.querySelector('header');
      return { state: stage.dataset.feedState, canvasTop: canvas.top, bail: bail ? bail.getBoundingClientRect().bottom : null, url: location.search };
    });
    const m = await read();
    await page.screenshot(jpg(`a-fan-page-${w}x${h}`));
    console.log(`== fan on / ?view=crate ${w}x${h}: state ${m.state}; canvas top ${m.canvasTop}, bail bottom ${m.bail}; sleeve 06's top edge middle at y ${fanned['sleeveTop-5'].y.toFixed(1)} on the plate`);
    // a real pointer on sleeve 05's label row, then a click: what the page did with it
    const [rowX, rowY] = [fanned['sleeve-4'].x - 30, m.canvasTop + fanned['sleeve-4'].y];
    await page.mouse.move(rowX - 0.4, rowY + 0.3);
    await page.waitForTimeout(600);
    await page.screenshot(jpg(`a-fan-page-hover-05-${w}x${h}`));
    await page.mouse.click(rowX, rowY);
    await page.waitForTimeout(2500);
    const after = await read();
    console.log(`   pointer on sleeve 05's label row at ${rowX.toFixed(1)},${rowY.toFixed(1)}, then a click there: the page went to state ${after.state}, url "${after.url}"`);
    await ctx.close();
  }
}

module.exports = { modes: { feed, misc, carriage, live } };
