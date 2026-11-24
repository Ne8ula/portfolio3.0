const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { launch, createRun, open, load } = require('./lib.cjs');
async function run() {
  require('./speed.cjs').noOtherCapture();
  const run = createRun(process.argv[2] || 'r27-stage-run7-turn', { base: 'http://localhost:3000', only: [], allowAbsent: true });
  const browser = await launch(), results = [];
  try {
    const page = await open(run, browser, 'V16', 'dark');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await load(run, page, '/?record=songofmaka');
    await page.waitForSelector('[data-sleeve-insert][data-home="true"]'); await page.waitForTimeout(700);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.waitForTimeout(200);
    run.renderer = await page.locator('.needle-canvas').evaluate(canvas => { const gl = canvas.getContext('webgl2'), ext = gl.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); });
    assert(!/SwiftShader|llvmpipe|software/i.test(run.renderer));
    for (const [name, part] of [['forward', 1], ['back', 0], ['jump', 3]]) {
      const fixed = await page.locator('.sleeve-insert .insert-head').boundingBox();
      await page.locator('[data-sleeve-insert] [role="tab"]').nth(part).click();
      await page.waitForSelector('.insert-leaf');
      await page.evaluate(() => { document.querySelector('.sleeve-parts').getAnimations({ subtree: true }).forEach(a => a.pause()); });
      for (const ms of [0, 120, 240, 360, name === 'jump' ? 560 : 420]) {
        const data = await page.evaluate(t => {
          const host = document.querySelector('.sleeve-parts');
          host.getAnimations({ subtree: true }).forEach(a => { a.currentTime = t; });
          const leaf = host.querySelector('.insert-leaf:last-of-type') || host.querySelector('.insert-leaf'), box = leaf.getBoundingClientRect();
          return { ms: t, width: box.width, height: box.height, top: box.top, headBottom: document.querySelector('.insert-head').getBoundingClientRect().bottom,
            leaves: host.querySelectorAll('.insert-leaf').length, ground: getComputedStyle(leaf).backgroundColor,
            badOpacity: [...host.querySelectorAll('*')].filter(n => { const o = +getComputedStyle(n).opacity; return o > 0 && o < 1; }).length,
            facts: leaf.querySelectorAll('[data-fact]').length, duration: host.getAnimations({ subtree: true })[0].effect.getTiming().duration };
        }, ms);
        results.push({ name, ...data });
        if ([120, 240].includes(ms)) await page.screenshot({ path: path.join(run.out, `${name}-${ms}.png`) });
        assert.equal(data.badOpacity, 0);
        assert(data.top >= data.headBottom, 'leaf must stay below the fixed head');
        assert.equal(data.duration, 420);
        if (name === 'forward' && ms === 240) assert(data.width < results.at(-2).width, 'free edge must sweep towards the gutter');
      }
      await page.keyboard.press('Shift');
      assert.equal(await page.locator('.insert-leaf').count(), 0);
      assert.equal(await page.locator('.sleeve-parts .insert-copy[hidden] [data-fact]').count(), 0);
      assert.deepEqual(await page.locator('.sleeve-insert .insert-head').boundingBox(), fixed);
      console.log(`PASS TURN ${name}: 420ms leaves; fixed head; no partial opacity; any key lands`);
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('[data-sleeve-insert] [role="tab"]').first().click(); await page.waitForTimeout(100);
    assert.equal(await page.locator('.insert-leaf').count(), 0);
    await page.screenshot({ path: path.join(run.out, 'song-first.png') });
    const panel = page.locator('[role="tabpanel"]:visible'); await panel.evaluate(p => { p.scrollTop = 1e5; }); await page.waitForTimeout(100);
    await page.screenshot({ path: path.join(run.out, 'song-scrolled.png') });
    console.log('PASS TURN reduced motion cuts; scroll still available');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.locator('[data-sleeve-insert] [role="tab"]').nth(1).click(); await page.waitForSelector('.insert-leaf');
    await page.locator('[data-sleeve-insert] [role="tab"]').nth(4).click();
    await page.waitForSelector('[role="tab"][aria-selected="true"]#insert-tab-4');
    await page.waitForFunction(() => !document.querySelector('.insert-leaf'));
    assert.equal(await page.locator('[role="tabpanel"]:visible').getAttribute('data-track'), '4');
    console.log('PASS TURN second choice lands old turn and completes its own');
    await load(run, page, '/projects/songofmaka');
    await page.waitForSelector('.printed-parts[data-part="0"]');
    assert.equal(await page.locator('canvas').count(), 0);
    await page.locator('.insert-index a').nth(1).click(); await page.waitForSelector('.insert-leaf');
    await page.evaluate(() => document.querySelector('.printed-parts').getAnimations({ subtree: true }).forEach(a => { a.pause(); a.currentTime = 240; }));
    await page.screenshot({ path: path.join(run.out, 'plain-mid-turn.png') });
    await page.keyboard.press('Shift');
    assert.equal(await page.locator('.printed-parts').getAttribute('data-part'), '1');
    assert.equal(await page.locator('.insert-leaf').count(), 0);
    console.log('PASS TURN direct sheet shares leaf; no canvas; any key lands');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('.insert-index a').nth(4).click(); await page.waitForTimeout(80);
    assert.equal(await page.locator('.insert-leaf').count(), 0);
    assert.equal((await page.request.get('http://localhost:3000/favicon.ico')).status(), 200);
    console.log('PASS favicon.ico 200');
    assert.equal(page.nd.errors.length, 0);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await load(run, page, '/?record=songofmaka');
    await page.waitForSelector('[data-sleeve-insert][data-home="true"]'); await page.waitForTimeout(700);
    await page.locator('[data-theme-window] .record-bar-panes').click();
    await page.waitForSelector('html[data-theme="light"]');
    await page.waitForTimeout(800);
    await page.locator('[data-sleeve-insert] [role="tab"]').nth(1).click(); await page.waitForSelector('.insert-leaf');
    const light = await page.evaluate(() => { const h = document.querySelector('.sleeve-parts'); h.getAnimations({ subtree: true }).forEach(a => { a.pause(); a.currentTime = 240; }); return getComputedStyle(h.querySelector('.insert-leaf')).backgroundColor; });
    assert.equal(light, 'rgb(234, 229, 214)');
    await page.screenshot({ path: path.join(run.out, 'light-mid-turn.png') });
    await page.keyboard.press('Shift');
    console.log('PASS TURN light theme uses darker neighbour token');
  } finally {
    await browser.close(); fs.writeFileSync(path.join(run.out, 'turn.json'), JSON.stringify(results, null, 2));
    console.log(`renderer: ${run.renderer}`); console.log('CLOSED turn browser; connected=' + browser.isConnected());
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
