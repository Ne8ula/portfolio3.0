// Owner direction 13: layered tea and the same eight objects at every width.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { THEMES, section, withPage, frame, done, sharp } = require('./lib.cjs');
const { enter } = require('./stage.cjs');
const { tileSheet } = require('./sheets.cjs');
const ids = ['SEQ-tea', 'EX-views', 'EX-contact-320', ...require('./projects-record.cjs').ids];
const views = [['CRATE', '/?view=crate'], ['SLEEVE', '/?record=tencentgames'], ['TEA', '/?about=1'], ['ASK', '/?ask=1'], ['CONTACT', '/?contact=1']];
const widths = [['V16', 1920], ['V21', 2560], ['V32', 3840]];
const teaReady = page => page.waitForFunction(() => {
  const root = document.querySelector('[data-tea-text]');
  return root?.dataset.home === 'true' && root.dataset.layer === '1' && window.__nd?.scene.tea?.().layer === 0 && !window.__nd.scene.busy();
});
async function capture(run, browser) {
  await require('./projects-record.cjs').capture(run, browser);
  const check = (name, ok, detail = '') => {
    const line = `${ok ? 'PASS' : 'FAIL'} D13 ${name} ${detail}`;
    console.log(line); run.notes.push(line);
    fs.appendFileSync(path.join(run.out, 'checks.txt'), line + '\n');
  };
  await section(run, 'SEQ-tea', ['SEQ-tea'], async () => {
    const files = [];
    for (const theme of THEMES) await withPage(run, browser, 'V16', theme, {}, async page => {
      await enter(run, page);
      await page.clock.install(); await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
      const tiles = [];
      const take = async name => {
        const file = `SEQ-tea-${name}-V16-${theme}.png`;
        await frame(run, page, file, { timed: true, sequence: true });
        files.push(file); tiles.push({ input: path.join(run.out, file), label: name });
      };
      check(`tea ${theme} empty at MAIN`, await page.evaluate(() => window.__nd.scene.tea?.().level === 0));
      await take('MAIN');
      await page.locator('[data-bar-band="about"]').click({ force: true });
      await page.clock.runFor(500); await take('0500');
      await page.clock.runFor(1800);
      const ready = await page.evaluate(() => ({ busy: window.__nd.scene.busy(), layer: document.querySelector('[data-tea-text]')?.dataset.layer, home: document.querySelector('[data-tea-text]')?.dataset.home }));
      check(`tea ${theme} ready by 2300ms on layer 1`, !ready.busy && ready.layer === '1' && ready.home === 'true', `busy=${ready.busy} layer=${ready.layer} home=${ready.home}`);
      // Preserve a missed deadline as FAIL, but the ready frame must actually be ready.
      await page.clock.resume(); await teaReady(page);
      await page.waitForFunction(() => document.querySelector('[data-tea-layer="1"]')?.dataset.written !== 'false');
      await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 100));
      await take('ready-1');
      await page.locator('[data-tea-text]').focus(); await page.keyboard.press('ArrowDown');
      await page.clock.runFor(400); await take('sip-0400');
      await page.clock.runFor(1000); await take('layer-2');
      for (const n of [3, 4]) { await page.keyboard.press('ArrowDown'); await page.clock.runFor(1400); await take(`layer-${n}`); }
      check(`tea ${theme} ends at empty layer 4`, await page.evaluate(() => document.querySelector('[data-tea-text]').dataset.layer === '4' && window.__nd.scene.tea().level === 0));
      const file = `SEQ-tea-${theme}.png`;
      await tileSheet(path.join(run.out, file), tiles, { tw: 640, th: 360, cols: 4 }); files.push(file);
    });
    done(run, 'SEQ-tea', files, { how: 'MAIN, held-clock +500, actual ready on layer 1, sip +400, layers 2/3/4; both themes. A missed 2300ms deadline remains FAIL in checks.txt.' });
  });
  await section(run, 'Five views at three widths', ['EX-views'], async () => {
    const files = [];
    for (const theme of THEMES) {
      const tiles = [];
      for (const [view, route] of views) for (const [size, width] of widths) await withPage(run, browser, 'V16', theme, {}, async page => {
        await page.setViewportSize({ width, height: 1080 }); await enter(run, page, route);
        if (view === 'TEA') await teaReady(page);
        if (view === 'CONTACT') await page.waitForSelector('[data-contact-card][data-ready="true"]');
        const file = `EX-views-${view}-${size}-${theme}.png`;
        await frame(run, page, file); files.push(file); tiles.push({ input: path.join(run.out, file), label: `${view} ${size} ${width} x 1080` });
        const objects = await page.evaluate(() => window.__nd.scene.objects?.() ?? []);
        check(`objects ${view} ${size} ${theme} all drawn`, objects.length === 8 && objects.every(o => o.drawn), objects.map(o => `${o.name}=${o.drawn}`).join(' '));
        run.extras.push({ file, objects, of: 'EX-views' });
      });
      const file = `EX-views-${theme}.png`;
      await tileSheet(path.join(run.out, file), tiles, { tw: 768, th: 432, cols: 3 }); files.push(file);
    }
    done(run, 'EX-views', files, { how: 'Five rows CRATE/SLEEVE/TEA/ASK/CONTACT, three columns V16/V21/V32, all 1080 high, one sheet per theme; no neighbour is expected to disappear.' });
  });
  await section(run, 'Contact ready at 320px', ['EX-contact-320'], async () => {
    const files = [];
    for (const theme of THEMES) await withPage(run, browser, 'V16', theme, {}, async page => {
      await enter(run, page, '/?contact=1'); await page.waitForSelector('[data-contact-card][data-ready="true"]');
      const file = `EX-contact-ready-V16-${theme}.png`, tiny = `EX-contact-ready-V16-${theme}-320.png`;
      await frame(run, page, file); await sharp(path.join(run.out, file)).resize({ width: 320 }).png().toFile(path.join(run.out, tiny));
      files.push(file, tiny);
    });
    done(run, 'EX-contact-320', files, { how: 'Five-key cartridge and room, ready, full frame and 320px, dark/light; no mist.' });
  });
}
function selfCheck() {
  require('./projects-record.cjs').selfCheck();
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(views.length * widths.length, 15);
}
module.exports = { ids, capture, selfCheck, teaReady };
