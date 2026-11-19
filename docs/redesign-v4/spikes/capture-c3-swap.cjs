// Redesign v4, Engineer C: does the end of a feed pop? The feed is slowed (window.__feedStepScale)
// and the lip is compared pixel for pixel.
//   node docs/redesign-v4/spikes/capture-c3-swap.cjs [scrollY]   all seven arrivals; default scroll 0
//   node docs/redesign-v4/spikes/capture-c3-swap.cjs stack       the print-in's CSS must not change a finished page
// For each arrival: frame A = the last step but one; frame B0 = the first frame after the last
// step (the final DOM has mounted, print-in step 0). A moved down one row must equal B0 across
// the whole sheet. Then the print-in steps, then the end state, which must not change again.
// Writes c-feed-end-<tab>.jpg (scrolled: c-feed-scroll<Y>-<tab>.jpg): A, B0, print-in step 1,
// the middle print-in step when there are more than two, end; stacked (the lip, 1:1).
const path = require('path');
const { root, OUT, launch, open, settle, state } = require('./capture-c3.cjs');
const sharp = require(path.join(root, 'node_modules', 'sharp'));

const TOL = 12; // per channel, of 255
const raw = async (buf) => { const { data, info } = await sharp(buf).raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height, c: info.channels }; };
/** Rows of `b` from `dy` against rows of `a` from 0; `skipX(x)` leaves columns out. */
function diff(a, b, dy, skipX = () => false) {
  let n = 0;
  const box = { x0: 1e9, y0: 1e9, x1: -1, y1: -1 };
  for (let y = dy; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    if (skipX(x)) continue;
    const i = (y * b.w + x) * b.c;
    const j = ((y - dy) * a.w + x) * a.c;
    if (Math.abs(a.data[j] - b.data[i]) > TOL || Math.abs(a.data[j + 1] - b.data[i + 1]) > TOL || Math.abs(a.data[j + 2] - b.data[i + 2]) > TOL) {
      n++;
      box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x); box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y);
    }
  }
  return n ? `${n} px DIFFER, bbox x ${box.x0}..${box.x1}, y ${box.y0}..${box.y1} (crop px)` : 'identical';
}

// [start url, tab clicked]: every sheet arrives once, the name sheet included
const CASES = [['/', 3], ['/?record=tencentgames', 4], ['/?record=nyuwelcome', 0], ['/', 1], ['/?record=songofmaka', 2], ['/?record=chuyuhong', 5], ['/?record=tencentgames', 6]];
const MODE = process.argv[2] || '0';

