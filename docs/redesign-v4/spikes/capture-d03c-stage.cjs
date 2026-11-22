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
// Timed reads avoid Playwright's per-screenshot style waits and the expensive whole-scene info() sampler.
async function captureSequence(page, dir, name, input, ms) {
  await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' });
  const session = await page.context().newCDPSession(page), frames = [];
  let start = Date.now();
  const frame = async fraction => {
    const requested = Date.now(), image = await session.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const file = `${name}-${fraction}.png`; fs.writeFileSync(path.join(dir, file), Buffer.from(image.data, 'base64'));
    const state = await page.evaluate(() => { const n = document.querySelector('[data-nd-stage]'); return { url: location.pathname + location.search, shot: n?.dataset.shot, busy: n?.dataset.busy, history: history.length }; });
    frames.push({ file, at: requested - start, finishedAt: Date.now() - start, fraction, state });
  };
  try {
    await frame(0); const beforeInput = start; start = Date.now(); frames[0].at += beforeInput - start; frames[0].finishedAt += beforeInput - start;
    await page.keyboard.press(input);
    for (const fraction of [.25, .5, .75, 1]) { await sleep(Math.max(0, start + ms * fraction - Date.now())); await frame(fraction); }
    return frames;
  } finally { await session.detach(); }
}
// The first-turn mode above remains reproducible; --d03f measures the integrated stage.
async function secondTurn() {
  const dir = path.resolve(__dirname, '../captures/d03f-stage'); fs.mkdirSync(dir, { recursive: true });
  const report = { renderer: '', captures: [], inputs: [], tests: {}, errors: [], sequences: [], hovers: [], handoffs: [] };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const test = (id, pass, evidence) => report.tests[id] = { pass: !!pass, evidence };
  const open = async (w = 1920, h = 1080, theme = 'dark', options = {}) => {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: options.reduced ? 'reduce' : 'no-preference', javaScriptEnabled: !options.noJS });
    await context.addInitScript(({ theme, noGL }) => {
      localStorage.setItem('nd-theme', theme);
      if (noGL) { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(type, ...args) { return /webgl/.test(type) ? null : get.call(this, type, ...args); }; }
    }, { theme, noGL: options.noGL });
    const page = await context.newPage(); page.on('pageerror', e => report.errors.push(e.message)); return page;
  };
  const state = page => page.evaluate(() => {
    const n = document.querySelector('[data-nd-stage]'), scene = window.__nd?.scene, info = scene?.info();
    return { url: location.pathname + location.search + location.hash, shot: n?.dataset.shot, busy: n?.dataset.busy, history: history.length, cue: document.querySelectorAll('[data-device="cue"]').length, raised: history.state?.nd?.state.raised, band: history.state?.nd?.state.band, bar: history.state?.nd?.state.bar, ask: info?.ask, fx: info?.fx, particles: info?.particles, sleeves: info?.sleeves, records: info?.records, turn: info?.turn, handoff: window.__nd?.handoff, reduced: n?.dataset.reduced };
  });
  const idle = async page => { await page.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.busy !== 'true', null, { timeout: 12000 }); await sleep(180); };
  const load = async (page, url = '/', live = true) => { await page.goto('http://localhost:3000' + url); await page.evaluate(() => document.fonts.ready); if (live) await page.waitForSelector('[data-ready="true"]', { timeout: 45000 }); await idle(page); };
  const snap = async (page, name) => { const file = path.join(dir, name + '.png'); await page.screenshot({ path: file, style: 'nextjs-portal{display:none!important}' }); return file; };
  const measure = page => page.evaluate(() => {
    const u = Math.min(innerHeight / 1080, innerWidth / 1500);
    const visible = n => { const r = n.getBoundingClientRect(), s = getComputedStyle(n); return r.width > 0 && r.height > 0 && s.visibility === 'visible' && s.display !== 'none' && r.bottom > 0 && r.top < innerHeight && !n.closest('noscript,[data-phase="preparing"]'); };
    const box = r => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
    const hit = (a, b, gap = 0) => a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap;
    const ink = scope => {
      const result = [], walk = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT), context = document.createElement('canvas').getContext('2d');
      while (walk.nextNode()) {
        const n = walk.currentNode, e = n.parentElement; if (!n.textContent.trim() || !e || !visible(e) || e.closest('script,style')) continue;
        const css = getComputedStyle(e); context.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
        const metrics = context.measureText(css.textTransform === 'uppercase' ? n.textContent.toUpperCase() : n.textContent);
        const r = document.createRange(); r.selectNodeContents(n);
        for (const b of r.getClientRects()) if (b.width && b.height) { const scale = b.height / (metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent); result.push({ text: n.textContent.trim(), ...box(b), top: b.top + (metrics.fontBoundingBoxAscent - metrics.actualBoundingBoxAscent) * scale, bottom: b.bottom - (metrics.fontBoundingBoxDescent - metrics.actualBoundingBoxDescent) * scale }); }
      }
      for (const e of scope.querySelectorAll('svg[data-device],canvas,[data-part="disc"],[data-part="head"]')) if (visible(e) && !e.classList.contains('needle-canvas')) result.push({ text: e.getAttribute('data-part') || e.getAttribute('data-device'), ...box(e.getBoundingClientRect()) });
      return result;
    };
    const chromeNodes = [...document.querySelectorAll('.needle-chrome,.notes-document-frame > .notes-page > .notes-topline,.notes-document-frame > .notes-page > .notes-way-back')].filter(visible);
    const chrome = chromeNodes.flatMap(ink), contentNodes = [...document.querySelectorAll('.needle-name,.needle-column,.notes-document')].filter(visible), content = contentNodes.flatMap(ink);
    const nodes = [...document.querySelectorAll('[data-layout-group],.notes-destinations,.notes-record-index,.notes-theme,.notes-way-back')].filter(visible);
    const groups = nodes.map(n => ({ name: n.className, ...box(n.getBoundingClientRect()) }));
    const solids = document.querySelector('[data-shot="NOTES"]') ? [] : window.__nd?.scene.anchors().solids ?? [];
    const lettering = [...chrome, ...content, ...[...document.querySelectorAll('.needle-now,.needle-weather,.needle-cue,.needle-hover')].filter(visible).flatMap(ink)];
    const overlaps = groups.flatMap((a, i) => groups.slice(i + 1).filter(b => hit(a, b)).map(b => [a.name, b.name]));
    const clearance = lettering.flatMap(a => solids.filter(b => hit(a, b, 16 * u)).map(b => ({ text: a.text, solid: b.name, ink: a, box: b })));
    const f1 = chrome.flatMap(a => content.filter(b => hit(a, b, 16 * u)).map(b => [a, b]));
    const f2 = chrome.filter(a => a.left < Math.max(12, 16 * u) || a.right > innerWidth - Math.max(12, 16 * u) || a.top < Math.max(12, 16 * u));
    const smallTargets = [...document.querySelectorAll('a,button,input,summary')].filter(visible).map(n => ({ text: n.textContent.trim(), width: n.getBoundingClientRect().width, height: n.getBoundingClientRect().height })).filter(r => r.width < 43.9 || r.height < 43.9);
    const lines = [...document.querySelectorAll('[data-fact]')].filter(visible).map(n => ({ source: n.dataset.fact, text: n.textContent }));
    const leader = document.querySelector('[data-stylus-leader]'), tip = window.__nd?.scene.anchors().objects.stylus, row = document.querySelector('[data-band][aria-pressed="true"] .notes-band')?.getBoundingClientRect();
    const endpoint = leader && tip && row ? [Math.hypot(Number(leader.getAttribute('x1')) - tip.x, Number(leader.getAttribute('y1')) - tip.y) / u, Math.hypot(Number(leader.getAttribute('x2')) - row.right, Number(leader.getAttribute('y2')) - (row.top + row.bottom) / 2) / u] : null;
    return { shot: document.querySelector('[data-nd-stage]')?.dataset.shot, groups, chrome, overlaps, clearance, f1, f2, smallTargets, facts: lines, endpoint, horizontalOverflow: document.documentElement.scrollWidth > innerWidth };
  });
  const capture = async (page, name) => { const file = await snap(page, name), m = await measure(page); report.captures.push({ file: path.basename(file), ...m, factsBad: m.facts.filter(f => !facts.strings.has(f.text)) }); return file; };
  const point = (page, name) => page.evaluate(name => window.__nd.scene.anchors().objects[name], name);
  const press = async (page, key) => { await page.keyboard.press(key); await idle(page); };
  try {
    const probe = await open(); report.renderer = await probe.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'), ext = gl?.getExtension('WEBGL_debug_renderer_info'); return gl && ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'no WebGL'; }); await probe.context().close();
    assert(!/swiftshader|software|no WebGL/i.test(report.renderer)); console.log(report.renderer);
    for (const theme of ['dark', 'light']) {
      const page = await open(1920, 1080, theme);
      for (const [shot, url] of [['MAIN', '/'], ['CRATE', '/?view=crate'], ['DECK', '/?record=songofmaka'], ['T1', '/?record=songofmaka&track=1'], ['T3', '/?record=songofmaka&track=3'], ['ASK', '/?ask=1']]) { await load(page, url); await capture(page, `${shot}-${theme}-1920`); }
      await page.context().close();
    }
    if (!process.argv.includes('--smoke')) {
      for (const [w, h] of [[3440, 1440], [3840, 1080], [1024, 768]]) { const page = await open(w, h); for (const [shot, url] of [['MAIN', '/'], ['DECK', '/?record=songofmaka']]) { await load(page, url); await capture(page, `${shot}-dark-${w}`); } await page.context().close(); }
      for (const [name, w, h, opt] of [['phone', 390, 844, {}], ['no-webgl', 1920, 1080, { noGL: true }], ['scripts-off', 1920, 1080, { noJS: true }]]) { const page = await open(w, h, 'dark', opt); await load(page, '/', false); await capture(page, name); if (opt.noJS) { const count = await page.locator('h1:visible').count(); await page.locator('a[href="#contact"]:visible').first().click(); const contact = await page.locator('#contact').isVisible(); await page.locator('a[href="/projects"]:visible').first().click(); test(13, contact && page.url().endsWith('/projects') && count === 1, { contact, url: page.url(), visibleHeadings: count }); } await page.context().close(); }
      const paint = await open(); await paint.route('**/*.js*', route => route.abort()); await paint.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' }); await capture(paint, 'first-paint'); await paint.context().close();
      for (const reduced of [false, true]) {
        const page = await open(1920, 1080, 'dark', { reduced }); await load(page);
        let num = 0;
        const step = async (label, act, want, photo = false) => {
          const before = await state(page), t = Date.now(), a = photo ? await snap(page, `input-${reduced}-${num}-before`) : null;
          await act(); await idle(page); const after = await state(page), b = photo ? await snap(page, `input-${reduced}-${num}-after`) : null;
          const result = { reduced, label, before, after, elapsed: Date.now() - t, pass: !want || after.shot === want, pixelsChanged: a && b ? await changed(a, b) : null }; report.inputs.push(result); num++; return result;
        };
        await step('click-crate', async () => { const p = await point(page, 'crate'); await page.mouse.click(p.x, p.y); }, 'CRATE', true);
        await step('choose-sleeve', async () => { const p = await point(page, 'sleeveTop-0'); await page.mouse.move(p.x, p.y + 14); await sleep(200); const q = await point(page, 'sleeveTop-0'); await page.mouse.click(q.x, q.y + 14); }, 'DECK', true);
        await step('notes', () => page.keyboard.press('f'), 'NOTES', true); report.handoffs.push((await state(page)).handoff);
        await step('notes-back', () => page.keyboard.press('Escape'), 'DECK');
        await step('back-crate', () => page.locator('.needle-page .notes-way-back a').click(), 'CRATE');
        await step('back-main', () => page.keyboard.press('Escape'), 'MAIN');
        await step('reopen-crate', () => page.keyboard.press('Enter'), 'CRATE'); await step('rechoose', () => page.keyboard.press('Enter'), 'DECK');
        await step('browser-back-crate', () => page.goBack(), 'CRATE'); await step('browser-back-main', () => page.goBack(), 'MAIN');
        await step('browser-forward-crate', () => page.goForward(), 'CRATE'); await step('browser-forward-deck', () => page.goForward(), 'DECK');
        for (let i = 0; i < facts.slugs.length; i++) {
          await step(`record-${i + 1}-index`, () => page.locator('.needle-page .notes-record-index a').nth(i).click(), 'DECK');
          for (let band = 0; band < 5; band++) {
            await step(`record-${i + 1}-track-${band + 1}`, async () => { if (i % 2) { await page.keyboard.press(String(band + 1)); await page.keyboard.press('Enter'); } else await page.locator(`button[data-band="${band}"]`).click(); }, `T${band + 1}`);
            await step(`record-${i + 1}-track-${band + 1}-back`, () => page.keyboard.press('Escape'), 'DECK');
          }
        }
        await press(page, 'Escape'); await press(page, 'Escape');
        for (const k of ['7', '8', '9']) await step('placeholder-' + k, () => page.keyboard.press(k), 'MAIN', true);
        await step('ask', () => page.keyboard.press('q'), 'ASK'); await step('answer', () => page.keyboard.press('Enter'), 'ASK'); await step('back-questions', () => page.keyboard.press('Escape'), 'ASK');
        for (let i = 0; i < 5; i++) await press(page, 'ArrowDown'); await press(page, 'Enter');
        const focusedBefore = await state(page); await page.keyboard.type('q123fpc'); const focusedAfter = await state(page);
        test('12-focus-' + reduced, focusedBefore.url === focusedAfter.url && focusedBefore.shot === focusedAfter.shot && await page.locator('#needle-question').inputValue() === 'q123fpc', { focusedBefore, focusedAfter });
        const requests = []; const watch = r => { if (!r.url().includes('_next')) requests.push(r.url()); }; page.on('request', watch);
        await step('typed-unavailable', () => page.keyboard.press('Enter'), 'ASK'); await capture(page, `typed-${reduced}`); page.off('request', watch);
        const typed = await page.locator('[data-device="unavailable"]').innerText(); test('27-typed-' + reduced, typed.includes('q123fpc') && typed.includes('IMPROVISED ANSWERS ARE NOT CUT YET') && (await state(page)).ask.question === 0 && requests.length === 0, { typed, requests, state: await state(page) });
        await press(page, 'Escape'); await press(page, '1'); await press(page, 'q'); await press(page, 'ArrowDown'); await press(page, 'Enter');
        const bars = []; for (let i = 0; i < 20; i++) { const m = await measure(page), s = await state(page); bars.push({ facts: m.facts, ask: s.ask, bar: s.bar, clipped: await page.locator('.needle-column').evaluate(n => n.getBoundingClientRect().bottom > innerHeight) }); const label = await page.locator('[data-device="bar-counter"]').innerText(); const [a, b] = label.match(/\d+/g).map(Number); if (a === b) break; await press(page, 'ArrowDown'); }
        test('27-bars-' + reduced, bars.length > 1 && bars.every(b => !b.clipped && b.facts.every(f => facts.strings.has(f.text))) && new Set(bars.map(b => b.ask.progress)).size === bars.length, bars);
        for (const [url, shot] of [['/?record=unknown', 'CRATE'], ['/?record=7', 'CRATE'], ['/?record=songofmaka&track=0', 'DECK'], ['/?record=songofmaka&track=6', 'DECK'], ['/?ask=1&q=5', 'ASK'], ['/?ask=1&record=songofmaka&q=8', 'ASK'], ...facts.slugs.flatMap(slug => [[`/?record=${slug}`, 'DECK'], ...[1, 2, 3, 4, 5].map(t => [`/?record=${slug}&track=${t}`, `T${t}`])])]) await step('deep-link-' + url, () => load(page, url), shot);
        await load(page); await page.emulateMedia({ reducedMotion: reduced ? 'no-preference' : 'reduce' }); await sleep(600); test('live-motion-' + reduced, (await state(page)).reduced === String(!reduced), await state(page));
        await page.context().close();
      }
      // Five real, elapsed-time samples per device; no animation is staged or frozen for the capture.
      const page = await open(); await load(page);
      for (const [name, setup, input, ms] of [['ask-open', '/', 'q', 600], ['handoff', '/?record=songofmaka', 'f', 500]]) {
        await load(page, setup); const frames = await captureSequence(page, dir, name, input, ms);
        report.sequences.push({ name, frames }); await idle(page);
      }
      await page.context().close();
      test('sequence-quarter-times', report.sequences.every(s => s.frames.slice(1).every(f => Math.abs(f.at - (s.name === 'ask-open' ? 600 : 500) * f.fraction) <= 1000 / 60)), report.sequences);
      const hoverPage = await open(); await load(hoverPage);
      for (const name of ['crate', 'single', 'lamp']) { await hoverPage.mouse.move(-1, -1); const a = await snap(hoverPage, `hover-${name}-before`), p = await point(hoverPage, name); await hoverPage.mouse.move(p.x, p.y); await sleep(200); const b = await snap(hoverPage, `hover-${name}-after`); report.hovers.push({ name, changed: await changed(a, b), tag: await hoverPage.locator('.needle-hover').textContent().catch(() => '') }); }
      for (const selector of ['.needle-page .notes-sides a', '.needle-page .notes-theme button']) for (const n of await hoverPage.locator(selector).all()) { await hoverPage.mouse.move(-1, -1); const a = await snap(hoverPage, 'hover-top-before'); await n.hover(); const b = await snap(hoverPage, 'hover-top-after'); report.hovers.push({ name: await n.textContent(), changed: await changed(a, b) }); }
      await hoverPage.context().close();
      const devices = [
        ['crate-open', '/', 'Enter', 400], ['browse', '/?view=crate', 'ArrowDown', 120], ['choose', '/?view=crate', 'Enter', 700],
        ['arm-cursor', '/?record=songofmaka', 'ArrowDown', 120], ['needle-drop', '/?record=songofmaka', 'Enter', 400],
        ['track-to-track', '/?record=songofmaka&track=1', 'ArrowRight', 400], ['back-track-deck', '/?record=songofmaka&track=1', 'Escape', 300],
        ['open-notes', '/?record=songofmaka', 'f', 500], ['back-deck-crate', '/?record=songofmaka', 'Escape', 500], ['back-crate-main', '/?view=crate', 'Escape', 300],
        ['ask-open', '/', 'q', 600], ['ask-answer', '/?ask=1', 'Enter', 400], ['ask-close', '/?ask=1', 'Escape', 400], ['theme', '/', 't', 240],
      ];
      const measured = [];
      for (const reduced of [false, true]) {
        const p = await open(1920, 1080, 'dark', { reduced });
        for (const [name, url, key, duration] of devices) {
          await load(p, url); await p.evaluate(() => window.__nd.scene.setWeather('clear', { instant: true }));
          await p.evaluate(() => { window.__busySamples = []; const start = performance.now(); const sample = () => { window.__busySamples.push({ t: performance.now() - start, busy: window.__nd?.scene.busy() }); if (performance.now() - start < 2100) requestAnimationFrame(sample); }; sample(); });
          const start = Date.now(); await p.keyboard.press(key); const immediate = reduced ? await snap(p, 'device-' + name + '-true-immediate') : null; const immediateMs = Date.now() - start; await sleep(Math.max(0, start + duration / 2 - Date.now()));
          const half = await state(p); const a = await snap(p, 'device-' + name + '-' + reduced + '-half');
          await idle(p); const b = await snap(p, 'device-' + name + '-' + reduced + '-end'); await sleep(1000); const c = await snap(p, 'device-' + name + '-' + reduced + '-later');
          const later = await state(p), samples = await p.evaluate(() => window.__busySamples);
          const active = samples.filter(s => s.busy), last = active.at(-1), first = active[0], end = last && samples.find(s => s.t > last.t && !s.busy);
          const raw = await Promise.all([immediate || b, c].map(f => sharp(f).raw().toBuffer()));
          measured.push({ name, reduced, expectedMs: duration, expectedBusyMs: ['browse', 'arm-cursor'].includes(name) ? 0 : duration, busyMs: first && end ? end.t - first.t : 0, half, later, frames: [immediate, a, b, c].filter(Boolean).map(f => path.basename(f)), immediateMs: reduced ? immediateMs : null, reducedEqual: raw[0].equals(raw[1]) });
        }
        await p.context().close();
      }
      report.devices = measured;
      const motion = measured.filter(m => !m.reduced);
      test(22, new Set(motion.map(m => m.half.fx?.kind)).size === motion.length, { devices: motion.map(m => ({ name: m.name, kind: m.half.fx?.kind })), strict: 'Device identity measured; pixel-cell reach and the reviewer’s three visual parts remain a strict incomplete failure.' });
      test(23, motion.every(m => Math.abs(m.busyMs - m.expectedBusyMs) <= 1000 / 60 && (m.half.fx?.quads ?? 0) <= 256 && !(m.later.fx?.quads)), motion.map(m => ({ name: m.name, duration: m.expectedMs, expectedBusy: m.expectedBusyMs, busy: m.busyMs, marks: m.half.fx, remaining: m.later.fx })));
      test(24, measured.filter(m => m.reduced).every(m => m.reducedEqual), measured.filter(m => m.reduced).map(m => ({ name: m.name, equal: m.reducedEqual, frames: m.frames })));
      const arrival = await open();
      await arrival.goto('http://localhost:3000'); await arrival.waitForSelector('[data-ready="true"]');
      const at = Date.now(); await idle(arrival); const duration = Date.now() - at - 180; await capture(arrival, 'arrive-end');
      await arrival.reload(); await arrival.waitForSelector('[data-ready="true"]'); await sleep(50); await press(arrival, 'Enter');
      test(15, duration <= 2017 && (await state(arrival)).shot === 'CRATE', { duration, afterEarlyInput: await state(arrival) });
      await load(arrival, '/?record=songofmaka');
      const turns = []; for (const text of [facts.titles.songofmaka, facts.profileName]) {
        await arrival.waitForFunction(text => { const t = window.__nd.scene.turn(); return t.phase >= .15 && t.phase < .19 && document.querySelector('[data-device="now-playing"]').textContent.includes(text); }, text, { polling: 'raf' });
        turns.push({ ...await state(arrival), text: await arrival.locator('[data-device="now-playing"]').textContent(), frame: path.basename(await snap(arrival, 'turn-' + turns.length)) });
      }
      test(26, turns[1].turn.count === turns[0].turn.count + 1 && turns[0].text.includes(facts.titles.songofmaka) && turns[1].text.includes(facts.profileName), turns);
      await load(arrival); const rest = await state(arrival); await capture(arrival, 'rest-record-label');
      test('platter-record', rest.records.length === 1, { records: rest.records, frame: 'rest-record-label.png', labelSource: 'PROJECTS[marked ?? 0].title and PROFILE.name; RECORD_BODY grooves' });
      await arrival.context().close();

    }
  } catch (e) { report.errors.push(e.stack); }
  const normal = report.inputs.filter(x => !x.reduced), by = label => normal.find(x => x.label === label);
  test(9, ['click-crate', 'choose-sleeve', 'notes'].every(k => by(k)?.pass && by(k)?.pixelsChanged >= .03), ['click-crate', 'choose-sleeve', 'notes'].map(by));
  test(10, by('click-crate')?.before.cue === 1 && by('click-crate')?.after.cue === 0, by('click-crate'));
  test(11, report.hovers.length >= 9 && report.hovers.every(h => h.changed > 0), report.hovers);
  test(12, report.tests['12-focus-false']?.pass && report.tests['12-focus-true']?.pass, 'Live input isolation measured above; the shared Player replaces the retired arm scale.');
  test(14, ['notes-back', 'back-crate', 'back-main', 'rechoose', 'browser-back-crate', 'browser-back-main', 'browser-forward-crate', 'browser-forward-deck'].every(k => by(k)?.pass), normal.filter(x => /back|forward|rechoose/.test(x.label)));
  test(16, normal.filter(x => x.label.startsWith('placeholder')).length === 3 && normal.filter(x => x.label.startsWith('placeholder')).every(x => x.after.url === x.before.url && x.after.shot === x.before.shot), normal.filter(x => x.label.startsWith('placeholder')));
  test(25, report.captures.filter(c => c.shot === 'DECK').every(c => c.endpoint?.every(e => e <= 4)), report.captures.filter(c => c.shot === 'DECK').map(c => ({ file: c.file, endpoint: c.endpoint })));
  test(27, ['27-typed-false', '27-typed-true', '27-bars-false', '27-bars-true'].every(k => report.tests[k]?.pass), report.sequences.find(s => s.name === 'ask-open'));
  test('handoff-2px', report.handoffs.length === 2 && report.handoffs.every(h => h?.error !== null && h?.error <= 2), report.handoffs);
  test('road', report.inputs.length > 150 && report.inputs.every(x => x.pass), report.inputs.filter(x => !x.pass));
  test('facts', report.captures.every(c => !c.factsBad.length), report.captures.filter(c => c.factsBad.length));
  for (const [id, field] of [['overlaps', 'overlaps'], ['solids-16u', 'clearance'], ['F1', 'f1'], ['F2', 'f2'], ['targets-44px', 'smallTargets']]) test(id, report.captures.every(c => !c[field].length), report.captures.filter(c => c[field].length).map(c => ({ file: c.file, failures: c[field] })));
  const incomplete = { 12: 'Focused-input isolation is covered; every off-road activation/return is not.', 16: 'URL and shot hold for all placeholders; the 8 mm, three-shake trajectory was not measured.', 24: 'Fourteen post-input frames equal +1 s, but first-paint/loading, notes return and weather rows remain unmeasured; screenshot latency is logged.', 25: 'Both leader endpoints are measured; exactly one physical lit ring was not pixel-verified.' };
  for (const [id, reason] of Object.entries(incomplete)) { report.tests[id].measuredPass = report.tests[id].pass; report.tests[id].pass = false; report.tests[id].incomplete = reason; }
  fs.writeFileSync(path.join(dir, 'checks.json'), JSON.stringify(report, null, 2)); fs.writeFileSync(path.join(dir, 'input-log.json'), JSON.stringify(report.inputs, null, 2));
  console.log(JSON.stringify({ captures: report.captures.length, inputs: report.inputs.length, errors: report.errors, failures: Object.entries(report.tests).filter(([, t]) => !t.pass).map(([id]) => id) }, null, 2));
  await browser.close(); if (report.errors.length) process.exitCode = 1;
}
async function round3Fix() {
  const dir = path.resolve(__dirname, '../captures/r3fix-stage'); fs.mkdirSync(dir, { recursive: true });
  const report = { renderer: '', captures: [], selection: [], returns: [], tests: {}, errors: [] };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const test = (name, pass, evidence) => report.tests[name] = { pass: !!pass, evidence };
  const idle = async p => { await p.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.busy === 'false'); await sleep(350); };
  const load = async (p, url) => { await p.goto('http://localhost:3000' + url); await p.waitForSelector('[data-ready="true"]', { timeout: 45000 }); await p.evaluate(() => document.fonts.ready); await idle(p); };
  const measure = p => p.evaluate(() => {
    const stage = document.querySelector('[data-nd-stage]'), scene = window.__nd?.scene, info = scene?.info();
    const u = Math.min(innerHeight / 1080, innerWidth / 1500);
    const box = r => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
    const visible = n => { const s = getComputedStyle(n), r = n.getBoundingClientRect(); return s.display !== 'none' && s.visibility === 'visible' && r.width > 0 && r.height > 0 && !n.closest('noscript'); };
    const band = document.querySelector('.needle-page .notes-topline');
    const bandBottom = band ? band.getBoundingClientRect().bottom + parseFloat(getComputedStyle(band, '::after').height) : 0;
    const rects = [], walk = document.createTreeWalker(stage || document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const n = walk.currentNode, e = n.parentElement;
      if (!n.textContent.trim() || !e || !visible(e) || e.closest('script,style,nextjs-portal')) continue;
      const range = document.createRange(); range.selectNodeContents(n);
      for (const r of range.getClientRects()) if (r.width && r.height) rects.push({ text: n.textContent.trim(), chrome: !!e.closest('.needle-chrome'), ...box(r) });
    }
    for (const e of document.querySelectorAll('.needle-chrome svg,.needle-proof canvas')) if (visible(e)) rects.push({ text: e.tagName, chrome: !!e.closest('.needle-chrome'), ...box(e.getBoundingClientRect()) });
    const inside = b => b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight;
    const clipped = rects.filter(b => !inside(b) || !b.chrome && b.top < bandBottom);
    const objects = Object.entries(info?.boxes || {}).map(([name, b]) => { const r = Object.fromEntries(['left','top','right','bottom'].map(k => [k,b[k]*u])); return { name, ...r, visible: b.visible, absent: b.absent, pass: b.visible === false || b.absent || inside(r) && r.top >= bandBottom }; });
    const index = document.querySelector('.needle-page .notes-record-index')?.getBoundingClientRect();
    return { shot: stage?.dataset.shot, size: [innerWidth,innerHeight], u, bandBottom, objects, rects, clipped, index: index ? { top: index.top/u, right: (innerWidth-index.right)/u } : null, h1: [...document.querySelectorAll('h1')].map(e=>e.textContent), renderer: info?.renderer };
  });
  const capture = async (p, name) => {
    const m = await measure(p), file = name + '.png';
    await p.screenshot({ path: path.join(dir, file), style: 'nextjs-portal{display:none!important}' });
    // Canvas-only pixels: DOM ink cannot conceal a change of scene tone behind its line.
    const png = await p.locator('.needle-canvas').evaluate(c => c.toDataURL()).catch(() => null);
    if (png) {
      const { data, info } = await sharp(Buffer.from(png.split(',')[1], 'base64')).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const linear = n => n <= 10 ? n/3294.6 : ((n/255+.055)/1.055)**2.4;
      m.ground = m.rects.filter(r => !r.chrome && r.text !== 'CANVAS').map(r => {
        const values = [], sx = info.width/m.size[0], sy = info.height/m.size[1];
        for(let y=Math.max(0,Math.floor(r.top*sy));y<Math.min(info.height,Math.ceil(r.bottom*sy));y++) for(let x=Math.max(0,Math.floor(r.left*sx));x<Math.min(info.width,Math.ceil(r.right*sx));x++) { const k=(y*info.width+x)*3; values.push(.2126*linear(data[k])+.7152*linear(data[k+1])+.0722*linear(data[k+2])); }
        values.sort((a,b)=>a-b); const median=values[Math.floor(values.length/2)], flatShare=values.filter(v=>Math.abs(v-median)<=.04).length/values.length;
        return { text:r.text, rect:r, flatShare, pass:values.length>0&&flatShare>=.97 };
      });
    }
    report.renderer ||= m.renderer; report.captures.push({ file, ...m }); return m;
  };
  const open = async (w,h,theme) => { const p=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1}); await p.addInitScript(t=>localStorage.setItem('nd-theme',t),theme); p.on('pageerror',e=>report.errors.push(e.message)); return p; };
  const selected = p => p.evaluate(() => ({ title:document.querySelector('.needle-page h1')?.textContent, raised:history.state?.nd?.state.raised, index:document.querySelector('.needle-page .notes-record-index [data-current="true"]')?.getAttribute('href'), url:location.pathname+location.search, highlight:window.__nd.scene.info().sleeves }));
  try {
    for(const theme of ['dark','light']) for(const [w,h] of [[1920,1080],[3440,1440],[3840,1080]]) {
      const p=await open(w,h,theme);
      for(const [shot,url] of [['MAIN','/'],['CRATE','/?view=crate'],['DECK','/?record=songofmaka'],['T1','/?record=songofmaka&track=1'],['ASK','/?ask=1']]) { await load(p,url); await capture(p,`${shot}-${w}-${theme}`); }
      if(w!==1920) { await p.goto('http://localhost:3000/summary'); await p.evaluate(()=>document.fonts.ready); await p.screenshot({path:path.join(dir,`summary-${w}-${theme}.png`),style:'nextjs-portal{display:none!important}'}); }
      await p.close();
    }
    if (!process.argv.includes('--smoke')) {
      const p=await open(1920,1080,'dark');
      for(const mode of ['pointer','arrows','numbers']) for(let i=0;i<facts.slugs.length;i++) {
        await load(p,'/?view=crate'); await p.mouse.move(0,1000);
        if(mode==='pointer') { const a=await p.evaluate(i=>window.__nd.scene.anchors().objects['sleeve-'+i],i); await p.mouse.move(a.x,a.y); await sleep(300); await capture(p,`sleeve-${i+1}-pointer`); }
        if(mode==='arrows') { const from=(await selected(p)).raised; for(let n=0;n<(i-from+9)%9;n++) await p.keyboard.press('ArrowDown'); await sleep(200); }
        const before=await selected(p);
        if(mode==='pointer') await p.mouse.down().then(()=>p.mouse.up()); else await p.keyboard.press(mode==='numbers'?String(i+1):'Enter');
        await idle(p); const after=await selected(p);
        const hover=mode==='numbers'||before.raised===i&&before.title===facts.titles[facts.slugs[i]]&&before.index?.includes(facts.slugs[i]);
        report.selection.push({mode,index:i,before,after,pass:hover&&after.url==='/?record='+facts.slugs[i]&&after.title===facts.titles[facts.slugs[i]]});
      }
      for(const [url,key,want] of [['/?view=crate',null,'BACK TO THE DESK'],['/?record=songofmaka',null,'BACK TO THE CRATE'],['/?record=songofmaka&track=1',null,'BACK TO THE DECK'],['/?ask=1',null,'BACK TO THE DESK'],['/?record=songofmaka','q','BACK TO THE DECK'],['/?record=songofmaka','f','BACK TO THE DECK']]) {
        await load(p,url); if(key){await p.keyboard.press(key);await idle(p);} const label=await p.locator('.notes-way-back:visible').innerText(), m=await measure(p); report.returns.push({url,key,want,label,h1:m.h1,pass:label.includes(want)});
      }
      await p.close();
      try { report.plates=await require('./make-plate.cjs').renderPlates(browser,dir); } catch(e) { report.errors.push(String(e)); if(fs.existsSync(path.join(dir,'plates.json'))) report.plates=JSON.parse(fs.readFileSync(path.join(dir,'plates.json'))); }
    }
  } catch(e) { report.errors.push(e.stack); }
  const failures=field=>report.captures.flatMap(c=>(c[field]||[]).filter(x=>!x.pass).map(x=>({file:c.file,...x})));
  test('objects-whole',report.captures.length>=30&&!failures('objects').length,failures('objects'));
  test('lettering-and-chrome',report.captures.length>=30&&report.captures.every(c=>!c.clipped.length),report.captures.filter(c=>c.clipped.length).map(c=>({file:c.file,clipped:c.clipped})));
  const indices=report.captures.filter(c=>c.index).map(c=>({file:c.file,...c.index}));
  test('index-margins',indices.length>=30&&indices.every(c=>Math.abs(c.top-indices[0].top)<.1&&Math.abs(c.right-indices[0].right)<.1),indices);
  test('selection',report.selection.length===18&&report.selection.every(c=>c.pass),report.selection);
  test('return-labels',report.returns.length===6&&report.returns.every(c=>c.pass),report.returns);
  test('flat-lettering-ground',report.captures.length>=30&&!failures('ground').length,failures('ground'));
  test('one-h1',report.captures.every(c=>c.h1.length===1)&&report.returns.length===6&&report.returns.every(c=>c.h1.length===1),[...report.captures,...report.returns].filter(c=>c.h1.length!==1).map(c=>({file:c.file,url:c.url,key:c.key,h1:c.h1})));
  test('plate-pool',Object.keys(report.plates||{}).length===6&&Object.values(report.plates).every(c=>c.pool?.result==='pass'),Object.entries(report.plates||{}).map(([file,c])=>({file,pool:c.pool})));
  fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({renderer:report.renderer,captures:report.captures.length,errors:report.errors,failures:Object.entries(report.tests).filter(([,t])=>!t.pass).map(([n])=>n)},null,2));
  await browser.close(); if(report.errors.length) process.exitCode=1;
}
module.exports = { captureSequence };
if (require.main === module) (process.argv.includes('--r3fix') ? round3Fix() : process.argv.includes('--d03f') ? secondTurn() : main()).catch(error => { console.error(error); process.exitCode = 1; });
