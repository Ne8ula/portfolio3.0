// Redesign v4 build stage 4 — Engineer A captures and checks (scene fixes).
//   node docs/redesign-v4/spikes/capture-a3-stage4.cjs rest      rest stills, crops, numbers, hex check
//   node docs/redesign-v4/spikes/capture-a3-stage4.cjs loaded    two records playing, deck and arm crops
//   node docs/redesign-v4/spikes/capture-a3-stage4.cjs sweep     real-mouse sweep of the fanned crate: hit counts, hover = pick
//   node docs/redesign-v4/spikes/capture-a3-stage4.cjs carriage  carriage position per step of both runs
//   node docs/redesign-v4/spikes/capture-a3-stage4.cjs join      the join from `/` (capture-a3-seq.cjs)
//   node docs/redesign-v4/spikes/capture-a3-stage4.cjs all
// Writes docs/redesign-v4/captures/stage4/a-*.jpg (JPEG q80, device scale factor 1) from /v4-scene.
// Reuses the dev server on http://localhost:3000. Exit 2 on a software renderer.
const path = require('path');
const fs = require('fs');
process.env.OUT = process.env.OUT || path.join(__dirname, '..', 'captures', 'stage4');
const { harness, jpg, OUT, sharp, report, hexCheck } = require('./capture-a3.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', '..', 'node_modules', 'playwright'));

const mode = process.argv[2] || 'all';
const call = (page, fn, ...args) => page.evaluate(([f, a]) => window.__feedScene.scene[f](...a), [fn, args]);
/** A hover as one word: no event yet and a hover on nothing are the same thing. */
const same = (h) => (h && h.target ? `${h.target}:${h.index}` : 'none');
const last = (page, type) => page.evaluate((t) => { const e = window.__feedScene.events.filter((x) => x.type === t).pop(); return e ? { target: e.target, index: e.index } : null; }, type);

/** A 2x nearest-neighbour crop (real pixels) of `box` from a PNG buffer. */
async function crop200(png, box, stem) {
  const b = { left: Math.max(0, Math.round(box.left)), top: Math.max(0, Math.round(box.top)), width: box.width, height: box.height };
  await sharp(await sharp(png).extract(b).toBuffer()).resize({ width: b.width * 2, kernel: 'nearest' }).jpeg({ quality: 80 }).toFile(path.join(OUT, `${stem}.jpg`));
}
async function crop100(png, info, stem) {
  const o = info.anchors.objects;
  const cx = Math.round((o.crate.x + o.deck.x) / 2 + 120), cy = Math.round(o.deck.y + 90);
  await sharp(png).extract({ left: Math.max(0, cx - 400), top: Math.max(0, cy - 300), width: 800, height: 600 }).jpeg({ quality: 80 }).toFile(path.join(OUT, `${stem}.jpg`));
}

async function rest(browser) {
  let renderer = '';
  for (const [w, h] of [[1920, 1080], [1280, 720], [3840, 1080]]) {
    const { ctx, page, info } = await harness(browser, w, h);
    renderer = info.renderer;
    const stem = `a-rest-${w}x${h}`;
    await page.screenshot(jpg(stem));
    report(stem, info);
    if (w === 1920) {
      const png = await page.screenshot({ type: 'png' });
      await crop100(png, info, 'a-rest-crop100');
      const a = info.anchors;
      await crop200(png, { left: a.sheetLeft - 150, top: a.foldY - 220, width: 400, height: 300 }, 'a-landing-crop200');
      // the right knee gap and the far support, for the value check
      await crop200(png, { left: a.sheetRight - 260, top: a.foldY - 560, width: 400, height: 300 }, 'a-knee-crop200');
      await hexCheck(page, info);
    }
    await ctx.close();
  }
  console.log('WebGL renderer:', renderer);
}

async function loaded(browser) {
  for (const record of [0, 3]) {
    const { ctx, page, info } = await harness(browser, 1920, 1080, `lip=1&record=${record}`);
    const n = String(record + 1).padStart(2, '0');
    await page.screenshot(jpg(`a-loaded-1920x1080-${n}`));
    console.log(`a-loaded-1920x1080-${n}.jpg  record ${n} on the platter; renderer: ${info.renderer}`);
    const png = await page.screenshot({ type: 'png' });
    const o = info.anchors.objects;
    if (record === 0) {
      await crop100(png, info, 'a-loaded-crop100');
      await crop200(png, { left: o.deck.x - 230, top: o.deck.y - 150, width: 400, height: 300 }, 'a-arm-crop200');
    } else {
      await crop200(png, { left: o.crate.x - 60, top: o.crateMin.y - 10, width: 400, height: 300 }, `a-sleeve-out-${n}-crop200`);
    }
    await ctx.close();
  }
  // the arm parked, for comparison with the playing one
  const { ctx, page, info } = await harness(browser, 1920, 1080);
  const o = info.anchors.objects;
  await crop200(await page.screenshot({ type: 'png' }), { left: o.deck.x - 230, top: o.deck.y - 150, width: 400, height: 300 }, 'a-arm-parked-crop200');
  await ctx.close();
}

