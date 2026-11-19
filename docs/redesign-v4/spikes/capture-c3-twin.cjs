// Redesign v4 round 3, Engineer C: the head panel printed on the fall against its DOM twin
// (amendment 03 C4: unlettered cover, the title set once, Tencent Games' ink band).
//   node docs/redesign-v4/spikes/capture-c3-twin.cjs
// For each of the six projects at 1920x1080 (u = 1):
//   twin  = the DOM panel ([data-feed-twin]), shown by lifting the stage's clip, photographed;
//   print = the painter's own panel for the same record, read flat from the DOM column's copy of
//           the old head during a slowed feed away from it (2 canvas px per u, halved).
// Both are reduced to ink masks; a pixel disagrees when the other image has no pixel of its
// class within 1 px. The type column (number, title, band: x from 312u) and the cover area are
// counted apart: cover artwork is quantised at each canvas's own resolution and may differ.
// Writes c-twin-<slug>.jpg (twin above print) and appends to c-log.txt.
const path = require('path');
const fs = require('fs');
const { root, OUT, launch, open, settle, state, assertGpu } = require('./capture-c3.cjs');
const sharp = require(path.join(root, 'node_modules', 'sharp'));

const SLUGS = ['songofmaka', 'chuyuhong', 'tencentgames', 'nyuwelcome', 'shanghainoir', 'procgendungeon'];
const lines = [];
const log = (line) => { lines.push(line); console.log(line); };
const grey = async (buf, w, h) => (await sharp(buf).resize(w, h, { fit: 'fill' }).greyscale().raw().toBuffer({ resolveWithObject: true })).data;

/** Pixels of `a` in x0..x1 whose class (ink or paper) `b` does not have within 1 px. */
function disagree(a, b, w, h, x0, x1) {
  const ink = (d, x, y) => d[y * w + x] < 128;
  let n = 0;
  for (let y = 2; y < h - 3; y++) for (let x = x0; x < x1; x++) {
    const want = ink(a, x, y);
    let found = false;
    for (let dy = -1; dy <= 1 && !found; dy++) for (let dx = -1; dx <= 1 && !found; dx++) found = ink(b, x + dx, y + dy) === want;
    if (!found) n++;
  }
  return n;
}

(async () => {
  const browser = await launch();
  try {
    log('\nPRINT AGAINST TWIN (amendment 03 C4); 1920x1080');
    for (const [i, slug] of SLUGS.entries()) {
      const { ctx, page } = await open(browser, 1920, 1080);
      await settle(page, `/?record=${slug}`);
      const s = await state(page);
      assertGpu(s);
      // the twin, visible: the stage clips it to nothing once the scene has printed the same panel
      await page.evaluate(() => { document.querySelector('[data-feed-flat]').style.clipPath = 'none'; });
      await page.waitForFunction(() => document.querySelector('[data-feed-twin] canvas').dataset.painted === 'true', null, { timeout: 10000 });
      const facts = await page.evaluate(() => {
        const twin = document.querySelector('[data-feed-twin]');
        const b = twin.getBoundingClientRect();
        const cover = twin.querySelector('.cover-plate canvas').getBoundingClientRect();
        const band = twin.querySelector(':scope > i');
        const bb = band && band.getBoundingClientRect();
        const spans = [...twin.querySelectorAll('h1 span')].map((el) => ({ text: el.textContent.trim(), color: getComputedStyle(el).color }));
        return { box: { x: b.left, y: b.top, width: b.width, height: b.height }, cover: [cover.left - b.left, cover.top - b.top, cover.width].map((v) => +v.toFixed(2)), band: bb && [bb.left - b.left, bb.top - b.top, bb.right - b.left, bb.bottom - b.top].map((v) => +v.toFixed(2)), spans, h1: document.querySelectorAll('h1').length };
      });
      const [w, h] = [Math.round(facts.box.width), Math.round(facts.box.height)];
      const twinPng = await page.screenshot({ clip: { x: Math.round(facts.box.x), y: Math.round(facts.box.y), width: w, height: h }, type: 'png' });
      await page.evaluate(() => { document.querySelector('[data-feed-flat]').style.clipPath = ''; window.__feedStepScale = 40; });
      // feed away: the column's flat copy of this record's head is the painter's output
      await page.locator('nav[aria-label="Sheets"] a').nth(i === 5 ? 1 : i + 2).click();
      await page.waitForFunction(() => document.querySelector('[data-feed-stage]').dataset.feedStep !== undefined && document.querySelector('[data-feed-sheet] [inert] canvas'), null, { timeout: 15000, polling: 16 });
      const url = await page.evaluate(() => document.querySelector('[data-feed-sheet] [inert] canvas').toDataURL('image/png'));
      const full = Buffer.from(url.split(',')[1], 'base64');
      const meta = await sharp(full).metadata();
      const printPng = await sharp(full).extract({ left: 0, top: 0, width: meta.width, height: Math.round((meta.width / w) * h) }).resize(w, h, { fit: 'fill' }).png().toBuffer();
      const [a, b] = [await grey(twinPng, w, h), await grey(printPng, w, h)];
      const u = w / 760;
      const type = disagree(a, b, w, h, Math.round(312 * u), Math.round(730 * u)) + disagree(b, a, w, h, Math.round(312 * u), Math.round(730 * u));
      const cover = disagree(a, b, w, h, Math.round(30 * u), Math.round(312 * u)) + disagree(b, a, w, h, Math.round(30 * u), Math.round(312 * u));
      await sharp({ create: { width: w, height: h * 2 + 6, channels: 3, background: '#ff00ff' } }).composite([{ input: twinPng, left: 0, top: 0 }, { input: printPng, left: 0, top: h + 6 }]).jpeg({ quality: 88 }).toFile(path.join(OUT, `c-twin-${slug}.jpg`));
      log(`${slug}: twin ${w} x ${h} px; h1 count ${facts.h1}; cover at ${facts.cover[0]}, ${facts.cover[1]}, ${facts.cover[2]} px square; title lines ${facts.spans.map((l) => `"${l.text}" ${l.color}`).join(', ')}${facts.band ? `; band x ${facts.band[0]}..${facts.band[2]}, y ${facts.band[1]}..${facts.band[3]}` : ''}`);
      log(`   type column (x 312u..730u): ${type} px disagree by more than 1 px ${type ? '' : '(print and twin agree)'}; cover area (x 30u..312u): ${cover} px disagree  -> c-twin-${slug}.jpg`);
      await ctx.close();
    }
    fs.appendFileSync(path.join(OUT, 'c-log.txt'), `${lines.join('\n')}\n`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(3); });
