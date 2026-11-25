// Visitor smoke, local links intercepted before any external destination is opened.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { launch, createRun, withPage, load, frame } = require('./lib.cjs');
const { enter } = require('./stage.cjs');
const { teaReady } = require('./direction13.cjs');
const { tileSheet } = require('./sheets.cjs');
async function run() {
  require('./speed.cjs').noOtherCapture();
  const run = createRun(process.argv[2] || 'r27-stage-run6-visitor-final', { base: 'http://localhost:3000', only: [], allowAbsent: true });
  const lines = [], browser = await launch();
  const check = (name, ok) => { const line = `${ok ? 'PASS' : 'FAIL'} VISITOR ${name}`; lines.push(line); console.log(line); };
  try {
    for (const [theme, width, height] of [['dark', 1920, 1080], ['light', 1920, 1080], ['dark', 1366, 768]]) await withPage(run, browser, 'V16', theme, {}, async page => {
      const label = `${width}-${theme}`, tiles = [];
      await page.setViewportSize({ width, height });
      const take = async name => {
        await page.waitForFunction(() => !document.querySelector('.name-block-greeting span'));
        const file = `${label}-${name}.png`; await frame(run, page, file); tiles.push({ input: path.join(run.out, file), label: `${label} ${name}` });
      };
      try {
        await enter(run, page);
        run.renderer = await page.locator('.needle-canvas').evaluate(canvas => { const gl = canvas.getContext('webgl2'), ext = gl.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); });
        assert(!/SwiftShader|llvmpipe|software/i.test(run.renderer));
        await take('MAIN');
        await page.locator('[data-bar-band="about"]').click(); await teaReady(page); await page.waitForTimeout(250); await take('TEA-1');
        await page.locator('[data-tea-select][aria-current="true"]').focus(); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(1250); await take('TEA-2-arrows');
        check(`${label} arrows reach layer 2`, await page.locator('[data-tea-text]').getAttribute('data-layer') === '2');
        await page.mouse.move(width / 2, height / 2); await page.mouse.wheel(0, 120); await page.waitForTimeout(1250); await take('TEA-3-wheel');
        check(`${label} wheel reaches layer 3`, await page.locator('[data-tea-text]').getAttribute('data-layer') === '3');
        await page.locator('[data-tea-layer="3"] .tea-label').click(); await page.waitForTimeout(1250); await take('TEA-4-click');
        check(`${label} click reaches empty layer 4`, await page.locator('[data-tea-text]').getAttribute('data-layer') === '4');
        await page.locator('[data-tea-layer="4"] button').click(); await page.waitForSelector('[data-shot="MAIN"][data-busy="false"]');
        check(`${label} tea return`, new URL(page.url()).search === '');
        await page.locator('[data-bar-band="ask"]').click(); await page.waitForSelector('[data-ask-phase="ready"][data-busy="false"]');
        await page.locator('[data-question="0"]').hover(); await page.waitForTimeout(450); await page.locator('[data-question="0"]').click(); await page.waitForTimeout(1000); await take('ASK-answer');
        check(`${label} answer opens`, await page.locator('[data-question="0"]').getAttribute('aria-expanded') === 'true');
        const cup = await page.evaluate(() => { const b = window.__nd.scene.objects().find(o => o.name === 'cup').box; return { x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2 }; });
        await page.mouse.click(cup.x, cup.y);
        check(`${label} ASK cup stays inert`, await page.locator('[data-nd-stage]').getAttribute('data-shot') === 'ASK');
        await page.locator('[data-question="own"]').click(); await take('ASK-own');
        check(`${label} own question states unavailable`, await page.getByText('NOT AVAILABLE YET', { exact: true }).isVisible());
        await page.locator('[data-bar-band="contact"]').click(); await page.waitForSelector('[data-contact-card][data-ready="true"]');
        await page.evaluate(() => {
          window.__visitedKeys = []; window.__copied = false;
          Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { window.__copied = true; } } });
          document.addEventListener('click', event => {
            const target = event.target.closest('[data-contact-card] a[data-control]');
            if (target) { event.preventDefault(); window.__visitedKeys.push(target.dataset.control); }
          }, true);
        });
        for (const key of ['1', '2', '3', '4', '5']) {
          await page.keyboard.press(key);
          await page.waitForFunction(() => !document.querySelector('[data-contact-card] [data-pressed]'));
          if (key === '4') {
            await page.getByText('COPIED', { exact: true }).waitFor();
            await take('CONTACT-copy');
          }
        }
        const keys = await page.evaluate(() => ({ links: window.__visitedKeys, copy: window.__copied }));
        assert.deepEqual(keys.links, ['1', '2', '3', '5']);
        check(`${label} keys 1-5 and COPY (destinations stubbed)`, keys.copy);
        await page.locator('[data-eject]').click(); await page.waitForSelector('[data-contact-card][data-ready="false"]', { state: 'attached' });
        check(`${label} eject closes`, !new URL(page.url()).searchParams.has('contact'));
        await page.locator('[data-bar-band="contact"]').click(); await page.waitForSelector('[data-contact-card][data-ready="true"]');
        await page.keyboard.press('Escape'); await page.waitForSelector('[data-contact-card][data-ready="false"]', { state: 'attached' });
        check(`${label} Escape closes`, !new URL(page.url()).searchParams.has('contact'));
        await page.locator('[data-bar-band="projects"]').click(); await page.waitForURL(url => url.pathname === '/projects');
        await page.locator('[data-printed-cover][data-painted="true"]').first().waitFor();
        const record = page.locator('.notes-record-row').nth(3);
        await record.scrollIntoViewIfNeeded(); const scroll = await page.evaluate(() => scrollY);
        await record.click(); await page.waitForSelector('[data-sleeve-insert][data-home="true"]'); await take('SLEEVE');
        await page.keyboard.press('3'); await page.waitForTimeout(700); await take('SLEEVE-part3');
        check(`${label} part change`, new URL(page.url()).searchParams.get('track') === '3');
        // Parts replace the sleeve entry; native Back still returns directly to the list.
        await page.goBack(); await page.waitForURL(url => url.pathname === '/projects');
        await page.locator('.notes-record-row').first().waitFor(); await page.waitForTimeout(150); await take('Back-list');
        check(`${label} list to record and Back restores scroll`, await page.locator('.notes-record-row').count() === 6 && Math.abs(scroll - await page.evaluate(() => scrollY)) <= 1);
        for (const route of ['/about', '/summary', '/projects/songofmaka']) {
          await load(run, page, route); await page.waitForTimeout(700); await take(route.split('/').at(-1));
          check(`${label} ${route} no horizontal overflow`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        }
      } catch (error) { check(`${label} interrupted: ${error.message.split('\n')[0]}`, false); await take('FAIL'); }
      await tileSheet(path.join(run.out, `${label}-visitor.png`), tiles, { tw: 640, th: 360, cols: 3 });
    });
  } finally {
    await browser.close();
    fs.writeFileSync(path.join(run.out, 'checks.txt'), lines.join('\n') + '\n');
    console.log(`renderer: ${run.renderer}`); console.log('CLOSED visitor browser; connected=' + browser.isConnected());
    process.exitCode = lines.some(line => line.startsWith('FAIL ')) ? 5 : 0;
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
