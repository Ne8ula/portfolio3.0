// Local, real-input stage evidence. Reuses :3000 and never changes the scene's appearance.
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const { chromium } = require('@playwright/test');
const sharp = require('sharp');
const { readFacts } = require('../capture-v4/facts.cjs');
const out = path.resolve(__dirname, '../captures/d03c-stage');
const facts = readFacts();
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const changed = async (a, b) => {
  const [x, y] = await Promise.all([a, b].map(file => sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })));
  assert.equal(x.info.width, y.info.width); assert.equal(x.info.height, y.info.height);
  let count = 0;
  for (let i = 0; i < x.data.length; i += 4) if (Math.max(...[0, 1, 2].map(k => Math.abs(x.data[i + k] - y.data[i + k]))) > 8) count++;
  return count / (x.info.width * x.info.height);
};
async function main() {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const report = { renderer: '', captures: [], inputs: [], errors: [], tests: {}, failures: [] };
  const open = async (width = 1920, height = 1080, theme = 'dark', extra = {}) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: extra.reduced ? 'reduce' : 'no-preference', javaScriptEnabled: !extra.noJS });
    await context.addInitScript(({ theme, noGL }) => {
      localStorage.setItem('nd-theme', theme);
      const apply = () => { if (document.documentElement) document.documentElement.dataset.theme = theme; };
      new MutationObserver(apply).observe(document, { childList: true }); apply();
      if (noGL) { const original = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(type, ...args) { return /webgl/.test(type) ? null : original.call(this, type, ...args); }; }
    }, { theme, noGL: !!extra.noGL });
    const page = await context.newPage();
    page.on('pageerror', error => report.errors.push(error.message));
    return page;
  };
  const hide = page => page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  const status = page => page.evaluate(() => {
    const stage = document.querySelector('[data-nd-stage]');
    return { url: location.pathname + location.search, shot: stage?.dataset.shot ?? null, busy: stage?.dataset.busy ?? null, ready: stage?.dataset.ready ?? null, band: document.querySelector('[data-band][aria-pressed="true"]')?.getAttribute('data-band'), cue: document.querySelectorAll('[data-device="cue"]').length };
  });
  const settle = async page => {
    await page.waitForFunction(() => !document.querySelector('[data-nd-stage]') || document.querySelector('[data-nd-stage]').dataset.busy === 'false', null, { timeout: 20000 });
    await sleep(650);
  };
  const load = async (page, url = '/', live = true) => {
    await page.goto(`http://localhost:3000${url}`, { waitUntil: 'networkidle' }); await hide(page);
    if (live) await page.waitForSelector('[data-nd-stage][data-ready="true"]', { timeout: 45000 });
    await settle(page);
  };
  const measure = page => page.evaluate(() => {
    const u = Math.min(innerHeight / 1080, innerWidth / 1500), stage = document.querySelector('[data-nd-stage]');
    const rect = n => { const r = n.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; };
    const visible = n => { const r = n.getBoundingClientRect(), c = getComputedStyle(n); return r.width > 0 && r.height > 0 && c.display !== 'none' && c.visibility === 'visible' && r.bottom > 0 && r.top < innerHeight && !n.closest('[aria-hidden="true"],noscript'); };
    const meets = (a, b, gap = 0) => a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap;
    const groups = [...document.querySelectorAll('[data-layout-group],.notes-sides,.notes-record-index,.notes-theme,.notes-way-back')].filter(visible).map(n => ({ name: n.className, ...rect(n) }));
    const overlaps = groups.flatMap((a, i) => groups.slice(i + 1).filter(b => meets(a, b)).map(b => [a.name, b.name]));
    const solids = window.__nd?.scene.anchors().solids ?? [];
    const clearance = groups.flatMap(a => solids.filter(b => meets(a, b, 16 * u)).map(b => ({ text: a.name, solid: b.name })));
    const targets = [...document.querySelectorAll('a,button,input')].filter(visible).map(n => ({ text: n.textContent.trim(), ...rect(n) }));
    const smallTargets = targets.filter(r => r.width < 43.9 || r.height < 43.9);
    const chrome = groups.filter(g => /notes-(sides|record-index|theme|way-back)/.test(g.name));
    const content = groups.filter(g => /needle-(name|column)/.test(g.name));
    const f1 = chrome.flatMap(a => content.filter(b => meets(a, b, 16 * u)).map(b => [a.name, b.name]));
    const f2 = chrome.filter(b => b.left < Math.max(12, 16 * u) || b.right > innerWidth - Math.max(12, 16 * u) || b.top < Math.max(12, 16 * u));
    return { url: location.pathname + location.search, shot: stage?.dataset.shot, groups, overlaps, clearance, smallTargets, f1, f2, facts: [...document.querySelectorAll('[data-fact]')].filter(visible).map(n => ({ source: n.dataset.fact, text: n.textContent })), horizontalOverflow: document.documentElement.scrollWidth > innerWidth, printing: [...document.querySelectorAll('[class]')].filter(n => /(^|\s)(sheet-edge|perf|bail|stub)(\s|$)/.test(n.className)).length };
  });
  const capture = async (page, name) => {
    await hide(page); const file = `${name}.png`; await page.screenshot({ path: path.join(out, file) });
    const m = await measure(page); m.factsBad = m.facts.filter(f => !facts.strings.has(f.text));
    report.captures.push({ file, ...m }); return path.join(out, file);
  };
  try {
    const probe = await open();
    report.renderer = await probe.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'), ext = gl?.getExtension('WEBGL_debug_renderer_info'); return gl && ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'no renderer'; });
    console.log(report.renderer); await probe.context().close();
    for (const theme of ['dark', 'light']) {
      const page = await open(1920, 1080, theme);
      for (const [shot, url] of [['MAIN', '/'], ['CRATE', '/?view=crate'], ['DECK', '/?record=songofmaka'], ['T1', '/?record=songofmaka&track=1'], ['ASK', '/?ask=1']]) {
        await load(page, url); await capture(page, `${shot}-${theme}-1920`);
      }
      await page.context().close();
    }
    if (!process.argv.includes('--smoke')) {
      for (const [w, h] of [[3840, 1080], [1024, 768]]) {
        const page = await open(w, h);
        for (const [shot, url] of [['MAIN', '/'], ['DECK', '/?record=songofmaka']]) { await load(page, url); await capture(page, `${shot}-dark-${w}`); }
        await page.context().close();
      }
      for (const [name, w, h, options] of [['phone', 390, 844, {}], ['no-webgl', 1920, 1080, { noGL: true }], ['first-paint', 1920, 1080, { noJS: true }]]) {
        const page = await open(w, h, 'dark', options); await load(page, '/', false); await capture(page, name); await page.context().close();
      }
      for (const reduced of [false, true]) {
        const page = await open(1920, 1080, 'dark', { reduced }); await load(page);
        let prior = await capture(page, `road-${reduced}-00-main`), i = 0;
        const step = async (label, act) => {
          const before = await status(page), t = Date.now(); await act(); await settle(page);
          const after = await status(page), file = await capture(page, `road-${reduced}-${String(++i).padStart(2, '0')}-${label}`);
          const share = await changed(prior, file); prior = file;
          report.inputs.push({ reduced, label, before, after, elapsed: Date.now() - t, pixelsChanged: share });
        };
        const point = async name => page.evaluate(name => window.__nd.scene.anchors().objects[name], name);
        await step('click-crate', async () => { const p = await point('crate'); await page.mouse.click(p.x, p.y); });
        await step('choose-sleeve', async () => { const p = await point('sleeveTop-0'); await page.mouse.move(p.x, p.y + 14); await sleep(250); const raised = await point('sleeveTop-0'); await page.mouse.click(raised.x, raised.y + 14); });
        await step('band-down', () => page.keyboard.press('ArrowDown'));
        await step('drop', () => page.keyboard.press('Enter'));
        await step('next-track', () => page.keyboard.press('ArrowRight'));
        await step('back-deck', () => page.keyboard.press('Escape'));
        await step('back-crate', () => page.locator('.notes-way-back a').click());
        await step('back-main', () => page.keyboard.press('Escape'));
        await step('reopen-crate', () => page.keyboard.press('Enter'));
        await step('rechoose', () => page.keyboard.press('Enter'));
        await step('browser-back-crate', () => page.goBack());
        await step('browser-back-main', () => page.goBack());
        await step('ask', () => page.keyboard.press('q'));
        await step('answer', () => page.keyboard.press('Enter'));
        await step('back-questions', () => page.keyboard.press('Escape'));
        for (let n = 0; n < 5; n++) await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Enter'); await page.locator('#needle-question').fill('What would he build next?');
        const requests = []; const watch = r => requests.push(r.url()); page.on('request', watch);
        await step('typed-unavailable', () => page.keyboard.press('Enter')); page.off('request', watch);
        report.inputs.at(-1).requests = requests;
        await page.keyboard.press('Escape');
        await step('direct-record-key', () => page.keyboard.press('1'));
        await step('notes', () => page.keyboard.press('f'));
        await step('notes-back', () => page.keyboard.press('Escape'));
        await page.context().close();
      }
    }
  } catch (error) { report.errors.push(error.stack); }
  const road = report.inputs.filter(i => !i.reduced);
  const by = label => road.find(i => i.label === label);
  const test = (id, pass, evidence) => { report.tests[id] = { pass: !!pass, evidence }; if (!pass) report.failures.push(String(id)); };
  test(9, by('click-crate')?.after.shot === 'CRATE' && by('choose-sleeve')?.after.shot === 'DECK' && by('notes')?.after.url.startsWith('/projects/') && ['click-crate', 'choose-sleeve', 'notes'].every(k => by(k)?.pixelsChanged >= .03), 'Three-input road and >=3% pixel change; obsolete arm-scale clause removed by amendment 01.');
  test(10, report.captures.find(c => c.file === 'MAIN-dark-1920.png') && by('click-crate')?.before.cue === 1 && by('click-crate')?.after.cue === 0, 'Cue count before and after first input.');
  test(11, false, 'Not all hover targets measured; scene callbacks and DOM controls are wired.');
  test(12, false, 'Return exists on stage; all routes and focused-input key isolation not fully measured. Arm scale deleted by amendment 01.');
  test(13, false, 'Plain projects/contact links exist; no-script contact activation not exercised.');
  test(14, by('notes-back')?.after.shot === 'DECK' && by('browser-back-crate')?.after.shot === 'CRATE' && by('browser-back-main')?.after.shot === 'MAIN', 'Native history and in-app return; project page remains external to stage.');
  test(15, false, 'Arrive timing/50ms input not measured.');
  test(16, false, 'Placeholder shake is wired; three placeholder motions not measured.');
  test(22, false, 'Scene has no sleeve-turn or single-flight API; half-time device review incomplete.');
  test(23, false, 'Busy/particle budgets not exhaustively measured.');
  test(24, false, 'Reduced-motion input road captured; equality at +1s for every change not measured.');
  test(25, false, 'Leader wired to stylus and row; final ring and <=4u endpoint check pending.');
  test(26, false, 'Platter-clock API not yet measured against two phase-0.15 captures.');
  test(27, false, 'Pressed and unavailable states captured; scene single does not move to spindle.');
  test('facts', report.captures.every(c => c.factsBad.length === 0), report.captures.filter(c => c.factsBad.length).map(c => ({ file: c.file, bad: c.factsBad })));
  for (const [id, field] of [['overlaps', 'overlaps'], ['solids-16u', 'clearance'], ['F1', 'f1'], ['F2', 'f2'], ['targets-44px', 'smallTargets']]) test(id, report.captures.every(c => c[field].length === 0), report.captures.filter(c => c[field].length).map(c => ({ file: c.file, failures: c[field] })));
  test('no-printing', report.captures.every(c => c.printing === 0), 'DOM scan; images still need human review.');
  fs.writeFileSync(path.join(out, 'checks.json'), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(out, 'input-log.json'), JSON.stringify(report.inputs, null, 2));
  console.log(JSON.stringify({ captures: report.captures.length, inputs: report.inputs.length, errors: report.errors, failures: report.failures }, null, 2));
  await browser.close();
  if (report.errors.length) process.exitCode = 1;
}
main().catch(error => { console.error(error); process.exitCode = 1; });
