// Focused checks; one browser, the owner's existing server, no speed run.
const fs = require('fs');
const path = require('path');
const { launch } = require('./lib.cjs');
const out = path.resolve(__dirname, '../captures/r27-stage-run4');
fs.mkdirSync(out, { recursive: true });
const checks = [];
const check = (ok, text) => { const row = `${ok ? 'PASS' : 'FAIL'} ${text}`; checks.push(row); console.log(row); };
(async () => {
  const browser = await launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    await context.addInitScript(() => {
      window.__gl = 0;
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(kind, ...args) { if (/webgl/.test(kind)) window.__gl++; return original.call(this, kind, ...args); };
    });
    const page = await context.newPage();
    page.on('pageerror', error => check(false, `pageerror ${error.message}`));
    await page.goto('http://localhost:3000/projects');
    await page.locator('[data-printed-cover][data-painted=true]').first().waitFor();
    await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' });
    check(await page.evaluate(() => !document.querySelector('canvas') && window.__gl === 0), 'A /projects has no canvas or GL before click');
    await page.locator('.notes-record-row').first().click();
    await page.waitForTimeout(500);
    check(await page.evaluate(() => !!document.querySelector('.record-flight canvas') && !document.querySelector('.record-flight img')), 'A travelling cover is freshly painted, not an image');
    await page.screenshot({ path: path.join(out, 'PROJECTS-record-500.png') });
    await page.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.ready === 'true' && !document.querySelector('[data-record-flight]'), { timeout: 25000 });
    await page.waitForFunction(() => window.__nd?.scene.insertHome?.(), { timeout: 10000 });
    const renderer = await page.evaluate(() => { const gl = document.querySelector('.needle-canvas').getContext('webgl2'); return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); });
    console.log('RENDERER ' + renderer); checks.push('RENDERER ' + renderer);
    check(new URL(page.url()).searchParams.has('record'), 'A record arrives at scene URL');
    await page.screenshot({ path: path.join(out, 'PROJECTS-record-ready.png') });
    await page.goBack(); await page.waitForURL('**/projects');
    await page.locator('.notes-record-row').first().waitFor();
    check(await page.locator('.notes-record-row').count() === 6, 'A Back restores the six records');
    await page.goto('http://localhost:3000/?ask=1');
    await page.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.ready === 'true' && document.querySelector('[data-nd-stage]')?.dataset.askPhase === 'ready' && window.__nd?.scene.askReady?.());
    await page.waitForTimeout(150);
    await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' });
    const plate = await page.evaluate(() => {
      const rects = [...document.querySelectorAll('.notes-ask-plate i')].map(n => n.getBoundingClientRect());
      const c = Math.min(1, innerHeight / 1080, innerWidth / 1500), mask = new Uint8Array(innerWidth * innerHeight);
      for (const r of rects) for (let y = Math.max(0, Math.floor(r.top - 16*c)); y < Math.min(innerHeight, r.bottom + 16*c); y++) for (let x = Math.max(0, Math.floor(r.left - 16*c)); x < Math.min(innerWidth, r.right + 16*c); x++) mask[y*innerWidth+x] = 1;
      return { area: mask.reduce((a,b) => a+b,0) / mask.length, count: rects.length, band: getComputedStyle(document.querySelector('.needle-column'), '::before').content };
    });
    check(plate.count > 0 && plate.area <= .14 && plate.band === 'none', `C ASK plate flat area ${(plate.area*100).toFixed(2)}%, ${plate.count} rects; no band`);
    await page.screenshot({ path: path.join(out, 'ASK-V16-dark.png') });
    const inertPoint = await page.evaluate(() => { const b = window.__nd.scene.objects().find(o => o.name === 'cup').box; return { x: (b.left+b.right)/2, y: (b.top+b.bottom)/2 }; });
    await page.mouse.move(inertPoint.x, inertPoint.y); await page.mouse.click(inertPoint.x, inertPoint.y);
    check(await page.locator('[data-bar][data-inert-cue]').count() === 1, 'B actual inert cup click cues the sub line');
    check(await page.locator('[data-nd-stage]').getAttribute('data-shot') === 'ASK' && await page.locator('.needle-canvas').evaluate(n => getComputedStyle(n).cursor === 'default'), 'B inert cup leaves ASK unchanged with arrow cursor');
    await page.waitForTimeout(600);
    check(await page.locator('[data-inert-cue]').count() === 0, 'B cue clears by 600ms');
    for (const theme of ['dark', 'light']) {
      await page.goto('http://localhost:3000/?contact=1');
      await page.evaluate(t => { localStorage.setItem('nd-theme', t); document.documentElement.dataset.theme = t; }, theme);
      await page.waitForFunction(() => document.querySelector('[data-contact-card]')?.dataset.ready === 'true');
      await page.waitForTimeout(250);
      await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' });
      const geometry = await page.evaluate(() => [...document.querySelectorAll('.cartridge-key')].map(key => {
        const r = key.getBoundingClientRect(), css = getComputedStyle(key), side = getComputedStyle(key.querySelector('i'), '::after');
        return { top: r.top, height: r.height, side: parseFloat(side.height), shadow: css.boxShadow, filter: css.filter, gradient: css.backgroundImage };
      }));
      check(geometry.length === 5 && geometry.every(k => k.top === geometry[0].top && k.height === geometry[0].height && k.side === 8 && k.shadow === 'none' && k.filter === 'none' && k.gradient === 'none'), `D ${theme} five raised 8px caps; text faces flat`);
      await page.screenshot({ path: path.join(out, `CONTACT-V16-${theme}.png`) });
    }
    await context.close();
    const reduced = await browser.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
    const cut = await reduced.newPage(); await cut.goto('http://localhost:3000/projects');
    await cut.locator('.notes-record-row').first().focus(); await cut.keyboard.press('Enter');
    await cut.waitForURL('**/projects/*');
    check(!new URL(cut.url()).search && await cut.locator('canvas').count() === 0, 'A reduced motion cuts to plain liner notes');
    await reduced.close();
    const unavailable = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    await unavailable.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(kind, ...args) { return /webgl/.test(kind) ? null : get.call(this, kind, ...args); }; });
    const plain = await unavailable.newPage(); await plain.goto('http://localhost:3000/projects');
    await plain.locator('[data-printed-cover][data-painted=true]').first().waitFor();
    await plain.locator('.notes-record-row').nth(3).click(); await plain.waitForURL('**/projects/*');
    await plain.waitForFunction(() => !document.querySelector('[data-record-flight]'));
    check(await plain.locator('.liner-printed').count() === 1 && await plain.locator('canvas').count() === 0, 'A no WebGL flies to the plain liner cover');
    await unavailable.close();
  } catch (error) { check(false, error.stack); process.exitCode = 1; }
  finally { fs.writeFileSync(path.join(out, 'checks.txt'), checks.join('\n') + '\n', { flag: 'a' }); await browser.close(); console.log('CLOSED run4 browser'); }
})().catch(error => { console.error(error); process.exitCode = 1; });
