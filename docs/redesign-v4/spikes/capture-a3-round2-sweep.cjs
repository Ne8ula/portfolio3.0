// Redesign v4 round 2 — Engineer A: a real-mouse sweep of the fanned crate (amendment 02 §B5 hit regions).
// Run through capture-a3-round2.cjs (`sweep`). The script plays the stage's part: a sleeve hover becomes
// setHighlight(index). Checked: every sleeve can be reached, a click picks what the hover said, and following
// the hover with the highlight never hands the pointer to another sleeve.
const { call, anchors, last, same, nn, harness } = require('./capture-a3-round2.cjs');
const { info, fanUp } = require('./capture-a3-round2-fan.cjs');

async function sweep(browser) {
  for (const [w, h, step] of [[1920, 1080, 10], [1280, 720, 8]]) {
    const { ctx, page } = await harness(browser, w, h);
    await fanUp(page);
    await page.clock.install();
    await page.clock.pauseAt(Date.now() + 1000);
    const settle = (ms = 200) => page.clock.runFor(ms);
    await settle(400);
    const i = await info(page);
    const o = (await anchors(page)).objects;
    const top = Math.min(...i.sleeves.flatMap((s) => [s.left.y, s.right.y]));
    const follow = async () => {
      const hov = await last(page, 'hover');
      await call(page, 'setHighlight', hov && hov.target === 'sleeve' ? hov.index : null);
      await settle();
      return hov;
    };
    const pickAt = async (x, y) => {
      const before = await page.evaluate(() => window.__feedScene.events.length);
      await page.mouse.click(x, y);
      return page.evaluate((n) => window.__feedScene.events.slice(n).find((e) => e.type === 'pick') || null, before);
    };
    // 0. round 1's disagreement: the pointer arrives near (451, 192) at 1920 x 1080 with 02 highlighted
    if (w === 1920) {
      await page.mouse.move(40, 600);
      await call(page, 'setHighlight', 1);
      await settle();
      await page.mouse.move(450.6, 191.6);
      const hov = await last(page, 'hover');
      const pick = await pickAt(451, 192);
      console.log(`== arriving at (450.6, 191.6) with 02 highlighted: hover ${same(hov)}, click at (451, 192) picks ${same(pick)}: ${same(hov) === same(pick) ? 'the same' : 'DIFFERENT'}`);
    }
    // 1. grid over the fan and a margin, at fractional positions (a pointermove carries them, a click does not):
    //    at each point hover, let the stage highlight, click 450 ms later without moving, compare
    const hits = [0, 0, 0, 0, 0, 0];
    let points = 0, other = 0, mismatch = 0, flap = 0;
    for (let y = Math.floor(top) - 30; y <= o.crateMax.y + 10; y += step) {
      for (let x = Math.floor(o.crateMin.x) - 30; x <= o.crateMax.x + 130; x += step) {
        points++;
        const [fx, fy] = [x + (points % 5) * 0.2, y + (points % 3) * 0.3];
        await page.mouse.move(fx, fy);
        const hov = await follow();
        // the highlight must not hand the point to another sleeve: leave the point, come back to it and look again
        await page.mouse.move(fx + 3, fy + 3);
        await page.mouse.move(fx, fy);
        const again = await last(page, 'hover');
        if (same(again) !== same(hov)) { flap++; if (flap <= 5) console.log(`   hover changed at ${fx},${fy}: ${JSON.stringify(hov)} then ${JSON.stringify(again)}`); }
        if (!hov || hov.target !== 'sleeve') { other++; continue; }
        hits[hov.index]++;
        await settle(450);
        const pick = await pickAt(fx, fy);
        if (!pick || pick.target !== 'sleeve' || pick.index !== hov.index) { mismatch++; if (mismatch <= 5) console.log(`   mismatch at ${fx},${fy}: hover ${JSON.stringify(hov)} pick ${JSON.stringify(pick)}`); }
      }
    }
    console.log(`== sweep ${w}x${h}, ${step} px grid, ${points} points over the fan: sleeves 01..06 hit at ${hits.join(', ')} points; ${other} on the tray or nothing`);
    console.log(`   hover index != pick index at ${mismatch} points; hover changed after the highlight at ${flap} points`);
    // 2. straight up through the fan, 1 px at a time, at three columns of the stair's common width and one down the
    //    strips: the order the sleeves answer in, and each band's height
    const [l, r] = [Math.max(...i.sleeves.map((s) => s.left.x)), Math.min(...i.sleeves.map((s) => s.right.x))];
    for (const x of [l + (r - l) * 0.25, l + (r - l) * 0.75, i.sleeves[5].right.x - 4].map(Math.round)) {
      const runs = [];
      for (let y = Math.round(o.crateMax.y); y >= top - 40; y--) {
        await page.mouse.move(x, y);
        const hov = await follow();
        const tag = hov && hov.target === 'sleeve' ? nn(hov.index) : hov && hov.target ? hov.target : '-';
        if (!runs.length || runs[runs.length - 1].tag !== tag) runs.push({ tag, px: 1 }); else runs[runs.length - 1].px++;
      }
      console.log(`   picked, up the fan at x ${x}: ${runs.map((r) => `${r.tag} ${r.px}px`).join(' > ')}`);
    }
    // 3. across the strips, 1 px at a time, half way down the stair: from the left (the highlight follows, so each
    //    sleeve is drawn out over the strip behind it as the pointer leaves it), from the right (each strip is met
    //    before the sleeve in front of it), and with no highlight at all (the seats alone)
    {
      const y = Math.round((i.sleeves[5].right.y + i.sleeves[0].right.y) / 2 + 20);
      const [x0, x1] = [Math.round(i.sleeves[0].right.x) - 40, Math.round(i.sleeves[5].right.x) + 50];
      const scan = async (from, to, lit) => {
        const runs = [];
        for (let x = from; x !== to; x += Math.sign(to - from)) {
          await page.mouse.move(x, y);
          let hov = await last(page, 'hover');
          if (lit) hov = await follow(); else { await call(page, 'setHighlight', null); await settle(); }
          const tag = hov && hov.target === 'sleeve' ? nn(hov.index) : hov && hov.target ? hov.target : '-';
          if (!runs.length || runs[runs.length - 1].tag !== tag) runs.push({ tag, px: 1 }); else runs[runs.length - 1].px++;
        }
        return runs.map((r) => `${r.tag} ${r.px}px`).join(' > ');
      };
      await page.mouse.move(40, 600);
      await call(page, 'setHighlight', null);
      await settle();
      console.log(`   picked, across the strips at y ${y}, no highlight, left to right: ${await scan(x0, x1, false)}`);
      console.log(`   the same row, the highlight following the pointer, left to right: ${await scan(x0, x1, true)}`);
      await page.mouse.move(x1 + 60, y);
      await follow();
      console.log(`   the same row, the highlight following the pointer, right to left: ${await scan(x1, x0, true)}`);
    }
    await ctx.close();
  }
}

module.exports = { modes: { sweep } };
