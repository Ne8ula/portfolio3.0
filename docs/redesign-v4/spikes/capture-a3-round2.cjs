// Redesign v4 round 2 — Engineer A captures and checks (scene defects 3, 5, 7, 12).
//   node docs/redesign-v4/spikes/capture-a3-round2.cjs rest     rest stills, bend and knee crops, paper row check
//   node docs/redesign-v4/spikes/capture-a3-round2.cjs fan      the fan, the highlight for 02 / 04 / 06, measurement M3
//   node docs/redesign-v4/spikes/capture-a3-round2.cjs disc     a record leaving the fanned back sleeve, and back
//   node docs/redesign-v4/spikes/capture-a3-round2.cjs sweep    real-mouse sweep of the fan: hit counts, hover = pick
//   node docs/redesign-v4/spikes/capture-a3-round2.cjs carriage carriageAt(0), (0.5), (1) over a printed head
//   node docs/redesign-v4/spikes/capture-a3-round2.cjs feed     a feed on the real page `/` at steps 18, 22, 26 and its end
//   node docs/redesign-v4/spikes/capture-a3-round2.cjs join     the join from `/` (capture-a3-seq.cjs)
//   node docs/redesign-v4/spikes/capture-a3-round2.cjs misc     context restore, reduced motion, carriage parking, events
//   node docs/redesign-v4/spikes/capture-a3-round2.cjs all
// Writes docs/redesign-v4/captures/stage5/a-*.jpg (JPEG q80, device scale factor 1).
// Reuses the dev server on http://localhost:3000. Exit 2 on a software renderer.
const path = require('path');
const fs = require('fs');
process.env.OUT = process.env.OUT || path.join(__dirname, '..', 'captures', 'stage5');
const { harness, open, jpg, OUT, SOFTWARE, sharp, report, hexCheck } = require('./capture-a3.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', '..', 'node_modules', 'playwright'));

const mode = process.argv[2] || 'all';
const PALETTE = { FAF8F0: 'sheet', EEF2E6: 'row', B9C2B4: 'rule', E9E5D6: 'bed', '13251E': 'ink', C3D8C8: 'top', '9DB8A5': 'topShade', '0E9F6E': 'jade', '0A6B4B': 'jadeDeep' };
const call = (page, fn, ...args) => page.evaluate(([f, a]) => window.__feedScene.scene[f](...a), [fn, args]);
const anchors = (page) => page.evaluate(() => window.__feedScene.scene.anchors());
const last = (page, type) => page.evaluate((t) => { const e = window.__feedScene.events.filter((x) => x.type === t).pop(); return e ? { target: e.target, index: e.index } : null; }, type);
const same = (h) => (h && h.target ? `${h.target}:${h.index}` : 'none');
const nn = (k) => String(k + 1).padStart(2, '0');

