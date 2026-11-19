// Redesign v4, stage 3, Engineer C: agreement at join J during a feed (amendment §A3),
// measured on real pixels at steps 6, 12 and 24. The tape is slowed (window.__feedStepScale)
// so each step can be photographed at rest; nothing else differs from the product.
//   node docs/redesign-v4/spikes/capture-c3-join.cjs
// Prints, per step, where ink crosses J just above it (3D) and just below it (DOM), and
// writes c-join-stepNN.jpg (the whole frame) and c-join-stepNN-crop200.jpg (J at 200%).
const path = require('path');
const { root, OUT, launch, open, settle, state, shot, assertGpu } = require('./capture-c3.cjs');
const sharp = require(path.join(root, 'node_modules', 'sharp'));

const STEPS = [6, 12, 24];
const INK = 110; // luminance under this is ink (sheet is 247, the jade cover grounds are about 130+)

// x of every paper<->ink transition along one pixel row
function transitions(data, width, channels, row) {
  const out = [];
  let prev = data[row * width * channels] < INK;
  for (let x = 1; x < width; x++) {
    const ink = data[(row * width + x) * channels] < INK;
    if (ink !== prev) out.push(x);
    prev = ink;
  }
  return out;
}

async function run(browser, from, tabIndex, label) {
  const { ctx, page } = await open(browser, 1920, 1080, { init: () => { window.__feedStepScale = 25; } });
  await settle(page, from);
  const s = await state(page);
  assertGpu(s);
  const sheet = await page.locator('[data-feed-sheet]').boundingBox();
  const J = Math.round(sheet.y);
  console.log(`\n== ${label}: J at y ${sheet.y}px, sheet x ${sheet.x}..${sheet.x + sheet.width}, rows ${JSON.stringify(s.anchors.rows)}, scene ${s.scene}, renderer ${s.renderer}`);
  await page.locator('nav[aria-label="Sheets"] a').nth(tabIndex).click();
  for (const step of STEPS) {
    const reached = await page.waitForSelector(`[data-feed-step="${step}"]`, { timeout: 120000 }).then(() => true, () => false);
    if (!reached) { console.log(`   step ${step}: NOT REACHED`); continue; }
    await page.waitForTimeout(350); // two frames and more: the scene has drawn this step
    const tag = `${label}-step${String(step).padStart(2, '0')}`;
    await shot(page, `c-join-${tag}`);
    // inside the hole columns and tear lines: the printable width
    const x0 = Math.round(sheet.x) + 34, width = Math.round(sheet.width) - 68, y0 = J - 8, height = 16;
    const png = await page.screenshot({ type: 'png', clip: { x: x0, y: y0, width, height } });
    const { data, info } = await sharp(png).greyscale().raw().toBuffer({ resolveWithObject: true });
    // the last 3D row and the first DOM row: adjacent pixel rows, so a slanted stroke moves under a pixel between them
    const above = transitions(data, width, info.channels, 8 - 1).map((x) => x + x0);
    const below = transitions(data, width, info.channels, 8).map((x) => x + x0);
    let worst = 0, matched = 0;
    const pairs = [];
    for (const a of above) {
      const b = below.reduce((best, x) => (Math.abs(x - a) < Math.abs(best - a) ? x : best), Infinity);
      if (Math.abs(b - a) <= 6) { matched++; worst = Math.max(worst, Math.abs(b - a)); pairs.push(b - a); }
    }
    console.log(`   step ${step}: ink edges crossing J: ${above.length} above (3D, y ${J - 1}), ${below.length} below (DOM, y ${J}); matched ${matched}; offsets below-above ${JSON.stringify(pairs)}; worst ${matched ? worst + ' px' : 'n/a (no ink on the join at this step)'}`);
    const crop = await sharp(await page.screenshot({ type: 'png' })).extract({ left: Math.round(sheet.x) - 20, top: J - 100, width: 400, height: 200 }).toBuffer();
    await sharp(crop).resize({ width: 800, kernel: 'nearest' }).jpeg({ quality: 80 }).toFile(path.join(OUT, `c-join-${tag}-crop200.jpg`));
  }
  await ctx.close();
}

(async () => {
  const browser = await launch();
  try {
    // round 3: all six arrivals (the name leaves; covers and Tencent Games' ink band cross J)
    await run(browser, '/', 3, 's0-to-03');
    await run(browser, '/?record=tencentgames', 4, '03-to-04');
    await run(browser, '/', 1, 's0-to-01');
    await run(browser, '/?record=songofmaka', 2, '01-to-02');
    await run(browser, '/?record=chuyuhong', 5, '02-to-05');
    await run(browser, '/?record=tencentgames', 6, '03-to-06');
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(3); });
