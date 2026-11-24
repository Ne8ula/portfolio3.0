const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { launch, createRun, open, load } = require('./lib.cjs');
const { measure } = require('./insert-lines.cjs');
const slugs = ['songofmaka', 'chuyuhong', 'tencentgames', 'nyuwelcome', 'shanghainoir', 'procgendungeon'];
async function run() {
  require('./speed.cjs').noOtherCapture();
  const run = createRun(process.argv[2] || 'r27-stage-run7', { base: 'http://localhost:3000', only: [], allowAbsent: true });
  const browser = await launch(), rows = [];
  try {
    const page = await open(run, browser, 'V16', 'dark');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const [size, width, height] of [['V16', 1920, 1080], ['V21', 3440, 1440], ['V32', 3840, 1080], ['1366', 1366, 768]]) {
      await page.setViewportSize({ width, height });
      for (const slug of slugs) {
        await load(run, page, '/?record=' + slug);
        await page.waitForSelector('[data-sleeve-insert][data-home="true"]');
        await page.waitForTimeout(200);
        run.renderer ||= await page.locator('.needle-canvas').evaluate(canvas => { const gl = canvas.getContext('webgl2'), ext = gl.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); });
        assert(!/SwiftShader|llvmpipe|software/i.test(run.renderer));
        for (let part = 0; part < 5; part++) {
          await page.locator('[data-sleeve-insert] [role="tab"]').nth(part).click();
          await page.waitForTimeout(160);
          const panel = page.locator('[role="tabpanel"]:visible');
          const dimensions = await panel.evaluate(p => ({ height: p.clientHeight, content: p.scrollHeight, thumb: p.parentElement.dataset.overflow === 'true' }));
          const cuts = [];
          for (const scroll of [0, 120, 300, 1e5]) {
            await panel.evaluate((p, s) => { p.scrollTop = s; }, scroll); await page.waitForTimeout(70);
            const m = await measure(page); cuts.push(...m.cut.map(c => ({ scroll: m.scroll, ...c })));
          }
          const end = await panel.evaluate(p => p.scrollHeight - p.clientHeight - p.scrollTop);
          assert(end <= 2, `${size} ${slug}/${part + 1} must reach the last line`);
          assert.equal(dimensions.thumb, dimensions.content > dimensions.height + 1, `${size} ${slug}/${part + 1} visible thumb`);
          rows.push({ size, slug, part: part + 1, ...dimensions, cuts });
          if (cuts.length) console.log(`FAIL SCROLL ${size} ${slug} ${part + 1}: ${cuts.length} cut lines`);
        }
      }
      console.log(`MATRIX ${size}: ${rows.filter(r => r.size === size && r.content > r.height + 1).map(r => r.slug + '/' + r.part).join(', ')}`);
    }
  } finally {
    await browser.close();
    fs.writeFileSync(path.join(run.out, 'overflow.json'), JSON.stringify(rows, null, 2));
    console.log(`MATRIX ${rows.length} parts; ${rows.filter(r => r.cuts.length).length} cut failures; renderer: ${run.renderer}`);
    console.log('CLOSED run7 browser; connected=' + browser.isConnected());
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