// Real pointer over the fanned crate. The harness has no stage, so this plays the stage's part:
// a sleeve hover becomes setHighlight(index), exactly as feed-stage.tsx does in S1.
async function sweep(browser) {
  for (const [w, h, step] of [[1920, 1080, 10], [1280, 720, 8]]) {
    const { ctx, page, info } = await harness(browser, w, h);
    await page.clock.install();
    await page.clock.pauseAt(Date.now() + 1000);
    const settle = (ms = 200) => page.clock.runFor(ms);
    const top5 = () => page.evaluate(() => window.__feedScene.scene.anchors().objects['sleeveTop-5'].y);
    const rest5 = await top5();
    await call(page, 'setFan', true);
    // a frame requested before the clock was installed still runs on the real clock: step both until the fan has risen
    for (let i = 0; i < 60 && rest5 - (await top5()) < 20 * (h / 1080); i++) { await settle(100); await page.waitForTimeout(50); }
    await settle(400);
    const o = (await page.evaluate(() => window.__feedScene.scene.anchors())).objects;
    console.log(`== fan ${w}x${h}: top edges at y ${[0, 1, 2, 3, 4, 5].map((k) => Math.round(o['sleeveTop-' + k].y)).join(', ')} (x ${Math.round(o['sleeveTop-0'].x)}..${Math.round(o['sleeveTop-5'].x)})`);
    const follow = async () => {
      const hov = await last(page, 'hover');
      await call(page, 'setHighlight', hov && hov.target === 'sleeve' ? hov.index : null);
      await settle();
      return hov;
    };
    // 1. grid over the crate's box and a margin: at each point hover, let the sleeve lift, click, compare
    const hits = [0, 0, 0, 0, 0, 0];
    let points = 0, other = 0, mismatch = 0, flap = 0;
    for (let y = Math.floor(o.crateMin.y) - 40; !process.env.STILL && y <= o.crateMax.y + 10; y += step) {
      for (let x = Math.floor(o.crateMin.x) - 30; x <= o.crateMax.x + 30; x += step) {
        points++;
        await page.mouse.move(x, y);
        const hov = await follow();
        // the lift must not hand the point to another sleeve: leave the point, come back to it and look again
        await page.mouse.move(x + 3, y + 3);
        await page.mouse.move(x, y);
        const again = await last(page, 'hover');
        if (same(again) !== same(hov)) { flap++; if (flap <= 5) console.log(`   hover changed at ${x},${y}: ${JSON.stringify(hov)} then ${JSON.stringify(again)}`); }
        if (!hov || hov.target !== 'sleeve') { other++; continue; }
        hits[hov.index]++;
        const before = await page.evaluate(() => window.__feedScene.events.length);
        await page.mouse.click(x, y);
        const pick = await page.evaluate((n) => window.__feedScene.events.slice(n).find((e) => e.type === 'pick') || null, before);
        if (!pick || pick.target !== 'sleeve' || pick.index !== hov.index) { mismatch++; if (mismatch <= 5) console.log(`   mismatch at ${x},${y}: hover ${JSON.stringify(hov)} pick ${JSON.stringify(pick)}`); }
      }
    }
    if (!process.env.STILL) console.log(`== sweep ${w}x${h}, ${step} px grid, ${points} points over the crate's box: sleeves 01..06 hit at ${hits.join(', ')} points; ${other} on the tray or nothing`);
    if (!process.env.STILL) console.log(`   hover index != pick index at ${mismatch} points; hover changed after the lift at ${flap} points`);
    // 2. straight up through the fan, 1 px at a time, at three columns: the order the sleeves answer in, and each band's height
    for (const fx of process.env.STILL ? [] : [0.3, 0.5, 0.7]) {
      const x = Math.round(o.crateMin.x + (o.crateMax.x - o.crateMin.x) * fx);
      const run = [];
      for (let y = Math.round(o.crateMax.y); y >= o.crateMin.y - 50; y--) {
        await page.mouse.move(x, y);
        const hov = await follow();
        const tag = hov && hov.target === 'sleeve' ? String(hov.index + 1).padStart(2, '0') : hov && hov.target ? hov.target : '-';
        if (!run.length || run[run.length - 1].tag !== tag) run.push({ tag, px: 1 }); else run[run.length - 1].px++;
      }
      console.log(`   up the fan at x ${x}: ${run.map((r) => `${r.tag} ${r.px}px`).join(' > ')}`);
    }
    if (w === 1920) {
      // the still: pointer in the middle of sleeve 04's band
      const [a, b] = [o['sleeveTop-3'], o['sleeveTop-2']];
      await page.mouse.move(a.x, (a.y + b.y) / 2);
      const hov = await follow();
      await page.screenshot(jpg('a-fan-sweep-1920x1080'));
      console.log(`   a-fan-sweep-1920x1080.jpg  pointer at ${Math.round(a.x)},${Math.round((a.y + b.y) / 2)}: hover ${JSON.stringify(hov)}; renderer: ${info.renderer}`);
    }
    await ctx.close();
  }
}

async function carriage(browser) {
  const { ctx, page, info } = await harness(browser, 1920, 1080);
  const { H, F } = info.rows;
  const D = H + F + 10 + 1;
  const x = async (step) => { await call(page, 'carriage', step); return Math.round((await page.evaluate(() => window.__feedScene.info().state.carriageX))); };
  const park = await x(0);
  for (const [name, n] of [['feed', D], ['entry', H]]) {
    const xs = [];
    for (let s = 1; s <= n; s++) xs.push(await x(s));
    console.log(`carriage, ${name} (${n} steps), park at ${park}: ${xs.join(' ')}`);
    console.log(`   last step ${xs[n - 1] === park ? 'is the park: carriage(0) moves nothing' : 'IS NOT the park (' + xs[n - 1] + ')'}`);
  }
  await ctx.close();
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  try {
    const run = { rest, loaded, sweep, carriage, join: (b) => require('./capture-a3-seq.cjs').join(b) };
    for (const name of mode === 'all' ? Object.keys(run) : [mode]) {
      if (!run[name]) { console.error('unknown mode', name); continue; }
      await run[name](browser);
    }
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(3); });