async function feedEnd(browser, scroll) {
  for (const [url, tab] of CASES) {
    const { ctx, page } = await open(browser, 1920, 1080);
    await settle(page, url);
    if (scroll) { await page.evaluate((y) => scrollTo(0, y), scroll); await page.waitForTimeout(300); }
    const s = await state(page);
    const D = s.anchors.rows.H + s.anchors.rows.F + 11;
    const sheet = await page.locator('[data-feed-sheet]').boundingBox();
    const top = Math.max(48, Math.round(sheet.y));
    const clip = { x: Math.round(sheet.x) - 4, y: top, width: Math.round(sheet.width) + 8, height: 1080 - top };
    const rw = Math.round((sheet.width / 760) * 24);
    // left out of the shifted comparison: the sheet's own tear lines (a 10 px dash period, they
    // do not travel with the rows) and the tabs beyond the right edge (they do not travel at all)
    // (amendment 02 B2: the tab block begins 1.5 px inside the cut edge and its half notches bite 4 px further in)
    const still = (x) => x >= 4 + sheet.width - 6 || Math.abs(x - (4 + (rw * 28) / 24)) <= 2 || Math.abs(x - (4 + sheet.width - (rw * 28) / 24)) <= 2;
    await page.evaluate(() => { window.__feedStepScale = 10; });
    const name = (await page.locator('nav[aria-label="Sheets"] a').nth(tab).textContent()).trim();
    await page.locator('nav[aria-label="Sheets"] a').nth(tab).click();
    await page.waitForFunction((d) => document.querySelector('[data-feed-stage]').dataset.feedStep === String(d - 1), D, { timeout: 30000, polling: 16 });
    const A = await page.screenshot({ clip, type: 'png' });
    // amendment 02 B9: the tape rests on clean cuts only, so the last jump is as many rows as it still has to go
    const last = D - Number(await page.evaluate(() => document.querySelector('[data-feed-stage]').dataset.feedRest));
    await page.waitForFunction(() => !document.querySelector('[data-feed-stage]').dataset.feedStep, null, { timeout: 30000, polling: 16 });
    const B0 = await page.screenshot({ clip, type: 'png' });
    const at = await page.evaluate(() => document.querySelector('[data-feed-stage]').dataset.feedPrint ?? 'over');
    const seen = [];
    const prints = [];
    for (let k = 1; k < 14; k++) {
      await page.waitForFunction((n) => { const p = document.querySelector('[data-feed-stage]').dataset.feedPrint; return p === undefined || Number(p) >= n; }, k, { timeout: 8000, polling: 16 }).catch(() => {});
      const p = await page.evaluate(() => document.querySelector('[data-feed-stage]').dataset.feedPrint ?? 'over');
      if (p === 'over') break;
      seen.push(`step ${p} = ${await page.evaluate(() => document.querySelector('[data-feed-stage]').style.getPropertyValue('--printed-rows'))} rows`);
      prints.push(await page.screenshot({ clip, type: 'png' }));
    }
    await page.waitForTimeout(600);
    const B = await page.screenshot({ clip, type: 'png' });
    await page.waitForTimeout(1200);
    const B2 = await page.screenshot({ clip, type: 'png' });
    const [a, b0, b, b2] = [await raw(A), await raw(B0), await raw(B), await raw(B2)];
    console.log(`\n${url} -> tab ${name} (scrollY ${scroll}, D ${D} steps, row ${rw} px; B0 taken at print-in step ${at})`);
    console.log(`   last step but one, moved ${last} row(s) (its last jump), vs the first frame after the last step: ${diff(a, b0, rw * last, still)}`);
    console.log(`   print-in: ${seen.join(', ') || 'none seen'}, then the whole sheet`);
    console.log(`   end state vs 1.2 s later: ${diff(b, b2, 0)}`);
    // the four frames, stacked
    const frames = [A, B0, prints[0] || B, ...(prints.length > 2 ? [prints[prints.length >> 1]] : []), B];
    await sharp({ create: { width: clip.width, height: (clip.height + 6) * frames.length, channels: 3, background: '#ff00ff' } })
      .composite(frames.map((input, i) => ({ input, left: 0, top: i * (clip.height + 6) })))
      .jpeg({ quality: 88 })
      .toFile(path.join(OUT, `${scroll ? `c-feed-scroll${scroll}` : 'c-feed-end'}-${String(tab).padStart(2, '0')}.jpg`));
    await ctx.close();
  }
}

// The print-in gives the arriving forms a clip and a z-index for a few steps. Forced on with
// everything revealed, a finished page must render exactly as it does without it.
async function stack(browser) {
  for (const url of ['/', '/?record=songofmaka', '/?record=chuyuhong', '/?record=tencentgames', '/?record=nyuwelcome', '/?record=shanghainoir', '/?record=procgendungeon']) {
    const { ctx, page } = await open(browser, 1920, 1080);
    await settle(page, url);
    const fold = (await state(page)).anchors.foldY;
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    const out = [];
    for (let y = 0; y < total - 1080; y += 900) {
      await page.evaluate((v) => scrollTo(0, v), y);
      await page.waitForTimeout(250);
      // below J only: above it the platter turns between any two frames
      const top = Math.max(48, Math.ceil(fold - y));
      const clip = { x: 0, y: top, width: 1920, height: 1080 - top };
      const off = await raw(await page.screenshot({ clip, type: 'png' }));
      await page.evaluate(() => { const r = document.querySelector('[data-feed-stage]'); r.dataset.feedPrint = '5'; r.style.setProperty('--printed-rows', '99999'); });
      await page.waitForTimeout(150);
      const on = await raw(await page.screenshot({ clip, type: 'png' }));
      await page.evaluate(() => { const r = document.querySelector('[data-feed-stage]'); delete r.dataset.feedPrint; r.style.removeProperty('--printed-rows'); });
      out.push(`scrollY ${y}: ${diff(off, on, 0)}`);
    }
    console.log(`${url} (${total} px tall): ${out.join(' | ')}`);
    await ctx.close();
  }
}

(async () => {
  const browser = await launch();
  try {
    if (MODE === 'stack') await stack(browser);
    else await feedEnd(browser, Number(MODE));
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(3); });
