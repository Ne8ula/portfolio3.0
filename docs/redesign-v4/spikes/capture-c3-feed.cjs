// Redesign v4 round 2, Engineer C: print, then feed, on clean cuts (amendment 02 §B9).
//   node docs/redesign-v4/spikes/capture-c3-feed.cjs
// 1. One feed (S0 -> 03) slowed with window.__feedStepScale so every tick of the clock stands
//    still: c-feed-hold-NN.jpg for each tick (NN = the clock's step), and on every frame in
//    which the tape has just jumped, the pixels just under the bridge lip are compared with the
//    same pixels before the feed: no new ink may stand there.
// 2. The schedule of every arrival (all seven sheets): the steps the tape rested on, the jumps,
//    the lip check on every jump, and the feed's length on the page's clock at full speed.
// 3. The entry's name feed, slowed: c-entry-hold-NN.jpg.
// Appends its lines to c-log.txt.
const path = require('path');
const fs = require('fs');
const { root, OUT, BASE, launch, open, settle, state, assertGpu } = require('./capture-c3.cjs');
const sharp = require(path.join(root, 'node_modules', 'sharp'));

const lines = [];
const log = (line) => { lines.push(line); console.log(line); };
const INK = 80; // luminance under this is ink (ink is about 31; jade, about 110, is furniture, not type)
const SCALE = 10;

const feedState = () => { const el = document.querySelector('[data-feed-stage]'); return { step: el.dataset.feedStep === undefined ? null : Number(el.dataset.feedStep), rest: el.dataset.feedRest === undefined ? null : Number(el.dataset.feedRest), head: JSON.parse(el.dataset.head || 'null'), u: Math.min(innerHeight / 1080, innerWidth / 1500) }; };

/** The stage's own map (machine.ts fallY, with x): a point of the head panel, in u from its top left, on screen. */
function onFall(q, xu, yu, H) {
  const [s, t] = [xu / 760, yu / (H * 24)];
  const [dx1, dx2, sx] = [q.tr.x - q.br.x, q.bl.x - q.br.x, q.tl.x - q.tr.x + q.br.x - q.bl.x];
  const [dy1, dy2, sy] = [q.tr.y - q.br.y, q.bl.y - q.br.y, q.tl.y - q.tr.y + q.br.y - q.bl.y];
  const den = dx1 * dy2 - dx2 * dy1;
  const [g, h] = [(sx * dy2 - dx2 * sy) / den, (dx1 * sy - sx * dy1) / den];
  const w = g * s + h * t + 1;
  return { x: ((q.tr.x - q.tl.x + g * q.tr.x) * s + (q.bl.x - q.tl.x + h * q.bl.x) * t + q.tl.x) / w, y: ((q.tr.y - q.tl.y + g * q.tr.y) * s + (q.bl.y - q.tl.y + h * q.bl.y) * t + q.tl.y) / w };
}

/** Luminance along two lines 0.75u and 1.5u under the bridge lip (a clean cut keeps glyphs 2u clear), between panel x `x0`..`x1` (u). */
async function lipLine(page, head, x0, x1, ys = [0.75, 1.5], shot = null, H = 14) {
  const png = shot || await page.screenshot({ type: 'png' });
  const { data, info } = await sharp(png).greyscale().raw().toBuffer({ resolveWithObject: true });
  const out = [];
  for (const yu of ys) {
    for (let xu = x0; xu <= x1; xu += 0.5) {
      const p = onFall(head, xu, yu, H);
      out.push(data[Math.round(p.y) * info.width + Math.round(p.x)]);
    }
  }
  return { lum: out, png };
}
const newInk = (before, now) => now.reduce((n, v, i) => n + (v < INK && before[i] >= INK ? 1 : 0), 0);

