// Carried checks: rail movement at narrow widths and a theme change during Arrive.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { launch, SOFTWARE } = require('./lib.cjs');

async function main() {
  const out = path.resolve(__dirname, '../captures/b4-diagnostics');
  fs.mkdirSync(out, { recursive: true });
  const browser = await launch(), checks = [];
  const check = (name, pass, detail) => { checks.push({ name, pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}: ${detail}`); };
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, colorScheme: 'dark' });
    await page.addInitScript(() => {
      const hide = () => { if (!document.documentElement || document.getElementById('capture-hide-dev')) return; const s = document.createElement('style'); s.id = 'capture-hide-dev'; s.textContent = 'nextjs-portal{display:none!important}'; document.documentElement.append(s); };
      new MutationObserver(hide).observe(document, { childList: true, subtree: true }); hide();
    });
    await page.clock.install({ time: new Date(0) });
    await page.clock.pauseAt(new Date(1000));
    await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 1500 && !await page.locator('[data-nd-stage][data-ready="true"][data-busy="true"]').count(); i++) {
      await page.clock.runFor(16); await page.waitForTimeout(16);
    }
    assert.equal(await page.locator('[data-nd-stage][data-ready="true"][data-busy="true"]').count(), 1, 'must switch inside Arrive, not after it');
    const renderer = await page.evaluate(() => { const gl = document.querySelector('.needle-canvas').getContext('webgl2'), ext = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER); });
    console.log(`RENDERER ${renderer}`);
    assert.ok(!SOFTWARE.test(renderer), 'hardware renderer required');
    await page.evaluate(() => {
      const scene = window.__nd.scene, original = scene.setTheme;
      window.__themeCalls = [];
      scene.setTheme = (...args) => { window.__themeCalls.push(args); return original(...args); };
      scene.setWeather('clear', { instant: true });
    });
    // The reported timeout used the capture theme switch, without a click that skips Arrive.
    await page.evaluate(() => { localStorage.setItem('nd-theme', 'light'); document.documentElement.dataset.theme = 'light'; dispatchEvent(new Event('nd-theme')); });
    await page.clock.runFor(5000);
    const result = await page.evaluate(() => ({ busy: document.querySelector('[data-nd-stage]').dataset.busy, theme: document.documentElement.dataset.theme, calls: window.__themeCalls, info: window.__nd.scene.info() }));
    check('theme during Arrive settles within 5s', result.busy === 'false', `busy=${result.busy}; theme=${result.theme}; scene.setTheme calls=${result.calls.length}; info keys=${Object.keys(result.info).join(',')}`);
    const diagnostic = path.join(out, 'arrive-diagnostic.json');
    if (fs.existsSync(diagnostic) && JSON.parse(fs.readFileSync(diagnostic, 'utf8')).busy === 'true') fs.copyFileSync(diagnostic, path.join(out, 'arrive-theme-failed.json'));
    fs.writeFileSync(diagnostic, JSON.stringify({ renderer, ...result }, null, 2));
    if (result.busy === 'false') await page.screenshot({ path: path.join(out, 'arrive-theme-light.png') });
    await page.clock.resume();
    await page.goto('http://localhost:3000/about', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    for (const width of [1024, 767, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const positions = [];
      for (const id of ['desk', 'projects', 'about', 'contact', 'ask']) {
        await page.locator(`[data-bar-band="${id}"]`).hover(); await page.waitForTimeout(400);
        positions.push(await page.evaluate(id => ({ id, y: document.querySelector('.record-bar-rail').getBoundingClientRect().top, pointerY: document.querySelector('[data-pointer]').getBoundingClientRect().top, wordY: document.querySelector(`[data-bar-word="${id}"]`)?.getBoundingClientRect().top }), id));
      }
      const ys = positions.map(p => p.y), shift = Math.max(...ys) - Math.min(...ys);
      check(`rail sideways only at ${width}px`, shift <= 1, `${shift.toFixed(2)}px vertical travel; ${positions.map(p => `${p.id}=${p.y.toFixed(2)}`).join(', ')}`);
      if (width === 390) await page.screenshot({ path: path.join(out, 'rail-390-ask.png') });
    }
    const checksFile = path.join(out, 'checks.json');
    const prior = fs.existsSync(checksFile) ? JSON.parse(fs.readFileSync(checksFile, 'utf8')) : {};
    const history = [...(prior.history ?? (prior.checks ? [{ checks: prior.checks }] : [])), { time: new Date().toISOString(), checks }];
    fs.writeFileSync(checksFile, JSON.stringify({ renderer, checks, history }, null, 2));
    if (checks.some(c => !c.pass)) process.exitCode = 1;
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