/** A 2x nearest-neighbour crop (real pixels) of `box` from a PNG buffer. */
async function crop200(png, box, stem) {
  const b = { left: Math.max(0, Math.round(box.left)), top: Math.max(0, Math.round(box.top)), width: box.width, height: box.height };
  await sharp(await sharp(png).extract(b).toBuffer()).resize({ width: b.width * 2, kernel: 'nearest' }).jpeg({ quality: 80 }).toFile(path.join(OUT, `${stem}.jpg`));
}
async function pixels(png) {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const hex = (x, y) => { const i = (y * info.width + x) * 3; return [...data.subarray(i, i + 3)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase(); };
  return { hex, width: info.width, height: info.height };
}

async function rest(browser) {
  let renderer = '';
  for (const [w, h] of [[1920, 1080], [1280, 720], [3840, 1080]]) {
    const { ctx, page, info } = await harness(browser, w, h);
    renderer = info.renderer;
    const stem = `a-rest-${w}x${h}`;
    await page.screenshot(jpg(stem));
    report(stem, info);
    const png = await page.screenshot({ type: 'png' });
    const a = info.anchors;
    // Item 1: every row from 100u above J down to J is one palette ink, whole. Read over the middle of the sheet:
    // up the roll the cut edges, holes and tear lines curve inward, and they are not what is being checked.
    const { hex, width: W, height: H } = await pixels(png);
    const u = info.canvas.u, J = Math.round(a.foldY);
    const [x0, x1] = [Math.ceil(a.sheetLeft + 110 * u), Math.floor(a.sheetRight - 110 * u)];
    const runs = [];
    let mixed = 0;
    for (let y = J - Math.round(100 * u); y < J; y++) {
      const seen = new Set();
      for (let x = x0; x < x1; x++) seen.add(PALETTE[hex(x, y)] || 'other');
      // a row the slanted landing perforation still crosses holds the tint's start: skipped, it is not the bend
      const tag = seen.size === 1 ? [...seen][0] : [...seen].sort().join('+');
      if (seen.size > 1 && !(seen.has('row') && seen.has('sheet') && y < J - 70 * u)) mixed++;
      if (!runs.length || runs[runs.length - 1].tag !== tag) runs.push({ tag, y, n: 1 }); else runs[runs.length - 1].n++;
    }
    // Item 2: where a line screen still prints. The screen is ink rows 1 to 3 px high on bare paper, 4 px apart,
    // straight across: a pixel counts when it is ink and, with its 5 neighbours to the right, alternates
    // ink / paper / ink (or paper / ink / paper) at 4 px steps up and down. Covers and type do not do that over 6 px.
    const ink = (x, y) => PALETTE[hex(x, y)] === 'ink', paper = (x, y) => PALETTE[hex(x, y)] === 'sheet';
    const box = { left: Infinity, top: Infinity, right: -1, bottom: -1 };
    let screened = 0;
    for (let y = 8; y < H - 8; y++) for (let x = 0; x < W - 6; x++) {
      if (!ink(x, y)) continue;
      let ok = true;
      for (let k = 0; k < 6 && ok; k++) ok = ink(x + k, y) && ink(x + k, y - 4) && ink(x + k, y + 4) && [1, 2, 3].some((d) => paper(x + k, y + d)) && [1, 2, 3].some((d) => paper(x + k, y - d));
      if (!ok) continue;
      screened++;
      box.left = Math.min(box.left, x); box.right = Math.max(box.right, x); box.top = Math.min(box.top, y); box.bottom = Math.max(box.bottom, y);
    }
    console.log(`  line screen in the frame: ${screened} px${screened ? ` (box x ${box.left}..${box.right}, y ${box.top}..${box.bottom}; the crate is x ${Math.round(a.objects.crateMin.x)}..${Math.round(a.objects.crateMax.x)}, y ${Math.round(a.objects.crateMin.y)}..${Math.round(a.objects.crateMax.y)})` : ''}`);
    console.log(`  paper rows ${J - Math.round(100 * u)}..${J - 1}, x ${x0}..${x1}: ${runs.map((r) => `${r.tag} x${r.n} (from y ${r.y})`).join(' | ')}; mixed rows on the bend: ${mixed}`);
    if (w === 1920) {
      await crop200(png, { left: a.sheetLeft - 20, top: a.foldY - 300, width: 800, height: 320 }, 'a-bend-crop200');
      await crop200(png, { left: a.sheetRight - 260, top: a.foldY - 560, width: 400, height: 300 }, 'a-knee-crop200');
      await hexCheck(page, info);
    }
    await ctx.close();
  }
  console.log('WebGL renderer:', renderer);
}

const run = { rest };
module.exports = { run, call, anchors, last, same, nn, crop200, pixels, PALETTE, harness, open, jpg, OUT, SOFTWARE, sharp, path, fs };

if (require.main === module) (async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const part of ['fan', 'sweep', 'feed']) Object.assign(run, require(`./capture-a3-round2-${part}.cjs`).modes);
  run.join = (b) => require('./capture-a3-seq.cjs').join(b);
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  try {
    for (const name of mode === 'all' ? Object.keys(run) : [mode]) {
      if (!run[name]) { console.error('unknown mode', name); continue; }
      await run[name](browser);
    }
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(3); });