/** Run one feed by clicking tab `tab`; `frames` saves every tick. Returns the schedule and the lip check. */
async function feed(browser, url, tab, frames) {
  const { ctx, page } = await open(browser, 1920, 1080, { init: `window.__feedStepScale = ${SCALE}` });
  await settle(page, url);
  const s = await state(page);
  assertGpu(s);
  const D = s.anchors.rows.H + s.anchors.rows.F + 11;
  const { head } = await page.evaluate(feedState);
  if (!head) { log('   NO HEAD CORNERS: the lip check cannot run'); await ctx.close(); return null; }
  // inside the hole columns; where cover rows are at the lip, the type column only (artwork may be cut)
  const before = { wide: (await lipLine(page, head, 36, 724)).lum, column: (await lipLine(page, head, 328, 724)).lum };
  const name = (await page.locator('nav[aria-label="Sheets"] a').nth(tab).textContent()).trim();
  const t0 = Date.now();
  await page.locator('nav[aria-label="Sheets"] a').nth(tab).click();
  await page.mouse.move(300, 1000); // off the tab: its hover lifts a sleeve
  const ticks = [];
  let last = 0, lastRest = 0, worst = 0, control = 0;
  for (;;) {
    const now = await page.waitForFunction((n) => { const el = document.querySelector('[data-feed-stage]'); return el.dataset.feedStep === undefined ? 'over' : Number(el.dataset.feedStep) > n ? el.dataset.feedStep : false; }, last, { timeout: 15000, polling: 16 }).then((h) => h.jsonValue());
    if (now === 'over') break;
    await page.waitForTimeout(130); // the scene has drawn this tick (a tick lasts 400 ms here)
    const f = await page.evaluate(feedState);
    if (f.step === null) break;
    last = f.step;
    const jumped = f.rest !== lastRest;
    let check = '';
    const row = D - f.rest; // the stack row whose top edge is at the lip
    // head rows 1..12 carry the cover (a project head only): there the type column is what must be clean
    const cover = tab !== 0 && row >= 1 && row <= 13;
    // round 3 (amendment 03 C4): Tencent Games' head carries an ink band across the type column
    // (72u to 181u). With the lip inside it the paper there is ink, and a cut glyph would show as
    // paper (line 1 is reversed): 3u and 4u under the lip must be ink all the way across.
    const band = tab === 3 && row >= 3 && row <= 7;
    const shotNow = await lipLine(page, head, cover ? 328 : 36, 724, band ? [3, 4] : undefined);
    if (jumped) {
      const n = band ? shotNow.lum.filter((v) => v >= INK).length : newInk(cover ? before.column : before.wide, shotNow.lum);
      worst = Math.max(worst, n);
      if (n && !frames) {
        // evidence of a failed cut: the frame, and the tick it happened on
        await sharp(shotNow.png).jpeg({ quality: 80 }).toFile(path.join(OUT, `c-feed-lipfail-${String(tab).padStart(2, '0')}-${String(f.step).padStart(2, '0')}.jpg`));
        log(`   tick ${f.step}: rests on ${f.rest} (stack row ${row} at the lip): ${n} new ink px under the lip, frame c-feed-lipfail-${String(tab).padStart(2, '0')}-${String(f.step).padStart(2, '0')}`);
      }
      // control: the same sampling further under the lip does see the type that has come out
      control = Math.max(control, (await lipLine(page, head, 36, 724, [8, 12, 16, 20], shotNow.png)).lum.filter((v) => v < INK).length);
      check = `, lip: ${n} ${band ? 'paper px in the ink band' : 'new ink px'} of ${shotNow.lum.length} sampled${cover ? ' (type column)' : ''}`;
    }
    ticks.push({ step: f.step, rest: f.rest, jumped, check });
    if (frames) await sharp(shotNow.png).jpeg({ quality: 80 }).toFile(path.join(OUT, `c-feed-hold-${String(f.step).padStart(2, '0')}.jpg`));
    lastRest = f.rest;
  }
  const ms = Date.now() - t0;
  const rests = [...new Set(ticks.map((t) => t.rest))];
  const jumps = rests.map((r, i) => r - (i ? rests[i - 1] : 0)).filter((n) => n > 0);
  log(`${url} -> tab ${name}: D ${D} ticks of ${40 * SCALE} ms (${ms} ms by the script's clock, ${D * 40 * SCALE} expected); ticks seen ${ticks.length}`);
  log(`   the tape rested on steps ${rests.join(' ')}`);
  log(`   jumps in rows, first out to last out: ${jumps.join(' ')} (holds of four ticks or more: ${jumps.filter((n) => n >= 4).map((n) => `${n} rows = ${n * 40} ms, ${n >= 8 ? 'two crossings' : 'one crossing'}`).join('; ') || 'none'})`);
  if (frames) for (const t of ticks) log(`   tick ${String(t.step).padStart(2, '0')}: rests on ${t.rest}${t.jumped ? ' JUMP' : ' hold'}${t.check}  frame c-feed-hold-${String(t.step).padStart(2, '0')}`);
  log(`   lip check on every jump frame: ${worst ? `WORST ${worst} NEW INK PX UNDER THE LIP` : 'no new ink under the bridge lip in any of them'}; control, the same sampling 8u to 20u under the lip: up to ${control} ink px in a frame`);
  await ctx.close();
  return { worst };
}

/** The feed's length at full speed, on the page's own clock. */
async function timing(browser) {
  const { ctx, page } = await open(browser, 1920, 1080);
  await settle(page, '/');
  await page.evaluate(() => { window.__t = []; new MutationObserver(() => window.__t.push([Math.round(performance.now()), document.querySelector('[data-feed-stage]').dataset.feedRest ?? 'over'])).observe(document.querySelector('[data-feed-stage]'), { attributes: true, attributeFilter: ['data-feed-rest'] }); });
  await page.locator('nav[aria-label="Sheets"] a').nth(3).click();
  await page.waitForTimeout(2200);
  const t = await page.evaluate(() => window.__t);
  log(`full speed, S0 -> 03, page clock: rest changes at ms since the feed began ${t.map(([ms, r]) => `${ms - t[0][0]}:${r}`).join(' ')} (29 rows x 40 ms = 1160 ms)`);
  await ctx.close();
}

async function entry(browser) {
  const { ctx, page } = await open(browser, 1920, 1080, { init: `window.__feedStepScale = ${SCALE}` });
  await page.goto(BASE + '/', { waitUntil: 'commit', timeout: 120000 });
  await page.waitForSelector('[data-print="live"]', { timeout: 60000 });
  const t0 = Date.now();
  const names = [];
  // H = 14 ticks of 400 ms, then the carriage's four steps home: a frame in the middle of each
  for (let k = 0; k < 19; k++) {
    await page.waitForTimeout(Math.max(0, 200 + k * 400 - (Date.now() - t0)));
    const name = `c-entry-hold-${String(k).padStart(2, '0')}`;
    await page.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 80 });
    names.push(`${name} (${Date.now() - t0} ms${(await page.locator('[data-feed-entered]').count()) ? ', entered' : ''})`);
  }
  log(`entry, name feed slowed x${SCALE} (frames after tick k, k = 0..18; tick 14 is the last row, 15..18 the carriage going home): ${names.join(', ')}`);
  await ctx.close();
}

(async () => {
  const browser = await launch();
  try {
    log(`PRINT, THEN FEED (amendment 02 B9); 1920x1080; feeds slowed x${SCALE}`);
    const results = process.argv[2] === 'one' ? [] : [await feed(browser, '/', 3, true)];
    if (process.argv[2] === 'one') results.push(await feed(browser, process.argv[3], Number(process.argv[4]), false));
    else if (process.argv[2] !== 'quick') {
      for (const [url, tab] of [['/?record=tencentgames', 4], ['/?record=nyuwelcome', 0], ['/', 1], ['/?record=songofmaka', 2], ['/?record=chuyuhong', 5], ['/?record=tencentgames', 6]]) results.push(await feed(browser, url, tab, false));
      await timing(browser);
      await entry(browser);
    }
    if (process.argv[2] !== 'one') fs.appendFileSync(path.join(OUT, 'c-log.txt'), `\n${lines.join('\n')}\n`);
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(3); });
