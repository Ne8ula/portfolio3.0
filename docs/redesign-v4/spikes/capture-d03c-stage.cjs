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
        // The typed question is retired (amendment 04 §1): the list ends in a Side not yet pressed, with its designed line.
        report.newQuestion = await page.locator('[data-device="blank-band"]').innerText();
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
// The first-turn mode above remains reproducible; --d03f measures the integrated stage; --r4 the compact band; --r4s adds the scene's evidence (captures/r4-scene).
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
        // The typed question is retired (amendment 04 §1): no input is left to isolate; the list ends in a Side not yet pressed, with its designed line.
        const blank = page.locator('[data-device="blank-band"]'); await capture(page, `typed-${reduced}`);
        const typed = await blank.innerText(), disabled = await blank.locator('button').isDisabled();
        test('12-focus-' + reduced, await page.locator('.needle-column input').count() === 0, 'No text input on the stage any more: nothing to isolate.');
        test('27-typed-' + reduced, disabled && typed.includes('CUT A NEW QUESTION') && typed.includes('IMPROVISED ANSWERS ARE NOT CUT YET'), { typed, disabled });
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
// --r3fix: the round 3 fixes. --r4: the same checks carried over, plus amendment 04 section 3 (the compact band, the
// name block, MAIN's field and object shares from the scene's masks) and section 1 test 1 on the deck and Ask frames.
/** In the page (amendment 04 §1 test 1, as capture-d03e-pages.cjs takes it): every control's text and the marks a window may hold. */
function a04Scan() {
  const u = Math.min(innerWidth / 1500, innerHeight / 1080), root = document.querySelector('[data-nd-stage]');
  const shown = node => node.checkVisibility({ visibilityProperty: true });
  const clip = r => { const x = Math.max(0, r.x), y = Math.max(0, r.y), right = Math.min(innerWidth, r.right), bottom = Math.min(innerHeight, r.bottom); return right - x > 0 && bottom - y > 0 ? { x, y, right, bottom, width: right - x, height: bottom - y } : null; };
  const rectOf = node => node ? clip(node.getBoundingClientRect()) : null;
  const textRects = node => { const range = document.createRange(); range.selectNodeContents(node); return [...range.getClientRects()].map(clip).filter(Boolean); };
  const kindOf = node => node.closest('[data-form="side"]') ? 'label' : node.closest('[data-control-text="caption"]') ? 'caption' : node.closest('.player-legends') ? 'legend' : node.closest('.notes-band') ? 'numbered-row' : node.closest('.needle-proof') ? 'sleeve-unit' : node.closest('p') ? 'link-in-running-text' : 'bare';
  const controlText = [], walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let text; (text = walker.nextNode());) {
    const parent = text.parentElement;
    if (!text.textContent.trim() || !shown(parent) || parent.closest('.notes-visually-hidden, script, style, noscript')) continue;
    if (!parent.closest('a[href], button, summary, input, [role="slider"], [data-control-text], .player-row')) continue;
    if (parent.closest('[data-part="numeral"], .player-number, .notes-tab')) continue; // a numeral is a mark, not a control's words
    for (const r of textRects(text)) controlText.push({ ...r, kind: kindOf(parent), text: text.textContent.trim().slice(0, 48) });
  }
  const plinths = [...root.querySelectorAll('[data-form="plinth"]')].filter(shown).map(node => {
    const r = rectOf(node); if (!r) return null;
    const player = node.closest('.player'), glyphs = [...player.querySelectorAll('.player-legends [data-control-text="legend"]')].filter(shown).flatMap(legend => { const out = [], w = document.createTreeWalker(legend, NodeFilter.SHOW_TEXT); for (let t; (t = w.nextNode());) if (t.textContent.trim()) out.push(...textRects(t)); return out; });
    return { ...r, arm: rectOf(node.querySelector('[data-form="arm"]')), side: rectOf(node.querySelector('[data-form="side"]')), glyphs };
  }).filter(Boolean);
  const sides = [...root.querySelectorAll('[data-form="side"]')].filter(shown).map(node => { const v = node.querySelector('.player-vinyl').getBoundingClientRect(); return { cx: v.x + v.width / 2, cy: v.y + v.height / 2, r: v.width / 2 }; });
  const arms = [...root.querySelectorAll('[data-form="arm"]')].filter(shown).map(node => { const m = node.getScreenCTM(), tip = node.querySelector('[data-stylus]').getBoundingClientRect(); return { x0: m.a * 32 + m.c * 22 + m.e, y0: m.b * 32 + m.d * 22 + m.f, x1: tip.x + tip.width / 2, y1: tip.y + tip.height / 2 }; });
  const numerals = [...root.querySelectorAll('[data-part="numeral"], .player-number, .notes-tab')].filter(shown).map(rectOf).filter(r => r && r.height > 8);
  const token = key => getComputedStyle(document.documentElement).getPropertyValue('--nd-' + key).trim();
  return { u, width: innerWidth, height: innerHeight, controlText, plinths, sides, arms, numerals, tokens: { top: token('top'), topShade: token('topShade') } };
}
/** Amendment 04 §1 test 1 on one frame's pixels and its scan: a 400 x 300 window stepped 20u. */
function a04Windows(frame, scan) {
  const { data, width, height } = frame, u = scan.u, rgb = v => [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16));
  const top = rgb(scan.tokens.top), axis = rgb(scan.tokens.topShade).map((v, i) => v - top[i]), len2 = axis.reduce((sum, v) => sum + v * v, 0);
  const pixel = (x, y) => { const i = (y * width + x) * 3; return [data[i], data[i + 1], data[i + 2]]; };
  // an arc pixel is topShade (or its antialiased half) inside a plinth, away from its Side, its Arm and its glyphs
  const arcAt = (x, y) => { const d = pixel(x, y).map((v, i) => v - top[i]), t = (d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2]) / len2; return t >= .5 && t <= 1.3 && Math.hypot(...d.map((v, i) => v - t * axis[i])) < 14; };
  const inside = (x, y, r, pad = 0) => r && x >= r.x - pad && x < r.right + pad && y >= r.y - pad && y < r.bottom + pad;
  const arc = new Uint8Array(width * height);
  for (const p of scan.plinths) for (let y = Math.ceil(p.y + 3); y < p.bottom - 3; y++) for (let x = Math.ceil(p.x + 3); x < p.right - 3; x++) {
    if (inside(x, y, p.side, 3) || inside(x, y, p.arm, 2) || p.glyphs.some(g => inside(x, y, g, 1))) continue;
    if (arcAt(x, y)) arc[y * width + x] = 1;
  }
  const sat = new Int32Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) for (let x = 0, row = 0; x < width; x++) { row += arc[y * width + x]; sat[(y + 1) * (width + 1) + x + 1] = sat[y * (width + 1) + x + 1] + row; }
  const arcPixels = (x, y) => sat[(y + 300) * (width + 1) + x + 400] - sat[y * (width + 1) + x + 400] - sat[(y + 300) * (width + 1) + x] + sat[y * (width + 1) + x];
  const step = Math.round(20 * u), kinds = {}, examples = {};
  let holding = 0, failing = 0;
  for (let y = 0; y + 300 <= height; y += step) for (let x = 0; x + 400 <= width; x += step) {
    const held = scan.controlText.filter(t => Math.min(t.right, x + 400) - Math.max(t.x, x) >= 16 * u && Math.min(t.bottom, y + 300) - Math.max(t.y, y) >= Math.min(8 * u, t.height));
    if (!held.length) continue;
    holding++;
    // 24u of a 1.5u arc is 36 square units of topShade
    if (arcPixels(x, y) >= 36 * u * u || scan.numerals.some(n => n.x >= x && n.right <= x + 400 && n.y >= y && n.bottom <= y + 300)) continue;
    const rim = scan.sides.some(s => { let n = 0; for (let k = 0; k < 720; k++) { const px = s.cx + s.r * Math.cos(k * Math.PI / 360), py = s.cy + s.r * Math.sin(k * Math.PI / 360); if (px >= x && px < x + 400 && py >= y && py < y + 300) n++; } return n * s.r * Math.PI / 360 >= 24 * u; });
    const arm = scan.arms.some(a => { let n = 0; for (let k = 0; k <= 100; k++) { const px = a.x0 + (a.x1 - a.x0) * k / 100, py = a.y0 + (a.y1 - a.y0) * k / 100; if (px >= x && px < x + 400 && py >= y && py < y + 300) n++; } return n * Math.hypot(a.x1 - a.x0, a.y1 - a.y0) / 100 >= 24 * u; });
    if (rim || arm) continue;
    failing++;
    for (const t of held) { kinds[t.kind] = (kinds[t.kind] ?? 0) + 1; examples[t.kind + ': ' + t.text] ??= { x, y }; }
  }
  return { pass: failing === 0, windowsHoldingControlText: holding, failingWindows: failing, failingByKind: kinds, examples, bareControls: [...new Set(scan.controlText.filter(t => ['bare', 'link-in-running-text'].includes(t.kind)).map(t => t.kind + ': ' + t.text))] };
}
// --r4s: the scene's evidence for round 4 (amendment 01 E, amendment 04 §4), on top of the r4 stage checks.
// Amendment 01 E.3 drew the crate in a deck shot wider than 1920; amendment 05 §5 (the --r5 mode) draws none.
const RULING = { crateInWideDeck: true };
const REGIONS = { a: [1500, 600, 400, 400], b: [1360, 300, 210, 290], c: [640, 200, 360, 220] };
const lin8 = n => n <= 10 ? n / 3294.6 : ((n / 255 + .055) / 1.055) ** 2.4;
const pxOf = (f, x, y) => { const i = (y * f.w + x) * 3; return (f.data[i] << 16) | (f.data[i + 1] << 8) | f.data[i + 2]; };
const lumOf = v => .2126 * lin8(v >> 16) + .7152 * lin8((v >> 8) & 255) + .0722 * lin8(v & 255);
const hexOf = v => '#' + v.toString(16).padStart(6, '0');
const fromUrl = async url => { const { data, info } = await sharp(Buffer.from(url.split(',')[1], 'base64')).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; };
/** The picture and the scene's masks of one animation frame (no frame is ticked between them). */
const grab = (p, kinds) => p.evaluate(kinds => { const s = window.__nd.scene, c = document.querySelector('.needle-canvas'), out = {}; s.mask(false); out.picture = c.toDataURL(); for (const k of kinds) { s.mask(k); out[k] = c.toDataURL(); } s.mask(false); return out; }, kinds);
const on = (m, x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h && m.data[(y * m.w + x) * 3] > 127;
/** A04 §4 test 2 on one normal: ground, a darker hex for 2 to 4 px, fill (hard steps). */
function tideAt(f, x, y, nx, ny) {
  const runs = [];
  for (let i = -10; i <= 10; i++) { const X = Math.round(x + nx * i), Y = Math.round(y + ny * i); if (X < 0 || Y < 0 || X >= f.w || Y >= f.h) return null; const v = pxOf(f, X, Y); if (runs.length && runs[runs.length - 1][0] === v) runs[runs.length - 1][1]++; else runs.push([v, 1]); }
  for (let k = 1; k < runs.length - 1; k++) { const [g, t, fill] = [runs[k - 1], runs[k], runs[k + 1]]; if (t[1] >= 2 && t[1] <= 4 && g[1] >= 2 && fill[1] >= 2 && g[0] !== fill[0] && lumOf(t[0]) < lumOf(g[0]) && lumOf(t[0]) < lumOf(fill[0])) return { ground: hexOf(g[0]), tide: hexOf(t[0]), fill: hexOf(fill[0]), px: t[1] }; }
  return null;
}
/** Boundary pixels of a mask inside a box, every `stride`th, each with its outward normal (from the mask's own gradient). */
function maskEdge(m, [x0, y0, w, h], stride = 5) {
  const out = []; let n = 0;
  for (let y = Math.max(3, y0); y < Math.min(m.h - 3, y0 + h); y++) for (let x = Math.max(3, x0); x < Math.min(m.w - 3, x0 + w); x++) {
    if (!on(m, x, y) || (on(m, x - 1, y) && on(m, x + 1, y) && on(m, x, y - 1) && on(m, x, y + 1))) continue;
    if (n++ % stride) continue;
    let gx = 0, gy = 0; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (on(m, x + dx, y + dy)) { gx -= dx; gy -= dy; }
    const l = Math.hypot(gx, gy); if (l > 0) out.push({ x, y, nx: gx / l, ny: gy / l });
  }
  return out;
}
const tally = (f, points) => { const hits = points.map(q => tideAt(f, q.x, q.y, q.nx, q.ny)).filter(Boolean), kinds = {}; for (const t of hits) { const k = `${t.ground} | ${t.tide} x${t.px} | ${t.fill}`; kinds[k] = (kinds[k] ?? 0) + 1; } return { normals: points.length, read: hits.length, readings: Object.fromEntries(Object.entries(kinds).sort((a, b) => b[1] - a[1]).slice(0, 4)), pass: hits.length >= 20 }; };
/** A04 §4 test 1 on a region: 32 px patches (step 8) that hold one hex, and specks inside a fill (a stray hex of under 6 px, joined by side or corner, that touches no patch edge; a speck is counted once per patch that holds it). */
function flatness(f, [x0, y0, w, h], names, all = false) {
  let single = 0, patches = 0, specks = 0; const hexes = new Map(), where = new Map();
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const v = pxOf(f, x, y); hexes.set(v, (hexes.get(v) ?? 0) + 1); }
  for (let py = y0; py + 32 <= y0 + h; py += 8) for (let px = x0; px + 32 <= x0 + w; px += 8) {
    patches++; const count = new Map();
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const v = pxOf(f, px + x, py + y); count.set(v, (count.get(v) ?? 0) + 1); }
    if (count.size === 1) { single++; continue; }
    const [top, n] = [...count].sort((a, b) => b[1] - a[1])[0]; if (n < 922) continue;
    const seen = new Uint8Array(1024);
    for (let i = 0; i < 1024; i++) { if (seen[i] || pxOf(f, px + i % 32, py + (i >> 5)) === top) continue; let size = 0, edge = false; const stack = [i]; seen[i] = 1; while (stack.length) { const k = stack.pop(), x = k % 32, y = k >> 5; size++; if (!x || !y || x === 31 || y === 31) edge = true; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + dx, Y = y + dy, j = Y * 32 + X; if (X >= 0 && Y >= 0 && X < 32 && Y < 32 && !seen[j] && pxOf(f, px + X, py + Y) !== top) { seen[j] = 1; stack.push(j); } } } if (!edge && size < 6) { specks++; where.set(`${px + i % 32},${py + (i >> 5)}`, `${hexOf(pxOf(f, px + i % 32, py + (i >> 5)))} x${size} in ${hexOf(top)}`); } }
  }
  const total = w * h, list = [...hexes].sort((a, b) => b[1] - a[1]), token = v => names[hexOf(v)];
  return { patches, singleHexPatches: single, specksInsideFills: specks, distinctSpecks: where.size, firstSpecks: Object.fromEntries([...where].slice(0, all ? 400 : 8)), hexes: hexes.size, tokenShare: list.filter(([v]) => token(v)).reduce((s, [, n]) => s + n, 0) / total, largest: list.slice(0, 6).map(([v, n]) => ({ hex: hexOf(v), token: token(v) ?? null, share: Math.round(n / total * 1e4) / 1e4 })), pass: single > 0 && specks === 0 };
}
/** A04 §4 test 3 on a zone (a predicate): ground cover, and how long the streaks of `fill` are for their width (principal axes of each connected streak). */
function runout(f, inZone, ground, fill) {
  let g = 0, n = 0; const label = new Uint8Array(f.w * f.h), streaks = [];
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { if (!inZone(x, y)) continue; const v = pxOf(f, x, y); if (v === ground) g++; if (v === ground || v === fill) n++; }
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    if (label[y * f.w + x] || !inZone(x, y) || pxOf(f, x, y) !== fill) continue;
    const stack = [[x, y]], pts = []; label[y * f.w + x] = 1;
    while (stack.length) { const [a, b] = stack.pop(); pts.push([a, b]); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = a + dx, Y = b + dy; if (X >= 0 && Y >= 0 && X < f.w && Y < f.h && !label[Y * f.w + X] && inZone(X, Y) && pxOf(f, X, Y) === fill) { label[Y * f.w + X] = 1; stack.push([X, Y]); } } }
    if (pts.length < 8 || pts.length > 4000) continue;
    const mx = pts.reduce((s, q) => s + q[0], 0) / pts.length, my = pts.reduce((s, q) => s + q[1], 0) / pts.length;
    let xx = 1 / 12, yy = 1 / 12, xy = 0; for (const [a, b] of pts) { xx += (a - mx) ** 2 / pts.length; yy += (b - my) ** 2 / pts.length; xy += (a - mx) * (b - my) / pts.length; }
    const d = Math.sqrt(((xx - yy) / 2) ** 2 + xy * xy), l1 = (xx + yy) / 2 + d, l2 = Math.max(1 / 12, (xx + yy) / 2 - d);
    streaks.push({ long: Math.sqrt(12 * l1), wide: Math.sqrt(12 * l2) });
  }
  const median = a => a.length ? [...a].sort((p, q) => p - q)[a.length >> 1] : 0, ratios = streaks.map(s => s.long / s.wide), longs = streaks.map(s => s.long), mean = longs.reduce((s, v) => s + v, 0) / (longs.length || 1), cv = Math.sqrt(longs.reduce((s, v) => s + (v - mean) ** 2, 0) / (longs.length || 1)) / (mean || 1);
  const cover = n ? g / n : 0;
  return { zonePixels: n, groundCover: cover, streaks: streaks.length, medianLongToWide: median(ratios), shareAtLeast4to1: ratios.filter(r => r >= 4).length / (ratios.length || 1), medianLongPx: median(longs), medianWidePx: median(streaks.map(s => s.wide)), lengthVariation: cv, pass: n > 200 && cover >= .25 && cover <= .75 && median(ratios) >= 4 && cv >= .3 };
}
/** MAIN at 1920: the three regions, A04 §4's tests 1 to 4 and the lamp ratio, on the canvas alone. */
async function sceneMain(p, dir, theme, m, report) {
  const shots = await grab(p, ['shadow', 'pool', 'runout', 'line', 'parts', 'wall', 'slab', 'slab-lit']), f = await fromUrl(shots.picture), mask = {};
  for (const k of ['shadow', 'pool', 'runout', 'line', 'parts', 'wall']) mask[k] = await fromUrl(shots[k]);
  const info = await p.evaluate(() => { const i = window.__nd.scene.info(); return { partIds: i.partIds, core: i.look.points.core, blockLeft: i.look.blockLeftPx, u: i.look.uPx, boxes: i.boxes }; });
  const pal = require('./make-plate.cjs').tokens(theme), names = Object.fromEntries(Object.entries(pal).map(([k, v]) => ['#' + v.map(c => c.toString(16).padStart(2, '0')).join(''), k]));
  const tok = k => (pal[k][0] << 16) | (pal[k][1] << 8) | pal[k][2], dark = theme === 'dark', band = Math.ceil(m.bandBottom);
  for (const [k, [x, y, w, h]] of Object.entries(REGIONS)) await sharp(Buffer.from(shots.picture.split(',')[1], 'base64')).extract({ left: x, top: y, width: w, height: h }).png().toFile(path.join(dir, `MAIN-region-${k}-${theme}.png`));
  const out = { theme, file: `MAIN-1920-${theme}-plain.png` };
  // 1. flat fills
  out.test1 = Object.fromEntries(Object.entries(REGIONS).map(([k, r]) => [k, flatness(f, r, names)])); out.test1.pass = Object.values(out.test1).every(r => r.pass);
  // 2. the tide line across the named washes' edges
  const core = info.core.map(q => ({ x: info.blockLeft + q.x * info.u, y: q.y * info.u })), [tl, bl] = [core[3], core[2]], panel = [];
  for (let k = 0; k < 60; k++) { const y = band + 6 + (bl.y - 60 - band - 6) * k / 59; panel.push({ x: Math.round(tl.x + (bl.x - tl.x) * (y - tl.y) / (bl.y - tl.y)), y: Math.round(y), nx: 1, ny: 0 }); }
  const idAt = (x, y) => { const i = (y * f.w + x) * 3; return mask.parts.data[i] + 256 * mask.parts.data[i + 1]; };
  const ground = new Set([0, info.partIds.wall, info.partIds.panel]);
  const meets = ids => { const set = new Set(ids), pts = []; for (let y = band + 4; y < f.h - 4; y++) for (let x = 4; x < f.w - 4; x++) { if (!set.has(idAt(x, y))) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (ground.has(idAt(x + dx, y + dy))) { pts.push({ x, y, nx: dx, ny: dy }); break; } } return pts; };
  const frame = [0, band, f.w, f.h - band];
  out.test2 = { shadowEdgeRegionA: tally(f, maskEdge(mask.shadow, REGIONS.a, 1)), litPanelUprightEdge: tally(f, panel), ...(dark ? { poolRimRegionA: tally(f, maskEdge(mask.pool, REGIONS.a, 1)), poolRim: tally(f, maskEdge(mask.pool, frame, 5)) } : {}), kettle: tally(f, meets(info.partIds.objects.pot)), cup: tally(f, meets(info.partIds.objects.cup)), tableLegs: tally(f, meets([...info.partIds.objects.supportL, ...info.partIds.objects.supportR, ...info.partIds.objects.base]).filter((_, i) => i % 4 === 0)) };
  out.test2.note = 'kettle and cup: normals taken only where their silhouette meets open ground (floor, wall or panel); the ruling asks a tide there alone, and an ink fill has no darker step';
  out.test2.pass = ['shadowEdgeRegionA', 'litPanelUprightEdge', ...(dark ? ['poolRimRegionA'] : [])].every(k => out.test2[k].pass);
  // 3. the run-outs
  const zone = (x, y) => y >= band && on(mask.runout, x, y), inPool = (x, y) => on(mask.pool, x, y), inShadow = (x, y) => on(mask.shadow, x, y);
  const slope = (core[1].y - bl.y) / (core[1].x - bl.x), reach = 46 * info.u, lower = (x, y) => x > bl.x + 4 && x < core[1].x - 4 && y < bl.y + slope * (x - bl.x) && y > bl.y + slope * (x - bl.x) - reach && on(mask.wall, x, y);
  out.test3 = { ...(dark ? { poolFarRim: runout(f, (x, y) => zone(x, y) && inPool(x, y) && !inShadow(x, y), tok('bed'), tok('topShade')), shadowFarEnds: runout(f, (x, y) => zone(x, y) && inShadow(x, y) && inPool(x, y), tok('topShade'), tok('bed')) } : { shadowFarEnds: runout(f, (x, y) => zone(x, y) && inShadow(x, y), tok('bed'), tok('topShade')) }), litPanelLowerEdge: runout(f, lower, tok('top'), tok(dark ? 'glass' : 'row')), notMeasured: 'the steam\'s top 40%, the far leaves and the kettle handle (their breaks are cut in the part\'s own material, with no zone mask)' };
  out.test3.pass = Object.values(out.test3).filter(v => v && typeof v === 'object' && 'groundCover' in v).every(v => v.pass);
  // 4. lineless silhouettes, and the lamp
  const lineNear = (x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (on(mask.line, x + dx, y + dy)) return true; return false; };
  const lineless = ids => { const set = new Set(ids); let edge = 0, bare = 0; for (let y = band + 3; y < f.h - 3; y++) for (let x = 3; x < f.w - 3; x++) { if (!set.has(idAt(x, y)) || [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => set.has(idAt(x + dx, y + dy)))) continue; edge++; if (!lineNear(x, y)) bare++; } return { silhouettePx: edge, linelessShare: edge ? bare / edge : 0, pass: edge > 0 && bare / edge >= .25 }; };
  const o = info.partIds.objects;
  out.test4 = { kettle: lineless(o.pot), cup: lineless(o.cup), table: lineless([...o.supportL, ...o.supportR, ...o.base]) };
  for (const k of ['picture', 'slab', 'slab-lit']) fs.writeFileSync(path.join(dir, `L2-${k}-${theme}.png`), Buffer.from(shots[k].split(',')[1], 'base64'));
  const lamp = await require('../capture-v4/lamp.cjs').measure(path.join(dir, `L2-picture-${theme}.png`), path.join(dir, `L2-mask-${theme}.png`), theme, { masks: { slab: path.join(dir, `L2-slab-${theme}.png`), 'slab-lit': path.join(dir, `L2-slab-lit-${theme}.png`) } });
  out.lamp = { ratio: lamp.ratio, target: dark ? 1.25 : .92, amendment04Target: dark ? 1.21 : .92, pass: Math.abs(lamp.ratio - (dark ? 1.25 : .92)) <= .1 && Math.abs(lamp.ratio - (dark ? 1.21 : .92)) <= .1 };
  out.test4.pass = ['kettle', 'cup', 'table'].every(k => out.test4[k].pass) && out.lamp.pass;
  report.ink.push(out);
}
/** Amendment 01 E-1 to E-5 on the deck shot, under the present band. */
async function sceneDeck(p, name, w, m, report) {
  const shots = await grab(p, ['room', 'shadow', 'parts']), room = await fromUrl(shots.room), shadow = await fromUrl(shots.shadow), parts = await fromUrl(shots.parts);
  const info = await p.evaluate(() => { const i = window.__nd.scene.info(); return { boxes: i.boxes, disc: i.discShape, band: i.band, pose: i.look.pose, pitch: i.look.pitchDeg, yaw: i.look.yawDeg, feet: i.floor.feet, partIds: i.partIds, narrow: i.narrow, crateCandidate: i.crateCandidateCssPx, lantern: i.look.lanternShown, wallFoot: i.room.wallFoot }; });
  const u = m.u, W = m.size[0] / u, H = m.size[1] / u, b = info.boxes, bandU = m.bandBottom / u, v16 = w === 1920;
  let edgeMiss = 0; for (let x = 0; x < room.w; x++) for (const y of [0, room.h - 1]) if (!on(room, x, y)) edgeMiss++; for (let y = 1; y < room.h - 1; y++) for (const x of [0, room.w - 1]) if (!on(room, x, y)) edgeMiss++;
  let discPx = 0, plinthPx = 0; for (let i = 0; i < parts.data.length; i += 3) { const id = parts.data[i] + 256 * parts.data[i + 1]; if (info.partIds.disc.includes(id)) discPx++; if (info.partIds.plinth.includes(id)) plinthPx++; }
  const major = info.disc.major, slabW = b.slab.right - b.slab.left, share = slabW / (W - 48 - 680), ellipse = info.disc.minor / major;
  const E1 = { discMajorU: major, discPass: major >= 440 && major <= 500, discToSlab: major / slabW, discToSlabPass: major / slabW >= .4, slabZoneShare: share, slabZonePass: v16 ? share >= .92 && share <= .98 : 'V16 only', minorToMajor: ellipse, ellipsePass: ellipse >= .76, arrivalBand: info.band, armOverBand1: info.band === 0, discPixels: discPx, plinthPixels: plinthPx, discTwiceEveryOtherObject: discPx >= 2 * plinthPx };
  E1.pass = E1.discPass && E1.discToSlabPass && (!v16 || E1.slabZonePass === true) && E1.ellipsePass && E1.armOverBand1 && E1.discTwiceEveryOtherObject;
  E1.passButArea = E1.discPass && E1.discToSlabPass && (!v16 || E1.slabZonePass === true) && E1.ellipsePass && E1.armOverBand1;
  const z = [688, bandU + 8, W - 56, H - 88], inside = (q, r) => q && q.left >= r[0] && q.top >= r[1] && q.right <= r[2] && q.bottom <= r[3];
  const invalid = ['slab', 'supportL', 'supportR', 'plinth', 'platter', 'disc', 'arm', 'counterweight', 'tray', 'pot', 'cup', 'steam', 'single'].filter(n => !inside(b[n], z));
  const crate = b.crate, clear = crate.right + 40 <= b.slab.left || crate.left - 40 >= b.slab.right || crate.bottom + 40 <= b.slab.top || crate.top - 40 >= b.slab.bottom, crateOk = crate.visible === false || inside(crate, [720, bandU + 8, W - 56, H - 88]) && clear;
  const E2 = { zoneU: z, notWholeInZone: invalid, crate: { visible: crate.visible, wholeAndClearOrAbsent: crateOk, expectedByE: RULING.crateInWideDeck && w > 1920, asExpected: crate.visible === (RULING.crateInWideDeck && w > 1920), candidateBoxU: Object.fromEntries(Object.entries(info.crateCandidate).map(([k, v]) => [k, v / u])) }, lanternDrawn: info.lantern, pass: !invalid.length && crateOk && !info.lantern && crate.visible === (RULING.crateInWideDeck && w > 1920) };
  const feet = Object.fromEntries(Object.entries(info.feet).map(([n, q]) => { let px = 0; for (let y = Math.max(0, Math.floor(q.top)); y < Math.min(shadow.h, Math.ceil(q.bottom)); y++) for (let x = Math.max(0, Math.floor(q.left)); x < Math.min(shadow.w, Math.ceil(q.right)); x++) if (on(shadow, x, y)) px++; return [n, px]; }));
  const supports = Object.fromEntries(['supportL', 'supportR'].map(n => [n, { heightU: b[n].bottom - b[n].top, shadowPixelsAtFoot: feet[n] ?? 0, pass: b[n].bottom - b[n].top >= 40 && (feet[n] ?? 0) > 0 }]));
  report.deck.push({ file: name + '.png', width: w, E1, E2, E3: { edgePixels: 2 * room.w + 2 * room.h - 4, notWallOrFloor: edgeMiss, pass: !edgeMiss }, E4: { supports, pass: Object.values(supports).every(s => s.pass) }, E5: { pitchDeg: info.pitch, yawDeg: info.yaw, poseMm: info.pose, pass: info.pitch >= 50 && info.pitch <= 62 && Math.abs(info.yaw) <= 25 }, wallFootU: info.wallFoot.map(q => [q.x / u, q.y / u]) });
}
async function round3Fix(r4 = false, scene = false, folder = '') {
  const dir = path.resolve(__dirname, folder ? '../captures/' + folder : scene ? '../captures/r4-scene' : r4 ? '../captures/r4-stage' : '../captures/r3fix-stage'); fs.mkdirSync(dir, { recursive: true });
  const report = { renderer: '', captures: [], selection: [], returns: [], tests: {}, errors: [] };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const test = (name, pass, evidence) => report.tests[name] = { pass: !!pass, evidence };
  const HIDE = 'nextjs-portal{display:none!important}';
  const idle = async p => { await p.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.busy === 'false'); await sleep(350); };
  // r4 holds the weather CLEAR, as the official capture does: the awning is no part of a shot's object mask
  const load = async (p, url) => { await p.goto('http://localhost:3000' + url); await p.waitForSelector('[data-ready="true"]', { timeout: 45000 }); await p.evaluate(() => document.fonts.ready); if (r4) await p.evaluate(() => window.__nd?.scene.setWeather('clear', { instant: true })); await idle(p); };
  const measure = p => p.evaluate(() => {
    const stage = document.querySelector('[data-nd-stage]'), scene = window.__nd?.scene, info = scene?.info();
    const u = Math.min(innerHeight / 1080, innerWidth / 1500);
    const box = r => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
    const visible = n => { const s = getComputedStyle(n), r = n.getBoundingClientRect(); return s.display !== 'none' && s.visibility === 'visible' && r.width > 0 && r.height > 0 && !n.closest('noscript'); };
    const band = document.querySelector('.needle-page .notes-topline');
    const bandBottom = band ? band.getBoundingClientRect().bottom + (parseFloat(getComputedStyle(band, '::after').height) || 0) : 0;
    const rects = [], han = [], mono = [], walk = document.createTreeWalker(stage || document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const n = walk.currentNode, e = n.parentElement;
      if (!n.textContent.trim() || !e || !visible(e) || e.closest('script,style,nextjs-portal')) continue;
      const range = document.createRange(); range.selectNodeContents(n);
      for (const r of range.getClientRects()) if (r.width && r.height) rects.push({ text: n.textContent.trim(), chrome: !!e.closest('.needle-chrome'), column: !!e.closest('.needle-name,.needle-column'), ...box(r) });
      // the size a glyph is drawn at: an SVG label's font-size is in its own units
      if (/mono/i.test(getComputedStyle(e).fontFamily)) mono.push({ text: n.textContent.trim().slice(0, 24), px: parseFloat(getComputedStyle(e).fontSize) * (e instanceof SVGElement ? e.getScreenCTM().a : 1) });
      if (/\p{Script=Han}/u.test(n.textContent)) han.push({ text: n.textContent.trim(), px: parseFloat(getComputedStyle(e).fontSize) * (e instanceof SVGElement ? e.getScreenCTM().a : 1) });
    }
    for (const e of document.querySelectorAll('.needle-chrome svg,.needle-proof canvas')) if (visible(e)) rects.push({ text: e.tagName, chrome: !!e.closest('.needle-chrome'), ...box(e.getBoundingClientRect()) });
    const inside = b => b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight;
    const clipped = rects.filter(b => !inside(b) || !b.chrome && b.top < bandBottom);
    const objects = Object.entries(info?.boxes || {}).map(([name, b]) => { const r = Object.fromEntries(['left','top','right','bottom'].map(k => [k,b[k]*u])); return { name, ...r, visible: b.visible, absent: b.absent, pass: b.visible === false || b.absent || inside(r) && r.top >= bandBottom }; });
    const index = document.querySelector('.needle-page .notes-record-index')?.getBoundingClientRect();
    // r4: what amendment 04 §3 tests 2 and 3, F1 and F2, the facts and the targets need
    const hit = (a, b, gap) => a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap;
    const chrome = rects.filter(r => r.chrome), edge = Math.max(12, 16 * u);
    const f1 = chrome.flatMap(a => rects.filter(b => b.column && hit(a, b, 16 * u)).map(b => [a.text, b.text]));
    const f2 = chrome.filter(a => a.left < edge || a.right > innerWidth - edge || a.top < edge).map(a => ({ text: a.text, left: a.left, top: a.top, right: a.right }));
    const controls = [...document.querySelectorAll('a,button,input,summary,[role="slider"]')].filter(visible).map(n => ({ text: (n.textContent || n.getAttribute('aria-label') || '').trim().slice(0, 40), ...box(n.getBoundingClientRect()) }));
    const smallTargets = controls.filter(r => r.right - r.left < 43.9 || r.bottom - r.top < 43.9);
    const name = document.querySelector('.needle-name'), parts = name ? [...name.querySelectorAll('*')].filter(visible).map(e => e.getBoundingClientRect()) : [];
    const nameBlock = name ? { left: Math.min(...parts.map(r => r.left)), top: Math.min(...parts.map(r => r.top)), right: Math.max(...parts.map(r => r.right)), bottom: Math.max(...parts.map(r => r.bottom)) } : null;
    const facts = [...document.querySelectorAll('[data-fact]')].filter(visible).filter(n => !n.querySelector('[data-fact]')).map(n => ({ source: n.dataset.fact, text: n.textContent }));
    const sides = [...document.querySelectorAll('.needle-chrome .player-loose-picture')].filter(visible).map(e => e.getBoundingClientRect().width / u);
    const plinth = document.querySelector('.needle-chrome .notes-way-back .player')?.getBoundingClientRect();
    return { shot: stage?.dataset.shot, size: [innerWidth,innerHeight], u, bandBottom, objects, rects, clipped, index: index ? { top: index.top/u, right: (innerWidth-index.right)/u } : null, h1: [...document.querySelectorAll('h1')].map(e=>e.textContent), renderer: info?.renderer, f1, f2, controls, smallTargets, nameBlock, facts, han, mono, bandSidesU: sides, wayBackPlinthU: plinth ? plinth.height / u : null, weather: stage?.dataset.weather };
  });
  const linear = n => n <= 10 ? n/3294.6 : ((n/255+.055)/1.055)**2.4;
  const capture = async (p, name) => {
    const m = await measure(p), file = name + '.png';
    await p.screenshot({ path: path.join(dir, file), style: HIDE });
    // Canvas-only pixels: DOM ink cannot conceal a change of scene tone behind its line.
    const png = await p.locator('.needle-canvas').evaluate(c => c.toDataURL()).catch(() => null);
    if (png) {
      const { data, info } = await sharp(Buffer.from(png.split(',')[1], 'base64')).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      m.ground = m.rects.filter(r => !r.chrome && r.text !== 'CANVAS').map(r => {
        const values = [], sx = info.width/m.size[0], sy = info.height/m.size[1];
        for(let y=Math.max(0,Math.floor(r.top*sy));y<Math.min(info.height,Math.ceil(r.bottom*sy));y++) for(let x=Math.max(0,Math.floor(r.left*sx));x<Math.min(info.width,Math.ceil(r.right*sx));x++) { const k=(y*info.width+x)*3; values.push(.2126*linear(data[k])+.7152*linear(data[k+1])+.0722*linear(data[k+2])); }
        values.sort((a,b)=>a-b); const median=values[Math.floor(values.length/2)], flatShare=values.filter(v=>Math.abs(v-median)<=.04).length/values.length;
        return { text:r.text, rect:r, flatShare, pass:values.length>0&&flatShare>=.97 };
      });
    }
    m.factsBad = m.facts.filter(f => !facts.strings.has(f.text));
    report.renderer ||= m.renderer; report.captures.push({ file, ...m }); return m;
  };
  /** Amendment 04 §3: MAIN's object mask (the scene's 'room' mask, inverted: desk, player, records, crate, single, tea, lantern) and its field. */
  const shares = async (p, m, name) => {
    const png = await p.evaluate(() => { const s = window.__nd.scene, c = document.querySelector('.needle-canvas'); s.mask('room'); const d = c.toDataURL(); s.mask(false); return d; });
    const { data, info } = await sharp(Buffer.from(png.split(',')[1], 'base64')).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const [w, h] = [info.width, info.height], u = m.u, object = new Uint8Array(w * h), taken = new Uint8Array(w * h);
    if (w !== m.size[0] || h !== m.size[1]) throw new Error('the mask is not on the frame pixel grid');
    const b = { left: w, top: h, right: -1, bottom: -1 }; let objects = 0;
    for (let i = 0; i < w * h; i++) if (data[i * 3] < 128) { object[i] = 1; objects++; const x = i % w, y = (i / w) | 0; b.left = Math.min(b.left, x); b.right = Math.max(b.right, x + 1); b.top = Math.min(b.top, y); b.bottom = Math.max(b.bottom, y + 1); }
    // every DOM text or control rect, grown 16u
    for (const r of [...m.rects, ...m.controls]) for (let y = Math.max(0, Math.floor(r.top - 16 * u)); y < Math.min(h, Math.ceil(r.bottom + 16 * u)); y++) taken.fill(1, y * w + Math.max(0, Math.floor(r.left - 16 * u)), y * w + Math.min(w, Math.ceil(r.right + 16 * u)));
    let field = 0, lettering = 0; const picture = Buffer.alloc(w * h);
    for (let i = 0; i < w * h; i++) { const below = ((i / w) | 0) >= m.bandBottom; if (below && taken[i] && !object[i]) lettering++; if (below && !object[i] && !taken[i]) { field++; picture[i] = 255; } }
    await sharp(Buffer.from(object.map(v => v * 255)), { raw: { width: w, height: h, channels: 1 } }).png().toFile(path.join(dir, name + '-objects.png'));
    await sharp(picture, { raw: { width: w, height: h, channels: 1 } }).png().toFile(path.join(dir, name + '-field.png'));
    const n = m.nameBlock; let nearName = 0;
    if (n) for (let y = Math.max(0, Math.floor(n.top - 48 * u)); y < Math.min(h, Math.ceil(n.bottom + 48 * u)); y++) for (let x = Math.max(0, Math.floor(n.left - 48 * u)); x < Math.min(w, Math.ceil(n.right + 48 * u)); x++) nearName += object[y * w + x];
    const clear = { left: b.left / u, right: (w - b.right) / u, bottom: (h - b.bottom) / u, band: (b.top - m.bandBottom) / u };
    return { objectShare: objects / (w * h), fieldShare: field / (w * h), bandShare: m.bandBottom / h, letteringShare: lettering / (w * h), objectBoxU: [b.left / u, b.top / u, b.right / u, b.bottom / u], clearU: clear, clearPass: clear.left >= 96 && clear.right >= 96 && clear.bottom >= 96 && clear.band >= 48, objectPixelsWithin48uOfName: nearName };
  };
  const open = async (w,h,theme) => { const p=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1}); await p.addInitScript(t=>localStorage.setItem('nd-theme',t),theme); p.on('pageerror',e=>report.errors.push(e.message)); return p; };
  const selected = p => p.evaluate(() => ({ title:document.querySelector('.needle-page h1')?.textContent, raised:history.state?.nd?.state.raised, index:document.querySelector('.needle-page .notes-record-index [data-current="true"]')?.getAttribute('href'), url:location.pathname+location.search, highlight:window.__nd.scene.info().sleeves }));
  // --sizes=1920 limits a run to those widths' stills (a working pass; its checks.json is partial)
  const only = (process.argv.find(a => a.startsWith('--sizes=')) || '').slice(8).split(',').filter(Boolean).map(Number);
  report.main = []; report.windows = []; report.extra = []; report.pages = []; report.ink = []; report.deck = []; report.bare = [];
  try {
    for(const theme of ['dark','light']) for(const [w,h] of [[1920,1080],[3440,1440],[3840,1080]]) {
      if (only.length && !only.includes(w)) continue;
      const p=await open(w,h,theme);
      for(const [shot,url] of [['MAIN','/'],['CRATE','/?view=crate'],['DECK','/?record=songofmaka'],['T1','/?record=songofmaka&track=1'],['ASK','/?ask=1']]) {
        const name = `${shot}-${w}-${theme}`;
        await load(p,url); const m = await capture(p,name);
        if (r4 && shot === 'MAIN') report.main.push({ file: name + '.png', width: w, theme, nameBlockU: m.nameBlock && Object.fromEntries(Object.entries(m.nameBlock).map(([k, v]) => [k, v / m.u])), bandU: m.bandBottom / m.u, ...await shares(p, m, name) });
        if (scene) {
          if (w === 1920) {
            // lettering hidden: the canvas alone
            fs.writeFileSync(path.join(dir, name + '-plain.png'), Buffer.from((await p.locator('.needle-canvas').evaluate(c => c.toDataURL())).split(',')[1], 'base64'));
            if (shot !== 'CRATE') { const scan = await p.evaluate(a04Scan); report.bare.push({ file: name + '.png', bareControls: [...new Set(scan.controlText.filter(t => ['bare', 'link-in-running-text'].includes(t.kind)).map(t => t.kind + ': ' + t.text))] }); }
            if (shot === 'MAIN') await sceneMain(p, dir, theme, m, report);
          }
          if (shot === 'DECK') await sceneDeck(p, name, w, m, report);
        }
        if (r4 && w === 1920 && (shot === 'DECK' || shot === 'ASK')) { const scan = await p.evaluate(a04Scan), { data, info } = await sharp(path.join(dir, name + '.png')).removeAlpha().raw().toBuffer({ resolveWithObject: true }); report.windows.push({ file: name + '.png', ...a04Windows({ data, width: info.width, height: info.height }, scan) }); }
      }
      if(w!==1920 && !r4) { await p.goto('http://localhost:3000/summary'); await p.evaluate(()=>document.fonts.ready); await p.screenshot({path:path.join(dir,`summary-${w}-${theme}.png`),style:HIDE}); }
      await p.close();
    }
    if (scene && !only.length) {
      // MAIN in rain: the awning up, held
      const p = await open(1920, 1080, 'dark'); await load(p, '/'); await p.evaluate(() => window.__nd.scene.setWeather('rain', { instant: true })); await idle(p); await sleep(1500);
      await p.screenshot({ path: path.join(dir, 'MAIN-rain-1920-dark.png'), style: HIDE });
      report.rain = await p.evaluate(() => ({ weather: document.querySelector('[data-nd-stage]').dataset.weather, awning: window.__nd.scene.info().weather?.awning })); await p.close();
    }
    if (r4 && !only.length) {
      // MAIN in the narrow layout, on a phone (the summary sheet stands in for the stage) and at 320 px wide
      for (const theme of ['dark', 'light']) {
        const p = await open(1024, 768, theme); await load(p, '/'); await p.screenshot({ path: path.join(dir, `MAIN-1024-${theme}.png`), style: HIDE });
        const m = await measure(p); report.extra.push({ file: `MAIN-1024-${theme}.png`, bandU: m.bandBottom / m.u, objectsCut: m.objects.filter(o => !o.pass).map(o => o.name), clipped: m.clipped.map(c => c.text), smallTargets: m.smallTargets, h1: m.h1, hanMinPx: Math.min(...m.han.map(x => x.px)) }); await p.close();
        const phone = await open(390, 844, theme); await phone.goto('http://localhost:3000/'); await phone.evaluate(() => document.fonts.ready); await sleep(800); await phone.screenshot({ path: path.join(dir, `MAIN-phone-${theme}.png`), style: HIDE });
        report.extra.push({ file: `MAIN-phone-${theme}.png`, ...await phone.evaluate(() => ({ stage: !!document.querySelector('[data-nd-stage]'), horizontalOverflow: document.documentElement.scrollWidth > innerWidth, h1: [...document.querySelectorAll('h1')].filter(e => e.checkVisibility()).map(e => e.textContent), band: document.querySelector('.notes-topline')?.getBoundingClientRect().height, smallTargets: [...document.querySelectorAll('a,button,summary')].filter(e => e.checkVisibility()).map(e => e.getBoundingClientRect()).filter(r => r.top < innerHeight && (r.width < 43.9 || r.height < 43.9)).length })) }); await phone.close();
        await sharp(path.join(dir, `MAIN-1920-${theme}.png`)).resize({ width: 320 }).png().toFile(path.join(dir, `MAIN-320-${theme}.png`));
      }
      // the DOM pages under the new band, first screens
      const d = await open(1920, 1080, 'dark');
      for (const [name, url] of [['summary', '/summary'], ['project-songofmaka', '/projects/songofmaka'], ['projects', '/projects'], ['about', '/about']]) {
        await d.goto('http://localhost:3000' + url); await d.evaluate(() => document.fonts.ready); await sleep(700); await d.screenshot({ path: path.join(dir, `page-${name}-1920-dark.png`), style: HIDE });
        report.pages.push({ file: `page-${name}-1920-dark.png`, url, ...await d.evaluate(() => {
          const u = Math.min(innerHeight / 1080, innerWidth / 1500), band = document.querySelector('.notes-topline').getBoundingClientRect(), shown = e => e.checkVisibility({ visibilityProperty: true });
          // HTML boxes only: a plinth's lead-in circles are drawn far past its face and clipped by it
          const first = [...document.querySelectorAll('.notes-page > main *')].filter(e => e instanceof HTMLElement && shown(e) && !e.closest('.notes-visually-hidden')).map(e => e.getBoundingClientRect()).filter(r => r.height > 0);
          const chrome = [...document.querySelectorAll('.notes-sides, .notes-theme, .notes-way-back .player')].filter(shown).map(e => e.getBoundingClientRect());
          const overlap = chrome.some((a, i) => chrome.slice(i + 1).some(b => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top));
          return { bandU: band.bottom / u, contentTopU: Math.min(...first.map(r => r.top)) / u, chromeInsideBand: chrome.every(r => r.bottom <= band.bottom + .5), chromeOverlap: overlap, wayBack: document.querySelector('.notes-way-back')?.innerText.replace(/\s+/g, ' ').trim(), h1: [...document.querySelectorAll('h1')].filter(shown).map(e => e.textContent), horizontalOverflow: document.documentElement.scrollWidth > innerWidth, smallTargets: [...document.querySelectorAll('a,button,summary')].filter(shown).map(e => e.getBoundingClientRect()).filter(r => r.top < innerHeight && (r.width < 43.9 || r.height < 43.9)).length };
        }) });
      }
      await d.close();
    }
    if (!process.argv.includes('--smoke') && !only.length) {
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
      if (r4) {
        // direction 03 §7 on pages loaded directly, and with no deck (a phone)
        for (const [url, w, h, want, href] of [['/projects/songofmaka', 1920, 1080, 'BACK TO THE DECK', '/?record=songofmaka'], ['/projects', 1920, 1080, 'BACK TO THE DESK', '/'], ['/about', 1920, 1080, 'BACK TO THE DESK', '/'], ['/summary', 1920, 1080, 'BACK TO THE DESK', '/'], ['/projects/songofmaka', 390, 844, 'BACK TO THE RECORDS', '/projects']]) {
          const q = await open(w, h, 'dark'); await q.goto('http://localhost:3000' + url); await q.evaluate(() => document.fonts.ready); await sleep(600);
          const got = await q.evaluate(() => { const back = [...document.querySelectorAll('.notes-way-back')].find(e => e.checkVisibility()); return { label: back?.innerText.replace(/\s+/g, ' ').trim() ?? '', href: back?.querySelector('a')?.getAttribute('href'), h1: [...document.querySelectorAll('h1')].map(e => e.textContent) }; });
          report.returns.push({ url, key: null, direct: `${w}x${h}`, want, wantHref: href, ...got, pass: got.label.includes(want) && got.href === href, h1Direct: true }); await q.close();
        }
      }
      try { report.plates=await require('./make-plate.cjs').renderPlates(browser,dir); } catch(e) { report.errors.push(String(e)); if(fs.existsSync(path.join(dir,'plates.json'))) report.plates=JSON.parse(fs.readFileSync(path.join(dir,'plates.json'))); }
    }
  } catch(e) { report.errors.push(e.stack); }
  const failures=field=>report.captures.flatMap(c=>(c[field]||[]).filter(x=>!x.pass).map(x=>({file:c.file,...x})));
  const frames = only.length ? 10 * only.length : 30, stageReturns = report.returns.filter(c => !c.h1Direct);
  test('objects-whole',report.captures.length>=frames&&!failures('objects').length,failures('objects'));
  test('lettering-and-chrome',report.captures.length>=frames&&report.captures.every(c=>!c.clipped.length),report.captures.filter(c=>c.clipped.length).map(c=>({file:c.file,clipped:c.clipped})));
  const indices=report.captures.filter(c=>c.index).map(c=>({file:c.file,...c.index}));
  test('index-margins',indices.length>=frames&&indices.every(c=>Math.abs(c.top-indices[0].top)<.1&&Math.abs(c.right-indices[0].right)<.1),indices);
  test('selection',report.selection.length===18&&report.selection.every(c=>c.pass),report.selection);
  test('return-labels',report.returns.length===(r4?11:6)&&report.returns.every(c=>c.pass),report.returns);
  test('flat-lettering-ground',report.captures.length>=frames&&!failures('ground').length,failures('ground'));
  test('one-h1',report.captures.every(c=>c.h1.length===1)&&stageReturns.length===6&&stageReturns.every(c=>c.h1.length===1),[...report.captures,...stageReturns].filter(c=>c.h1.length!==1).map(c=>({file:c.file,url:c.url,key:c.key,h1:c.h1})));
  test('plate-pool',Object.keys(report.plates||{}).length===6&&Object.values(report.plates).every(c=>c.pool?.result==='pass'),Object.entries(report.plates||{}).map(([file,c])=>({file,pool:c.pool})));
  if (r4) {
    const stills = report.captures.filter(c => !c.file.startsWith('sleeve-')), want = { 1920: .6, 3440: .7, 3840: .7 };
    test('A04 §3 test 1: object share 20% at most, edge clearances, field share 60% (V16) and 70% (V21, V32)', report.main.length === 6 && report.main.every(m => m.objectShare <= .2 && m.clearPass && m.fieldShare >= want[m.width]), report.main.map(m => ({ file: m.file, objectShare: m.objectShare, objectPass: m.objectShare <= .2, fieldShare: m.fieldShare, fieldTarget: want[m.width], fieldPass: m.fieldShare >= want[m.width], bandShare: m.bandShare, letteringShare: m.letteringShare, clearU: m.clearU, clearPass: m.clearPass, objectBoxU: m.objectBoxU })));
    const band = stills.map(c => ({ file: c.file, bandU: c.bandBottom / c.u, sidesU: c.bandSidesU, plinthU: c.wayBackPlinthU, hanMinPx: Math.min(...c.han.map(x => x.px)), hanSmall: c.han.filter(x => x.px < 13.95), smallTargets: c.smallTargets, f1: c.f1, f2: c.f2 }));
    test('A04 §3 test 2: band 128u, Sides D 64u, way back plinth 88u', band.length >= frames && band.every(b => Math.abs(b.bandU - 128) <= .5 && b.sidesU.every(s => Math.abs(s - 64) <= .5) && (b.plinthU === null || Math.abs(b.plinthU - 88) <= .5)), band.map(({ file, bandU, sidesU, plinthU }) => ({ file, bandU, sidesU: [...new Set(sidesU.map(s => Math.round(s * 10) / 10))], plinthU })));
    test('A04 §3 test 2: Chinese 14 px', band.every(b => !b.hanSmall.length), band.map(({ file, hanMinPx, hanSmall }) => ({ file, hanMinPx, hanSmall })).filter(b => b.hanSmall.length || /MAIN-1920-dark/.test(b.file)));
    test('mono 11 px', stills.every(c => c.mono.every(x => x.px >= 10.95)), stills.map(c => ({ file: c.file, monoMinPx: Math.min(...c.mono.map(x => x.px)), small: c.mono.filter(x => x.px < 10.95) })).filter(c => c.small.length || /DECK-1920-dark/.test(c.file)));
    test('targets-44px', report.captures.every(c => !c.smallTargets.length), report.captures.filter(c => c.smallTargets.length).map(c => ({ file: c.file, small: c.smallTargets })));
    test('F1', stills.every(c => !c.f1.length), stills.filter(c => c.f1.length).map(c => ({ file: c.file, f1: c.f1 })));
    test('F2', stills.every(c => !c.f2.length), stills.filter(c => c.f2.length).map(c => ({ file: c.file, f2: c.f2 })));
    test('A04 §3 test 3: name block within 360 x 240u at L+48, 40u under the band, 48u clear of every object mask', report.main.length === 6 && report.main.every(m => m.nameBlockU && m.nameBlockU.left >= 47.5 && m.nameBlockU.top >= m.bandU + 39.5 && m.nameBlockU.right <= 408.5 && m.nameBlockU.bottom <= m.bandU + 280.5 && m.objectPixelsWithin48uOfName === 0), report.main.map(m => ({ file: m.file, nameBlockU: m.nameBlockU, bandU: m.bandU, objectPixelsWithin48uOfName: m.objectPixelsWithin48uOfName })));
    test('A04 §1 test 1 on the deck and Ask frames (a window holding 16u of a control\'s text holds 24u of arc, Side rim or Arm, or a whole numeral)', report.windows.length === 4 && report.windows.every(w => w.pass), report.windows);
    test('no bare control on the deck and Ask frames', report.windows.length === 4 && report.windows.every(w => !w.bareControls.length), report.windows.map(w => ({ file: w.file, bareControls: w.bareControls })));
    test('facts', report.captures.every(c => !c.factsBad.length), report.captures.filter(c => c.factsBad.length).map(c => ({ file: c.file, bad: c.factsBad })));
    test('DOM pages under the new band', report.pages.length === 4 && report.pages.every(g => Math.abs(g.bandU - 128) <= .5 && g.contentTopU >= g.bandU && g.chromeInsideBand && !g.chromeOverlap && !g.horizontalOverflow), report.pages);
    test('narrow, phone and 320 px frames taken', report.extra.length === 4 && ['dark', 'light'].every(t => fs.existsSync(path.join(dir, `MAIN-320-${t}.png`))), report.extra);
  }
  if (scene) {
    const want = only.length ? only.length * 2 : 6;
    for (const k of ['E2', 'E3', 'E4', 'E5']) test(`A01 E-${k[1]} on DECK at the three widths`, report.deck.length === want && report.deck.every(d => d[k].pass), report.deck.map(d => ({ file: d.file, ...d[k] })));
    test('A01 E-1 on DECK at the three widths (every target of E.4)', report.deck.length === want && report.deck.every(d => d.E1.pass), report.deck.map(d => ({ file: d.file, ...d.E1 })));
    test('A01 E-1 without its area clause (disc 440 to 500u, disc to slab 0.40, slab 92 to 98% of the zone at V16, minor to major 0.76, arm over band 1)', report.deck.length === want && report.deck.every(d => d.E1.passButArea), report.deck.map(d => ({ file: d.file, discMajorU: d.E1.discMajorU, discToSlab: d.E1.discToSlab, slabZoneShare: d.E1.slabZoneShare, minorToMajor: d.E1.minorToMajor })));
    const poses = report.deck.map(d => JSON.stringify([...d.E5.poseMm.c, ...d.E5.poseMm.t].map(v => Math.round(v * 10) / 10)));
    test('A01 E-5: the pose is equal in mm at the three widths', report.deck.length === want && new Set(poses).size === 1, report.deck.map((d, i) => ({ file: d.file, pose: poses[i] })));
    test('wall foot over the lettering on DECK (the foot stands above every lettering rect it crosses)', report.deck.length === want, report.deck.map(d => ({ file: d.file, wallFootU: d.wallFootU })));
    for (const n of [1, 2, 3, 4]) test(`A04 §4 test ${n} on MAIN at V16, both themes`, report.ink.length === 2 && report.ink.every(i => i['test' + n].pass), report.ink.map(i => ({ theme: i.theme, ...i['test' + n] })));
    test('lamp ratio within 0.1 of 1.25 dark and 0.92 light (and of amendment 04\'s 1.21)', report.ink.length === 2 && report.ink.every(i => i.lamp.pass), report.ink.map(i => ({ theme: i.theme, ...i.lamp })));
    test('no bare control over the canvas in MAIN, DECK, T1 and ASK', report.bare.length === 8 && report.bare.every(b => !b.bareControls.length), report.bare);
    const files = [...['dark', 'light'].flatMap(t => [...['MAIN', 'CRATE', 'DECK', 'T1', 'ASK'].flatMap(s => [`${s}-1920-${t}.png`, `${s}-1920-${t}-plain.png`]), ...['a', 'b', 'c'].map(k => `MAIN-region-${k}-${t}.png`), `MAIN-320-${t}.png`]), ...[3440, 3840].flatMap(w => [`MAIN-${w}-dark.png`, `DECK-${w}-dark.png`]), 'MAIN-rain-1920-dark.png', ...['summary-dark', 'summary-dark@2x', 'summary-light', 'summary-light@2x', 'phone-dark', 'phone-light'].map(n => `plate-${n}.png`)];
    test('the brief\'s frames are in the folder', files.every(f => fs.existsSync(path.join(dir, f))), files.filter(f => !fs.existsSync(path.join(dir, f))));
  }
  fs.writeFileSync(path.join(dir, only.length ? 'checks-partial.json' : 'checks.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({renderer:report.renderer,captures:report.captures.length,errors:report.errors,failures:Object.entries(report.tests).filter(([,t])=>!t.pass).map(([n])=>n)},null,2));
  await browser.close(); if(report.errors.length) process.exitCode=1;
}
module.exports = { captureSequence };
// --r5: round 5 (brief r5-landing-ink). The r4s evidence again, into captures/r5-scene, then the notes landing (amendment 04 §5).
// --r5 --part=landing runs that part alone and merges it into the folder's checks.json.
async function round5() {
  const dir = path.resolve(__dirname, '../captures/r5-scene'); fs.mkdirSync(dir, { recursive: true });
  const part = (process.argv.find(a => a.startsWith('--part=')) || '').slice(7);
  // amendment 05 §2's boxes replace amendment 04's for every §4 test of this mode (earlier modes keep theirs)
  Object.assign(REGIONS, { a: [1000, 780, 800, 280], b: [1300, 340, 240, 260], c: [640, 170, 260, 280] });
  RULING.crateInWideDeck = false;
  const file = path.join(dir, 'checks.json'), kept = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : null;
  if (!part) await round3Fix(true, true, 'r5-scene');
  const report = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : { tests: {}, errors: [] };
  // a whole run writes the file anew: this mode's earlier results (an earlier wording of a test among them) are kept
  if (part) report.errors = []; // a part's run reports its own errors, not an earlier run's
  if (kept && !part) { for (const [k, v] of Object.entries(kept.tests)) if (k.startsWith('r5 ')) report.tests[k] ??= v; report.r5 = kept.r5; }
  const r5 = report.r5 ??= {}, test = (name, pass, evidence) => report.tests['r5 ' + name] = { pass: !!pass, evidence };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const HIDE = 'nextjs-portal{display:none!important}';
  const open = async (theme, reducedMotion = 'no-preference') => { const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, reducedMotion }); await p.addInitScript(t => localStorage.setItem('nd-theme', t), theme); p.on('pageerror', e => report.errors.push(e.message)); await p.clock.install(); await p.goto('http://localhost:3000/'); await p.waitForSelector('[data-ready="true"]', { timeout: 45000 }); await p.evaluate(() => document.fonts.ready); await p.evaluate(() => window.__nd.scene.setWeather('clear', { instant: true })); return p; };
  const idle = async p => { await p.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.busy === 'false'); await sleep(350); };
  const state = p => p.evaluate(() => { const s = document.querySelector('[data-nd-stage]'), l = document.querySelector('.needle-liner'), o = document.querySelector('.needle-landing-outline'), r = o?.getBoundingClientRect(); return { shot: s.dataset.shot, busy: s.dataset.busy, phase: l?.dataset.phase ?? null, step: o ? Number(o.dataset.step) : null, rect: r ? [r.left, r.top, r.right, r.bottom] : null, url: location.pathname + location.search, h1: [...document.querySelectorAll('h1')].filter(e => e.checkVisibility({ visibilityProperty: true })).length, nd: JSON.stringify(history.state?.nd?.state), sleeve: window.__nd.scene.info().sleeveTurn.amount, scrollY, t: performance.now() }; });
  const raw = async (p, style = '') => { const { data, info } = await sharp(await p.screenshot({ style: HIDE + style })).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; };
  const save = (f, name) => sharp(f.data, { raw: { width: f.w, height: f.h, channels: 3 } }).png().toFile(path.join(dir, name));
  // largest channel difference of two pixels: 1 is the rasteriser's rounding of an anti-aliased edge under a clip, not a mix of two frames
  const far = (a, b) => Math.max(Math.abs((a >> 16) - (b >> 16)), Math.abs((a >> 8 & 255) - (b >> 8 & 255)), Math.abs((a & 255) - (b & 255)));
  const area = r => Math.max(0, Math.min(1920, r[2]) - Math.max(0, r[0])) * Math.max(0, Math.min(1080, r[3]) - Math.max(0, r[1]));
  if (!part || part === 'landing') try {
    r5.landing = [];
    for (const theme of ['dark', 'light']) {
      const out = { theme }, p = await open(theme);
      await p.keyboard.press('2'); await idle(p); // Chu Yu Hong on the deck, by its key
      out.renderer = await p.evaluate(() => window.__nd.scene.info().renderer);
      // 1. at the site's own speed: every animation frame logs the rect
      const logged = async key => {
        await p.evaluate(() => { const log = window.__r5log = []; let last = ''; const tick = () => { const s = document.querySelector('[data-nd-stage]'), o = document.querySelector('.needle-landing-outline'), r = o?.getBoundingClientRect(); const now = JSON.stringify([s.dataset.shot, document.querySelector('.needle-liner')?.dataset.phase ?? null, r ? [r.left, r.top, r.right, r.bottom] : null]); if (now !== last) { last = now; log.push({ t: Math.round(performance.now()), v: JSON.parse(now) }); } if (window.__r5log === log) requestAnimationFrame(tick); }; tick(); });
        const t0 = await p.evaluate(() => Math.round(performance.now())); await p.keyboard.press(key); await sleep(1600); await idle(p);
        return (await p.evaluate(() => { const l = window.__r5log; window.__r5log = null; return l; })).map(e => ({ ms: e.t - t0, shot: e.v[0], phase: e.v[1], rect: e.v[2] }));
      };
      const grows = (log, sign) => { const rects = log.filter(e => e.rect).map(e => e.rect), areas = rects.map(area); return { steps: rects.length, areas, monotone: rects.every((r, i) => !i || (sign > 0 ? r[0] <= rects[i - 1][0] && r[1] <= rects[i - 1][1] && r[2] >= rects[i - 1][2] && r[3] >= rects[i - 1][3] && areas[i] > areas[i - 1] : r[0] >= rects[i - 1][0] && r[1] >= rects[i - 1][1] && r[2] <= rects[i - 1][2] && r[3] <= rects[i - 1][3] && areas[i] < areas[i - 1])) }; };
      const openLog = await logged('f'), s1 = await state(p), backLog = await logged('Escape'), s2 = await state(p);
      out.real = { open: { log: openLog, ...grows(openLog, 1), end: s1 }, back: { log: backLog, ...grows(backLog, -1), end: s2 } };
      out.real.pass = out.real.open.steps === 5 && out.real.open.monotone && s1.shot === 'NOTES' && s1.phase === 'open' && s1.url.startsWith('/projects/') && s1.h1 === 1 && out.real.back.steps === 5 && out.real.back.monotone && s2.shot === 'DECK' && s2.phase === null && s2.url.startsWith('/?record=') && s2.h1 === 1;
      // 2. the page's clock held at every step: the frame, the page alone and the scene alone at that instant
      const stepped = async (key, name) => {
        const deck = await raw(p), frames = [], before = await state(p);
        await p.clock.pauseAt(new Date(await p.evaluate(() => Date.now()) + 60)); await sleep(200);
        await p.keyboard.press(key);
        let last = null;
        for (let i = 0; i < 200; i++) {
          await p.clock.runFor(20); const s = await state(p);
          if (s.phase === 'landing' && s.step !== last) {
            last = s.step;
            const a = await raw(p), page = await raw(p, '.needle-liner{clip-path:none!important}.needle-landing-outline{display:none!important}'), scene = await raw(p, '.needle-liner,.needle-liner *{visibility:hidden!important}.needle-landing-outline{display:none!important}');
            const [l, t, r, b] = s.rect, ring = 2; let inPage = 0, inScene = 0, onLine = 0, neither = 0, lineOdd = 0, pageWrong = 0, sceneWrong = 0; const odd = []; let worst = 0;
            for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
              const v = pxOf(a, x, y), inside = x >= l && x < r && y >= t && y < b, deep = x >= l + ring && x < r - ring && y >= t + ring && y < b - ring;
              if (deep) { inPage++; const d = far(v, pxOf(page, x, y)); if (d) { pageWrong++; worst = Math.max(worst, d); if (d > 1 && odd.length < 12) odd.push([x, y, hexOf(v), hexOf(pxOf(page, x, y))]); } } else if (!inside) { inScene++; const d = far(v, pxOf(scene, x, y)); if (d) { sceneWrong++; worst = Math.max(worst, d); } } else { onLine++; if (v !== pxOf(page, x, y) && v !== pxOf(scene, x, y)) lineOdd++; }
              if ((deep || !inside) && far(v, pxOf(deep ? page : scene, x, y)) > 1) neither++;
            }
            await save(a, `landing-${name}-${theme}-step${s.step}.png`);
            frames.push({ step: s.step, rect: s.rect, coveredPx: area(s.rect), pagePx: inPage, pageNotExactlyThePage: pageWrong, scenePx: inScene, sceneNotExactlyTheScene: sceneWrong, largestChannelDifference: worst, outlinePx: onLine, outlineNeitherFrame: lineOdd, blendedPx: neither, firstOdd: odd, a });
          }
          if (i > 3 && s.busy === 'false' && s.phase !== 'landing' && s.phase !== 'preparing' && s.url !== before.url) break;
        }
        await p.clock.resume(); await idle(p);
        const end = await raw(p); await save(end, `landing-${name}-${theme}-end.png`); await save(deck, `landing-${name}-${theme}-start.png`);
        // the six steps as one strip, each at a third
        const cells = [...frames.map(f => f.a), end], small = await Promise.all(cells.map(f => sharp(f.data, { raw: { width: f.w, height: f.h, channels: 3 } }).resize({ width: 640 }).png().toBuffer()));
        await sharp({ create: { width: 640 * 3 + 8, height: 360 * 2 + 4, channels: 3, background: '#808080' } }).composite(small.map((input, i) => ({ input, left: (i % 3) * 644, top: Math.floor(i / 3) * 364 }))).png().toFile(path.join(dir, `landing-${name}-${theme}-strip.png`));
        return { frames: frames.map(({ a, ...f }) => f), end: await state(p) };
      };
      const deck = await state(p);
      out.open = await stepped('f', 'open'); out.back = await stepped('Escape', 'back');
      // the deck is restored as it stood: by Escape from a scrolled page, and by the browser's back
      const same = s => s.shot === 'DECK' && s.url === deck.url && s.nd === deck.nd && s.sleeve === 0 && s.phase === null && s.h1 === 1 && s.scrollY === 0;
      await p.keyboard.press('f'); await sleep(1400); await idle(p); await p.mouse.move(960, 600); await p.mouse.wheel(0, 900); await sleep(400); const scrolled = await state(p); await p.keyboard.press('Escape'); await sleep(1200); await idle(p); const byEscape = await state(p);
      await p.keyboard.press('f'); await sleep(1400); await idle(p); const again = await state(p); await p.goBack(); await sleep(1200); await idle(p); const byBack = await state(p);
      out.restore = { deck, afterSteppedBack: out.back.end, scrolledTo: scrolled.scrollY, byEscape, notesAgain: again.url, byBack, pass: same(out.back.end) && scrolled.scrollY > 0 && same(byEscape) && again.shot === 'NOTES' && same(byBack) };
      const clean = (run, sign) => run.frames.length === 5 && run.frames.every((f, i) => f.largestChannelDifference <= 1 && f.blendedPx === 0 && (!i || Math.sign(f.coveredPx - run.frames[i - 1].coveredPx) === sign));
      out.pass = out.real.pass && clean(out.open, 1) && out.open.end.shot === 'NOTES' && clean(out.back, -1) && out.back.end.shot === 'DECK';
      r5.landing.push(out); await p.close();
      // 3. reduced motion: the clock stepped 16 ms at a time, every frame kept
      const q = await open(theme, 'reduce'); await q.keyboard.press('2'); await idle(q);
      const swap = async key => {
        await q.clock.pauseAt(new Date(await q.evaluate(() => Date.now()) + 60)); await sleep(200);
        const first = await raw(q); await q.keyboard.press(key); const seen = [first];
        for (let i = 0; i < 12; i++) { await q.clock.runFor(16); seen.push(await raw(q)); }
        await q.clock.resume(); await idle(q); const last = await raw(q);
        const same = (a, b) => { let n = 0; for (let i = 0; i < a.data.length; i += 3) if (a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1] || a.data[i + 2] !== b.data[i + 2]) n++; return n; };
        const kinds = seen.map(f => same(f, first) === 0 ? 'from' : same(f, last) === 0 ? 'to' : 'other');
        return { frames: kinds, differingFromBoth: kinds.filter(k => k === 'other').length, end: await state(q) };
      };
      out.reduced = { open: await swap('f'), back: await swap('Escape') };
      out.reduced.pass = out.reduced.open.differingFromBoth === 0 && out.reduced.open.end.shot === 'NOTES' && out.reduced.back.differingFromBoth === 0 && out.reduced.back.end.shot === 'DECK';
      await q.close();
    }
    test('landing: at the site\'s speed the rect only grows over five logged steps to the whole frame, and only shrinks on the way back', r5.landing.every(o => o.real.pass), r5.landing.map(o => ({ theme: o.theme, open: { steps: o.real.open.steps, areas: o.real.open.areas, monotone: o.real.open.monotone, end: o.real.open.end }, back: { steps: o.real.back.steps, areas: o.real.back.areas, monotone: o.real.back.monotone, end: o.real.back.end } })));
    test('landing: no sampled frame holds a pixel that is neither the scene\'s frame nor the page\'s at that pixel (within 1/255 a channel; the 2 px ring of the outline apart)', r5.landing.every(o => o.pass), r5.landing.map(o => ({ theme: o.theme, open: o.open.frames, back: o.back.frames })));
    test('landing: back (Escape from a scrolled page, the browser back) restores the deck as it stood: url, state, sleeve home, one h1', r5.landing.every(o => o.restore.pass), r5.landing.map(o => ({ theme: o.theme, ...o.restore })));
    test('landing: under reduced motion no frame stands between the two states', r5.landing.every(o => o.reduced.pass), r5.landing.map(o => ({ theme: o.theme, ...o.reduced })));
  } catch (e) { report.errors.push(e.stack); }
  // items 2 to 4: the tea set's crop (kettle, cup and steam, 40 px round them), token hexes only, no specks
  if (!part || part === 'ink') try {
    r5.tea = []; r5.hexes = []; r5.specks = []; r5.steam = []; r5.regions = [];
    for (const theme of ['dark', 'light']) {
      const pal = require('./make-plate.cjs').tokens(theme), names = Object.fromEntries(Object.entries(pal).map(([k, v]) => ['#' + v.map(c => c.toString(16).padStart(2, '0')).join(''), k]));
      const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }); await p.addInitScript(t => localStorage.setItem('nd-theme', t), theme); p.on('pageerror', e => report.errors.push(e.message));
      for (const [shot, url] of [['MAIN', '/'], ['DECK', '/?record=songofmaka'], ['ASK', '/?ask=1']]) {
        await p.goto('http://localhost:3000' + url); await p.waitForSelector('[data-ready="true"]', { timeout: 45000 }); await p.evaluate(() => document.fonts.ready); await p.evaluate(() => window.__nd.scene.setWeather('clear', { instant: true })); await idle(p); await sleep(600);
        const shots = await grab(p, shot === 'MAIN' ? ['parts', 'line', 'runout', 'shadow', 'pool'] : []), url64 = shots.picture, f = await fromUrl(url64);
        const count = new Map(); for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const v = pxOf(f, x, y); count.set(v, (count.get(v) ?? 0) + 1); }
        const list = [...count].sort((a, b) => b[1] - a[1]), total = f.w * f.h, off = list.filter(([v]) => !names[hexOf(v)]), offShare = off.reduce((n, [, c]) => n + c, 0) / total;
        r5.hexes.push({ shot, theme, canvas: [f.w, f.h], distinctHexes: count.size, offTokenShare: offShare, fiveCommonestOffToken: off.slice(0, 5).map(([v, n]) => ({ hex: hexOf(v), share: n / total })), tokens: list.filter(([v]) => names[hexOf(v)]).map(([v, n]) => ({ token: names[hexOf(v)], share: Math.round(n / total * 1e4) / 1e4 })), pass: offShare < .015 });
        if (shot !== 'MAIN') continue;
        r5.renderer = await p.evaluate(() => window.__nd.scene.info().renderer);
        r5.specks.push({ theme, ...Object.fromEntries(Object.entries(REGIONS).map(([k, r]) => { const t = flatness(f, r, names, true); return [k, { specksInsideFills: t.specksInsideFills, distinctSpecks: t.distinctSpecks, firstSpecks: t.firstSpecks, singleHexPatches: t.singleHexPatches, patches: t.patches }]; })) });
        // the steam steps through eight baked shapes, six a second: region b again on twelve frames 170 ms apart, counted by distinct picture
        const phases = new Map(), leafSpecks = [], leafWhere = {}; for (let k = 0; k < 12; k++) { await sleep(170); const g = await fromUrl(await p.locator('.needle-canvas').evaluate(c => c.toDataURL())), t = flatness(g, REGIONS.b, names, true), tc = flatness(g, REGIONS.c, names, true); leafSpecks.push(tc.specksInsideFills); Object.assign(leafWhere, tc.firstSpecks); let h = 0; for (let y = REGIONS.b[1]; y < REGIONS.b[1] + REGIONS.b[3]; y++) for (let x = REGIONS.b[0]; x < REGIONS.b[0] + REGIONS.b[2]; x++) h = (h * 31 + pxOf(g, x, y)) | 0; phases.set(h, { specksInsideFills: t.specksInsideFills, firstSpecks: t.firstSpecks }); }
        r5.steam.push({ theme, regionCOnTheSameFrames: { specks: leafSpecks, where: leafWhere, note: 'the leaves sway through 24 steps at 4 a second: twelve frames over 2 s hold about eight of them' }, distinctPictures: phases.size, specks: [...phases.values()].map(v => v.specksInsideFills), firstSpecks: [...phases.values()].flatMap(v => Object.entries(v.firstSpecks)).slice(0, 12) });
        const b = await p.evaluate(() => { const i = window.__nd.scene.info(), u = i.look.uPx, q = ['pot', 'cup', 'steam', 'tray'].map(k => i.boxes[k]); return { left: Math.min(...q.map(r => r.left)) * u, top: Math.min(...q.map(r => r.top)) * u, right: Math.max(...q.map(r => r.right)) * u, bottom: Math.max(...q.map(r => r.bottom)) * u }; });
        const box = { left: Math.max(0, Math.floor(b.left - 40)), top: Math.max(0, Math.floor(b.top - 40)) }; box.width = Math.min(f.w, Math.ceil(b.right + 40)) - box.left; box.height = Math.min(f.h, Math.ceil(b.bottom + 40)) - box.top;
        const png = Buffer.from(url64.split(',')[1], 'base64');
        await sharp(png).extract(box).png().toFile(path.join(dir, `tea-${theme}.png`));
        await sharp(png).extract(box).resize({ width: box.width * 3, kernel: 'nearest' }).png().toFile(path.join(dir, `tea-${theme}@3x.png`));
        await p.screenshot({ path: path.join(dir, `MAIN-r5-${theme}.png`), style: HIDE });
        // item 2 and amendment 05 §2: the tea set measured on the parts and line masks of the same frame
        const parts = await fromUrl(shots.parts), line = await fromUrl(shots.line), ids = await p.evaluate(() => window.__nd.scene.info().partIds), o = ids.objects;
        const idAt = (x, y) => { const i = (y * f.w + x) * 3; return parts.data[i] + 256 * parts.data[i + 1]; };
        const each = (set, fn) => { for (let y = 131; y < f.h - 3; y++) for (let x = 3; x < f.w - 3; x++) if (set.has(idAt(x, y))) fn(x, y); };
        const boxOf = list => { const set = new Set(list.map(Math.abs)), q = { left: f.w, top: f.h, right: -1, bottom: -1, px: 0 }; each(set, (x, y) => { q.px++; q.left = Math.min(q.left, x); q.right = Math.max(q.right, x + 1); q.top = Math.min(q.top, y); q.bottom = Math.max(q.bottom, y + 1); }); return q; };
        const [bx, by, bw, bh] = REGIONS.b, inB = Object.fromEntries(['pot', 'cup', 'steam'].map(k => { const q = boxOf(o[k]); return [k, { ...q, pass: q.px > 0 && q.left >= bx + 8 && q.top >= by + 8 && q.right <= bx + bw - 8 && q.bottom <= by + bh - 8 }]; }));
        const ground = new Set([0, ids.wall, ids.panel]), near4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        const meets = list => { const set = new Set(list), pts = []; each(set, (x, y) => { for (const [dx, dy] of near4) if (ground.has(idAt(x + dx, y + dy))) { pts.push({ x, y, nx: dx, ny: dy }); break; } }); return pts; };
        // across an edge on open ground: how many hexes stand within 3 px of it (the ruling: never a fourth)
        const across = pts => { let most = 0, over = 0; for (const q of pts) { const seen = new Set(); for (let i = -3; i <= 3; i++) seen.add(pxOf(f, q.x + q.nx * i, q.y + q.ny * i)); most = Math.max(most, seen.size); if (seen.size > 3) over++; } return { normals: pts.length, mostHexes: most, normalsOverThree: over }; };
        const lineAt = (x, y) => line.data[(y * line.w + x) * 3] > 127;
        const edgeOf = list => { const set = new Set(list), pts = []; each(set, (x, y) => { if (near4.some(([dx, dy]) => !set.has(idAt(x + dx, y + dy)))) pts.push([x, y]); }); return pts; };
        // the light on the frame, as the print pass takes it: by night the lantern, by day far over the frame's top
        const halo = await p.evaluate(() => window.__nd.scene.info().haloCssPx), key = theme === 'dark' ? [halo[0], halo[1]] : [f.w / 2, -39 * f.h];
        // a part's silhouette where it meets open ground, the tray or the slab (another object's line is not its own), each point with its outward normal and
        // how far that normal faces away from the light (1: straight away, the underside by day), and the thickness there of the line the part carries on its own side (a washed part's line stands whole inside its edge)
        const open = new Set([...ground, ...o.tray, ...o.slab]);
        const lined = (list, whole) => { const set = new Set(list), all = new Set(whole), pts = []; each(set, (x, y) => { if (!near4.some(([dx, dy]) => open.has(idAt(x + dx, y + dy)))) return; let gx = 0, gy = 0; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (all.has(idAt(x + dx, y + dy))) { gx -= dx; gy -= dy; } const l = Math.hypot(gx, gy) || 1, ax = x - key[0], ay = y - key[1], al = Math.hypot(ax, ay); let thick = 0; for (let i = -4; i <= 0; i++) { const X = Math.round(x + gx / l * i), Y = Math.round(y + gy / l * i); if (lineAt(X, Y) && set.has(idAt(X, Y))) thick++; } pts.push({ x, y, shade: (gx * ax + gy * ay) / (l * al), thick }); });
          const bin = (lo, hi) => { const a = pts.filter(q => q.shade >= lo && q.shade < hi); return { edgePx: a.length, lined: a.length ? a.filter(q => q.thick > 0).length / a.length : 0, meanThicknessPx: a.filter(q => q.thick).reduce((s, q) => s + q.thick, 0) / (a.filter(q => q.thick).length || 1) }; };
          // the gaps in the line along the underside (shade over 0.5), in px of x
          const under = pts.filter(q => q.shade > .5).sort((a, b) => a.x - b.x), gaps = []; let from = null; for (const q of under) { if (!q.thick) from ??= q.x; else { if (from !== null && q.x - from >= 4) gaps.push(q.x - from); from = null; } }
          return { silhouettePx: pts.length, linelessShare: pts.filter(q => !q.thick).length / (pts.length || 1), litEdges: bin(-2, -.1), litEdgePxWithALine: pts.filter(q => q.shade < -.1 && q.thick).map(q => [q.x, q.y]).slice(0, 12), turning: bin(.2, .5), shadeEdges: bin(.5, .85), underside: bin(.85, 2), gapsOnTheUndersidePx: gaps }; };
        const [bodyId, lidId] = o.pot, bailId = o.pot[o.pot.length - 1];
        // a part's inside (3 px in from its own edge): the hexes it holds
        const insideOf = id => { const count = new Map(); each(new Set([id]), (x, y) => { for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) if (idAt(x + dx, y + dy) !== id) return; const v = hexOf(pxOf(f, x, y)); count.set(v, (count.get(v) ?? 0) + 1); }); return Object.fromEntries([...count].sort((a, b) => b[1] - a[1]).map(([v, n]) => [v + (names[v] ? ' ' + names[v] : ' (no token)'), n])); };
        // the step from lid to body: the hexes on the 7 px across their join
        const join = { columns: 0, columnsOfTwoHexes: 0, hexes: {} }; each(new Set([lidId]), (x, y) => { if (idAt(x, y + 1) !== bodyId) return; const seen = new Set(); for (let d = -3; d <= 3; d++) seen.add(hexOf(pxOf(f, x, y + d))); join.columns++; if (seen.size === 2) join.columnsOfTwoHexes++; for (const v of seen) join.hexes[v] = (join.hexes[v] ?? 0) + 1; });
        // the handle's dry break: gaps of 1 to 14 px between two runs of the bail on one row, and the box they stand in
        const bq = boxOf([bailId]), brk = { px: 0, left: f.w, top: f.h, right: -1, bottom: -1, rows: 0, gapWidths: {} };
        for (let y = bq.top; y < bq.bottom; y++) { let lastOn = -1, any = false; for (let x = bq.left; x < bq.right; x++) { if (idAt(x, y) !== bailId) continue; const gap = x - lastOn - 1; if (lastOn >= 0 && gap >= 1 && gap <= 14) { brk.px += gap; any = true; brk.gapWidths[gap] = (brk.gapWidths[gap] ?? 0) + 1; brk.left = Math.min(brk.left, lastOn + 1); brk.right = Math.max(brk.right, x); brk.top = Math.min(brk.top, y); brk.bottom = Math.max(brk.bottom, y + 1); } lastOn = x; } if (any) brk.rows++; }
        await sharp(Buffer.from(shots.line.split(',')[1], 'base64')).extract(box).resize({ width: box.width * 3, kernel: 'nearest' }).png().toFile(path.join(dir, `tea-line-${theme}@3x.png`));
        // amendment 05 §2: region a holds a wash edge (by night the pool's rim, by day the table's shadow) and a run-out; region c leaves of two steps
        { const ro = await fromUrl(shots.runout), edge = await fromUrl(shots[theme === 'dark' ? 'pool' : 'shadow']), [ax, ay, aw, ah] = REGIONS.a, [cx, cy, cw, ch] = REGIONS.c; let run = 0, runGround = 0, runFill = 0; const tok = k => (pal[k][0] << 16) | (pal[k][1] << 8) | pal[k][2], gr = tok('bed'), fill = tok('topShade');
          for (let y = ay; y < ay + ah; y++) for (let x = ax; x < ax + aw; x++) if (on(ro, x, y)) { run++; const v = pxOf(f, x, y); if (v === gr) runGround++; if (v === fill) runFill++; }
          const leaves = {}; for (let y = cy; y < cy + ch; y++) for (let x = cx; x < cx + cw; x++) { const k = hexOf(pxOf(f, x, y)); leaves[k] = (leaves[k] ?? 0) + 1; }
          const hexOfToken = k => hexOf(tok(k)), [near, mid] = theme === 'dark' ? ['ink', 'bed'] : ['ink', 'jadeDeep'], top6 = Object.fromEntries(Object.entries(leaves).sort((p, q) => q[1] - p[1]).slice(0, 6));
          r5.regions.push({ theme, a: { washEdge: theme === 'dark' ? 'the rim of the pool' : 'the edge of the shadow', tide: tally(f, maskEdge(edge, REGIONS.a, 1)), runOutPx: run, groundInIt: runGround, washInIt: runFill }, c: { commonestHexesPx: top6, nearLeafToken: near, middleLeafToken: mid, nearPx: leaves[hexOfToken(near)] ?? 0, middlePx: leaves[hexOfToken(mid)] ?? 0 } }); }
        r5.tea.push({ theme, file: `tea-${theme}.png`, cropPx: box, masksInBoxB: inB, tide: { kettle: tally(f, meets(o.pot)), cup: tally(f, meets(o.cup)) }, acrossAnEdge: { kettle: across(meets(o.pot)), cup: across(meets(o.cup)) }, line: { kettle: lined([bodyId], o.pot), cup: lined(o.cup, o.cup) }, lid: { bodyInside: insideOf(bodyId), lidInside: insideOf(lidId), acrossTheJoin: join }, handleBreak: { bailPx: bq.px, bailBox: [bq.left, bq.top, bq.right, bq.bottom], gapPx: brk.px, rowsBroken: brk.rows, box: brk.px ? [brk.left, brk.top, brk.right, brk.bottom] : null, gapWidths: brk.gapWidths } });
      }
      await p.close();
    }
    test('item 3: under 1.5% of the canvas on no token hex in MAIN, DECK and ASK, both themes', r5.hexes.length === 6 && r5.hexes.every(h => h.pass), r5.hexes.map(({ tokens, ...h }) => h));
    test('item 2: the kettle reads a tide where it meets open ground (20 normals; the cup too where it meets any), 25% of each silhouette lineless, no line on lit edges (under 5% of them) and one on the underside (over 60%) that is thicker there than where the edge turns, with a gap of 6 to 14 px, a handle break of 60 px or more, lid and body one token each and two hexes across 90% of their join', r5.tea.length === 2 && r5.tea.every(t => t.tide.kettle.pass && (t.tide.cup.pass || !t.tide.cup.normals) && t.line.kettle.linelessShare >= .25 && t.line.cup.linelessShare >= .25 && t.line.kettle.litEdges.lined < .05 && t.line.kettle.underside.lined > .6 && t.line.kettle.underside.meanThicknessPx > t.line.kettle.turning.meanThicknessPx && t.line.kettle.gapsOnTheUndersidePx.some(g => g >= 6 && g <= 14) && t.handleBreak.gapPx >= 60 && Object.keys(t.lid.bodyInside).length === 1 && Object.keys(t.lid.lidInside).length === 1 && t.lid.acrossTheJoin.columnsOfTwoHexes >= .9 * t.lid.acrossTheJoin.columns), r5.tea);
    test('amendment 05 §2: region a holds a wash edge read on 20 normals and a run-out with both ground and wash in it; region c holds leaves of two steps (200 px each)', r5.regions.length === 2 && r5.regions.every(g => g.a.tide.pass && g.a.groundInIt > 200 && g.a.washInIt > 200 && g.c.nearPx > 200 && g.c.middlePx > 200), r5.regions);
    test('amendment 05 §2: the steam, cup and kettle masks lie whole in box b, 8u clear of its edges', r5.tea.length === 2 && r5.tea.every(t => ['pot', 'cup', 'steam'].every(k => t.masksInBoxB[k].pass)), r5.tea.map(t => ({ theme: t.theme, boxB: REGIONS.b, ...t.masksInBoxB })));
    test('item 4: no speck inside a fill in regions a, b and c of MAIN, both themes', r5.specks.length === 2 && r5.specks.every(s => ['a', 'b', 'c'].every(k => s[k].specksInsideFills === 0)), r5.specks);
    test('item 4: no speck in region b on any shape the steam takes (twelve frames 170 ms apart, both themes)', r5.steam.length === 2 && r5.steam.every(s => s.distinctPictures >= 6 && s.specks.every(n => n === 0)), r5.steam);
    test('item 4: no speck in region c on twelve frames 170 ms apart as the leaves sway, both themes', r5.steam.length === 2 && r5.steam.every(s => s.regionCOnTheSameFrames.specks.every(n => n === 0)), r5.steam.map(s => ({ theme: s.theme, ...s.regionCOnTheSameFrames })));
  } catch (e) { report.errors.push(e.stack); }
  // amendment 05: §1 test 2 (captions), §3 (one ground under the lettering, the wall's foot), §4 (the day shadows), §5 (no crate in DECK and ASK)
  if (!part || part === 'a05') try {
    const a05 = r5.a05 = { captions: [], rows: [], ground: [], shadows: [], crate: [] };
    const scan = () => {
      const u = Math.min(innerHeight / 1080, innerWidth / 1500), stage = document.querySelector('[data-nd-stage]'), shown = n => n.checkVisibility({ visibilityProperty: true });
      const box = r => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
      const band = document.querySelector('.needle-page .notes-topline'), bandBottom = band.getBoundingClientRect().bottom + (parseFloat(getComputedStyle(band, '::after').height) || 0);
      const rects = [], walk = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) { const n = walk.currentNode, e = n.parentElement; if (!n.textContent.trim() || !e || !shown(e) || e.closest('script,style,noscript,nextjs-portal,.notes-visually-hidden')) continue; const range = document.createRange(); range.selectNodeContents(n); for (const r of range.getClientRects()) if (r.width && r.height) rects.push({ text: n.textContent.trim().slice(0, 40), chrome: !!e.closest('.needle-chrome'), ...box(r) }); }
      const captions = [...stage.querySelectorAll('.player-loose')].filter(shown).map(l => {
        const cap = l.querySelector(':scope > .player-caption'), pic = l.querySelector('.player-loose-picture'); if (!cap || !pic || !shown(cap)) return null;
        const v = (pic.querySelector('.player-vinyl') || pic).getBoundingClientRect(), arm = pic.querySelector('[data-form="arm"]'), tip = arm?.querySelector('[data-stylus]')?.getBoundingClientRect(), m = arm?.getScreenCTM();
        return { text: cap.textContent.trim(), cap: box(cap.getBoundingClientRect()), side: { cx: v.x + v.width / 2, cy: v.y + v.height / 2, r: v.width / 2 }, arm: arm && tip ? { x0: m.a * 32 + m.c * 22 + m.e, y0: m.b * 32 + m.d * 22 + m.f, x1: tip.x + tip.width / 2, y1: tip.y + tip.height / 2 } : null, nothingBetween: pic.nextElementSibling === cap, inBand: !!l.closest('.needle-chrome') };
      }).filter(Boolean);
      const column = document.querySelector('.needle-column')?.getBoundingClientRect(), rows = [...stage.querySelectorAll('.needle-bands > button, .needle-questions > button')].filter(shown).map(b => { const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, text: b.textContent.trim().slice(0, 30) }; });
      const i = window.__nd.scene.info();
      const askSide = document.querySelector('.needle-ask-new .player-vinyl')?.getBoundingClientRect(), notes = askSide ? [...document.querySelectorAll('.needle-ask-new > p, .needle-ask-new .player-not-yet')].filter(shown).flatMap(n => { const range = document.createRange(); range.selectNodeContents(n); return [...range.getClientRects()].map(r => ({ text: n.textContent.trim().slice(0, 40), cap: box(r), side: { cx: askSide.x + askSide.width / 2, cy: askSide.y + askSide.height / 2, r: askSide.width / 2 }, arm: null })); }) : [];
      return { u, width: innerWidth, height: innerHeight, bandBottom, rects, captions, notes, rows, dayThrow: i.floor.dayThrow, column: column ? box(column) : null, ids: i.partIds, boxes: i.boxes, feet: i.floor.feet, wallFoot: i.room.wallFoot, uPx: i.look.uPx, blockLeft: i.look.blockLeftPx };
    };
    const leader = p => p.evaluate(() => { const l = document.querySelector('[data-stylus-leader]'); if (!l || !l.checkVisibility()) return null; const m = l.getScreenCTM(), at = (x, y) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; return [...at(l.x1.baseVal.value, l.y1.baseVal.value), ...at(l.x2.baseVal.value, l.y2.baseVal.value)]; });
    for (const theme of ['dark', 'light']) for (const [w, h] of [[1920, 1080], [3440, 1440], [3840, 1080]]) {
      const pal = require('./make-plate.cjs').tokens(theme), names = Object.fromEntries(Object.entries(pal).map(([k, v]) => ['#' + v.map(c => c.toString(16).padStart(2, '0')).join(''), k]));
      const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); await p.addInitScript(t => localStorage.setItem('nd-theme', t), theme); p.on('pageerror', e => report.errors.push(e.message));
      for (const [shot, url] of [['DECK', '/?record=songofmaka'], ['ASK', '/?ask=1'], ...(w === 1920 ? [['MAIN', '/']] : [])]) {
        await p.goto('http://localhost:3000' + url); await p.waitForSelector('[data-ready="true"]', { timeout: 45000 }); await p.evaluate(() => document.fonts.ready); await p.evaluate(() => window.__nd.scene.setWeather('clear', { instant: true })); await p.mouse.move(w - 4, h - 4); await idle(p); await sleep(600);
        const name = `${shot}-${w}-${theme}`, d = await p.evaluate(scan), shots = await grab(p, ['parts', 'shadow']), f = await fromUrl(shots.picture), parts = await fromUrl(shots.parts), shadow = await fromUrl(shots.shadow), u = d.u, o = d.ids.objects;
        if (!fs.existsSync(path.join(dir, name + '.png')) || part) await p.screenshot({ path: path.join(dir, name + '.png'), style: HIDE });
        const idAt = (x, y) => { const i = (y * parts.w + x) * 3; return parts.data[i] + 256 * parts.data[i + 1]; }, ground = new Set([0, d.ids.wall, d.ids.panel]), band = Math.ceil(d.bandBottom);
        const nameOf = id => ground.has(id) ? (id ? 'wall' : 'floor') : Object.entries(o).find(([, list]) => list.map(Math.abs).includes(id))?.[0] ?? 'part ' + id;
        // §1 test 2: every caption under its own Side; on the T17 grid no tile holds one without its Side
        if (w === 1920) {
          const xs = [], ys = []; for (let x = 0; x + 400 * u <= d.width; x += 200 * u) xs.push(x); if (xs[xs.length - 1] !== d.width - 400 * u) xs.push(d.width - 400 * u); for (let y = 0; y + 300 * u <= d.height; y += 200 * u) ys.push(y); if (ys[ys.length - 1] !== d.height - 300 * u) ys.push(d.height - 300 * u);
          const tilesAlone = c => { const alone = [];
            for (const y of ys) for (const x of xs) {
              if (Math.min(c.cap.right, x + 400 * u) - Math.max(c.cap.left, x) < 16 * u || Math.min(c.cap.bottom, y + 300 * u) - Math.max(c.cap.top, y) < Math.min(8 * u, c.cap.bottom - c.cap.top)) continue;
              let rim = 0; for (let k = 0; k < 720; k++) { const px = c.side.cx + c.side.r * Math.cos(k * Math.PI / 360), py = c.side.cy + c.side.r * Math.sin(k * Math.PI / 360); if (px >= x && px < x + 400 * u && py >= y && py < y + 300 * u) rim++; }
              let arm = 0; if (c.arm) for (let k = 0; k <= 100; k++) { const px = c.arm.x0 + (c.arm.x1 - c.arm.x0) * k / 100, py = c.arm.y0 + (c.arm.y1 - c.arm.y0) * k / 100; if (px >= x && px < x + 400 * u && py >= y && py < y + 300 * u) arm++; }
              if (rim * c.side.r * Math.PI / 360 < 24 * u && (!c.arm || arm * Math.hypot(c.arm.x1 - c.arm.x0, c.arm.y1 - c.arm.y0) / 100 < 24 * u)) alone.push([Math.round(x / u), Math.round(y / u)]);
            }
            return alone; };
          const caps = d.captions.map(c => {
            const gap = (c.cap.top - (c.side.cy + c.side.r)) / u, off = ((c.cap.left + c.cap.right) / 2 - c.side.cx) / u, alone = tilesAlone(c);
            return { text: c.text, inBand: c.inBand, capTopUnderSideFootU: Math.round(gap * 10) / 10, offCentreU: Math.round(off * 10) / 10, nothingBetween: c.nothingBetween, tilesHoldingItWithoutItsSide: alone, pass: gap >= 0 && gap <= 20 && Math.abs(off) <= 2 && c.nothingBetween && !alone.length };
          });
          a05.captions.push({ file: name + '.png', tiles: [xs.length, ys.length], captions: caps, linesOfTheNoteUnderItsSide: d.notes.map(n => ({ text: n.text, topU: Math.round(n.cap.top / u), bottomU: Math.round(n.cap.bottom / u), tilesHoldingItWithoutItsSide: tilesAlone(n) })), pass: caps.length > 0 && caps.every(c => c.pass) });
          // §1 test 1 as before, captions apart: legends and rows, a 400 x 300 window stepped 20u
          if (shot !== 'MAIN') { const sc = await p.evaluate(a04Scan), shot1 = await sharp(await p.screenshot({ style: HIDE })).removeAlpha().raw().toBuffer({ resolveWithObject: true }); sc.controlText = sc.controlText.filter(t => t.kind !== 'caption'); a05.rows.push({ file: name + '.png', ...a04Windows({ data: shot1.data, width: shot1.info.width, height: shot1.info.height }, sc) }); }
        }
        if (shot !== 'MAIN') {
          // §3: under every DOM text rect grown 24u the canvas is one hex; the wall's foot leaves the frame, it does not end in it
          const texts = d.rects.filter(r => !r.chrome && r.bottom > band).map(r => { const count = new Map(); for (let y = Math.max(band, Math.floor(r.top - 24 * u)); y < Math.min(f.h, Math.ceil(r.bottom + 24 * u)); y++) for (let x = Math.max(0, Math.floor(r.left - 24 * u)); x < Math.min(f.w, Math.ceil(r.right + 24 * u)); x++) { const v = pxOf(f, x, y); count.set(v, (count.get(v) ?? 0) + 1); } const list = [...count].sort((a, b) => b[1] - a[1]), n = list.reduce((s, q) => s + q[1], 0); return { text: r.text, hexes: list.length, ground: hexOf(list[0][0]), token: names[hexOf(list[0][0])] ?? null, share: list[0][1] / n }; });
          const bad = texts.filter(t => t.hexes > 1), ends = d.wallFoot.map(q => ({ x: Math.round(q.x), y: Math.round(q.y), insideTheFrame: q.x > 0 && q.x < d.width && q.y > band && q.y < d.height }));
          a05.ground.push({ file: name + '.png', textRects: texts.length, rectsOnMoreThanOneHex: bad.length, grounds: [...new Set(texts.map(t => t.ground + ' ' + t.token))], worst: bad.sort((a, b) => a.share - b.share).slice(0, 4), wallFootEnds: ends, pass: texts.length > 0 && !bad.length && ends.every(e => !e.insideTheFrame) });
          // §5: no crate; hovering each row, its leader crosses nothing but the deck; open floor from the column to the deck
          let cratePx = 0, between = 0; for (let i = 0; i < parts.w * parts.h; i++) if (o.crate.includes(parts.data[i * 3] + 256 * parts.data[i * 3 + 1])) cratePx++;
          const slabLeft = Math.min(...['slab', 'supportL', 'supportR', 'plinth'].map(k => d.boxes[k].left)) * d.uPx, x0 = Math.ceil(d.column.right + 8 * u), x1 = Math.floor(slabLeft - 8 * u); for (let y = band; y < parts.h; y++) for (let x = x0; x < x1; x++) if (!ground.has(idAt(x, y))) between++;
          const notTheDeck = new Set(['crate', 'single', 'tray', 'pot', 'cup', 'steam', 'lantern']), leaders = []; // an id with no name is a part of the player (its platter, its cartridge)
          for (const row of d.rows) { await p.mouse.move(row.x, row.y); await sleep(450); const l = await leader(p); if (!l) { leaders.push({ row: row.text, leader: null }); continue; } const live = await fromUrl((await grab(p, ['parts'])).parts), crossed = new Set(); for (let k = 0; k <= 400; k++) { const x = Math.round(l[0] + (l[2] - l[0]) * k / 400), y = Math.round(l[1] + (l[3] - l[1]) * k / 400); if (x < 0 || y < band || x >= live.w || y >= live.h) continue; const i = (y * live.w + x) * 3; crossed.add(nameOf(live.data[i] + 256 * live.data[i + 1])); } leaders.push({ row: row.text, leader: l.map(Math.round), crosses: [...crossed], pass: ![...crossed].some(n => notTheDeck.has(n) && !(shot === 'ASK' && n === 'single')) /* in ASK the single is the record on the platter */ }); }
          await p.mouse.move(w - 4, h - 4);
          a05.crate.push({ file: name + '.png', crateMaskPx: cratePx, crateBoxVisible: d.boxes.crate.visible, fieldFromColumnToDeckU: Math.round((x1 - x0) / u), objectPxInThatField: between, rowsHovered: leaders.length, leaders, pass: cratePx === 0 && d.boxes.crate.visible === false && between === 0 && leaders.length > 0 && leaders.every(l => l.leader && l.pass) });
        }
        if (theme === 'light' && w === 1920 && shot !== 'ASK') {
          // §4: each cast shadow's bearing on the frame, from its caster's foot to its far end, and no shadow within 48u of a DOM text rect
          const on = (x, y) => x >= 0 && y >= 0 && x < shadow.w && y < shadow.h && shadow.data[(y * shadow.w + x) * 3] > 127, bearings = {};
          // a caster's shadow runs from its foot to where the light throws its top (the scene's own numbers, `info().floor.dayThrow`); the printed mask is read along that line
          for (const [caster, q] of Object.entries(d.dayThrow)) { let lit = 0, n = 0; for (let k = 20; k <= 80; k++) { const x = Math.round(q.foot.x + (q.end.x - q.foot.x) * k / 100), y = Math.round(q.foot.y + (q.end.y - q.foot.y) * k / 100); if (x < 0 || y < band || x >= shadow.w || y >= shadow.h) continue; n++; if (on(x, y)) lit++; }
            bearings[caster] = { foot: [Math.round(q.foot.x), Math.round(q.foot.y)], farEnd: [Math.round(q.end.x), Math.round(q.end.y)], bearingDeg: Math.round(Math.atan2(q.end.y - q.foot.y, q.end.x - q.foot.x) * 1800 / Math.PI) / 10, printedShadowAlongItsMiddle: n ? lit / n : null }; }
          let near = 0; const taken = new Uint8Array(shadow.w * shadow.h); for (const r of d.rects) for (let y = Math.max(0, Math.floor(r.top - 48 * u)); y < Math.min(shadow.h, Math.ceil(r.bottom + 48 * u)); y++) for (let x = Math.max(0, Math.floor(r.left - 48 * u)); x < Math.min(shadow.w, Math.ceil(r.right + 48 * u)); x++) if (!taken[y * shadow.w + x]) { taken[y * shadow.w + x] = 1; if (y >= band && on(x, y)) near++; }
          const table = bearings.supportL.bearingDeg, cast = Object.values(bearings);
          a05.shadows.push({ file: name + '.png', bearings, tableBearingDeg: table, note: 'bearing: screen angle, 0 right, 90 down. printedShadowAlongItsMiddle: the share of the line\'s middle 60% that the printed shadow mask covers (where the frame holds it)', shadowPxWithin48uOfText: near, pass: cast.length > 0 && cast.every(b => Math.abs(((b.bearingDeg - table + 540) % 360) - 180) <= 20 && (b.printedShadowAlongItsMiddle === null || b.printedShadowAlongItsMiddle >= .8)) && near === 0 });
        }
      }
      await p.close();
    }
    test('amendment 05 §1 test 2: every caption within 20u under its Side, centred within 2u, nothing between, and no T17 tile holding 16u of one without 24u of its Side (MAIN, DECK, ASK at V16, both themes)', a05.captions.length === 6 && a05.captions.every(c => c.pass), a05.captions);
    test('amendment 05 §1 test 1: legends and rows as before, captions apart (DECK, ASK at V16, a window stepped 20u)', a05.rows.length === 4 && a05.rows.every(r => r.pass), a05.rows);
    test('amendment 05 §3: one hex under every DOM text rect grown 24u, and the wall\'s foot leaves the frame (DECK, ASK; V16, V21, V32; both themes)', a05.ground.length === 12 && a05.ground.every(g => g.pass), a05.ground);
    test('amendment 05 §4: each day shadow\'s bearing within 20 degrees of the table\'s, none within 48u of a DOM text rect (MAIN, DECK at V16, light)', a05.shadows.length === 2 && a05.shadows.every(g => g.pass), a05.shadows);
    test('amendment 05 §5: no crate in DECK and ASK, each hovered row\'s leader crosses nothing but the deck, open floor from the column to the deck (V16, V21, V32; both themes)', a05.crate.length === 12 && a05.crate.every(g => g.pass), a05.crate);
  } catch (e) { report.errors.push(e.stack); }
  // amendment 05 §4 changes amendment 04 §4 test 4's lamp targets; the brief holds 1.25 and 0.92: both are stated
  if (report.ink?.length === 2) test('lamp ratio: within 0.1 of the brief\'s 1.25 dark and 0.92 light, and of amendment 05 §4\'s 1.21 dark and 0.98 light', report.ink.every(i => Math.abs(i.lamp.ratio - (i.theme === 'dark' ? 1.25 : .92)) <= .1 && Math.abs(i.lamp.ratio - (i.theme === 'dark' ? 1.21 : .98)) <= .1), report.ink.map(i => ({ theme: i.theme, ratio: i.lamp.ratio, within01OfBrief: Math.abs(i.lamp.ratio - (i.theme === 'dark' ? 1.25 : .92)) <= .1, within01OfAmendment05: Math.abs(i.lamp.ratio - (i.theme === 'dark' ? 1.21 : .98)) <= .1 })));
  fs.writeFileSync(file, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ r5: Object.fromEntries(Object.entries(report.tests).filter(([n]) => n.startsWith('r5 ')).map(([n, t]) => [n, t.pass])), errors: report.errors }, null, 2));
  await browser.close(); if (report.errors.length) process.exitCode = 1;
}
// --r6: round 6 (brief r6-scene-field; amendment 06 §1 and §2), into captures/r6-scene. A whole run takes the r4s evidence again (shares,
// lamp, deck, rain, plates), then its own parts; --part=comb|steam|steps|field|single|steady runs one and merges it into the folder's checks.json.
// --label=head files the comb test under that name: it is run on the tree before the change, to see it fail.
const mean = a => a.reduce((s, v) => s + v, 0) / (a.length || 1);
const cvOf = a => a.length ? Math.sqrt(mean(a.map(v => (v - mean(a)) ** 2))) / (mean(a) || 1) : 0;
/** Amendment 06 §1's "no comb" on one line of samples across a break (0 ground, 1 ink): the runs the line's two ends cut are dropped; ink runs and
 * ground runs each vary (CV 0.45 or more), and past its first zero the line's autocorrelation stays under 0.35 (nothing repeats at a pitch).
 * The ruling's count and size, too (its two statistics alone pass a fringe of sixty uneven threads): the line meets nine slits at most, each
 * 16 px wide at most across its own bearing (`sin`: the sine of the angle the line makes with the slits; a line may cross a slit's taper, so no least width). */
function comb(bits, sin = 1) {
  const runs = []; for (const b of bits) { if (runs.length && runs[runs.length - 1][0] === b) runs[runs.length - 1][1]++; else runs.push([b, 1]); }
  const inner = runs.slice(1, -1), ink = inner.filter(r => r[0]).map(r => r[1]), ground = inner.filter(r => !r[0]).map(r => r[1]);
  const s = inner.flatMap(([b, n]) => Array(n).fill(b)), m = mean(s), e = s.map(v => v - m), d = e.reduce((t, v) => t + v * v, 0) || 1;
  const r = k => { let t = 0; for (let i = 0; i + k < e.length; i++) t += e[i] * e[i + k]; return t / d; };
  let zero = 1; while (zero < e.length / 2 && r(zero) > 0) zero++;
  let peak = 0, at = 0; for (let k = zero; k < e.length / 2; k++) { const v = r(k); if (v > peak) { peak = v; at = k; } }
  const round = v => Math.round(v * 1000) / 1000;
  const wide = ground.map(n => round(n * sin)), sized = ground.length <= 9 && wide.every(w => w <= 16.5);
  return { inkRuns: ink, groundRuns: ground, slitWidthsPx: wide, slitsMet: ground.length, countAndWidthsPass: sized, cvInk: round(cvOf(ink)), cvGround: round(cvOf(ground)), firstZeroPx: zero, peakPastIt: round(peak), peakAtPx: at, statisticsPass: ink.length >= 3 && ground.length >= 3 && cvOf(ink) >= .45 && cvOf(ground) >= .45 && peak < .35, pass: sized && ink.length >= 3 && ground.length >= 3 && cvOf(ink) >= .45 && cvOf(ground) >= .45 && peak < .35 };
}
assert.equal(comb([0, ...Array.from({ length: 80 }, (_, i) => (i % 8 < 3 ? 1 : 0)), 1]).pass, false); // a comb fails
assert.equal(comb([1, ...[5, 40, 3, 12, 14, 70, 6, 25, 9].flatMap((n, i) => Array(n).fill(i % 2)), 1]).pass, true); // unequal runs pass
async function round6() {
  const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').slice(k.length + 3), part = arg('part'), label = arg('label') || 'now', folder = arg('folder') || 'r6-scene';
  const dir = path.resolve(__dirname, '../captures/' + folder); fs.mkdirSync(dir, { recursive: true });
  // amendment 05 §2's boxes a and b, amendment 06 §2's c
  Object.assign(REGIONS, { a: [1000, 780, 800, 280], b: [1300, 340, 240, 260], c: [640, 150, 260, 180] }); RULING.crateInWideDeck = false;
  const file = path.join(dir, 'checks.json'), kept = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : null;
  if (!part) await round3Fix(true, true, folder);
  const report = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : { tests: {}, errors: [] };
  if (part) report.errors = [];
  // a whole run writes every r6 result anew; only the run on the tree before the change (--label=head) is kept from the file
  if (kept && !part) { for (const [k, v] of Object.entries(kept.tests)) if (k.startsWith('r6 item 1 (head)')) report.tests[k] ??= v; report.r6 = kept.r6?.['comb-head'] ? { 'comb-head': kept.r6['comb-head'] } : {}; }
  // a whole run writes the folder's file anew: what --r7 filed there is carried over (a run into r7-scene once lost r7.head this way)
  if (kept?.r8 && !part) { report.r8 = kept.r8; for (const [k, v] of Object.entries(kept.tests)) if (k.startsWith('r8 ')) report.tests[k] ??= v; }
  if (kept?.r7 && !part) { report.r7 = kept.r7; for (const [k, v] of Object.entries(kept.tests)) if (k.startsWith('r7 ')) report.tests[k] ??= v; }
  const r6 = report.r6 ??= {}, test = (name, pass, evidence) => report.tests['r6 ' + name] = { pass: !!pass, evidence };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const HIDE = 'nextjs-portal{display:none!important}';
  const idle = async p => { await p.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.busy === 'false'); await sleep(350); };
  const open = async (theme, w = 1920, h = 1080) => { const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); await p.addInitScript(t => localStorage.setItem('nd-theme', t), theme); p.on('pageerror', e => report.errors.push(e.message)); return p; };
  const go = async (p, url) => { await p.goto('http://localhost:3000' + url); await p.waitForSelector('[data-ready="true"]', { timeout: 45000 }); await p.evaluate(() => document.fonts.ready); await p.evaluate(() => window.__nd.scene.setWeather('clear', { instant: true })); await p.mouse.move(4, 1076); await idle(p); await sleep(600); };
  const palOf = theme => { const pal = require('./make-plate.cjs').tokens(theme); return { pal, tok: k => (pal[k][0] << 16) | (pal[k][1] << 8) | pal[k][2], names: Object.fromEntries(Object.entries(pal).map(([k, v]) => ['#' + v.map(c => c.toString(16).padStart(2, '0')).join(''), k])) }; };
  const crop = (url64, [x, y, w, h], name, k = 1) => sharp(Buffer.from(url64.split(',')[1], 'base64')).extract({ left: Math.max(0, Math.round(x)), top: Math.max(0, Math.round(y)), width: Math.round(w), height: Math.round(h) }).resize({ width: Math.round(w) * k, kernel: 'nearest' }).png().toFile(path.join(dir, name));
  // item 1: the dry breaks and the wash edge
  if (!part || part === 'comb') try {
    const out = r6['comb-' + label] = [];
    for (const theme of ['dark', 'light']) {
      const p = await open(theme); await go(p, '/');
      const shots = await grab(p, ['parts', 'runout', 'shadow', 'pool']), f = await fromUrl(shots.picture), parts = await fromUrl(shots.parts), ro = await fromUrl(shots.runout), { tok } = palOf(theme), ground = tok('bed');
      const info = await p.evaluate(() => { const i = window.__nd.scene.info(); return { breaks: i.floor.breaks ?? null, renderer: i.renderer }; });
      r6.renderer = info.renderer;
      const idAt = (x, y) => { const i = (y * f.w + x) * 3; return parts.data[i] + 256 * parts.data[i + 1]; };
      // a line's samples on the open floor: its longest unbroken stretch there
      const sample = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); let best = [], run = []; for (let k = 0; k <= n; k++) { const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n); if (x >= 0 && y >= 131 && x < f.w && y < f.h && idAt(x, y) === 0) run.push(pxOf(f, x, y) === ground ? 0 : 1); else { if (run.length > best.length) best = run; run = []; } } return run.length > best.length ? run : best; };
      // the breaks: as the scene names them (each a quad on the frame: its far edge, then its near one), or, on a tree that names none, the parts of the run-out mask
      let breaks = (info.breaks || []).map(b => ({ name: b.name, slits: b.slits, sin: (() => { const e = [b.quad[1].x - b.quad[0].x, b.quad[1].y - b.quad[0].y], d = [b.quad[3].x - b.quad[0].x, b.quad[3].y - b.quad[0].y]; return Math.abs(e[0] * d[1] - e[1] * d[0]) / (Math.hypot(...e) * Math.hypot(...d)); })(), lines: [.35, .5, .65].map(k => { const a = [b.quad[0].x + (b.quad[3].x - b.quad[0].x) * k, b.quad[0].y + (b.quad[3].y - b.quad[0].y) * k], c = [b.quad[1].x + (b.quad[2].x - b.quad[1].x) * k, b.quad[1].y + (b.quad[2].y - b.quad[1].y) * k]; return [...a, ...c]; }), box: [Math.min(...b.quad.map(q => q.x)) - 40, Math.min(...b.quad.map(q => q.y)) - 40, Math.max(...b.quad.map(q => q.x)) + 40, Math.max(...b.quad.map(q => q.y)) + 40] }));
      if (!info.breaks) {
        const seen = new Uint8Array(f.w * f.h);
        for (let y = 131; y < f.h; y++) for (let x = 0; x < f.w; x++) {
          if (seen[y * f.w + x] || !on(ro, x, y)) continue;
          const stack = [[x, y]], pts = []; seen[y * f.w + x] = 1;
          while (stack.length) { const [a, b] = stack.pop(); pts.push([a, b]); for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const X = a + dx, Y = b + dy; if (X >= 0 && Y >= 131 && X < f.w && Y < f.h && !seen[Y * f.w + X] && on(ro, X, Y)) { seen[Y * f.w + X] = 1; stack.push([X, Y]); } } }
          if (pts.length < 2500) continue;
          const mx = mean(pts.map(q => q[0])), my = mean(pts.map(q => q[1])); let xx = 0, yy = 0, xy = 0; for (const [a, b] of pts) { xx += (a - mx) ** 2; yy += (b - my) ** 2; xy += (a - mx) * (b - my); }
          const ang = .5 * Math.atan2(2 * xy, xx - yy), u = [Math.cos(ang), Math.sin(ang)], v = [-u[1], u[0]], along = pts.map(q => (q[0] - mx) * u[0] + (q[1] - my) * u[1]).sort((a, b) => a - b), across = pts.map(q => (q[0] - mx) * v[0] + (q[1] - my) * v[1]).sort((a, b) => a - b);
          const pick = (list, k) => list[Math.floor((list.length - 1) * k)], [a0, a1, b0, b1] = [pick(along, .02), pick(along, .98), pick(across, .1), pick(across, .9)];
          breaks.push({ name: `run-out mask part at ${Math.round(mx)}, ${Math.round(my)} (${pts.length} px)`, lines: [.3, .5, .7].map(k => { const b = b0 + (b1 - b0) * k; return [mx + u[0] * a0 + v[0] * b, my + u[1] * a0 + v[1] * b, mx + u[0] * a1 + v[0] * b, my + u[1] * a1 + v[1] * b]; }), box: [Math.min(...pts.map(q => q[0])) - 20, Math.min(...pts.map(q => q[1])) - 20, Math.max(...pts.map(q => q[0])) + 20, Math.max(...pts.map(q => q[1])) + 20] });
        }
      }
      breaks = breaks.map(b => ({ ...b, lines: b.lines.map(l => ({ fromTo: l.map(Math.round), ...comb(sample(...l), b.sin ?? 1) })) })).map(b => ({ ...b, pass: b.lines.every(l => l.pass) }));
      for (const [i, b] of breaks.entries()) { const x = Math.max(0, b.box[0]), y = Math.max(131, b.box[1]); await crop(shots.picture, [x, y, Math.min(f.w, b.box[2]) - x, Math.min(f.h, b.box[3]) - y], `break-${label}-${theme}-${i}@2x.png`, 2); }
      // the ribs (HEAD: lower left of the frame, x 0 to 320, y 450 to 730): three lines across them; ground is the line's commonest hex
      const ribs = [500, 590, 680].map(y => { const count = new Map(); for (let x = 0; x < 320; x++) count.set(pxOf(f, x, y), (count.get(pxOf(f, x, y)) ?? 0) + 1); const g = [...count].sort((a, b) => b[1] - a[1])[0][0], bits = []; for (let x = 0; x < 320; x++) bits.push(pxOf(f, x, y) === g ? 0 : 1); const c = comb(bits); return { y, hexes: count.size, ...c, pass: count.size === 1 || c.pass }; });
      await crop(shots.picture, [0, 450, 320, 280], `ribs-${label}-${theme}.png`);
      // elsewhere: a line across a wash's edge (40 px, along the edge's normal) meets two ink runs at most
      const zoneNear = (x, y) => { for (let dy = -32; dy <= 32; dy += 8) for (let dx = -32; dx <= 32; dx += 8) if (on(ro, x + dx, y + dy)) return true; return false; };
      const edges = [...maskEdge(await fromUrl(shots.shadow), [0, 131, f.w, f.h - 131], 9), ...(theme === 'dark' ? maskEdge(await fromUrl(shots.pool), [0, 131, f.w, f.h - 131], 9) : [])].filter(q => !zoneNear(q.x, q.y));
      let over = 0, most = 0; const worst = [];
      for (const q of edges) { const bits = sample(q.x - q.nx * 20, q.y - q.ny * 20, q.x + q.nx * 20, q.y + q.ny * 20); let n = 0; for (let i = 0; i < bits.length; i++) if (bits[i] && !bits[i - 1]) n++; most = Math.max(most, n); if (n > 2) { over++; if (worst.length < 6) worst.push([q.x, q.y, n]); } }
      out.push({ theme, breaks: breaks.map(({ box, ...b }) => b), breakCount: breaks.length, ribs, elsewhere: { normals: edges.length, mostInkRuns: most, normalsOverTwo: over, first: worst, pass: edges.length > 50 && over === 0 }, pass: breaks.length > 0 && breaks.length <= 2 && breaks.every(b => b.pass) && ribs.every(r => r.pass) && edges.length > 50 && over === 0 });
      await p.screenshot({ path: path.join(dir, `MAIN-${label}-1920-${theme}.png`), style: HIDE }); await p.close();
    }
    test(`item 1 (${label}): no comb. On three lines across each dry break (two at most in MAIN) ink runs and ground runs each have CV 0.45 or more and autocorrelation past the first zero under 0.35; the ribs pass the same or are gone; elsewhere a line across a wash edge meets two ink runs at most (MAIN at V16, both themes)`, out.length === 2 && out.every(o => o.pass), out);
  } catch (e) { report.errors.push(e.stack); }
  // item 2: the steam. Two strokes at most, 9u at the widest, tapering to nothing, on an S with no radius under 24u, the top third a dry break of 2 to 4 slits
  if (!part || part === 'steam') try {
    const out = r6.steam = [];
    for (const theme of ['dark', 'light']) {
      const p = await open(theme); await go(p, '/');
      const ids = (await p.evaluate(() => window.__nd.scene.info().partIds.objects.steam)).map(Math.abs), frames = new Map();
      // the steam steps through eight baked shapes, six a second: twelve frames 170 ms apart, each distinct shape measured once
      for (let k = 0; k < 12; k++) {
        await sleep(170); const shots = await grab(p, ['parts']), parts = await fromUrl(shots.parts), w = parts.w, idAt = (x, y) => { const i = (y * w + x) * 3; return parts.data[i] + 256 * parts.data[i + 1]; };
        const strokes = ids.map(id => {
          const rows = new Map(); let px = 0; for (let y = 131; y < parts.h; y++) for (let x = 0; x < w; x++) if (idAt(x, y) === id) { px++; if (!rows.has(y)) rows.set(y, []); rows.get(y).push(x); }
          if (!px) return null;
          const ys = [...rows.keys()].sort((a, b) => a - b), top = ys[0], foot = ys[ys.length - 1], tall = foot - top + 1, has = (x, y) => x >= 0 && y >= 0 && x < w && y < parts.h && idAt(x, y) === id;
          // its width at a pixel: the shortest of the four runs through it (across, down, and the two diagonals, these in px of their own length)
          let widest = 0; for (const [y, xs] of rows) for (const x of xs) { let least = Infinity; for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { let n = 1; for (let s = 1; has(x + dx * s, y + dy * s); s++) n++; for (let s = 1; has(x - dx * s, y - dy * s); s++) n++; least = Math.min(least, n * Math.hypot(dx, dy)); } widest = Math.max(widest, least); }
          // rows a slit splits (two runs or more), and the slits as joined parts of the gaps between a row's runs
          const gaps = new Set(); let splitLow = 0; for (const [y, xs] of rows) { for (let i = 1; i < xs.length; i++) if (xs[i] - xs[i - 1] > 1 && xs[i] - xs[i - 1] <= 8) { for (let x = xs[i - 1] + 1; x < xs[i]; x++) gaps.add(y * w + x); if (y > top + tall / 3 + 2) splitLow++; } }
          let slits = 0; const seen = new Set(); for (const g of gaps) { if (seen.has(g)) continue; slits++; const stack = [g]; seen.add(g); while (stack.length) { const q = stack.pop(); for (const d of [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1]) if (gaps.has(q + d) && !seen.has(q + d)) { seen.add(q + d); stack.push(q + d); } } }
          // its middle line below the dry top, a point a row; the radius of the circle through three of them 12 rows apart, and the largest turn between two such chords
          const mid = ys.filter(y => y > top + tall / 3 + 2).map(y => [mean(rows.get(y)), y]); let least = Infinity, turn = 0;
          for (let i = 12; i + 12 < mid.length; i++) { const [a, b, c] = [mid[i - 12], mid[i], mid[i + 12]], ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]), ca = Math.hypot(a[0] - c[0], a[1] - c[1]), area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; if (area > 1e-6) least = Math.min(least, ab * bc * ca / (4 * area)); turn = Math.max(turn, Math.abs(Math.atan2(c[0] - b[0], c[1] - b[1]) - Math.atan2(b[0] - a[0], b[1] - a[1])) * 180 / Math.PI); }
          const widthAt = y => rows.has(y) ? rows.get(y)[rows.get(y).length - 1] - rows.get(y)[0] + 1 : 0;
          return { px, top, foot, tall, widestPx: Math.round(widest * 10) / 10, slitsInTopThird: slits, rowsSplitBelowIt: splitLow, leastRadiusPx: Math.round(least * 10) / 10, largestTurnDeg: Math.round(turn * 10) / 10, widthAtTopRow: widthAt(top), widthAtFootRow: widthAt(foot) };
        }).filter(Boolean);
        const key = JSON.stringify(strokes.map(s => [s.px, s.top, s.foot])); if (!frames.has(key)) { frames.set(key, strokes); if (frames.size === 1) { const b = { l: w, t: parts.h, r: 0, b: 0 }; for (let y = 131; y < parts.h; y++) for (let x = 0; x < w; x++) if (ids.includes(idAt(x, y))) { b.l = Math.min(b.l, x); b.r = Math.max(b.r, x); b.t = Math.min(b.t, y); b.b = Math.max(b.b, y); } await crop(shots.picture, [b.l - 30, b.t - 20, b.r - b.l + 60, b.b - b.t + 40], `steam-${theme}@3x.png`, 3); } }
      }
      const all = [...frames.values()], flat = all.flat();
      out.push({ theme, shapesSeen: all.length, strokes: Math.max(...all.map(s => s.length)), widestPx: Math.max(...flat.map(s => s.widestPx)), leastRadiusPx: Math.min(...flat.map(s => s.leastRadiusPx)), largestTurnDeg: Math.max(...flat.map(s => s.largestTurnDeg)), slitsInTopThird: flat.map(s => s.slitsInTopThird), rowsSplitBelowTheTopThird: Math.max(...flat.map(s => s.rowsSplitBelowIt)), widestEndRowPx: Math.max(...flat.map(s => Math.max(s.widthAtTopRow, s.widthAtFootRow))), shapes: all,
        pass: all.length >= 6 && all.every(s => s.length >= 1 && s.length <= 2) && flat.every(s => s.widestPx <= 9.5 && s.leastRadiusPx >= 24 && s.slitsInTopThird >= 2 && s.slitsInTopThird <= 4 && s.rowsSplitBelowIt === 0 && Math.max(s.widthAtTopRow, s.widthAtFootRow) <= 3) });
      await p.close();
    }
    test('item 2: the steam. Two strokes at most, each 9.5 px at its widest or under, ending 3 px wide or under at both ends, its middle line\'s least radius 24 px or more (three points 12 rows apart), its top third broken by 2 to 4 slits and no row split below that; on every shape it takes (MAIN at V16, both themes)', out.length === 2 && out.every(o => o.pass), out.map(({ shapes, ...o }) => o));
  } catch (e) { report.errors.push(e.stack); }
  // item 3: the dark steps. Medians of relative luminance on the parts mask; contrast as WCAG has it
  if (!part || part === 'steps') try {
    const out = r6.steps = [];
    for (const theme of ['dark', 'light']) {
      const p = await open(theme); await go(p, '/');
      const shots = await grab(p, ['parts', 'slab', 'slab-lit']), f = await fromUrl(shots.picture), parts = await fromUrl(shots.parts), { tok, names } = palOf(theme), w = f.w;
      const { ids, lit } = await p.evaluate(() => { const i = window.__nd.scene.info(); return { ids: i.partIds, lit: i.disc }; }), o = ids.objects, idAt = (x, y) => { const i = (y * w + x) * 3; return parts.data[i] + 256 * parts.data[i + 1]; };
      const [tray, cover, ...back] = o.crate, legs = new Set([...o.supportL, ...o.supportR, ...o.base]), wall = new Set([ids.wall, ids.panel]);
      const lums = { cover: [], leg: [], crateBody: [], floor: [], wallBehind: [], floorByLeg: [] }, near = (x, y, set, r) => { for (let dy = -r; dy <= r; dy += 4) for (let dx = -r; dx <= r; dx += 4) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 131 && X < w && Y < f.h && set(idAt(X, Y))) return true; } return false; };
      const count = new Map(); let gapPx = 0, backEdges = 0;
      for (let y = 131; y < f.h; y++) for (let x = 0; x < w; x++) {
        const id = idAt(x, y), v = pxOf(f, x, y), l = lumOf(v); count.set(v, (count.get(v) ?? 0) + 1);
        if (id === cover) lums.cover.push(l); else if (legs.has(id)) lums.leg.push(l); else if (id === tray) lums.crateBody.push(l); else if (id === 0) { lums.floor.push(l); if (x % 3 === 0 && y % 3 === 0 && near(x, y, i => legs.has(i), 24)) lums.floorByLeg.push(l); } else if (wall.has(id) && x % 3 === 0 && y % 3 === 0 && near(x, y, i => i === cover || back.includes(i), 32)) lums.wallBehind.push(l);
        // where two sleeves of the row meet: the pixel is the gap's token (`rule`)
        if (back.includes(id) || id === cover) for (const [dx, dy] of [[0, -1]]) { const up = idAt(x, y + dy); if (up !== id && (back.includes(up) || up === cover)) { backEdges++; if (v === tok('rule') || pxOf(f, x, y - 1) === tok('rule')) gapPx++; } }
      }
      const med = a => a.length ? [...a].sort((p, q) => p - q)[a.length >> 1] : null, m = Object.fromEntries(Object.entries(lums).map(([k, a]) => [k, med(a)])), ratio = (a, b) => a === null || b === null ? null : Math.round((Math.max(a, b) + .05) / (Math.min(a, b) + .05) * 1000) / 1000;
      const total = w * (f.h - 131), big = [...count].filter(([, n]) => n / total > .01).sort((a, b) => lumOf(b[0]) - lumOf(a[0])), [hex, n] = big[0];
      for (const k of ['picture', 'slab', 'slab-lit']) fs.writeFileSync(path.join(dir, `L2-${k}-${theme}.png`), Buffer.from(shots[k].split(',')[1], 'base64'));
      const lamp = await require('../capture-v4/lamp.cjs').measure(path.join(dir, `L2-picture-${theme}.png`), path.join(dir, `L2-mask-${theme}.png`), theme, { masks: { slab: path.join(dir, `L2-slab-${theme}.png`), 'slab-lit': path.join(dir, `L2-slab-lit-${theme}.png`) } });
      const c = { coverToLeg: ratio(m.cover, m.leg), coverToWallBehind: ratio(m.cover, m.wallBehind), legToFloor: ratio(m.leg, m.floor), crateBodyToFloor: ratio(m.crateBody, m.floor), legToFloorBesideIt: ratio(m.leg, m.floorByLeg), legToBed: ratio(m.leg, lumOf(tok('bed'))), crateBodyToBed: ratio(m.crateBody, lumOf(tok('bed'))) };
      // the disc as an area (the scene's own measure, `info().disc`: its share of the frame and its median luminance), against every flat token that holds over 1% of the canvas
      const brightest = { discShare: Math.round(lit.share * 1e4) / 1e4, discMedianLuminance: Math.round(lit.lum * 1e4) / 1e4, brightestTokenOverOnePercent: names[hexOf(hex)] ?? hexOf(hex), itsShare: Math.round(n / total * 1e4) / 1e4, itsLuminance: Math.round(lumOf(hex) * 1e4) / 1e4, pass: lit.share > .01 && lit.lum > lumOf(hex) };
      const target = theme === 'dark' ? 1.21 : .98;
      out.push({ theme, contrasts: c, sleeveGaps: { pxWhereTwoSleevesMeet: backEdges, ofThemOnRule: gapPx, share: backEdges ? Math.round(gapPx / backEdges * 1000) / 1000 : 0 }, brightestOverOnePercent: brightest, lamp: { ratio: lamp.ratio, target, pass: Math.abs(lamp.ratio - target) <= .1 },
        pass: theme === 'light' ? Math.abs(lamp.ratio - target) <= .1 : c.coverToLeg >= 1.35 && c.coverToWallBehind >= 1.35 && c.legToFloor >= 1.7 && c.crateBodyToFloor >= 1.7 && brightest.pass && gapPx / (backEdges || 1) >= .8 && Math.abs(lamp.ratio - target) <= .1 });
      await sharp(Buffer.from(shots.picture.split(',')[1], 'base64')).resize({ width: 320 }).png().toFile(path.join(dir, `MAIN-320-canvas-${theme}.png`));
      await crop(shots.picture, [340, 480, 420, 500], `crate-${theme}.png`);
      await p.close();
    }
    test('item 3: the dark steps. By night: cover to leg and to the wall behind it 1.35 or more; leg and crate body to the floor (the median of all open floor) 1.7 or more; the disc (over 1% of the canvas) has a higher median luminance than any flat token that holds over 1% elsewhere; 80% of the pixels where two sleeves of the row meet are `rule`; the lamp ratio within 0.1 of 1.21 (night) and 0.98 (day)', out.length === 2 && out.every(o => o.pass), out);
  } catch (e) { report.errors.push(e.stack); }
  // item 4 (and item 5's "clear of the margin"): the quiet field, at V16, V21 and V32, both themes
  if (!part || part === 'field') try {
    const out = r6.field = [];
    for (const theme of ['dark', 'light']) for (const [w, h] of [[1920, 1080], [3440, 1440], [3840, 1080]]) {
      const p = await open(theme, w, h); await go(p, '/');
      // one animation frame: the canvas with the leaves and without them, and the parts
      const shots = await p.evaluate(() => { const s = window.__nd.scene, c = document.querySelector('.needle-canvas'), o = {}; s.mask(false); o.on = c.toDataURL(); s.leaves(false); o.off = c.toDataURL(); s.leaves(true); s.mask('parts'); o.parts = c.toDataURL(); s.mask(false); const i = s.info(); o.ids = i.partIds; o.boxes = i.boxes; return o; });
      const a = await fromUrl(shots.on), b = await fromUrl(shots.off), parts = await fromUrl(shots.parts), W = a.w, H = a.h, u = Math.min(H / 1080, W / 1500), { tok } = palOf(theme);
      const o = shots.ids.objects, idAt = (x, y) => { const i = (y * W + x) * 3; return parts.data[i] + 256 * parts.data[i + 1]; };
      // region c on this frame: amendment 06 §2's box, in u about the frame's top centre
      const c = [W / 2 + (640 - 960) * u, 150 * u, 260 * u, 180 * u], inC = (x, y) => x >= c[0] && x < c[0] + c[2] && y >= c[1] && y < c[1] + c[3];
      // the player's silhouette: the disc (the ellipse its rim's box holds) and the Arm (its parts on the mask)
      const d = shots.boxes.disc, [ex, ey, ea, eb] = [(d.left + d.right) / 2 * u, (d.top + d.bottom) / 2 * u, (d.right - d.left) / 2 * u, (d.bottom - d.top) / 2 * u];
      const arm = new Set([...o.arm, ...o.counterweight]), rim = Array.from({ length: 360 }, (_, k) => [ex + ea * Math.cos(k * Math.PI / 180), ey + eb * Math.sin(k * Math.PI / 180)]);
      const pb = { l: Math.floor(ex - ea), t: Math.floor(ey - eb), r: Math.ceil(ex + ea), b: Math.ceil(ey + eb) };
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (arm.has(idAt(x, y))) { pb.l = Math.min(pb.l, x); pb.r = Math.max(pb.r, x); pb.t = Math.min(pb.t, y); pb.b = Math.max(pb.b, y); if (!arm.has(idAt(x - 1, y)) || !arm.has(idAt(x + 1, y)) || !arm.has(idAt(x, y - 1)) || !arm.has(idAt(x, y + 1))) rim.push([x, y]); }
      const grow = 96 * u, inMargin = (x, y) => { if (((x - ex) / ea) ** 2 + ((y - ey) / eb) ** 2 <= 1) return true; for (const q of rim) if ((q[0] - x) ** 2 + (q[1] - y) ** 2 <= grow * grow) return true; return false; };
      const allowed = id => id === 0 || id === shots.ids.reflection /* the wall's reflection, a wash on the floor */ || id === shots.ids.wall || id === shots.ids.panel || o.slab.includes(id) || (id >= shots.ids.deck[0] && id <= shots.ids.deck[1]);
      const nameOf = id => Object.entries(o).find(([, list]) => list.map(Math.abs).includes(id))?.[0] ?? 'part ' + id;
      let leaf = 0, outsideC = 0, leafInMargin = 0, marginPx = 0, near = 0, mid = 0, nearest = Infinity; const others = {}, lb = { l: W, t: H, r: 0, b: 0 };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const isLeaf = pxOf(a, x, y) !== pxOf(b, x, y), margin = x >= pb.l - grow - 1 && x <= pb.r + grow + 1 && y >= pb.t - grow - 1 && y <= pb.b + grow + 1 && inMargin(x, y);
        if (isLeaf) { leaf++; lb.l = Math.min(lb.l, x); lb.r = Math.max(lb.r, x + 1); lb.t = Math.min(lb.t, y); lb.b = Math.max(lb.b, y + 1); if (!inC(x, y)) { outsideC++; nearest = Math.min(nearest, Math.hypot(Math.max(pb.l - x, 0, x - pb.r), Math.max(pb.t - y, 0, y - pb.b))); } if (margin) leafInMargin++; if (pxOf(a, x, y) === tok('ink')) near++; if (pxOf(a, x, y) === tok(theme === 'dark' ? 'bed' : 'jadeDeep')) mid++; }
        if (margin) { marginPx++; const id = idAt(x, y); if (!allowed(id)) others[nameOf(id)] = (others[nameOf(id)] ?? 0) + 1; }
      }
      const name = `field-${w}-${theme}`;
      if (w === 1920) { await crop(shots.on, c, `MAIN-region-c-${theme}@2x.png`, 2); await crop(shots.on, [pb.l - grow, pb.t - grow, pb.r - pb.l + 2 * grow, pb.b - pb.t + 2 * grow], `margin-${theme}.png`); }
      out.push({ file: name, width: w, theme, u, regionC: c.map(Math.round), leafPx: leaf, shareOfTheUpperHalf: Math.round(leaf / (W * H / 2) * 1e5) / 1e5, leafBoxU: leaf ? [(lb.l - W / 2) / u + 960, lb.t / u, (lb.r - W / 2) / u + 960, lb.b / u].map(Math.round) : null, leafPxOutsideC: outsideC, nearestLeafOutsideCToThePlayerU: outsideC ? Math.round(nearest / u) : null, nearStepPx: near, middleStepPx: mid, marginPx, leafPxInTheMargin: leafInMargin, otherObjectsInTheMargin: others,
        leavesPass: leaf > 0 && leaf / (W * H / 2) <= .012 && outsideC === 0 && near >= 200 && mid >= 200, marginPass: leafInMargin === 0 && !Object.keys(others).length });
      await p.close();
    }
    test('item 4: the leaves hold 1.2% of the frame\'s upper half at most, all of them in region c (x 640 to 900, y 150 to 330 at V16), in two steps of 200 px or more; no leaf anywhere else at any width (V16, V21, V32; both themes)', out.length === 6 && out.every(f => f.leavesPass), out.map(({ marginPx, otherObjectsInTheMargin, marginPass, ...f }) => f));
    test('items 4 and 5: the disc and Arm\'s silhouette grown 96u holds only plinth, slab, wall wash and floor: no leaf, no single, no other object (V16, V21, V32; both themes)', out.length === 6 && out.every(f => f.marginPass), out.map(f => ({ file: f.file, marginPx: f.marginPx, leafPxInTheMargin: f.leafPxInTheMargin, otherObjectsInTheMargin: f.otherObjectsInTheMargin, pass: f.marginPass })));
  } catch (e) { report.errors.push(e.stack); }
  // item 5: the question single, lying on the slab; and the ASK road it opens
  if (!part || part === 'single') try {
    const out = r6.single = [];
    for (const theme of ['dark', 'light']) {
      const p = await open(theme); await go(p, '/');
      const shots = await grab(p, ['parts']), f = await fromUrl(shots.picture), parts = await fromUrl(shots.parts), { tok } = palOf(theme), W = f.w;
      const rest = await p.evaluate(() => { const s = window.__nd.scene, i = s.info(), a = s.anchors().objects; return { shape: i.singleShape, ids: i.partIds.objects.single, at: a.single, min: a.singleMin, max: a.singleMax, box: i.boxes.single, platter: a.platter, flight: i.ask.flight }; });
      const own = new Set(rest.ids), idAt = (x, y) => { const i = (y * W + x) * 3; return parts.data[i] + 256 * parts.data[i + 1]; };
      // 问: the ink inside the label (the single's own `sheet` pixels), as the frame shows it
      const lab = { l: W, t: f.h, r: 0, b: 0 }, ink = { l: W, t: f.h, r: 0, b: 0, px: 0 }; let seen = 0;
      for (let y = 131; y < f.h; y++) for (let x = 0; x < W; x++) if (own.has(idAt(x, y))) { seen++; if (pxOf(f, x, y) === tok('sheet')) { lab.l = Math.min(lab.l, x); lab.r = Math.max(lab.r, x); lab.t = Math.min(lab.t, y); lab.b = Math.max(lab.b, y); } }
      for (let y = lab.t; y <= lab.b; y++) for (let x = lab.l; x <= lab.r; x++) if (own.has(idAt(x, y)) && pxOf(f, x, y) === tok('ink')) { ink.px++; ink.l = Math.min(ink.l, x); ink.r = Math.max(ink.r, x); ink.t = Math.min(ink.t, y); ink.b = Math.max(ink.b, y); }
      await crop(shots.picture, [rest.min.x - 30, rest.min.y - 30, rest.max.x - rest.min.x + 60, rest.max.y - rest.min.y + 60], `single-${theme}@3x.png`, 3);
      // the hover outline, by the pointer on its anchor
      const jade = g => { let n = 0; for (let y = Math.floor(rest.min.y) - 6; y < rest.max.y + 6; y++) for (let x = Math.floor(rest.min.x) - 6; x < rest.max.x + 6; x++) if (pxOf(g, x, y) === tok('jade')) n++; return n; };
      await p.mouse.move(rest.at.x, rest.at.y); await sleep(350);
      const hot = await fromUrl(await p.locator('.needle-canvas').evaluate(c => c.toDataURL())), tag = (await p.locator('.needle-hover').textContent().catch(() => '')) ?? '', cursor = await p.locator('.needle-canvas').evaluate(c => getComputedStyle(c).cursor);
      await p.screenshot({ path: path.join(dir, `single-hover-${theme}.png`), style: HIDE, clip: { x: rest.min.x - 60, y: rest.min.y - 60, width: rest.max.x - rest.min.x + 120, height: rest.max.y - rest.min.y + 120 } });
      // a click on it opens ASK: it leaves its place and takes the platter
      await p.mouse.click(rest.at.x, rest.at.y); await idle(p); await sleep(500);
      const ask = await p.evaluate(() => { const s = window.__nd.scene, i = s.info(), a = s.anchors().objects; return { shot: document.querySelector('[data-nd-stage]').dataset.shot, url: location.pathname + location.search, flight: i.ask.flight, single: a.single, platter: a.platter, questions: document.querySelectorAll('.needle-questions > button').length, u: i.look.uPx }; });
      await p.screenshot({ path: path.join(dir, `ASK-rest-${theme}.png`), style: HIDE });
      await p.keyboard.press('Enter'); await idle(p); await sleep(500); await p.screenshot({ path: path.join(dir, `ASK-open-${theme}.png`), style: HIDE });
      const answering = await p.evaluate(() => ({ url: location.pathname + location.search, question: window.__nd.scene.info().ask.question, factsShown: [...document.querySelectorAll('.needle-column [data-fact]')].filter(e => e.checkVisibility()).length }));
      await p.keyboard.press('Escape'); await idle(p); await p.keyboard.press('Escape'); await idle(p); await sleep(500);
      const back = await p.evaluate(() => { const s = window.__nd.scene, i = s.info(), a = s.anchors().objects; return { shot: document.querySelector('[data-nd-stage]').dataset.shot, flight: i.ask.flight, single: a.single }; });
      // the direct road, and the flight in five real frames
      await go(p, '/?ask=1'); const direct = await p.evaluate(() => ({ shot: document.querySelector('[data-nd-stage]').dataset.shot, flight: window.__nd.scene.info().ask.flight, questions: document.querySelectorAll('.needle-questions > button').length }));
      let frames = null; if (theme === 'dark') { await go(p, '/'); frames = await captureSequence(p, dir, 'SEQ-ask-open', 'q', 600); await idle(p); }
      const onPlatter = Math.hypot(ask.single.x - ask.platter.x, ask.single.y - ask.platter.y) / ask.u;
      const r = { theme, atRest: { shareOfThePlatterDisc: Math.round(rest.shape.ofTheDisc * 1000) / 1000, tiltDeg: Math.round(rest.shape.tiltDeg * 10) / 10, boxPx: [rest.min.x, rest.min.y, rest.max.x, rest.max.y].map(Math.round), visiblePx: seen, labelBoxPx: [lab.l, lab.t, lab.r, lab.b], glyphBoxPx: [ink.l, ink.t, ink.r, ink.b], glyphHeightPx: ink.px ? ink.b - ink.t + 1 : 0, glyphInkPx: ink.px },
        hover: { tag: tag.trim(), cursor, jadePxBefore: jade(f), jadePxHovered: jade(hot), targetPx: [Math.round(rest.max.x - rest.min.x), Math.round(rest.max.y - rest.min.y)] },
        road: { clicked: ask, singleFromThePlatterCentreU: Math.round(onPlatter * 10) / 10, answering, backHome: back, homeAgainWithinPx: Math.round(Math.hypot(back.single.x - rest.at.x, back.single.y - rest.at.y) * 10) / 10, direct, sequence: frames && frames.map(fr => ({ file: fr.file, at: fr.at, shot: fr.state.shot })) } };
      r.pass = r.atRest.shareOfThePlatterDisc <= .4 && r.atRest.tiltDeg <= 10.05 && r.atRest.glyphHeightPx >= 14 && r.hover.targetPx.every(v => v >= 44) && r.hover.jadePxHovered > r.hover.jadePxBefore + 100 && ask.shot === 'ASK' && ask.flight === 1 && ask.questions >= 3 && onPlatter < 40 && /[?&]q=[0-9]/.test(answering.url) && answering.factsShown > 0 && back.shot === 'MAIN' && back.flight === 0 && r.road.homeAgainWithinPx < 1 && direct.shot === 'ASK' && direct.flight === 1 && (!frames || frames.length === 5 && frames[4].state.shot === 'ASK');
      out.push(r); await p.close();
    }
    test('item 5: the single lies on the slab, propped 10 degrees at most, at 40% of the platter disc\'s screen area at most; 问 on its label 14 px tall or more in MAIN at V16; a 44 px target whose hover prints the jade outline; a click on it opens ASK (it takes the platter, the questions stand), an answer opens, Escape twice brings it home; /?ask=1 opens the same; five frames of the flight (both themes)', out.length === 2 && out.every(o => o.pass), out);
  } catch (e) { report.errors.push(e.stack); }
  // held steady: token hexes, specks (region c over 24 sway steps), the tea's lid join, amendment 01 E-3 to E-5 on ASK, rain
  if (!part || part === 'steady') try {
    const st = r6.steady = { hexes: [], specks: [], join: [], ask: { deck: [] } };
    for (const theme of ['dark', 'light']) {
      const { names } = palOf(theme), p = await open(theme);
      for (const [shot, url] of [['MAIN', '/'], ['DECK', '/?record=songofmaka'], ['ASK', '/?ask=1']]) {
        await go(p, url); const f = await fromUrl(await p.locator('.needle-canvas').evaluate(c => c.toDataURL())), count = new Map();
        for (let i = 0; i < f.w * f.h; i++) { const v = (f.data[i * 3] << 16) | (f.data[i * 3 + 1] << 8) | f.data[i * 3 + 2]; count.set(v, (count.get(v) ?? 0) + 1); }
        const off = [...count].filter(([v]) => !names[hexOf(v)]).sort((a, b) => b[1] - a[1]), share = off.reduce((n, [, c]) => n + c, 0) / (f.w * f.h);
        st.hexes.push({ shot, theme, distinctHexes: count.size, offTokenShare: Math.round(share * 1e5) / 1e5, commonestOffToken: off.slice(0, 3).map(([v, n]) => [hexOf(v), n]), pass: share < .015 });
        if (shot !== 'MAIN') continue;
        // the leaves sway through 24 steps at 4 a second: 26 frames 250 ms apart hold them all; the steam's shapes with them (region b)
        const per = { a: [], b: [], c: [] }, where = {};
        for (let k = 0; k < 26; k++) { const g = await fromUrl(await p.locator('.needle-canvas').evaluate(c => c.toDataURL())); for (const key of ['a', 'b', 'c']) { const t = flatness(g, REGIONS[key], names, true); per[key].push(t.specksInsideFills); if (t.specksInsideFills) Object.assign(where, Object.fromEntries(Object.entries(t.firstSpecks).slice(0, 3).map(([q, v]) => [key + ' ' + q, v]))); } await sleep(250); }
        st.specks.push({ theme, frames: 26, specksByFrame: per, where, pass: Object.values(per).every(list => list.every(n => n === 0)) });
        // the lid's join (round 5's kept fail): each column where the lid stands on the body, the hexes within 3 px of the join
        const shots = await grab(p, ['parts', 'line']), pic = await fromUrl(shots.picture), parts = await fromUrl(shots.parts), line = await fromUrl(shots.line), pot = await p.evaluate(() => window.__nd.scene.info().partIds.objects.pot), [bodyId, lidId] = pot;
        const idAt = (x, y) => { const i = (y * pic.w + x) * 3; return parts.data[i] + 256 * parts.data[i + 1]; }, sets = {}; let columns = 0, two = 0, lined = 0;
        for (let y = 131; y < pic.h - 4; y++) for (let x = 0; x < pic.w; x++) if (idAt(x, y) === lidId && idAt(x, y + 1) === bodyId) { columns++; const seen = new Set(); let onLine = false; for (let d = -3; d <= 3; d++) { seen.add(names[hexOf(pxOf(pic, x, y + d))] ?? hexOf(pxOf(pic, x, y + d))); if (on(line, x, y + d)) onLine = true; } if (seen.size === 2) two++; else { const k = [...seen].sort().join(' + '); sets[k] = (sets[k] ?? 0) + 1; if (onLine) lined++; } }
        st.join.push({ theme, columns, columnsOfTwoHexes: two, share: columns ? Math.round(two / columns * 1000) / 1000 : 0, theOthers: sets, ofThemOnTheBrushLine: lined, pass: columns > 0 && two >= .9 * columns });
        const box = await p.evaluate(() => { const i = window.__nd.scene.info(), q = i.boxes.pot, u = i.look.uPx; return [q.left * u - 20, q.top * u - 20, (q.right - q.left) * u + 40, (q.bottom - q.top) * u + 40]; });
        await crop(shots.picture, box, `tea-${theme}@3x.png`, 3);
      }
      await p.close();
      for (const [w, h] of [[1920, 1080], [3440, 1440], [3840, 1080]]) { const q = await open(theme, w, h); await go(q, '/?ask=1'); const m = await q.evaluate(() => { const band = document.querySelector('.needle-page .notes-topline'); return { u: Math.min(innerHeight / 1080, innerWidth / 1500), size: [innerWidth, innerHeight], bandBottom: band.getBoundingClientRect().bottom + (parseFloat(getComputedStyle(band, '::after').height) || 0) }; }); await sceneDeck(q, `ASK-${w}-${theme}`, w, m, st.ask); await q.close(); }
    }
    const rain = await open('dark'); await go(rain, '/'); await rain.evaluate(() => window.__nd.scene.setWeather('rain', { instant: true })); await idle(rain); await sleep(1500);
    await rain.screenshot({ path: path.join(dir, 'EX-rain-1920-dark.png'), style: HIDE });
    st.rain = await rain.evaluate(() => ({ weather: document.querySelector('[data-nd-stage]').dataset.weather, awning: window.__nd.scene.info().weather?.awning, marks: window.__nd.scene.info().particles })); await rain.close();
    test('steady: under 1.5% of the canvas on no token hex in MAIN, DECK and ASK, both themes', st.hexes.length === 6 && st.hexes.every(h => h.pass), st.hexes);
    test('steady: no speck inside a fill in regions a, b and c of MAIN on 26 frames 250 ms apart (every step of the leaves\' sway, every shape of the steam), both themes', st.specks.length === 2 && st.specks.every(s => s.pass), st.specks);
    test('steady (round 5\'s kept fail): two hexes within 3 px across 90% of the join of the kettle\'s lid and body', st.join.length === 2 && st.join.every(j => j.pass), st.join);
    for (const k of ['E3', 'E4', 'E5']) test(`steady: A01 E-${k[1]} on ASK at the three widths, both themes`, st.ask.deck.length === 6 && st.ask.deck.every(d => d[k].pass), st.ask.deck.map(d => ({ file: d.file, ...d[k] })));
    test('steady: rain still draws (EX-rain-1920-dark.png)', String(st.rain.weather).toLowerCase() === 'rain' && st.rain.awning > 0, st.rain);
  } catch (e) { report.errors.push(e.stack); }
  fs.writeFileSync(file, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ r6: Object.fromEntries(Object.entries(report.tests).filter(([n]) => n.startsWith('r6 ')).map(([n, t]) => [n, t.pass])), errors: report.errors }, null, 2));
  await browser.close(); if (report.errors.length) process.exitCode = 1;
}
// --r7 (brief r7-scene-ink): amendment 07 §1's tests 1 to 6 on MAIN (V16 both themes, V21) and §4's pixel law on Arrive, into captures/r7-scene.
// --part=ink|frames|arrive runs one part and merges it into checks.json; --label=head files the ink tests under r7.head (the tree before the change:
// they must fail there). The held measures (shares, deck, ASK road, rain, steam, comb) are the r6 run's: node <this> --r6 --folder=r7-scene.
async function round7() {
  const dir = path.resolve(__dirname, '../captures/r7-scene'); fs.mkdirSync(dir, { recursive: true });
  const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').slice(k.length + 3), part = arg('part'), label = arg('label') || 'now';
  Object.assign(REGIONS, { a: [1000, 780, 800, 280], b: [1300, 340, 240, 260], c: [640, 150, 260, 180] });
  const file = path.join(dir, 'checks.json'), report = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : { tests: {}, errors: [] };
  report.errors = []; const r7 = report.r7 ??= {}, test = (name, pass, evidence) => report.tests[`r7 ${name}`] = { pass: !!pass, evidence };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const HIDE = 'nextjs-portal{display:none!important}', BAND = 131;
  const idle = async p => { await p.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.busy === 'false'); await sleep(350); };
  const open = async (theme, w = 1920, h = 1080, clock = false) => { const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); await p.addInitScript(t => localStorage.setItem('nd-theme', t), theme); p.on('pageerror', e => report.errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && /shader|WebGL|GLSL|program/i.test(m.text())) report.errors.push(m.text().slice(0, 600)); }); if (clock) await p.clock.install(); return p; };
  const go = async (p, url) => { await p.goto('http://localhost:3000' + url); await p.waitForSelector('[data-ready="true"]', { timeout: 45000 }); await p.evaluate(() => document.fonts.ready); await p.evaluate(() => window.__nd.scene.setWeather('clear', { instant: true })); await p.mouse.move(4, 1076); await idle(p); await sleep(600); };
  const palOf = theme => { const pal = require('./make-plate.cjs').tokens(theme); return { pal, tok: k => (pal[k][0] << 16) | (pal[k][1] << 8) | pal[k][2] }; };
  const pngOf = url64 => Buffer.from(url64.split(',')[1], 'base64');
  const crop = (url64, [x, y, w, h], name, k = 1) => sharp(pngOf(url64)).extract({ left: Math.max(0, Math.round(x)), top: Math.max(0, Math.round(y)), width: Math.round(w), height: Math.round(h) }).resize({ width: Math.round(w) * k, kernel: 'nearest' }).png().toFile(path.join(dir, name));
  const r3 = v => Math.round(v * 1000) / 1000, far = (a, b) => Math.max(Math.abs((a >> 16) - (b >> 16)), Math.abs((a >> 8 & 255) - (b >> 8 & 255)), Math.abs((a & 255) - (b & 255)));
  const canvasOf = p => p.evaluate(() => document.querySelector('.needle-canvas').toDataURL());

  /** §1's tests 1 to 6 on the frame the page shows. `tag`: the frame's name in the files. */
  const measure = async (p, theme, tag, v16) => {
    const shots = await grab(p, ['parts', 'line', 'slab', 'slab-lit', 'strokes']), f = await fromUrl(shots.picture), parts = await fromUrl(shots.parts), line = await fromUrl(shots.line), strokeMask = await fromUrl(shots.strokes), { pal } = palOf(theme);
    const info = await p.evaluate(() => { const i = window.__nd.scene.info(); return { brush: i.brush, canvas: i.canvas, floor: i.floor, renderer: i.renderer }; });
    fs.writeFileSync(path.join(dir, `canvas-${label}-${tag}.png`), pngOf(shots.picture));
    const u = info.canvas.u, W = f.w, H = f.h, out = { frame: tag, theme, renderer: info.renderer, u };
    const idAt = (x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return -1; const i = (y * W + x) * 3; return parts.data[i] + 256 * parts.data[i + 1]; };
    const lineAt = (x, y) => on(line, Math.round(x), Math.round(y));
    const hexAt = (x, y) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= W || y >= H ? -1 : pxOf(f, x, y); };
    const tokens = new Set(Object.values(pal).map(v => (v[0] << 16) | (v[1] << 8) | v[2]));
    const objs = info.brush.objects, idsOf = Object.fromEntries(Object.entries(objs).map(([k, o]) => [k, new Set(o.ids)]));
    const prot = new Set(Object.values(objs).filter(o => o.protect).flatMap(o => o.ids)), open_ = new Set(Object.values(objs).filter(o => !o.protect).flatMap(o => o.ids));
    const ring = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]];
    const nearSet = (set, x, y, r) => ring.some(([dx, dy]) => set.has(idAt(x + dx * r, y + dy * r)));
    // the samples: every 8u along every stroke the scene names (its object's silhouette and crease edges under this lens)
    const samples = [], chains = info.brush.chains;
    chains.forEach((ch, ci) => { let carry = 0, s = 0; for (let i = 2; i + 1 < ch.p.length; i += 2) { const [x0, y0, x1, y1] = [ch.p[i - 2], ch.p[i - 1], ch.p[i], ch.p[i + 1]], l = Math.hypot(x1 - x0, y1 - y0); if (l < 1e-6) continue; const tx = (x1 - x0) / l, ty = (y1 - y0) / l; let d = carry; for (; d < l; d += 8 * u) samples.push({ ci, o: ch.o, k: ch.k, c: ch.c, x: x0 + tx * d, y: y0 + ty * d, nx: -ty, ny: tx, s: (s + d) / u }); carry = d - l; s += l; } });
    const span = q => { let at = null; for (let t = 0; t <= 2.5 && at === null; t += .5) for (const g of [t, -t]) if (lineAt(q.x + q.nx * g, q.y + q.ny * g)) { at = g; break; } if (at === null) return null; let a = at, b = at; while (a > -12 * u && lineAt(q.x + q.nx * (a - .5), q.y + q.ny * (a - .5))) a -= .5; while (b < 12 * u && lineAt(q.x + q.nx * (b + .5), q.y + q.ny * (b + .5))) b += .5; return [a, b]; };
    // test 2's reading: the tone step nearest the line's centre along the normal, u; null: no step within 20u
    const stepAt = q => { const seq = []; for (let t = -20 * u; t <= 20 * u; t += 1) { const x = q.x + q.nx * t, y = q.y + q.ny * t; if (lineAt(x, y)) continue; const h = hexAt(x, y); if (tokens.has(h)) seq.push([t, h]); } let best = null; for (let i = 1; i < seq.length; i++) if (seq[i][1] !== seq[i - 1][1]) { const pos = (seq[i][0] + seq[i - 1][0]) / 2; if (best === null || Math.abs(pos) < Math.abs(best)) best = pos; } return best === null ? null : best / u; };
    // an edge is judged alone: where another stroke of the picture runs within reach along the normal, a width or a tone step read there is that stroke's
    // (HEAD read 5 to 24u wide at every junction, and a 4 to 14u "step" on every part under 28u thick)
    const edgeMap = new Uint16Array(W * H);
    chains.forEach((ch, ci) => { for (let i = 2; i + 1 < ch.p.length; i += 2) { const [x0, y0, x1, y1] = [ch.p[i - 2], ch.p[i - 1], ch.p[i], ch.p[i + 1]], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) || 1; for (let k = 0; k <= n; k++) { const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n); if (x >= 0 && y >= 0 && x < W && y < H && nearSet(idsOf[ch.o], x, y, 2)) edgeMap[y * W + x] = ci + 1; } } });
    const crowded = (q, reach) => { for (let t = 3 * u; t <= reach; t += .7) for (const g of [t, -t]) { const x = Math.round(q.x + q.nx * g), y = Math.round(q.y + q.ny * g); if (x < 0 || y < 0 || x >= W || y >= H) continue; const v = edgeMap[y * W + x]; if (v && v - 1 !== q.ci) return true; } return false; };
    for (const q of samples) {
      q.vis = q.y > BAND + 2 && q.y < H - 2 && q.x > 2 && q.x < W - 2 && nearSet(idsOf[q.o], q.x, q.y, 2);
      if (!q.vis) continue;
      const sp = span(q); q.w = sp ? (sp[1] - sp[0] + .5) / u : 0; q.alone = !crowded(q, 8 * u);
      if (!objs[q.o].protect && !nearSet(prot, q.x, q.y, 6 * u) && !crowded(q, 20 * u)) q.step = stepAt(q);
    }
    // test 1, per object
    const per = {};
    for (const [name, o] of Object.entries(objs)) {
      if (!o.line) continue;
      const mine = samples.filter(q => q.o === name && q.vis); if (mine.length < 6) { per[name] = { samples: mine.length, note: 'under six samples in the frame: not judged' }; continue; }
      const widths = mine.filter(q => q.w > 0 && q.alone).map(q => q.w), sil = mine.filter(q => q.k === 0), share = l => l.length ? l.filter(q => q.w > 0).length / l.length : null;
      const gaps = []; for (const ci of new Set(mine.map(q => q.ci))) { const seq = samples.filter(q => q.ci === ci && q.vis).map(q => q.w > 0), last = seq.lastIndexOf(true); let n = 0; for (let i = seq.indexOf(true); i <= last && i >= 0; i++) { if (!seq[i]) n++; else { if (n) gaps.push(n * 8); n = 0; } } }
      // a corner is passed where the line stands 4u past the stroke's end, clear of every other stroke
      let corners = 0, passed = 0;
      chains.forEach((ch, ci) => { if (ch.o !== name) return; for (const end of [0, 1]) { if (!ch.corner[end]) continue; const n = ch.p.length, [ex, ey, px, py] = end ? [ch.p[n - 2], ch.p[n - 1], ch.p[n - 4], ch.p[n - 3]] : [ch.p[0], ch.p[1], ch.p[2], ch.p[3]], l = Math.hypot(ex - px, ey - py) || 1, [dx, dy] = [(ex - px) / l, (ey - py) / l], [qx, qy] = [ex + dx * 4 * u, ey + dy * 4 * u]; if (ey < BAND + 6 || !nearSet(idsOf[name], ex, ey, 2)) continue; if (chains.some((c2, cj) => cj !== ci && c2.p.some((v, k) => k % 2 === 0 && Math.hypot(v - qx, c2.p[k + 1] - qy) < 3.5 * u))) continue; corners++; if ([-1.5, 0, 1.5].some(t => lineAt(qx - dy * t, qy + dx * t))) passed++; } });
      const cap = Math.max(...chains.filter(c => c.o === name).map(c => c.cap)), want = Math.min(5, .8 * cap), lit = share(sil.filter(q => q.c < 0)), shade = share(sil.filter(q => q.c > 0)), carried = share(sil), cv = cvOf(widths), med = gaps.slice().sort((a, b) => a - b)[gaps.length >> 1];
      const r = per[name] = { samples: mine.length, withLine: widths.length, widthMinU: r3(Math.min(...widths)), widthMaxU: r3(Math.max(...widths)), widestAskedU: r3(want), cv: r3(cv), carriedShareOfSilhouette: carried === null ? null : r3(carried), litShare: lit === null ? null : r3(lit), shadeShare: shade === null ? null : r3(shade), gapsU: gaps.length, gapMedianU: med ?? null, corners, cornersPassed: passed };
      r.fails = [widths.length && Math.min(...widths) <= 2 ? null : 'least width over 2u', widths.length && Math.max(...widths) >= want ? null : `widest under ${r3(want)}u`, cv >= .35 ? null : 'CV under 0.35', carried === null || (carried >= .55 && carried <= .8) ? null : 'carried share outside 55 to 80%', lit === null || lit <= .35 ? null : 'lit edges over 35%', shade === null || shade >= .8 ? null : 'shade edges under 80%', !gaps.length || (med >= 8 && med <= 28) ? null : 'gaps outside 8 to 28u', !corners || passed / corners >= .5 ? null : 'under half the corners passed'].filter(Boolean);
      r.pass = !r.fails.length;
    }
    out.test1 = { perObject: per, pass: Object.values(per).filter(r => 'pass' in r).every(r => r.pass) };
    // test 2: register
    const reg = samples.filter(q => q.vis && q.step !== undefined), read = reg.filter(q => q.step !== null), isOff = q => Math.abs(q.step) >= 4 && Math.abs(q.step) <= 14, off = read.filter(isOff), byObj = {};
    for (const q of read) { const b = byObj[q.o] ??= { normals: 0, off: 0 }; b.normals++; if (isOff(q)) b.off++; }
    for (const b of Object.values(byObj)) b.share = r3(b.off / b.normals);
    const neg = off.filter(q => q.step < 0).length;
    out.test2 = { normals: reg.length, withAToneStep: read.length, off4to14u: off.length, share: r3(off.length / (read.length || 1)), sidesOfTheLine: [neg, off.length - neg], medianAbsU: r3(read.map(q => Math.abs(q.step)).sort((a, b) => a - b)[read.length >> 1] ?? 0), perObject: byObj, pass: read.length > 100 && off.length / read.length >= .6 && neg >= .1 * off.length && off.length - neg >= .1 * off.length };
    // test 3: the floor washes' strokes (the scene's mask: bit i of red / 4 is stroke i)
    const strokes = info.floor.strokes ?? null;
    if (!strokes) out.test3 = { strokes: 0, note: 'the scene names no stroke: each floor wash is one hex', pass: false };
    else {
      const washes = {}, cnt = new Map(), hexes = new Map();
      for (let y = BAND; y < H; y++) for (let x = 0; x < W; x++) { const bits = strokeMask.data[(y * W + x) * 3] >> 2; if (!bits || idAt(x, y) !== 0) continue; cnt.set(bits, (cnt.get(bits) ?? 0) + 1); const h = pxOf(f, x, y); if (!tokens.has(h)) continue; const m = hexes.get(bits) ?? hexes.set(bits, new Map()).get(bits); m.set(h, (m.get(h) ?? 0) + 1); }
      const purity = bits => { const m = hexes.get(bits); if (!m) return null; const all = [...m.values()].reduce((a, b) => a + b, 0), top = [...m].sort((a, b) => b[1] - a[1])[0]; return { hex: hexOf(top[0]), share: r3(top[1] / all) }; };
      for (const [i, st] of strokes.entries()) (washes[st.wash] ??= []).push(i);
      out.test3 = { washes: Object.fromEntries(Object.entries(washes).map(([name, idx]) => { const total = i => [...cnt].filter(([b]) => b & (1 << i)).reduce((a, [, n]) => a + n, 0), solo = idx.map(i => ({ stroke: i, px: total(i), alone: purity(1 << i) })), pairs = []; for (const i of idx) for (const j of idx) if (i < j && cnt.get((1 << i) | (1 << j))) pairs.push({ of: [i, j], px: cnt.get((1 << i) | (1 << j)), tone: purity((1 << i) | (1 << j)), shareOfSmaller: r3(cnt.get((1 << i) | (1 << j)) / Math.min(total(i), total(j))) }); const ok = idx.length >= 2 && idx.length <= 3 && solo.every(s => s.alone && s.alone.share >= .97) && pairs.length >= idx.length - 1 && pairs.every(q => q.tone && q.tone.share >= .97 && q.tone.hex !== solo[0].alone.hex && q.shareOfSmaller >= .1 && q.shareOfSmaller <= .25); return [name, { strokes: idx.length, solo, overlaps: pairs, pass: ok }]; })) };
      out.test3.pass = Object.keys(washes).length > 0 && Object.values(out.test3.washes).every(w => w.pass);
    }
    // test 4: the dry passes (the scene's bands; on a tree that names none, its breaks)
    const passes = (info.floor.passes ?? info.floor.breaks ?? []).filter(b => { const cx = mean(b.quad.map(q => q.x)), cy = mean(b.quad.map(q => q.y)); return cx > 0 && cx < W && cy > BAND && cy < H; }).map(b => {
      const q = b.quad, at = (k, t) => { const a = [q[0].x + (q[3].x - q[0].x) * k, q[0].y + (q[3].y - q[0].y) * k], c = [q[1].x + (q[2].x - q[1].x) * k, q[1].y + (q[2].y - q[1].y) * k]; return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]; };
      const e = [q[1].x - q[0].x, q[1].y - q[0].y], d = [q[3].x - q[0].x, q[3].y - q[0].y], sin = Math.abs(e[0] * d[1] - e[1] * d[0]) / (Math.hypot(...e) * Math.hypot(...d)), n = Math.ceil(Math.hypot(...e));
      // a line across the band at k of its depth (0: the end edge): its longest stretch on the pass's own surface; ink is that stretch's commonest hex
      const bitsAt = k => { const mid = idAt(...at(k, .5)); let best = [], run = []; for (let i = 0; i <= n; i++) { const [x, y] = at(k, i / n); if (y >= BAND && idAt(x, y) === mid && tokens.has(hexAt(x, y))) run.push(hexAt(x, y)); else { if (run.length > best.length) best = run; run = []; } } if (run.length > best.length) best = run; const count = new Map(); for (const h of best) count.set(h, (count.get(h) ?? 0) + 1); const ink = [...count].sort((a, b) => b[1] - a[1])[0]?.[0]; return best.map(h => (h === ink ? 1 : 0)); };
      const lines = [.35, .5, .65].map(k => ({ at: k, ...comb(bitsAt(k), sin) })), ground = k => { const b = bitsAt(k); return b.length ? b.filter(v => !v).length / b.length : 0; }, runsOf = b => b.filter((v, i) => !v && b[i - 1]).length;
      const start = mean([.89, .92, .95, .98].map(ground)), end = mean([.02, .05, .08, .11].map(ground)), atEnd = runsOf(bitsAt(.03)), most = Math.max(...lines.map(l => l.slitsMet));
      return { name: b.name, slits: b.slits, lines: lines.map(({ inkRuns, groundRuns, ...l }) => l), groundAtStart: r3(start), groundInLastEighth: r3(end), slitsThroughTheEnd: atEnd, mostSlitsOnALine: most, pass: lines.every(l => l.pass) && atEnd >= most / 2 && start < .1 && end >= .3 && end <= .6 };
    });
    out.test4 = { passes: passes.length, each: passes, pass: (!v16 || (passes.length >= 5 && passes.length <= 8)) && passes.length > 0 && passes.every(b => b.pass) };
    // test 5: every 400 x 300u window stepped 100u that holds 15% of unprotected object
    const sum = new Uint32Array((W + 1) * (H + 1)); for (let y = 0; y < H; y++) for (let x = 0, row = 0; x < W; x++) { row += open_.has(idAt(x, y)) ? 1 : 0; sum[(y + 1) * (W + 1) + x + 1] = sum[y * (W + 1) + x + 1] + row; }
    const wins = []; for (let y0 = BAND; y0 + 300 * u <= H; y0 += 100 * u) for (let x0 = 0; x0 + 400 * u <= W; x0 += 100 * u) { const [a, b, c, d] = [Math.round(x0), Math.round(y0), Math.round(x0 + 400 * u), Math.round(y0 + 300 * u)], px = sum[d * (W + 1) + c] - sum[b * (W + 1) + c] - sum[d * (W + 1) + a] + sum[b * (W + 1) + a]; if (px < .15 * (c - a) * (d - b)) continue; const inside = samples.filter(q => q.vis && q.x >= a && q.x < c && q.y >= b && q.y < d), ws = inside.filter(q => q.w > 0 && q.alone).map(q => q.w), range = ws.length ? Math.max(...ws) / Math.max(Math.min(...ws), .5) : 0, offs = inside.filter(q => q.step != null && isOff(q)).length, want = Math.min(5, .8 * Math.max(0, ...inside.map(q => chains[q.ci].cap))), widest = ws.length ? Math.max(...ws) : 0; wins.push({ x: a, y: b, range: r3(range), widestU: r3(widest), widestAskedU: r3(want), off: offs, pass: range >= 2.5 && widest >= want && offs >= 1 }); }
    out.test5 = { note: 'as written (a range of 2.5:1 and one step off) HEAD passed 46 of 46 windows: its line runs 1 to 3.2 px. Tightened by the number of test 1: the widest line in the window is 5u or more (or four fifths of the cap of the objects in it), widths and steps read on edges that stand alone', windows: wins.length, passing: wins.filter(w => w.pass).length, failing: wins.filter(w => !w.pass).slice(0, 8), pass: wins.length > 0 && wins.every(w => w.pass) };
    // test 6: tokens, the protected parts as round 5 drew them, L2, a held frame, stairs
    let offToken = 0, loose = 0, looseOpen = 0; const first = [];
    for (let y = BAND; y < H; y++) for (let x = 0; x < W; x++) { const h = pxOf(f, x, y); if (tokens.has(h)) continue; offToken++; const seen = new Set(); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const g = hexAt(x + dx, y + dy); if (tokens.has(g)) seen.add(g); } if (seen.size < 2 && ![[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]].some(([dx, dy]) => lineAt(x + dx, y + dy))) { loose++; if (!prot.has(idAt(x, y))) { looseOpen++; if (first.length < 8) first.push([x, y, hexOf(h)]); } } }
    const t6 = out.test6 = { offTokenPx: offToken, offTokenShare: r3(offToken / (W * (H - BAND))), notWithin2pxOfTwoTokensNorOfTheLine: loose, ofThemOutsideProtectedParts: looseOpen, first };
    const headFile = path.join(dir, `canvas-head-${tag}.png`);
    if (label !== 'head' && fs.existsSync(headFile)) { const { data, info: hi } = await sharp(headFile).removeAlpha().raw().toBuffer({ resolveWithObject: true }), head = { data, w: hi.width, h: hi.height }; t6.protected = {}; for (const name of ['sleeve', 'single', 'lantern']) { const set = idsOf[name]; if (!set) continue; let deep = 0, diff = 0; for (let y = BAND; y < H; y++) for (let x = 0; x < W; x++) { if (!set.has(idAt(x, y)) || !ring.every(([dx, dy]) => set.has(idAt(x + dx * 7 * u, y + dy * 7 * u)))) continue; deep++; if (far(pxOf(f, x, y), pxOf(head, x, y)) > 2) diff++; } t6.protected[name] = { pxOver7uInside: deep, differFromHead: diff, share: r3(diff / (deep || 1)) }; } }
    for (const k of ['picture', 'slab', 'slab-lit']) fs.writeFileSync(path.join(dir, `L2-${k}-${theme}.png`), pngOf(shots[k]));
    if (v16) { const lamp = await require('../capture-v4/lamp.cjs').measure(path.join(dir, `L2-picture-${theme}.png`), path.join(dir, `L2-mask-${theme}.png`), theme, { masks: { slab: path.join(dir, `L2-slab-${theme}.png`), 'slab-lit': path.join(dir, `L2-slab-lit-${theme}.png`) } }); t6.L2 = r3(lamp.ratio); }
    // two frames 2 s apart: equal outside the disc, the steam and the lantern's tassel (their parts, 3 px let out)
    await sleep(2000); const again = await grab(p, ['parts']), f2 = await fromUrl(again.picture), parts2 = await fromUrl(again.parts);
    const live = new Set([...(idsOf.disc ?? []), ...(idsOf.platter ?? []), ...(idsOf.lantern ?? []), ...(await p.evaluate(() => window.__nd.scene.info().partIds.objects.steam)).map(Math.abs)]), id2 = (x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return -1; const i = (y * W + x) * 3; return parts2.data[i] + 256 * parts2.data[i + 1]; };
    let moved = 0; const box = [W, H, 0, 0]; for (let y = BAND; y < H; y++) for (let x = 0; x < W; x++) { if (pxOf(f, x, y) === pxOf(f2, x, y)) continue; if (ring.some(([dx, dy]) => live.has(idAt(x + dx * 3, y + dy * 3)) || live.has(id2(x + dx * 3, y + dy * 3)))) continue; moved++; box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
    t6.heldFrame = { pxDifferingAfter2s: moved, within: moved ? box : null, note: 'the leaves sway four steps a second, as built (amendment 07 Hold keeps them): they are what moves when the box lies in region c' };
    // stairs: along every straight stroke at 1 px steps (clear of a run's entry and of its last 44u, where it tapers or splits), the line's two borders move 2 device px at most from one step to the next
    let worst = 0, over = 0; chains.forEach((ch, ci) => { if (ch.p.length !== 4) return; for (let i = 2; i + 1 < ch.p.length; i += 2) { let prev = null; const [x0, y0, x1, y1] = [ch.p[i - 2], ch.p[i - 1], ch.p[i], ch.p[i + 1]], l = Math.hypot(x1 - x0, y1 - y0); if (l < 1) continue; const tx = (x1 - x0) / l, ty = (y1 - y0) / l; for (let d = 0; d < l; d += 1) { const q = { x: x0 + tx * d, y: y0 + ty * d, nx: -ty, ny: tx }, sp = q.y > BAND + 2 && nearSet(idsOf[ch.o], q.x, q.y, 2) && !crowded({ ...q, ci }, 8 * u) && ch.runs.some(r => r[2] && d / u > r[0] + 8 && d / u < r[1] - 44) ? span(q) : null; if (sp && prev) { const j = Math.max(Math.abs(sp[0] - prev[0]), Math.abs(sp[1] - prev[1])); worst = Math.max(worst, j); if (j > 2) over++; } prev = sp; } } });
    t6.stairs = { largestStepPx: worst, stepsOver2px: over };
    t6.pass = looseOpen === 0 && (!t6.protected || Object.values(t6.protected).every(v => v.share <= .005)) && (t6.L2 === undefined || t6.L2 <= 1.6) && moved === 0 && over === 0;
    return out;
  };

  if (!part || part === 'ink') try {
    const all = r7[label] = [];
    for (const [theme, w, h, tag] of [['dark', 1920, 1080, 'V16-dark'], ['light', 1920, 1080, 'V16-light'], ['dark', 3440, 1440, 'V21-dark']]) {
      const p = await open(theme, w, h); await go(p, '/');
      all.push(await measure(p, theme, tag, w === 1920));
      await p.screenshot({ path: path.join(dir, `MAIN-${label}-${tag}.png`), style: HIDE }); await p.close();
    }
    for (const n of [1, 2, 3, 4, 5, 6]) test(`(${label}) §1 test ${n}`, all.every(o => o[`test${n}`].pass), all.map(o => ({ frame: o.frame, ...o[`test${n}`] })));
  } catch (e) { report.errors.push(e.stack); }

  // the evidence frames: MAIN, CRATE, DECK, ASK at V16 in both themes, MAIN at V21 and V32, the six crops at 100%, E3 V21 at 200%, the 320 px pair
  if (!part || part === 'frames') try {
    const steam = [];
    for (const theme of ['dark', 'light']) {
      for (const [name, url] of [['MAIN', '/'], ['CRATE', '/?view=crate'], ['DECK', '/?record=songofmaka'], ['ASK', '/?ask=1']]) {
        const p = await open(theme); await go(p, url); await p.screenshot({ path: path.join(dir, `${name}-V16-${theme}.png`), style: HIDE });
        const shot = await grab(p, ['parts']), parts = await fromUrl(shot.parts), ids = await p.evaluate(() => { const i = window.__nd.scene.info(), o = i.partIds.objects, mast = i.brush.objects.mast?.ids ?? []; return { steam: o.steam.map(Math.abs), lantern: o.lantern.filter(id => !mast.includes(id)) }; }); // the lantern: cord, cap, shade, ring and tassel (its mast and rod are the mast's)
        // hold: the steam stands 12u clear of the lantern's mask (the least distance between the two parts' pixels; null: one of them is not in the frame)
        const pts = k => { const set = new Set(ids[k]), l = []; for (let y = BAND; y < parts.h; y += 2) for (let x = 0; x < parts.w; x += 2) if (set.has(parts.data[(y * parts.w + x) * 3] + 256 * parts.data[(y * parts.w + x) * 3 + 1])) l.push([x, y]); return l; }, [a, b] = [pts('steam'), pts('lantern')]; let least = Infinity; for (const q of a) for (const r of b) least = Math.min(least, Math.hypot(q[0] - r[0], q[1] - r[1]));
        steam.push({ shot: name, theme, steamToLanternPx: Number.isFinite(least) ? r3(least) : null, pass: !Number.isFinite(least) || least >= 12 });
        if (name === 'MAIN') {
          const b = await p.evaluate(() => { const i = window.__nd.scene.info(); return { boxes: i.boxes, u: i.canvas.u }; }), px = k => { const q = b.boxes[k]; return q ? [q.left * b.u, q.top * b.u, q.right * b.u, q.bottom * b.u] : null; }, canvas = await canvasOf(p);
          const [pl, arm, slab, legR, pot, cup, crate] = ['plinth', 'arm', 'slab', 'supportR', 'pot', 'cup', 'crate'].map(px), win = (cx, cy, w = 420, h = 320) => [Math.max(0, Math.min(1920 - w, cx - w / 2)), Math.max(BAND, Math.min(1080 - h, cy - h / 2)), w, h];
          const crops = { 'plinth-corner': pl && win(pl[0] + 60, pl[3] - 40), 'arm-base': arm && win(arm[0] + 40, arm[1] + 40), 'apron-and-leg': legR && slab && win((legR[0] + legR[2]) / 2 - 60, legR[1] + 60), 'kettle-and-cup': pot && cup && win((pot[0] + cup[2]) / 2, (pot[1] + cup[3]) / 2), 'crate-body': crate && win(crate[0] + 120, crate[3] - 120), 'floor-under-table': slab && win((slab[0] + slab[2]) / 2, slab[3] + 230) };
          for (const [k, r] of Object.entries(crops)) if (r) await crop(canvas, r, `crop-${k}-${theme}.png`);
        }
        await p.close();
      }
      for (const [w, h, tag] of [[3440, 1440, 'V21'], [3840, 1080, 'V32']]) { const p = await open(theme, w, h); await go(p, '/'); const png = await p.screenshot({ style: HIDE }); fs.writeFileSync(path.join(dir, `MAIN-${tag}-${theme}.png`), png); if (tag === 'V21') await sharp(png).extract({ left: 1100, top: 380, width: 1240, height: 760 }).resize({ width: 2480, kernel: 'nearest' }).png().toFile(path.join(dir, `E3-V21-${theme}@2x.png`)); await p.close(); }
      await sharp(path.join(dir, `MAIN-V16-${theme}.png`)).resize({ width: 320 }).png().toFile(path.join(dir, `MAIN-320-${theme}.png`));
    }
    await sharp({ create: { width: 656, height: 196, channels: 3, background: '#808080' } }).composite([{ input: path.join(dir, 'MAIN-320-dark.png'), left: 4, top: 8 }, { input: path.join(dir, 'MAIN-320-light.png'), left: 332, top: 8 }]).png().toFile(path.join(dir, 'PAIR-320.png'));
    r7.hold = steam; test('hold: the steam 12u clear of the lantern in every shot', steam.every(s => s.pass), steam);
  } catch (e) { report.errors.push(e.stack); }

  // §4 Arrive: the page's clock held; the opening is started again by the scene's own call and stepped 1/24 s at a time
  if (!part || part === 'arrive') try {
    const out = r7.arrive = [];
    for (const theme of ['dark', 'light']) {
      const p = await open(theme, 1920, 1080, true); await go(p, '/');
      const held = await fromUrl(await canvasOf(p));
      await p.clock.pauseAt(new Date(await p.evaluate(() => Date.now()) + 60)); await sleep(200);
      await p.evaluate(() => window.__nd.scene.arrive()); await p.clock.runFor(2);
      const frames = [], take = async ms => { const g = await grab(p, ['parts']); frames.push({ ms, url: g.picture, f: await fromUrl(g.picture), parts: await fromUrl(g.parts) }); };
      let t = 2; await take(0);
      for (let k = 1; k <= 48; k++) { const due = Math.round(21 + (k - 1) * 1000 / 24); await p.clock.runFor(due - t); t = due; await take(t); }
      await p.clock.runFor(400); const after = await fromUrl(await canvasOf(p));
      // the leaves sway again once the opening has ended, as built: their box (region c, let out) is left out of the two comparisons with held MAIN
      const leaf = (x, y) => x >= 620 && x < 920 && y >= 140 && y < 340;
      const ids = await p.evaluate(() => { const i = window.__nd.scene.info(), o = i.partIds.objects; return { live: [...o.disc, ...(i.brush.objects.disc?.ids ?? []), ...(i.brush.objects.platter?.ids ?? []), ...o.lantern], steam: o.steam.map(Math.abs), halo: i.anchors.objects.lamp, u: i.canvas.u }; });
      r7.arriveIds = ids; r7.arriveObjects = await p.evaluate(() => Object.fromEntries(Object.entries(window.__nd.scene.info().brush.objects).map(([k, o]) => [k, o.ids])));
      const first = frames[0].f, last = frames[frames.length - 1], W = first.w, H = first.h, live = new Set(ids.live), steamIds = new Set(ids.steam);
      const idOf = (m, x, y) => m.data[(y * W + x) * 3] + 256 * m.data[(y * W + x) * 3 + 1];
      // exempt: the disc and platter, the lantern with its tassel (their parts in this frame or the last, 3 px let out) and the halo (160u about the lantern)
      const exempt = (fr, x, y) => Math.hypot(x - ids.halo.x, y - ids.halo.y) < 160 * ids.u || [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].some(([dx, dy]) => { const X = Math.min(W - 1, Math.max(0, x + dx)), Y = Math.min(H - 1, Math.max(0, y + dy)); return live.has(idOf(fr.parts, X, Y)) || live.has(idOf(last.parts, X, Y)); });
      const rows = [];
      for (const fr of frames) {
        let odd = 0, steamOut = 0; const bad = new Uint8Array(W * H), bb = [W, H, 0, 0], tally = new Map();
        for (let y = BAND; y < H; y++) for (let x = 0; x < W; x++) {
          const v = pxOf(fr.f, x, y); if (steamIds.has(idOf(fr.parts, x, y)) && !steamIds.has(idOf(last.parts, x, y))) steamOut++;
          if (far(v, pxOf(first, x, y)) <= 2 || far(v, pxOf(last.f, x, y)) <= 2 || exempt(fr, x, y)) continue;
          // 1.5 px of antialiasing: a pixel of the first frame's and one of the last's both stand within 2 px
          let a = false, b = false; for (let dy = -2; dy <= 2 && !(a && b); dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < BAND || X >= W || Y >= H) continue; const g = pxOf(fr.f, X, Y), split = far(pxOf(first, X, Y), pxOf(last.f, X, Y)) > 2; if (split && far(g, pxOf(first, X, Y)) <= 2) a = true; if (split && far(g, pxOf(last.f, X, Y)) <= 2) b = true; }
          if (!(a && b)) { odd++; bad[y * W + x] = 1; tally.set(idOf(fr.parts, x, y), (tally.get(idOf(fr.parts, x, y)) ?? 0) + 1); bb[0] = Math.min(bb[0], x); bb[1] = Math.min(bb[1], y); bb[2] = Math.max(bb[2], x); bb[3] = Math.max(bb[3], y); }
        }
        // the pixels that are neither frame's, as joined parts
        let comps = 0; const seen = new Uint8Array(W * H); for (let i = 0; i < bad.length; i++) { if (!bad[i] || seen[i]) continue; comps++; const stack = [i]; seen[i] = 1; while (stack.length) { const q = stack.pop(); for (const d of [1, -1, W, -W]) { const n = q + d; if (n >= 0 && n < bad.length && bad[n] && !seen[n]) { seen[n] = 1; stack.push(n); } } } }
        rows.push({ ms: fr.ms, neitherFirstNorLastPx: odd, parts: comps, within: odd ? bb : null, byPartId: [...tally].sort((a, b) => b[1] - a[1]).slice(0, 5), steamOutsideItsEndMask: steamOut });
        fs.writeFileSync(path.join(dir, `arrive-${theme}-${String(fr.ms).padStart(4, '0')}.png`), pngOf(fr.url));
      }
      let differ = 0; for (let y = BAND; y < H; y++) for (let x = 0; x < W; x++) if (far(pxOf(after, x, y), pxOf(held, x, y)) > 2 && !exempt(last, x, y) && !leaf(x, y) && !steamIds.has(idOf(last.parts, x, y)) && Math.hypot(x - 1385, y - 440) > 90) differ++;
      // a key at 50 ms
      await p.evaluate(() => window.__nd.scene.arrive()); await p.clock.runFor(50); await p.keyboard.press('Shift'); await p.clock.runFor(120);
      const keyed = await fromUrl(await canvasOf(p)), busy = await p.evaluate(() => window.__nd.scene.busy()); let keyDiffer = 0; for (let y = BAND; y < H; y++) for (let x = 0; x < W; x++) if (far(pxOf(keyed, x, y), pxOf(held, x, y)) > 2 && !exempt(last, x, y) && !leaf(x, y) && !steamIds.has(idOf(last.parts, x, y)) && Math.hypot(x - 1385, y - 440) > 90) keyDiffer++;
      await p.clock.resume();
      out.push({ theme, frames: rows, worst: rows.reduce((a, b) => (b.neitherFirstNorLastPx > a.neitherFirstNorLastPx ? b : a)), afterTwoSecondsDiffersFromHeldMainPx: differ, keyAt50ms: { key: 'Shift', busyAfter: busy, differsFromHeldMainPx: keyDiffer }, pass: rows.every(r => r.neitherFirstNorLastPx === 0 && r.steamOutsideItsEndMask === 0) && differ === 0 && !busy && keyDiffer === 0 });
      await p.close();
    }
    test('§4 Arrive: every pixel of every frame (each 1/24 s) is the first frame\'s or the last\'s, 1.5 px of antialiasing apart, outside disc, tassel and halo; the steam inside its end mask; the frame after 2.0 s equals held MAIN; a key at 50 ms gives the end state', out.every(o => o.pass), out.map(({ frames, ...o }) => ({ ...o, framesMeasured: frames.length, framesWithOddPixels: frames.filter(r => r.neitherFirstNorLastPx).map(r => [r.ms, r.neitherFirstNorLastPx, r.parts]) })));
  } catch (e) { report.errors.push(e.stack); }
  await browser.close();
  fs.writeFileSync(file, JSON.stringify(report, null, 1));
  for (const [k, v] of Object.entries(report.tests).filter(([k]) => k.startsWith('r7 '))) console.log(v.pass ? 'pass' : 'FAIL', k.slice(0, 150));
  if (report.errors.length) console.log('errors:', report.errors.map(e => String(e).slice(0, 400)));
}
// --r8 (brief r8-scene-strokes): amendment 08 §1's tests 1 to 5 and §2's contrasts on E3 (V16 both themes, V21 dark) and E5c (V16 both themes),
// §5's scene tests and the 320 px share, §3's law on Arrive, into captures/r8-scene. --part=ink|frames|arrive runs one part and merges it into
// checks.json. --label=head files the ink tests in r8-head.json, a file no other run writes (the tree before the change; --force writes it again).
// The held measures are the r6 run's, into their own folder: node <this> --r6 --folder=r8-scene/held.
async function round8() {
  const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').slice(k.length + 3), dir = path.resolve(__dirname, '../captures/' + (arg('folder') || 'r8-scene')), part = arg('part'), label = arg('label') || 'now', isHead = label === 'head';
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, isHead ? 'r8-head.json' : 'checks.json');
  if (isHead && fs.existsSync(file) && !process.argv.includes('--force')) throw new Error('r8-head.json stands: it is written once (--force to write it again)');
  const report = !isHead && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : { tests: {}, errors: [] };
  report.errors = []; const r8 = report.r8 ??= {}, test = (name, pass, evidence) => report.tests[`r8 ${name}`] = { pass: !!pass, evidence };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const HIDE = 'nextjs-portal{display:none!important}';
  const idle = async p => { await p.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.busy === 'false'); await sleep(350); };
  const open = async (theme, w = 1920, h = 1080, clock = false) => { const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); await p.addInitScript(t => localStorage.setItem('nd-theme', t), theme); p.on('pageerror', e => report.errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && /shader|WebGL|GLSL|program/i.test(m.text())) report.errors.push(m.text().slice(0, 600)); }); if (clock) await p.clock.install(); return p; };
  const go = async (p, url) => { await p.goto('http://localhost:3000' + url); await p.waitForSelector('[data-ready="true"]', { timeout: 60000 }); await p.evaluate(() => document.fonts.ready); await p.evaluate(() => window.__nd.scene.setWeather('clear', { instant: true })); await p.mouse.move(4, 1076); await idle(p); await sleep(600); };
  const palOf = theme => require('./make-plate.cjs').tokens(theme);
  const pngOf = url64 => Buffer.from(url64.split(',')[1], 'base64');
  const r3 = v => Math.round(v * 1000) / 1000, far = (a, b) => Math.max(Math.abs((a >> 16) - (b >> 16)), Math.abs((a >> 8 & 255) - (b >> 8 & 255)), Math.abs((a & 255) - (b & 255)));
  const canvasOf = p => p.evaluate(() => document.querySelector('.needle-canvas').toDataURL());
  const linc = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, lumOf = h => .2126 * linc(h >> 16) + .7152 * linc(h >> 8 & 255) + .0722 * linc(h & 255);
  const ratio = (a, b) => (a == null || b == null) ? null : r3((Math.max(lumOf(a), lumOf(b)) + .05) / (Math.min(lumOf(a), lumOf(b)) + .05));
  const modeOf = list => { const m = new Map(); for (const h of list) m.set(h, (m.get(h) ?? 0) + 1); const top = [...m].sort((a, b) => b[1] - a[1])[0]; return top ? top[0] : null; };
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // a set of pixels along its own long axis: bins 1 px long; per bin the least and the greatest place across, and the count
  const along = (pts, axis) => { const [ax, ay] = axis; let s0 = Infinity, s1 = -Infinity; for (const [x, y] of pts) { const s = x * ax + y * ay; if (s < s0) s0 = s; if (s > s1) s1 = s; } const n = Math.ceil(s1 - s0) + 1, bins = Array.from({ length: n }, () => ({ lo: Infinity, hi: -Infinity, n: 0 })); for (const [x, y] of pts) { const b = bins[Math.round(x * ax + y * ay - s0)], t = -x * ay + y * ax; b.lo = Math.min(b.lo, t); b.hi = Math.max(b.hi, t); b.n++; } return { bins, s0 }; };
  const pca = pts => { let mx = 0, my = 0; for (const [x, y] of pts) { mx += x; my += y; } mx /= pts.length; my /= pts.length; let a = 0, b = 0, c = 0; for (const [x, y] of pts) { a += (x - mx) ** 2; b += (x - mx) * (y - my); c += (y - my) ** 2; } const th = .5 * Math.atan2(2 * b, a - c); return [Math.cos(th), Math.sin(th)]; };

  /** §1's tests 1 to 5 and §2's contrasts on the frame the page shows. */
  const measure = async (p, theme, tag, shot) => {
    const shots = await grab(p, ['parts', 'strokes', 'bone', 'line', 'slab', 'slab-lit']), f = await fromUrl(shots.picture), parts = await fromUrl(shots.parts), sm = await fromUrl(shots.strokes), bone = await fromUrl(shots.bone), line = await fromUrl(shots.line), pal = palOf(theme);
    const info = await p.evaluate(() => { const i = window.__nd.scene.info(); return { brush: i.brush, canvas: i.canvas, floor: i.floor, renderer: i.renderer, ids: i.partIds, boxes: i.boxes, band: i.band ?? null, leaves: i.leaves ?? null, halo: i.halo ?? null }; });
    fs.writeFileSync(path.join(dir, `canvas-${label}-${tag}.png`), pngOf(shots.picture));
    const u = info.canvas.u, W = f.w, H = f.h, out = { frame: tag, theme, shot, renderer: info.renderer, u };
    const tok = Object.fromEntries(Object.entries(pal).map(([k, v]) => [k, (v[0] << 16) | (v[1] << 8) | v[2]])), tokens = new Set(Object.values(tok)), nameOf = h => (h == null ? null : ['bed', 'row', 'top', 'topShade', 'ink', 'glass', 'jade', 'jadeDeep', ...Object.keys(tok)].find(k => tok[k] === h) ?? hexOf(h));
    const idAt = (x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return -1; const i = (y * W + x) * 3; return parts.data[i] + 256 * parts.data[i + 1]; };
    const hexAt = (x, y) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= W || y >= H ? -1 : pxOf(f, x, y); };
    const bitsAt = (x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return [0, -1]; const i = (y * W + x) * 3; return [sm.data[i + 1], sm.data[i + 2]]; };
    const boneAt = (x, y) => on(bone, Math.round(x), Math.round(y)), lineAt = (x, y) => on(line, Math.round(x), Math.round(y));
    const objs = info.brush.objects, idsOf = Object.fromEntries(Object.entries(objs).map(([k, o]) => [k, new Set(o.ids)]));
    const prot = new Set(Object.values(objs).filter(o => o.protect).flatMap(o => o.ids));
    // by day bed, row, top, topShade, ink; by night bed, topShade, top, row, glass: a lap or a load is the next one, and only on a mid tone
    const deeper = theme === 'dark' ? { [tok.topShade]: tok.top, [tok.top]: tok.row } : { [tok.row]: tok.top, [tok.top]: tok.topShade };
    const every = (info.brush.faces ?? []).map(fc => {
      const P = fc.p, e = [0, 1, 2, 3].map(i => dist(P[i], P[(i + 1) % 4])), longA = e[0] + e[2] >= e[1] + e[3], across = (longA ? e[1] + e[3] : e[0] + e[2]) / 2 / u, length = (longA ? e[0] + e[2] : e[1] + e[3]) / 2 / u;
      const bb = [Math.floor(Math.min(...P.map(q => q[0])) - 10 * u), Math.floor(Math.min(...P.map(q => q[1])) - 10 * u), Math.ceil(Math.max(...P.map(q => q[0])) + 10 * u), Math.ceil(Math.max(...P.map(q => q[1])) + 10 * u)];
      const axis = longA ? [(P[1][0] - P[0][0]) / e[0], (P[1][1] - P[0][1]) / e[0]] : [(P[2][0] - P[1][0]) / e[1], (P[2][1] - P[1][1]) / e[1]];
      const nearEdge = (x, y) => P.some((q, i) => { const r = P[(i + 1) % 4], l = dist(q, r), t = Math.max(0, Math.min(1, ((x - q[0]) * (r[0] - q[0]) + (y - q[1]) * (r[1] - q[1])) / (l * l))); return Math.hypot(x - q[0] - t * (r[0] - q[0]), y - q[1] - t * (r[1] - q[1])) <= 8 * u; });
      let inside = 0, own = 0, paper = 0, stray = 0; const byBit = { 1: [], 2: [], 4: [] }, lap = [], load = [];
      for (let y = Math.max(0, bb[1]); y < Math.min(H, bb[3]); y++) for (let x = Math.max(0, bb[0]); x < Math.min(W, bb[2]); x++) {
        const inP = inPoly(P, x + .5, y + .5), [bits, bid] = bitsAt(x, y), mine = bid === (fc.id & 255) && bits > 0, h = hexAt(x, y);
        if (inP) { inside++; if (idAt(x, y) === fc.id) { own++; if (h === tok.bed) paper++; else if (!bits && (h === fc.hex || h === deeper[fc.hex]) && !boneAt(x, y) && !lineAt(x, y)) stray++; } }
        // the strokes of this face: read within its polygon let out 8u (a stroke may pass its face's edge), on this part
        if (mine && (inP || nearEdge(x, y))) { for (const b of [1, 2, 4]) if (bits & b) byBit[b].push([x, y]); if (!boneAt(x, y) && !lineAt(x, y)) { if (bits & 8) lap.push([x, y]); if (bits & 16) load.push([x, y]); } }
      }
      return { ...fc, P, across, length, axis, inside, own, paper, stray, byBit, lap, load, seen: inside ? own / inside : 0 };
    }), faces = every.filter(fc => fc.seen >= .5 && fc.own > 400);
    out.faces = faces.map(fc => ({ o: fc.o, face: fc.face, acrossU: r3(fc.across), lengthU: r3(fc.length), seen: r3(fc.seen), tone: nameOf(fc.hex), polygon: fc.P }));

    // test 1: each face 80u or more across holds one to three strokes and no paint outside them; each stroke as (b)
    const t1 = {};
    for (const fc of faces) {
      if (fc.across < 80 || fc.plain) continue;
      const ids = [1, 2, 4].filter(b => fc.byBit[b].length > .02 * fc.own), fails = [], strokes = [];
      if (ids.length < 1 || ids.length > 3) fails.push(`${ids.length} strokes`);
      if (fc.stray > .01 * fc.own) fails.push(`paint outside its strokes: ${r3(fc.stray / fc.own)} of the face`);
      for (const b of ids) {
        const pts = fc.byBit[b], ax = pca(pts), bearing = Math.acos(Math.min(1, Math.abs(ax[0] * fc.axis[0] + ax[1] * fc.axis[1]))) * 180 / Math.PI;
        const { bins, s0 } = along(pts, ax), n = bins.length, wide = bins.map(q => (q.n ? q.hi - q.lo + 1 : 0)), i0 = Math.round(.2 * n), i1 = Math.max(i0 + 1, Math.round(.8 * n)), mid = wide.slice(i0, i1), wmax = Math.max(...wide), ratioW = Math.min(...mid) / wmax;
        // the hull: the stroke's sides over its middle; bare is the share of the hull a bin leaves unpainted
        const med = l => l.slice().sort((a, c) => a - c)[l.length >> 1], lo = med(bins.slice(i0, i1).map(q => q.lo)), hi = med(bins.slice(i0, i1).map(q => q.hi)), hull = hi - lo + 1;
        const bare = bins.map(q => Math.max(0, 1 - q.n / hull)), raw = (a, c) => mean(bare.slice(Math.round(a * n), Math.max(Math.round(a * n) + 1, Math.round(c * n))));
        // the tail is the end with more bare hull; the start the other
        const flip = raw(0, .125) > raw(.875, 1), bz = flip ? bare.slice().reverse() : bare, wz = flip ? wide.slice().reverse() : wide, sh = (a, c) => mean(bz.slice(Math.round(a * n), Math.max(Math.round(a * n) + 1, Math.round(c * n))));
        const d = Math.max(1, Math.round(wmax / 10)), startW = wz[Math.min(n - 1, d)] / wmax;
        // the slits on a line across the tail: runs of bare hull between painted pixels
        const set = new Set(pts.map(([x, y]) => y * W + x)), rowAt = k => { const s = s0 + Math.round((flip ? 1 - k : k) * (n - 1)), row = []; for (let t = lo; t <= hi; t++) row.push(set.has(Math.round(s * ax[1] + t * ax[0]) * W + Math.round(s * ax[0] - t * ax[1])) ? 1 : 0); return row; };
        const runs = row => row.filter((v, i) => !v && i > 0 && row[i - 1] && row.slice(i).includes(1)).length, slits = Math.max(runs(rowAt(.85)), runs(rowAt(.9)), runs(rowAt(.93))), open = runs(rowAt(.985));
        const combs = slits >= 4 ? [.8, .87, .93].map(k => comb(rowAt(k))) : null, want = hull / u < 80 ? [3, 5] : [5, 9];
        const st = { id: b, px: pts.length, bearingOffDeg: r3(bearing), widestU: r3(wmax / u), lengthU: r3(n / u), widthRatioMid60: r3(ratioW), widthAtTenthFromStart: r3(startW), bareAt65: r3(sh(.6, .68)), bareAt80: r3(sh(.76, .84)), bareLastEighth: r3(sh(.875, 1)), slits, slitsThroughEnd: open, comb: combs ? combs.map(c => ({ cvInk: c.cvInk, cvGround: c.cvGround, peak: c.peakPastIt, pass: c.pass })) : 'under four slits: waived' };
        st.fails = [bearing <= 12 ? null : 'bearing over 12 degrees off the long axis', ratioW >= .7 ? null : 'width under 70% of its greatest over its middle 60%', startW <= .85 ? null : 'start not round (radius under a third of the width)', sh(.6, .68) < .1 ? null : 'bare over 10% where the tail starts (tail over 35%)', sh(.76, .84) > .01 ? null : 'no tail by 80% of its length (tail under 20%)', sh(.875, 1) >= .35 && sh(.875, 1) <= .6 ? null : 'bare in the last eighth outside 35 to 60%', slits >= want[0] && slits <= want[1] ? null : `slits outside ${want[0]} to ${want[1]}`, open >= slits / 2 ? null : 'under half the slits open through the end', !combs || combs.every(c => c.pass) ? null : 'comb law'].filter(Boolean);
        strokes.push(st); if (st.fails.length) fails.push(`stroke ${b}: ${st.fails.join('; ')}`);
      }
      t1[`${fc.o}.${fc.face}`] = { acrossU: r3(fc.across), strokes, fails, pass: !fails.length };
    }
    out.test1 = { faces: t1, judged: Object.keys(t1).length, pass: Object.keys(t1).length > 0 && Object.values(t1).every(v => v.pass) };

    // test 2: no polygon: no run of a mass's painted outline over 140u within 1u of its chord; paper 6 to 18% with notches at two corners; slab top 2%
    const t2 = {};
    for (const fc of faces) {
      const P = fc.P, share = fc.paper / fc.own, key = `${fc.o}.${fc.face}`, cx = mean(P.map(q => q[0])), cy = mean(P.map(q => q[1]));
      const painted = (x, y) => { const [bits, bid] = bitsAt(x, y); return bits > 0 && bid === (fc.id & 255); };
      let longest = 0;
      for (let i = 0; i < 4; i++) {
        const a = P[i], b = P[(i + 1) % 4], l = dist(a, b); if (l < 60 * u) continue;
        const tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l; let nx = -ty, ny = tx; if ((cx - a[0]) * nx + (cy - a[1]) * ny < 0) { nx = -nx; ny = -ny; }
        // where the paint begins, walking in from 10u outside the edge; null where the edge is hidden or nothing is painted within 30u
        const prof = []; for (let s = 0; s <= l; s++) { let at = null; for (let t = -10 * u; t <= 30 * u; t += .5) if (painted(a[0] + tx * s + nx * t, a[1] + ty * s + ny * t)) { at = t; break; } prof.push(idAt(a[0] + tx * s + nx * 3, a[1] + ty * s + ny * 3) === fc.id && idAt(a[0] + tx * s - nx * 6 * u, a[1] + ty * s - ny * 6 * u) !== fc.id ? at : null); } // (an edge shared with another face of the part is a crease, not an outline: left out)
        for (let i0 = 0; i0 < prof.length; i0++) { if (prof[i0] === null) continue; let best = i0; for (let j = i0 + 2; j < prof.length; j++) { if (prof[j] === null) break; let ok = true; for (let k = i0 + 1; k < j; k++) if (Math.abs(prof[k] - (prof[i0] + (prof[j] - prof[i0]) * (k - i0) / (j - i0))) > u) { ok = false; break; } if (ok) best = j; else if (j - best > 40) break; } longest = Math.max(longest, best - i0); if (best - i0 > 20) i0 += Math.floor((best - i0) / 4); }
      }
      // a notch: bare paper standing 5u in from a corner along its bisector, on this part
      const notches = P.filter((q, i) => { const a = P[(i + 3) % 4], b = P[(i + 1) % 4], d1 = [(a[0] - q[0]) / dist(a, q), (a[1] - q[1]) / dist(a, q)], d2 = [(b[0] - q[0]) / dist(b, q), (b[1] - q[1]) / dist(b, q)], bx = d1[0] + d2[0], by = d1[1] + d2[1], bl = Math.hypot(bx, by) || 1, x = q[0] + bx / bl * 5 * u, y = q[1] + by / bl * 5 * u; return hexAt(x, y) === tok.bed && idAt(x, y) === fc.id; }).length;
      const fails = [longest / u <= 140 ? null : `a straight run of ${r3(longest / u)}u`];
      if (fc.plain) fails.push(share <= .02 ? null : `paper ${r3(share)} (2% at most)`);
      else if (fc.across >= 80) fails.push(share >= .06 && share <= .18 ? null : `paper ${r3(share)} (6 to 18%)`, notches >= 2 ? null : `${notches} corner notches`);
      t2[key] = { acrossU: r3(fc.across), paperShare: r3(share), cornerNotches: notches, longestStraightRunU: r3(longest / u), fails: fails.filter(Boolean), pass: !fails.filter(Boolean).length };
    }
    out.test2 = { faces: t2, pass: Object.keys(t2).length > 0 && Object.values(t2).every(v => v.pass) };
    // test 3: the bone mask outside protected parts: its joined parts, each as (e)
    const seen = new Uint8Array(W * H), comps = [];
    const boneOpen = (x, y) => boneAt(x, y) && !prot.has(idAt(x, y));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (seen[y * W + x] || !boneOpen(x, y)) continue; const pts = [], stack = [[x, y]]; seen[y * W + x] = 1; while (stack.length) { const [qx, qy] = stack.pop(); pts.push([qx, qy]); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = qx + dx, Y = qy + dy; if (X < 0 || Y < 0 || X >= W || Y >= H || seen[Y * W + X] || !boneOpen(X, Y)) continue; seen[Y * W + X] = 1; stack.push([X, Y]); } } if (pts.length >= 6) comps.push(pts); }
    const bones = comps.map(pts => {
      const ax = pca(pts), { bins } = along(pts, ax), n = bins.length, wide = bins.map(q => q.n), wmax = Math.max(...wide), at = wide.indexOf(wmax) / n, thinFrom = Math.round(30 * u);
      // which end is the start: the blunter one (wider 6u in)
      const k = Math.min(n - 1, Math.round(6 * u)), flip = wide[k] < wide[n - 1 - k], wz = flip ? wide.slice().reverse() : wide, bellyAt = flip ? 1 - at : at, body = wz.slice(Math.round(3 * u), Math.max(Math.round(3 * u) + 1, n - thinFrom)), least = body.length ? Math.min(...body) : 0;
      let worst = 0; for (let i = Math.round(10 * u); i + 1 < n - Math.round(44 * u); i++) if (bins[i].n && bins[i + 1].n) worst = Math.max(worst, Math.abs(bins[i + 1].lo - bins[i].lo), Math.abs(bins[i + 1].hi - bins[i].hi));
      const cx = mean(pts.map(q => q[0])), cy = mean(pts.map(q => q[1])), hex = modeOf(pts.map(([x, y]) => hexAt(x, y)));
      const ground = modeOf(pts.filter((_, i) => i % 7 === 0).flatMap(([x, y]) => [[-ax[1], ax[0]], [ax[1], -ax[0]]].map(([nx, ny]) => { for (let t = 2; t < 20 * u; t++) if (!boneAt(x + nx * t, y + ny * t)) return hexAt(x + nx * (t + 2), y + ny * (t + 2)); return -1; })).filter(h => h >= 0 && h !== hex));
      return { pts, ax, cx, cy, n, lengthU: r3(n / u), bellyU: r3(wmax / u), bellyAt: r3(bellyAt), leastU: r3(least / u), largestStepPx: r3(worst), px: pts.length, ink: nameOf(hex), ground: nameOf(ground), contrast: ratio(hex, ground) };
    });
    const doubles = []; for (let i = 0; i < bones.length; i++) for (let j = i + 1; j < bones.length; j++) { const a = bones[i], b = bones[j]; if (Math.abs(a.ax[0] * b.ax[0] + a.ax[1] * b.ax[1]) < .87 || Math.hypot(a.cx - b.cx, a.cy - b.cy) > (a.n + b.n) / 2 + 24 * u) continue; const grid = new Set(b.pts.map(([x, y]) => (y >> 2) * 4096 + (x >> 2))), r = Math.ceil(24 * u / 4); const near = a.pts.filter(([x, y]) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r && grid.has(((y >> 2) + dy) * 4096 + (x >> 2) + dx)) return true; return false; }); if (!near.length) continue; let lo = Infinity, hi = -Infinity; for (const [x, y] of near) { const s = x * a.ax[0] + y * a.ax[1]; lo = Math.min(lo, s); hi = Math.max(hi, s); } if ((hi - lo) / u > 20) doubles.push({ a: [Math.round(a.cx), Math.round(a.cy)], b: [Math.round(b.cx), Math.round(b.cy)], sideBySideU: r3((hi - lo) / u) }); }
    // no line under 3u wide lighter than what it lies on (every line of the picture: the 'line' mask)
    let pale = 0, thin = 0; for (let y = 2; y < H - 2; y += 2) for (let x = 2; x < W - 2; x += 2) { if (!lineAt(x, y)) continue; let best = Infinity, dir = null; for (const [dx, dy] of [[1, 0], [0, 1], [.7, .7], [.7, -.7]]) { let a = 0, b = 0; while (a < 4 * u && lineAt(x + dx * (a + 1), y + dy * (a + 1))) a++; while (b < 4 * u && lineAt(x - dx * (b + 1), y - dy * (b + 1))) b++; if (a + b + 1 < best) { best = a + b + 1; dir = [dx, dy, a, b]; } } if (best >= 3 * u) continue; thin++; const [dx, dy, a, b] = dir, g1 = hexAt(x + dx * (a + 3), y + dy * (a + 3)), g2 = hexAt(x - dx * (b + 3), y - dy * (b + 3)), l = lumOf(hexAt(x, y)); if (g1 >= 0 && g2 >= 0 && l > lumOf(g1) + .004 && l > lumOf(g2) + .004) pale++; }
    const asE = bones.filter(b => b.lengthU >= 120 && b.lengthU <= 700 && b.bellyU >= 8 && b.bellyU <= 14 && b.bellyAt >= .4 && b.bellyAt <= .7 && b.leastU >= 3);
    out.test3 = { components: bones.length, asE: asE.length, under120u: bones.filter(b => b.lengthU < 120).length, doubles: doubles.length, doubleList: doubles.slice(0, 8), thinLinePxSampled: thin, thinLinePxLighterThanGround: pale, each: bones.slice().sort((a, b) => b.px - a.px).slice(0, 14).map(({ pts, ax, n, ...b }) => ({ ...b, cx: Math.round(b.cx), cy: Math.round(b.cy) })), pass: shot !== 'MAIN' ? doubles.length === 0 && pale === 0 : bones.length >= 6 && bones.length <= 10 && asE.length === bones.length && doubles.length === 0 && pale === 0 };

    // test 4: laps and loads one step deeper, and only on a mid tone; never on the slab top
    const t4 = { faces: {} };
    for (const fc of faces) {
      const ids = [1, 2, 4].filter(b => fc.byBit[b].length > .02 * fc.own); if (!fc.lap.length && !fc.load.length && ids.length < 2 && !(fc.length >= 160 && !fc.plain)) continue;
      const want = deeper[fc.hex], hexShare = (pts, h) => (pts.length ? pts.filter(([x, y]) => hexAt(x, y) === h).length / pts.length : null), narrow = ids.length ? Math.min(...ids.map(b => fc.byBit[b].length)) : 1;
      const row = { tone: nameOf(fc.hex), deeper: want === undefined ? 'none allowed' : nameOf(want), strokes: ids.length, lapPx: fc.lap.length, lapShareOfNarrower: ids.length > 1 ? r3(fc.lap.length / (ids.length - 1) / narrow) : null, /* per seam */ lapOnDeeper: want === undefined ? null : r3(hexShare(fc.lap, want) ?? 0), loadPx: fc.load.length, loadOnDeeper: want === undefined ? null : r3(hexShare(fc.load, want) ?? 0) };
      row.fails = [fc.plain && (fc.lap.length || fc.load.length) ? 'a lap or a load on a plain top' : null, want === undefined && (fc.lap.length || fc.load.length) && hexShare([...fc.lap, ...fc.load], fc.hex) < .9 ? 'a deeper step where none is allowed' : null, want !== undefined && ids.length > 1 && !(row.lapShareOfNarrower >= .1 && row.lapShareOfNarrower <= .25) ? 'lap outside 10 to 25% of the narrower stroke' : null, want !== undefined && fc.lap.length > 200 && row.lapOnDeeper < .9 ? 'the lap is not one step deeper' : null, want !== undefined && fc.load.length > 200 && row.loadOnDeeper < .9 ? 'the load is not one step deeper' : null, want !== undefined && fc.length >= 160 && !fc.plain && !fc.load.length ? 'no load on a stroke of 160u or more' : null].filter(Boolean);
      row.pass = !row.fails.length; t4.faces[`${fc.o}.${fc.face}`] = row;
    }
    // amendment 07's test 3 on the floor: a wash is two or three strokes, each one hex alone, their overlap another, 10 to 25% of the smaller
    const fl = info.floor.strokes ?? null;
    if (fl) {
      const washes = {}, cnt = new Map(), hexes = new Map();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const b = sm.data[(y * W + x) * 3] >> 2; if (!b || idAt(x, y) !== 0) continue; cnt.set(b, (cnt.get(b) ?? 0) + 1); const h = pxOf(f, x, y); if (!tokens.has(h)) continue; const m = hexes.get(b) ?? hexes.set(b, new Map()).get(b); m.set(h, (m.get(h) ?? 0) + 1); }
      const purity = b => { const m = hexes.get(b); if (!m) return null; const all = [...m.values()].reduce((a, c) => a + c, 0), top = [...m].sort((a, c) => c[1] - a[1])[0]; return { hex: nameOf(top[0]), share: r3(top[1] / all) }; };
      for (const [i, st] of fl.entries()) (washes[st.wash] ??= []).push(i);
      t4.floor = Object.fromEntries(Object.entries(washes).map(([name, idx]) => { const total = i => [...cnt].filter(([b]) => b & (1 << i)).reduce((a, [, n]) => a + n, 0), solo = idx.map(i => ({ stroke: i, px: total(i), alone: purity(1 << i) })), pairs = []; for (const i of idx) for (const j of idx) if (i < j && cnt.get((1 << i) | (1 << j))) pairs.push({ of: [i, j], tone: purity((1 << i) | (1 << j)), shareOfSmaller: r3(cnt.get((1 << i) | (1 << j)) / Math.min(total(i), total(j))) }); return [name, { strokes: idx.length, solo, overlaps: pairs, pass: idx.length >= 2 && idx.length <= 3 && solo.every(q => q.alone && q.alone.share >= .9) && pairs.length >= idx.length - 1 && pairs.every(q => q.tone && q.tone.hex !== solo[0].alone.hex && q.shareOfSmaller >= .1 && q.shareOfSmaller <= .25) }]; }));
    }
    t4.pass = Object.keys(t4.faces).length > 0 && Object.values(t4.faces).every(v => v.pass) && !!t4.floor && Object.values(t4.floor).every(v => v.pass);
    out.test4 = t4;

    // test 5, guards: tokens; the protected parts as HEAD drew them; L2; a held frame (disc, steam, tassel and leaves apart); stairs along the bone strokes
    let offToken = 0, loose = 0; const looseAt = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const h = pxOf(f, x, y); if (tokens.has(h)) continue; offToken++; const near = new Set(); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const g = hexAt(x + dx, y + dy); if (tokens.has(g)) near.add(g); } if (near.size < 2 && ![[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]].some(([dx, dy]) => prot.has(idAt(x + dx, y + dy))) && ![[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, 2], [2, -2], [-2, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]].some(([dx, dy]) => lineAt(x + dx, y + dy))) { loose++; if (looseAt.length < 8) looseAt.push([x, y, hexOf(h)]); } }
    const t5 = out.test5 = { offTokenShare: r3(offToken / (W * H)), offTokenPxAwayFromEveryEdgeOutsideProtectedParts: loose, first: looseAt };
    const headFile = path.join(dir, `canvas-head-${tag}.png`), ring = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]];
    if (!isHead && fs.existsSync(headFile)) { const { data, info: hi } = await sharp(headFile).removeAlpha().raw().toBuffer({ resolveWithObject: true }), head = { data, w: hi.width, h: hi.height }; t5.protectedAgainstHead = {}; if (head.w === W && head.h === H) for (const name of ['sleeve', 'single', 'lantern', 'disc']) { const set = idsOf[name]; if (!set) continue; let deep = 0, diff = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!set.has(idAt(x, y)) || !ring.every(([dx, dy]) => set.has(idAt(x + dx * 7 * u, y + dy * 7 * u)))) continue; deep++; if (far(pxOf(f, x, y), pxOf(head, x, y)) > 2) diff++; } t5.protectedAgainstHead[name] = { pxOver7uInside: deep, differ: diff, share: r3(diff / (deep || 1)) }; } }
    if (shot === 'MAIN' && W === 1920) { for (const k of ['picture', 'slab', 'slab-lit']) fs.writeFileSync(path.join(dir, `L2-${k}-${theme}.png`), pngOf(shots[k])); const lamp = await require('../capture-v4/lamp.cjs').measure(path.join(dir, `L2-picture-${theme}.png`), path.join(dir, `L2-mask-${theme}.png`), theme, { masks: { slab: path.join(dir, `L2-slab-${theme}.png`), 'slab-lit': path.join(dir, `L2-slab-lit-${theme}.png`) } }); t5.L2 = r3(lamp.ratio); }
    await sleep(2000); const again = await grab(p, ['parts']), f2 = await fromUrl(again.picture), parts2 = await fromUrl(again.parts);
    const steamIds = (info.ids?.objects?.steam ?? []).map(Math.abs), live = new Set([...(idsOf.disc ?? []), ...(idsOf.platter ?? []), ...(info.ids?.objects?.lantern ?? []), ...steamIds, info.ids?.wall]), id2 = (x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return -1; const i = (y * W + x) * 3; return parts2.data[i] + 256 * parts2.data[i + 1]; };
    let moved = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (pxOf(f, x, y) === pxOf(f2, x, y)) continue; if (ring.some(([dx, dy]) => live.has(idAt(x + dx * 3, y + dy * 3)) || live.has(id2(x + dx * 3, y + dy * 3)))) continue; moved++; }
    t5.heldFramePxDifferingAfter2s = moved; t5.note = 'moving parts left out: disc and platter, lantern with its tassel, steam, and the wall (its leaves sway)';
    const long = bones.filter(b => b.lengthU >= 60);
    t5.stairs = { largestStepPx: Math.max(0, ...long.map(b => b.largestStepPx)), bonesOver2px: long.filter(b => b.largestStepPx > 2).length };
    t5.pass = loose === 0 && (!t5.protectedAgainstHead || Object.values(t5.protectedAgainstHead).every(v => v.share <= .005)) && (t5.L2 === undefined || t5.L2 <= 1.6) && moved === 0 && t5.stairs.bonesOver2px === 0;

    // §2's contrasts: the commonest hex of each part as it stands in the frame
    const faceHex = (o, face) => { const fc = every.filter(q => q.o === o && q.face === face).sort((a, b) => b.mm[0] * b.mm[1] - a.mm[0] * a.mm[1])[0]; if (!fc) return null; const l = []; for (let y = Math.floor(Math.min(...fc.P.map(q => q[1]))); y < Math.max(...fc.P.map(q => q[1])); y += 2) for (let x = Math.floor(Math.min(...fc.P.map(q => q[0]))); x < Math.max(...fc.P.map(q => q[0])); x += 2) if (inPoly(fc.P, x, y) && idAt(x, y) === fc.id && !lineAt(x, y)) l.push(hexAt(x, y)); return modeOf(l); };
    const setHex = set => { const l = []; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (set.has(idAt(x, y)) && !lineAt(x, y)) l.push(hexAt(x, y)); return modeOf(l); };
    // what stands behind a part: the pixels 10u about it that are not it, over its middle (under it stands what it stands on)
    const aboutHex = set => { let sy = 0, n = 0; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (set.has(idAt(x, y))) { sy += y; n++; } const l = []; for (let y = 0; y < (n ? sy / n : 0); y += 2) for (let x = 0; x < W; x += 2) { if (set.has(idAt(x, y)) || lineAt(x, y)) continue; if (ring.slice(1).some(([dx, dy]) => set.has(idAt(x + dx * 10 * u, y + dy * 10 * u)))) l.push(hexAt(x, y)); } return modeOf(l); };
    const slabLit = await fromUrl(shots['slab-lit']), slabTop = (() => { const l = []; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (on(slabLit, x, y) && !lineAt(x, y)) l.push(hexAt(x, y)); return modeOf(l); })(), tray = faceHex('tray', 'py'), plinthFront = faceHex('plinth', 'pz'), legs = ['legL', 'legR'].flatMap(o => ['pz', 'nx', 'px'].map(fa => faceHex(o, fa))).filter(h => h !== null && h !== tok.bed), litLeg = legs.sort((a, b) => Math.abs(lumOf(b) - lumOf(tok.bed)) - Math.abs(lumOf(a) - lumOf(tok.bed)))[0] ?? null;
    const slabFace = every.find(q => q.o === 'slab' && q.face === 'py'), wallBehind = slabFace ? modeOf((() => { const l = [], top = Math.min(...slabFace.P.map(q => q[1])); for (let x = Math.min(...slabFace.P.map(q => q[0])); x < Math.max(...slabFace.P.map(q => q[0])); x += 2) for (let y = top - 60 * u; y < top + 40 * u; y += 2) if (idAt(x, y) === info.ids?.wall || idAt(x, y) === info.ids?.panel) l.push(hexAt(x, y)); return l; })()) : null;
    const kettle = idsOf.kettle ? setHex(idsOf.kettle) : null, behindKettle = idsOf.kettle ? aboutHex(idsOf.kettle) : null, cover = idsOf.sleeve ? setHex(idsOf.sleeve) : null;
    const pairs = { 'tray to slab top': [tray, slabTop, 1.35], 'slab top to the wall behind': [slabTop, wallBehind, 1.35], 'plinth front to slab top': [plinthFront, slabTop, 1.35], 'kettle to what stands behind': [kettle, behindKettle, 1.35], 'lit leg to floor': [litLeg, tok.bed, 1.7], ...(shot === 'MAIN' ? { 'cover to leg': [cover, litLeg, 1.35] } : {}) };
    const c2 = out.contrasts = Object.fromEntries(Object.entries(pairs).map(([k, [a, b, want]]) => { const r = ratio(a, b); return [k, { a: nameOf(a), b: nameOf(b), ratio: r, asked: want, pass: r !== null && r >= want }]; }));
    c2['a bone stroke to what it crosses'] = { least: long.length ? Math.min(...long.map(b => b.contrast ?? 0)) : null, each: long.map(b => [b.ink, b.ground, b.contrast]), asked: 3, pass: long.length > 0 && long.every(b => (b.contrast ?? 0) >= 3) };
    if (shot === 'DECK') { const onSet = new Set(['plinth', 'slab', 'tray', 'kettle', 'cup'].flatMap(k => [...(idsOf[k] ?? [])])), off = new Set(['disc', 'platter', 'single'].flatMap(k => [...(idsOf[k] ?? [])])); let jade = 0; const firstPx = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (far(pxOf(f, x, y), tok.jade) > 6 || !onSet.has(idAt(x, y))) continue; if (ring.some(([dx, dy]) => off.has(idAt(x + dx * 3, y + dy * 3)))) continue; jade++; if (firstPx.length < 6) firstPx.push([x, y]); } c2['no jade on plinth, slab or tea set outside the disc and the single'] = { jadePx: jade, first: firstPx, pass: jade === 0 }; }
    if (t5.L2 !== undefined) c2.L2 = { ratio: t5.L2, asked: '1.6 at most', pass: t5.L2 <= 1.6 };
    out.contrastsPass = Object.values(c2).every(v => v.pass);
    // §5's scene tests: the band's box, band to wall, the leaves' hexes, the halo's width, as the scene says them
    out.section5 = { band: info.band, leaves: info.leaves, halo: info.halo };
    return out;
  };
  if (!part || part === 'ink') try {
    const all = r8[label] = [];
    for (const [theme, w, h, tag, url, shot] of [['dark', 1920, 1080, 'E3-V16-dark', '/', 'MAIN'], ['light', 1920, 1080, 'E3-V16-light', '/', 'MAIN'], ['dark', 3440, 1440, 'E3-V21-dark', '/', 'MAIN'], ['dark', 1920, 1080, 'E5c-V16-dark', '/?record=songofmaka', 'DECK'], ['light', 1920, 1080, 'E5c-V16-light', '/?record=songofmaka', 'DECK']]) {
      const p = await open(theme, w, h); await go(p, url);
      all.push(await measure(p, theme, tag, shot));
      await p.screenshot({ path: path.join(dir, `${tag}-${label}.png`), style: HIDE }); await p.close();
    }
    const on8 = all.filter(o => o.shot === 'MAIN' || o.frame === 'E5c-V16-dark'), v16 = all.filter(o => o.u === 1);
    for (const n of [1, 2, 3, 4, 5]) test(`(${label}) §1 test ${n}`, on8.every(o => o[`test${n}`].pass), on8.map(o => ({ frame: o.frame, ...o[`test${n}`] })));
    test(`(${label}) §2 contrasts`, v16.every(o => o.contrastsPass), v16.map(o => ({ frame: o.frame, ...o.contrasts })));
  } catch (e) { report.errors.push(e.stack); }

  // the evidence frames
  if (!isHead && (!part || part === 'frames')) try {
    const crops = {}, share320 = {};
    for (const theme of ['dark', 'light']) {
      for (const [name, url] of [['MAIN', '/'], ['CRATE', '/?view=crate'], ['DECK', '/?record=songofmaka'], ['ASK', '/?ask=1']]) {
        const p = await open(theme); await go(p, url); await p.screenshot({ path: path.join(dir, `${name}-V16-${theme}.png`), style: HIDE });
        if (name === 'MAIN') {
          const g = await grab(p, ['parts']), parts = await fromUrl(g.parts), f = await fromUrl(g.picture), i = await p.evaluate(() => { const i = window.__nd.scene.info(); return { faces: i.brush.faces, objects: i.brush.objects, boxes: i.boxes, u: i.canvas.u, ids: i.partIds, halo: i.anchors.objects.lamp }; });
          const fcOf = (o, face) => i.faces.find(q => q.o === o && q.face === face)?.p, mid = P => [mean(P.map(q => q[0])), mean(P.map(q => q[1]))], bx = k => { const q = i.boxes[k]; return q ? [q.left * i.u, q.top * i.u, q.right * i.u, q.bottom * i.u] : null; };
          const win = (cx, cy, w = 420, h = 320) => [Math.round(Math.max(0, Math.min(1920 - w, cx - w / 2))), Math.round(Math.max(0, Math.min(1080 - h, cy - h / 2))), w, h];
          const pl = fcOf('plinth', 'pz'), legR = fcOf('legR', 'pz'), legL = fcOf('legL', 'pz'), slabF = fcOf('slab', 'pz'), cr = fcOf('crate', 'pz'), arm = bx('arm'), pot = bx('pot'), cup = bx('cup');
          const wins = { 'plinth-corner': pl && win(pl[1][0] - 120, pl[1][1] - 40), 'arm-base': arm && win(arm[0] + 60, arm[1] + 60), 'apron-and-leg': legL && slabF && win(legL[3][0] + 150, legL[3][1] + 90), 'kettle-and-cup': pot && cup && win((pot[0] + cup[2]) / 2, (pot[1] + cup[3]) / 2), 'crate-body': cr && win(mid(cr)[0], mid(cr)[1]), 'floor-under-table': legL && legR && win((legL[1][0] + legR[0][0]) / 2, (legL[1][1] + legR[0][1]) / 2 + 60) };
          // each crop holds what its name says: the share of its pixels on the named parts
          const must = { 'plinth-corner': ['plinth'], 'arm-base': ['arm'], 'apron-and-leg': ['slab', 'legL'], 'kettle-and-cup': ['kettle', 'cup'], 'crate-body': ['crate'], 'floor-under-table': [] }, least = { arm: .015, cup: .012 };
          for (const [k, r] of Object.entries(wins)) {
            if (!r) { crops[`${k}-${theme}`] = { missing: true, pass: false }; continue; }
            await sharp(pngOf(g.picture)).extract({ left: r[0], top: r[1], width: r[2], height: r[3] }).png().toFile(path.join(dir, `crop-${k}-${theme}.png`));
            const count = {}; let floorPx = 0; for (let y = r[1]; y < r[1] + r[3]; y++) for (let x = r[0]; x < r[0] + r[2]; x++) { const id = parts.data[(y * parts.w + x) * 3] + 256 * parts.data[(y * parts.w + x) * 3 + 1]; if (!id) floorPx++; for (const [o, v] of Object.entries(i.objects)) if (v.ids.includes(id)) count[o] = (count[o] ?? 0) + 1; }
            const sh = Object.fromEntries(Object.entries(count).map(([o, n]) => [o, r3(n / (r[2] * r[3]))]));
            crops[`${k}-${theme}`] = { rect: r, shares: sh, floor: r3(floorPx / (r[2] * r[3])), pass: must[k].every(o => (sh[o] ?? 0) >= (least[o] ?? .03)) && (k !== 'floor-under-table' || floorPx / (r[2] * r[3]) >= .4) && (k !== 'apron-and-leg' || (sh.kettle ?? 0) < .02) };
          }
          // §5's 320 px share: the 2% of pixels farthest in CIELAB from the frame's median (the canvas alone: no chrome in it)
          const small = await sharp(pngOf(g.picture)).resize({ width: 320 }).removeAlpha().raw().toBuffer({ resolveWithObject: true }), sw = small.info.width, sh2 = small.info.height, k = f.w / sw;
          const lab = (r, g2, b) => { const [R, G, B] = [r, g2, b].map(v => ((v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)), X = (.4124 * R + .3576 * G + .1805 * B) / .95047, Y = .2126 * R + .7152 * G + .0722 * B, Z = (.0193 * R + .1192 * G + .9505 * B) / 1.08883, fn = t => (t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116); return [116 * fn(Y) - 16, 500 * (fn(X) - fn(Y)), 200 * (fn(Y) - fn(Z))]; };
          const labs = []; for (let q = 0; q < sw * sh2; q++) labs.push(lab(small.data[q * 3], small.data[q * 3 + 1], small.data[q * 3 + 2])); const med = [0, 1, 2].map(c => labs.map(l => l[c]).sort((a, b) => a - b)[labs.length >> 1]);
          const order = labs.map((l, q) => [Math.hypot(l[0] - med[0], l[1] - med[1], l[2] - med[2]), q]).sort((a, b) => b[0] - a[0]).slice(0, Math.round(.02 * labs.length));
          const table = new Set(['slab', 'legL', 'legR', 'base', 'plinth', 'platter', 'disc', 'arm', 'tray', 'kettle', 'cup', 'single', 'crate', 'sleeve', 'mast'].flatMap(o => i.objects[o]?.ids ?? [])), lant = new Set(i.objects.lantern?.ids ?? []), tally = { table: 0, wall: 0, lantern: 0, floor: 0, other: 0 };
          for (const [, q] of order) { const x = Math.min(f.w - 1, Math.round((q % sw + .5) * k)), y = Math.min(f.h - 1, Math.round((Math.floor(q / sw) + .5) * k)); let hit = null; for (const [dx, dy] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) { const X = Math.min(f.w - 1, Math.max(0, x + dx)), Y = Math.min(f.h - 1, Math.max(0, y + dy)), id = parts.data[(Y * parts.w + X) * 3] + 256 * parts.data[(Y * parts.w + X) * 3 + 1]; if (table.has(id)) { hit = 'table'; break; } if (lant.has(id)) hit ??= 'lantern'; else if (id === i.ids.wall || id === i.ids.panel) hit ??= 'wallish'; else if (id === 0) hit ??= 'floor'; } const halo = i.halo && Math.hypot(x - i.halo.x, y - i.halo.y) < 110 * i.u; tally[hit === 'table' ? 'table' : hit === 'lantern' || (halo && hit === 'wallish') ? 'lantern' : hit === 'wallish' ? 'wall' : hit === 'floor' ? 'floor' : 'other']++; }
          const n = order.length, s = Object.fromEntries(Object.entries(tally).map(([q, v]) => [q, r3(v / n)])); share320[theme] = { ...s, chrome: 0, note: 'the canvas alone, 320 px wide (header b and all chrome are DOM and not in it); the floor and its washes are counted apart', pass: s.table >= .75 && s.wall <= .05 && s.lantern <= .15 };
        }
        await p.close();
      }
      for (const [w, h, tag] of [[3440, 1440, 'V21'], [3840, 1080, 'V32']]) { const p = await open(theme, w, h); await go(p, '/'); const png = await p.screenshot({ style: HIDE }); fs.writeFileSync(path.join(dir, `MAIN-${tag}-${theme}.png`), png); if (tag === 'V21') await sharp(png).extract({ left: 1100, top: 380, width: 1240, height: 760 }).resize({ width: 2480, kernel: 'nearest' }).png().toFile(path.join(dir, `E3-V21-${theme}@2x.png`)); await p.close(); }
      await sharp(path.join(dir, `MAIN-V16-${theme}.png`)).resize({ width: 320 }).png().toFile(path.join(dir, `MAIN-320-${theme}.png`));
    }
    await sharp({ create: { width: 656, height: 196, channels: 3, background: '#808080' } }).composite([{ input: path.join(dir, 'MAIN-320-dark.png'), left: 4, top: 8 }, { input: path.join(dir, 'MAIN-320-light.png'), left: 332, top: 8 }]).png().toFile(path.join(dir, 'PAIR-320.png'));
    r8.crops = crops; test('each of the six crops shows what its name says, both themes', Object.values(crops).every(c => c.pass), crops);
    r8.share320 = share320; test('§5: at 320 px the 2% of pixels farthest from the median lie 75% on the table group or a record, 5% at most on the wall, 15% on lantern and halo', Object.values(share320).every(c => c.pass), share320);
  } catch (e) { report.errors.push(e.stack); }

  // §3 Arrive: the page's clock held; the opening started again by the scene's own call and stepped 1/24 s at a time
  if (!isHead && (!part || part === 'arrive')) try {
    const out = r8.arrive = [];
    for (const theme of ['dark', 'light']) {
      const p = await open(theme, 1920, 1080, true); await go(p, '/');
      const held = await fromUrl(await canvasOf(p));
      await p.clock.pauseAt(new Date(await p.evaluate(() => Date.now()) + 60)); await sleep(200);
      await p.evaluate(() => window.__nd.scene.arrive()); await p.clock.runFor(2);
      const frames = [], take = async ms => { const g = await grab(p, ['parts', 'bone']); frames.push({ ms, url: g.picture, f: await fromUrl(g.picture), parts: await fromUrl(g.parts), bone: await fromUrl(g.bone) }); };
      let t = 2; await take(0);
      for (let k = 1; k <= 48; k++) { const due = Math.round(21 + (k - 1) * 1000 / 24); await p.clock.runFor(due - t); t = due; await take(t); }
      await p.clock.runFor(400); const after = await fromUrl(await canvasOf(p));
      const ids = await p.evaluate(() => { const i = window.__nd.scene.info(), o = i.partIds.objects, b = i.brush.objects; return { live: [...o.disc, ...(b.disc?.ids ?? []), ...(b.platter?.ids ?? []), ...(b.arm?.ids ?? []), ...o.arm, ...o.lantern, i.partIds.wall], steam: o.steam.map(Math.abs), halo: i.anchors.objects.lamp, u: i.canvas.u, groups: Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.ids])) }; });
      const first = frames[0].f, last = frames[frames.length - 1], W = first.w, H = first.h, live = new Set(ids.live), steamIds = new Set(ids.steam);
      const idOf = (m, x, y) => m.data[(y * W + x) * 3] + 256 * m.data[(y * W + x) * 3 + 1];
      // exempt: tassel and lantern, halo (160u about the lantern), steam, Arm, disc and platter, the wall (its leaves stand still in the opening and sway after); the pool is the floor's and is judged
      const exempt = (fr, x, y) => Math.hypot(x - ids.halo.x, y - ids.halo.y) < 160 * ids.u || [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].some(([dx, dy]) => { const X = Math.min(W - 1, Math.max(0, x + dx)), Y = Math.min(H - 1, Math.max(0, y + dy)), a = idOf(fr.parts, X, Y), b = idOf(last.parts, X, Y); return live.has(a) || live.has(b) || steamIds.has(a) || steamIds.has(b); });
      const nearBone = (fr, x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (on(fr.bone, x + dx, y + dy) !== on(last.bone, x + dx, y + dy)) return true; return false; };
      const rows = [], gone = new Uint8Array(W * H); let back = 0;
      for (const fr of frames) {
        let odd = 0, steamOut = 0;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const v = pxOf(fr.f, x, y), a = far(v, pxOf(first, x, y)) <= 2, b = far(v, pxOf(last.f, x, y)) <= 2;
          if (a && b) continue;
          const ex = exempt(fr, x, y);
          if (steamIds.has(idOf(fr.parts, x, y)) && !steamIds.has(idOf(last.parts, x, y))) steamOut++;
          if (!a && !b && !ex && !nearBone(fr, x, y)) odd++;
          // none goes back: a pixel that has taken MAIN's hex (and differs from frame 0's) keeps it
          if (!ex) { if (b && !a) gone[y * W + x] = 1; else if (gone[y * W + x] && a && !b) { back++; gone[y * W + x] = 0; } }
        }
        rows.push({ ms: fr.ms, neitherFirstNorLastPx: odd, steamOutsideItsEndMask: steamOut });
        fs.writeFileSync(path.join(dir, `arrive-${theme}-${String(fr.ms).padStart(4, '0')}.png`), pngOf(fr.url));
      }
      // frame 0 holds no component under 400 px² that MAIN lacks: joined parts of pixels that differ from MAIN, exempt parts apart
      let small = 0, comps = 0; { const bad = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (far(pxOf(first, x, y), pxOf(last.f, x, y)) > 2 && !exempt(frames[0], x, y)) bad[y * W + x] = 1; const seen = new Uint8Array(W * H); for (let i = 0; i < bad.length; i++) { if (!bad[i] || seen[i]) continue; comps++; let n = 0; const stack = [i]; seen[i] = 1; let lone = true; const c0 = pxOf(first, i % W, Math.floor(i / W)); while (stack.length) { const q = stack.pop(); n++; for (const d of [1, -1, W, -W]) { const m = q + d; if (m < 0 || m >= bad.length) continue; if (bad[m] && !seen[m]) { seen[m] = 1; stack.push(m); } else if (!bad[m] && pxOf(first, m % W, Math.floor(m / W)) === c0) lone = false; } } if (n < 400 && lone) small++; } } // (a part of frame 0: its hex goes on past the pixels that differ, it is a piece of a larger mass, not a part of its own)
      // at 1.0 s: deck, single and tea set finished; the crate in its first layer with a bone stroke part drawn
      const at1 = frames.reduce((a, b) => (Math.abs(b.ms - 1000) < Math.abs(a.ms - 1000) ? b : a)), g = ids.groups, share = (names, ref) => { const set = new Set(names.flatMap(k => g[k] ?? [])); let n = 0, same = 0; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { if (!set.has(idOf(last.parts, x, y))) continue; n++; if (far(pxOf(at1.f, x, y), pxOf(ref, x, y)) <= 2) same++; } return n ? r3(same / n) : null; };
      const oneSecond = { frameMs: at1.ms, deckSingleTeaAsMain: share(['slab', 'legL', 'legR', 'base', 'plinth', 'single', 'tray', 'kettle', 'cup'], last.f), crateAsFrame0: share(['crate'], first), crateAsMain: share(['crate'], last.f) };
      let differ = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (far(pxOf(after, x, y), pxOf(held, x, y)) > 2 && !exempt(last, x, y)) differ++;
      await p.evaluate(() => window.__nd.scene.arrive()); await p.clock.runFor(50); await p.keyboard.press('Shift'); await p.clock.runFor(120);
      const keyed = await fromUrl(await canvasOf(p)), busy = await p.evaluate(() => window.__nd.scene.busy()); let keyDiffer = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (far(pxOf(keyed, x, y), pxOf(held, x, y)) > 2 && !exempt(last, x, y)) keyDiffer++;
      await p.clock.resume();
      for (const [ms, name] of [[0, '0.0s'], [1000, '1.0s'], [2000, '2.0s']]) { const fr = frames.reduce((a, b) => (Math.abs(b.ms - ms) < Math.abs(a.ms - ms) ? b : a)); fs.writeFileSync(path.join(dir, `E2-arrive-${name}-${theme}.png`), pngOf(fr.url)); }
      out.push({ theme, framesMeasured: rows.length, framesWithOddPixels: rows.filter(r => r.neitherFirstNorLastPx).map(r => [r.ms, r.neitherFirstNorLastPx]), worst: rows.reduce((a, b) => (b.neitherFirstNorLastPx > a.neitherFirstNorLastPx ? b : a)), pixelsThatWentBack: back, frame0: { partsDifferingFromMain: comps, under400px: small }, oneSecond, afterTwoSecondsDiffersFromHeldMainPx: differ, keyAt50ms: { busyAfter: busy, differsFromHeldMainPx: keyDiffer }, pass: rows.every(r => r.neitherFirstNorLastPx === 0 && r.steamOutsideItsEndMask === 0) && back === 0 && small === 0 && differ === 0 && !busy && keyDiffer === 0 && oneSecond.deckSingleTeaAsMain >= .995 && oneSecond.crateAsMain < .995 });
      await p.close();
    }
    test('§3 Arrive: every pixel of every frame (each 1/24 s) is frame 0\'s or MAIN\'s outside tassel, halo, steam, Arm, disc and wall, 2 px about a bone stroke\'s moving end apart; none goes back; frame 0 holds no part under 400 px² that MAIN lacks; at 1.0 s deck, single and tea set are finished and the crate is not; the frame after 2.0 s equals held MAIN; a key at 50 ms gives the end state', out.every(o => o.pass), out);
  } catch (e) { report.errors.push(e.stack); }
  await browser.close();
  fs.writeFileSync(file, JSON.stringify(report, null, 1));
  for (const [k, v] of Object.entries(report.tests).filter(([k]) => k.startsWith('r8 '))) console.log(v.pass ? 'pass' : 'FAIL', k.slice(0, 150));
  if (report.errors.length) console.log('errors:', report.errors.map(e => String(e).slice(0, 600)));
}
// --r10 (brief r10-scene-wash): amendment 10 §1's tests 1 to 4 and §2's, one line a test and frame, on E3 (V16 both themes, V21 dark), E5c V16 dark
// and E5a V16 both themes, into captures/r10-scene: checks.txt and r10-checks.json; --label=head writes r10-head.json and checks-head.txt (once;
// --force again). --frame=<tag> runs one frame (nothing filed but its lines). Reads the scene's 'wash' mask: r the travel t, g the stroke (1, 2, 4 a
// mass's strokes, 8 a lap, 16 a tide line, 32 + i the floor's stroke i, 64 the band on the wall), b the part's id (low byte).
// The frames, crops, 320 px pair and Arrive are the r8 run's into this folder: node <this> --r8 --part=frames|arrive --folder=r10-scene.
async function round10() {
  const dir = path.resolve(__dirname, '../captures/r10-scene'); fs.mkdirSync(dir, { recursive: true });
  const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').slice(k.length + 3), label = arg('label') || 'now', isHead = label === 'head', one = arg('frame');
  const file = path.join(dir, isHead ? 'r10-head.json' : 'r10-checks.json');
  if (isHead && fs.existsSync(file) && !process.argv.includes('--force')) throw new Error('r10-head.json stands: it is written once (--force to write it again)');
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const errors = [], lines = [], report = { label, frames: {} }, r3 = v => Math.round(v * 1000) / 1000;
  const palOf = theme => require('./make-plate.cjs').tokens(theme), pngOf = url64 => Buffer.from(url64.split(',')[1], 'base64');
  const linc = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, lumOf = h => .2126 * linc(h >> 16) + .7152 * linc(h >> 8 & 255) + .0722 * linc(h & 255);
  const ratio = (a, b) => (a == null || b == null) ? 0 : r3((Math.max(lumOf(a), lumOf(b)) + .05) / (Math.min(lumOf(a), lumOf(b)) + .05));
  const modeOf = list => { const m = new Map(); for (const h of list) m.set(h, (m.get(h) ?? 0) + 1); let best = null, n = 0; for (const [h, c] of m) if (c > n) { n = c; best = h; } return best; };
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  // least squares: the gradient of z over a set of pixels
  const fitOf = () => { let n = 0, sx = 0, sy = 0, sz = 0, xx = 0, xy = 0, yy = 0, xz = 0, yz = 0; return { add(x, y, z) { n++; sx += x; sy += y; sz += z; xx += x * x; xy += x * y; yy += y * y; xz += x * z; yz += y * z; }, get n() { return n; }, grad() { const a = xx - sx * sx / n, b = xy - sx * sy / n, c = yy - sy * sy / n, d = xz - sx * sz / n, e = yz - sy * sz / n, det = a * c - b * b; return Math.abs(det) < 1e-9 ? [0, 0] : [(d * c - e * b) / det, (e * a - d * b) / det]; } }; };

  const measure = async (p, theme, tag, shot, v16) => {
    const say = (name, pass, num) => { const l = `${pass === null ? 'info' : pass ? 'pass' : 'FAIL'} | ${tag} | ${name} | ${typeof num === 'string' ? num : JSON.stringify(num)}`; lines.push(l); console.log(l); (report.frames[tag] ??= {})[name] = { pass, num }; };
    const g = await grab(p, ['parts', 'wash', 'bone', 'line', 'slab', 'slab-lit']); await sleep(500); const g2 = await grab(p, ['parts', 'wash']);
    const [f, parts, wm, bone, line, f2, parts2, wm2] = await Promise.all([g.picture, g.parts, g.wash, g.bone, g.line, g2.picture, g2.parts, g2.wash].map(fromUrl));
    const info = await p.evaluate(() => { const i = window.__nd.scene.info(); return { brush: i.brush, u: i.canvas.u, renderer: i.renderer }; });
    const W = f.w, H = f.h, N = W * H, u = info.u, pal = palOf(theme), dark = theme === 'dark', hx = t => (t[0] << 16) | (t[1] << 8) | t[2];
    const lad = (dark ? ['bed', 'topShade', 'top', 'row', 'glass'] : ['bed', 'row', 'top', 'topShade', 'ink']).map(k => pal[k]);
    // a colour's place on the ladder: i + k on the segment between tokens i and i + 1, within 2/255 a channel; NaN: on none
    const posOf = (r, g1, b) => { let best = NaN, err = 3; for (let i = 0; i < 4; i++) { const A = lad[i], B = lad[i + 1], d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], k = Math.max(0, Math.min(1, ((r - A[0]) * d[0] + (g1 - A[1]) * d[1] + (b - A[2]) * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]))), e = Math.max(Math.abs(A[0] + k * d[0] - r), Math.abs(A[1] + k * d[1] - g1), Math.abs(A[2] + k * d[2] - b)); if (e < err) { err = e; best = i + k; } } return err <= 2 ? best : NaN; };
    const pos = new Float32Array(N), flat = new Uint8Array(N), key = new Int32Array(N), grp = new Int32Array(N), faceOf = new Int16Array(N), soft = new Uint8Array(N), tt = new Float32Array(N), pid = new Int32Array(N), hex = new Int32Array(N), isBone = new Uint8Array(N), isLine = new Uint8Array(N);
    for (let i = 0; i < N; i++) { const j = i * 3; pid[i] = parts.data[j] + 256 * parts.data[j + 1]; hex[i] = (f.data[j] << 16) | (f.data[j + 1] << 8) | f.data[j + 2]; }
    const washIds = new Set(Object.values(info.brush.objects).filter(o => !o.protect).flatMap(o => o.ids)), bed = hx(pal.bed), d8 = Math.round(8 * u);
    const faces = (info.brush.faces ?? []).map(fc => { const P = fc.p, x0 = Math.max(0, Math.floor(Math.min(...P.map(q => q[0])))), x1 = Math.min(W - 1, Math.ceil(Math.max(...P.map(q => q[0])))), y0 = Math.max(0, Math.floor(Math.min(...P.map(q => q[1])))), y1 = Math.min(H - 1, Math.ceil(Math.max(...P.map(q => q[1])))); let own = 0, paper = 0; const px = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (pid[y * W + x] === fc.id && inPoly(P, x + .5, y + .5)) { own++; px.push(y * W + x); if (hex[y * W + x] === bed) paper++; } return { ...fc, own, paper, px }; }).filter(fc => fc.own > 400 * u * u);
    faces.forEach((fc, k) => { for (const i of fc.px) faceOf[i] = k + 1; });
    // a place clear of every other part by 8u (the tooth moves a loose edge by 6u; the parts mask is read in place)
    const clear = (i, P = pid) => { const x = i % W, y = (i - x) / W; if (!(x >= d8 && y >= d8 && x < W - d8 && y < H - d8)) return false; for (const d of [d8 >> 1, d8]) for (const o of [-d, d, -d * W, d * W, -d - d * W, d - d * W, -d + d * W, d + d * W]) if (P[i + o] !== P[i]) return false; return true; };
    for (let i = 0; i < N; i++) {
      const j = i * 3, r = f.data[j], g1 = f.data[j + 1], b = f.data[j + 2], m = wm.data[j + 1];
      pos[i] = posOf(r, g1, b); flat[i] = lad.some(t => Math.abs(t[0] - r) <= 2 && Math.abs(t[1] - g1) <= 2 && Math.abs(t[2] - b) <= 2) ? 1 : 0;
      isBone[i] = bone.data[j] > 127 ? 1 : 0; isLine[i] = line.data[j] > 127 && !isBone[i] ? 1 : 0; tt[i] = wm.data[j] / 255;
      // a stroke's key: 0x4000 the band, 0x2000 + i a floor stroke, else its face (the report's own; 0: none of them, then its part's low byte) << 4 and its lowest stroke bit
      key[i] = !m || m >= 128 || isBone[i] || isLine[i] ? 0 : m >= 64 ? 0x4000 : m >= 32 ? 0x2000 | (m & 7) : (m & 7) ? ((m & 7) & -(m & 7)) | ((faceOf[i] ? 0x1000 + faceOf[i] : wm.data[j + 2]) << 4) : 0; soft[i] = m < 64 && (m & 24) ? 1 : 0;
      grp[i] = !key[i] ? 0 : key[i] >= 0x2000 && key[i] < 0x10000 ? key[i] & 0x6000 : 0x10000 + wm.data[j + 2];
    }
    // within 2 px of an edge (another stroke, another part, a line)
    const near = new Uint8Array(N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if ((x + 1 < W && (key[i] !== key[i + 1] || pid[i] !== pid[i + 1])) || (y + 1 < H && (key[i] !== key[i + W] || pid[i] !== pid[i + W]))) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) near[Y * W + X] = 1; } }
    const strokes = new Map(); let washed = 0, graded = 0, off = 0;
    for (let i = 0; i < N; i++) if (key[i]) { let s = strokes.get(key[i]); if (!s) strokes.set(key[i], s = { key: key[i], px: [] }); s.px.push(i); if (!near[i]) { washed++; if (Number.isNaN(pos[i])) off++; else if (!flat[i]) graded++; } }
    const nameOf = Object.fromEntries(Object.entries(info.brush.objects).flatMap(([k, o]) => o.ids.map(id => [id & 255, k])));
    const rows = [];
    for (const s of strokes.values()) {
      const inner = s.px.filter(i => !near[i]); if (inner.length < 300 * u * u) continue;
      const kind = s.key === 0x4000 ? 'band' : s.key >= 0x2000 && s.key < 0x10000 ? 'floor' : 'object', fc0 = faces[(s.key >> 4) - 0x1001], name = kind === 'object' ? `${fc0 ? fc0.o + '.' + fc0.face : nameOf[(s.key >> 4) & 255] ?? 'part' + (s.key >> 4)}.${s.key & 7}` : kind === 'floor' ? `floor.${s.key & 7}` : 'band';
      const body = modeOf(inner.map(i => hex[i])), bodyShare = inner.filter(i => Math.abs((hex[i] >> 16) - (body >> 16)) <= 2 && Math.abs((hex[i] >> 8 & 255) - (body >> 8 & 255)) <= 2 && Math.abs((hex[i] & 255) - (body & 255)) <= 2).length / inner.length;
      let lo = 9, hi = -9, ml = [0, 0], mh = [0, 0], maxT = 0; const fT = fitOf(), zone = [fitOf(), fitOf()], zt = [fitOf(), fitOf()];
      for (const i of inner) { const x = i % W, y = (i - x) / W, t = tt[i], q = pos[i]; fT.add(x, y, t); if (Number.isNaN(q)) continue; if (q < lo) lo = q; if (q > hi) hi = q; if (t < .15) { ml[0] += q; ml[1]++; } if (t > .85) { mh[0] += q; mh[1]++; } if (!flat[i] && !soft[i]) { const z = t < .5 ? 0 : 1; zone[z].add(x, y, q); zt[z].add(x, y, t); } }
      for (const i of s.px) if (tt[i] > maxT) maxT = tt[i];
      const gt = fT.grad(), gl = Math.hypot(gt[0], gt[1]) || 1, ax = [gt[0] / gl, gt[1] / gl];
      const row = { name, kind, n: inner.length, body: hexOf(body), bodyShare: r3(bodyShare), tokens: hi >= lo ? Math.ceil(hi - .04) - Math.floor(lo + .04) + 1 : 1, landing: ml[1] && mh[1] ? r3(ml[0] / ml[1] - mh[0] / mh[1]) : null, zones: [] };
      for (const z of [0, 1]) if (zone[z].n >= 150 * u * u) { const gp = zone[z].grad(), gz = zt[z].grad(), a = Math.hypot(gp[0], gp[1]), b = Math.hypot(gz[0], gz[1]); if (a > 1e-6 && b > 1e-9) row.zones.push({ at: z ? 'lift' : 'load', n: zone[z].n, deg: r3(Math.acos(Math.min(1, Math.abs(gp[0] * gz[0] + gp[1] * gz[1]) / (a * b))) * 180 / Math.PI), stepU: r3(1 / (a * u)) }); }
      // its width along its own bearing: bins 1 px long
      const bins = new Map(); let s0 = Infinity, s1 = -Infinity;
      const own = pid[s.px[0]]; for (const i of s.px) { const x = i % W, y = (i - x) / W, sa = Math.round(x * ax[0] + y * ax[1]), ta = -x * ax[1] + y * ax[0]; if (sa < s0) s0 = sa; if (sa > s1) s1 = sa; let b = bins.get(sa); if (!b) bins.set(sa, b = []); b.push(ta); }
      const len = s1 - s0 + 1, at = k => bins.get(Math.round(s0 + k * (len - 1)))?.length ?? 0, mid = []; for (let k = .3; k <= .6; k += .02) mid.push(at(k)); mid.sort((a, b) => a - b);
      const full = mid[mid.length >> 1] || 1, tip = ((bins.get(s1)?.length ?? 0) + (bins.get(s1 - 1)?.length ?? 0) + (bins.get(s1 - 2)?.length ?? 0)) / 3;
      row.lengthU = r3(len / u); row.maxT = r3(maxT); row.tipShare = r3(tip / full); row.taper = maxT < .97 || fc0?.plain ? null : tip / full <= .15 && at(.65) / full >= .8;
      let slit = 0, runBest = 0; const side = [[], []];
      for (let sa = s0; sa <= s1; sa++) { const b = bins.get(sa); if (!b) { side[0].push(NaN); side[1].push(NaN); continue; } b.sort((p1, p2) => p1 - p2); side[0].push(b[0]); side[1].push(b[b.length - 1]); if (sa - s0 > .6 * len) for (let k = 1; k < b.length; k++) { const gap = b[k] - b[k - 1], tm = (b[k] + b[k - 1]) / 2, mi = Math.round(sa * ax[1] + tm * ax[0]) * W + Math.round(sa * ax[0] - tm * ax[1]); if (gap > 1.6 && gap < 14 * u && mi >= 0 && mi < N && pid[mi] === own && !key[mi] && !isBone[mi] && !isLine[mi]) { slit++; break; } } }
      row.slitBins = slit; row.slit = slit >= Math.max(6, .03 * len);
      // the longest run of a side that stays within 1 px of its own chord, over the stroke's first 70%
      for (const sd of side) for (let i = Math.round(.05 * len); i < .7 * len; i += 4) { let j = i + Math.round(60 * u), ok = true; while (ok && j < .7 * len) { for (let k = i; k <= j; k += 3) if (!(Math.abs(sd[k] - (sd[i] + (sd[j] - sd[i]) * (k - i) / (j - i))) < 1)) { ok = false; break; } if (ok) j += Math.round(10 * u); } if (j - i - 10 * u > runBest) runBest = j - i - Math.round(10 * u); }
      row.straightU = r3(Math.max(0, runBest) / u); rows.push(row);
    }
    const obj = rows.filter(r => r.kind === 'object'), fl = rows.filter(r => r.kind === 'floor'), zones = rows.flatMap(r => r.zones.map(z => ({ ...z, name: r.name })));
    const worst = (list, f1, n = 3) => [...list].sort((a, b) => f1(a) - f1(b)).slice(0, n);
    // §1 test 1
    say('§1 t1 washed pixels off the ladder segments (0 asked)', off === 0, `${off} of ${washed}`);
    say('§1 t1 three tokens at most a stroke', rows.every(r => r.tokens <= 3), rows.filter(r => r.tokens > 3).map(r => `${r.name}:${r.tokens}`).join(' ') || 'all');
    const long = rows.filter(r => r.kind !== 'band' && r.lengthU >= 160);
    say('§1 t1 landing end deeper than the lift end (strokes of 160u or more)', long.some(r => r.landing !== null) && long.every(r => r.landing === null || r.landing > .2), `${long.filter(r => r.landing !== null && r.landing > .2).length} of ${long.filter(r => r.landing !== null).length} whose two ends are seen; least ${worst(long, r => r.landing ?? -9, 2).map(r => `${r.name}:${r.landing}`).join(' ')}`);
    // §1 test 2
    const seen = obj.filter(r => r.taper !== null), tap = seen.filter(r => r.taper);
    say('§1 t2 object strokes whose seen end tapers (70% asked)', seen.length > 0 && tap.length / seen.length >= .7, `${tap.length} of ${seen.length} (ends hidden: ${obj.length - seen.length}); not: ${seen.filter(r => !r.taper).slice(0, 5).map(r => `${r.name}:${r.tipShare}`).join(' ')}`);
    say('§1 t2 slit tails: none on an object, two floor strokes at most', obj.every(r => !r.slit) && fl.filter(r => r.slit).length <= 2, `objects ${obj.filter(r => r.slit).length}, floor ${fl.filter(r => r.slit).length}`);
    const run = Math.max(0, ...rows.filter(r => r.kind !== 'band').map(r => r.straightU));
    say('§1 t2 longest straight run of a side (140u at most)', run <= 140, `${run}u ${worst(rows.filter(r => r.kind !== 'band'), r => -r.straightU, 3).map(r => `${r.name}:${r.straightU}`).join(' ')}`);
    if (!dark) { const bad = faces.filter(fc => fc.paper / fc.own > .12); say('§1 t2 paper on a face by day (0 to 12%)', bad.length === 0, `most ${worst(faces, fc => -fc.paper / fc.own, 3).map(fc => `${fc.o}.${fc.face}:${r3(fc.paper / fc.own)}`).join(' ')}`); }
    else { let n = 0; const by = {}; for (let i = 0; i < N; i++) if (hex[i] === bed && washIds.has(pid[i]) && clear(i)) { n++; const k = nameOf[pid[i] & 255] ?? pid[i]; by[k] = (by[k] ?? 0) + 1; } say('§1 t2 bed pixels inside an object by night (0 asked)', n === 0, `${n} ${JSON.stringify(by)}`); }
    // §1 test 3: the bound against airbrush
    say('§1 t3 (1) least body share of a stroke (0.45 asked)', rows.length > 0 && rows.filter(r => r.kind !== 'band').every(r => r.bodyShare >= .45), worst(rows.filter(r => r.kind !== 'band'), r => r.bodyShare, 3).map(r => `${r.name}:${r.bodyShare}`).join(' '));
    const zn = zones.reduce((a, z) => a + z.n, 0), zin = zones.filter(z => z.deg <= 20).reduce((a, z) => a + z.n, 0);
    say('§1 t3 (2) graded pixels whose grade runs within 20 deg of the bearing (0.90 asked; fitted per stroke end)', zn > 0 && zin / zn >= .9, zn ? `${r3(zin / zn)}; worst ${worst(zones, z => -z.deg, 3).map(z => `${z.name}.${z.at}:${z.deg}`).join(' ')}` : 'no graded pixel');
    const per = new Map();
    for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { const i = y * W + x; if (!key[i] || key[i] === 0x4000) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = i + dx + dy * W; if (isBone[n] || isLine[n] || grp[n] === grp[i]) continue; const q = i + 2 * dx + 2 * dy * W, d = Math.max(Math.abs((hex[i] >> 16) - (hex[q] >> 16)), Math.abs((hex[i] >> 8 & 255) - (hex[q] >> 8 & 255)), Math.abs((hex[i] & 255) - (hex[q] & 255))); const gk = grp[i]; let e = per.get(gk); if (!e) per.set(gk, e = [0, 0]); e[1]++; if (d >= 6) e[0]++; } }
    const pers = [...per].filter(([, e]) => e[1] >= 200 * u).map(([k, e]) => ({ name: k < 0x10000 ? 'floor' : nameOf[k & 255] ?? 'part' + (k & 255), share: r3(e[0] / e[1]) }));
    say('§1 t3 (3) least hard share of a wash\'s perimeter (0.60 asked)', pers.length > 0 && pers.every(q => q.share >= .6), worst(pers, q => q.share, 4).map(q => `${q.name}:${q.share}`).join(' '));
    // (4) a crease between two faces of one part: the jump across it, in ladder steps
    const creases = [];
    for (let a = 0; a < faces.length; a++) for (let b = a + 1; b < faces.length; b++) { const A = faces[a], B = faces[b]; if (A.id !== B.id) continue; const sh = A.p.filter(q => B.p.some(r => Math.hypot(q[0] - r[0], q[1] - r[1]) < 2.5)); if (sh.length !== 2) continue; const [P0, P1] = sh, l = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]); if (l < 40 * u) continue; const nx = -(P1[1] - P0[1]) / l, ny = (P1[0] - P0[0]) / l; let n = 0, jump = 0; for (let k = 6; k < l - 6; k += 2) { const x = P0[0] + (P1[0] - P0[0]) * k / l, y = P0[1] + (P1[1] - P0[1]) * k / l, i1 = Math.round(y + ny * 9 * u) * W + Math.round(x + nx * 9 * u), i2 = Math.round(y - ny * 9 * u) * W + Math.round(x - nx * 9 * u); if (!(i1 >= 0 && i2 >= 0 && i1 < N && i2 < N) || pid[i1] !== A.id || pid[i2] !== A.id || isBone[i1] || isBone[i2] || Number.isNaN(pos[i1]) || Number.isNaN(pos[i2])) continue; n++; if (Math.abs(pos[i1] - pos[i2]) >= .5) jump++; } if (n >= 20) creases.push({ name: `${A.o}.${A.face}/${B.face}`, share: r3(jump / n) }); }
    say('§1 t3 (4) creases with a jump of half a step over 70% of their length', creases.length > 0 && creases.every(c => c.share >= .7), `${creases.filter(c => c.share >= .7).length} of ${creases.length}; least ${worst(creases, c => c.share, 4).map(c => `${c.name}:${c.share}`).join(' ')}`);
    say('§1 t3 (5) shortest full step of a grade (60u at least; longest 400u)', zones.length > 0 && zones.every(z => z.stepU >= 60 && z.stepU <= 400), zones.length ? `least ${worst(zones, z => z.stepU, 2).map(z => `${z.name}.${z.at}:${z.stepU}u`).join(' ')}; most ${worst(zones, z => -z.stepU, 2).map(z => `${z.name}.${z.at}:${z.stepU}u`).join(' ')}` : 'no grade');
    say('§1 t3 (6) graded share of washed pixels (0.25 to 0.50 in E3)', shot !== 'MAIN' ? null : graded / washed >= .25 && graded / washed <= .5, `${r3(graded / washed)}`);
    let headAt = '';
    let head = 0, bandPx = 0; for (let i = W; i < N; i++) if (key[i] === 0x4000 && pid[i - W] === pid[i] && !isLine[i - W] && wm.data[(i - W) * 3 + 1] < 128 && clear(i) && key[i - 2 * d8] === 0x4000) { bandPx++; const d = Math.max(Math.abs((hex[i] >> 16) - (hex[i - W] >> 16)), Math.abs((hex[i] >> 8 & 255) - (hex[i - W] >> 8 & 255)), Math.abs((hex[i] & 255) - (hex[i - W] & 255))); if (d > head) { head = d; headAt = `${i % W},${Math.floor(i / W)}`; } }
    if (!dark) say('§1 t3 (g) the band: greatest step between neighbours down a column (3/255 at most)', bandPx > 0 && head <= 3, `${head} at ${headAt} over ${bandPx} px`);
    // §1 test 4: the bone strokes' count, L2, a held frame
    const lab = new Int32Array(N), comps = []; for (let i = 0; i < N; i++) if (isBone[i] && !lab[i]) { const c = { px: [i] }; lab[i] = comps.length + 1; for (let k = 0; k < c.px.length; k++) { const j = c.px[k], x = j % W; for (const n of [j - 1, j + 1, j - W, j + W, j - W - 1, j - W + 1, j + W - 1, j + W + 1]) if (n >= 0 && n < N && Math.abs(n % W - x) <= 1 && isBone[n] && !lab[n]) { lab[n] = comps.length + 1; c.px.push(n); } } comps.push(c); }
    const bones = comps.filter(c => c.px.length >= 40 * u * u);
    if (shot === 'MAIN') say('§1 t4 bone strokes: joined parts (6 to 10), none a speck', bones.length >= 6 && bones.length <= 10 && bones.length === comps.length, `${bones.length} parts, ${comps.length - bones.length} specks`);
    if (shot === 'MAIN' && v16) { for (const k of ['picture', 'slab', 'slab-lit']) fs.writeFileSync(path.join(dir, `L2-${k}-${theme}.png`), pngOf(g[k])); const lamp = await require('../capture-v4/lamp.cjs').measure(path.join(dir, `L2-picture-${theme}.png`), path.join(dir, `L2-mask-${theme}.png`), theme, { masks: { slab: path.join(dir, `L2-slab-${theme}.png`), 'slab-lit': path.join(dir, `L2-slab-lit-${theme}.png`) } }); say('§1 t4 L2 (1.5 at most)', lamp.ratio <= 1.5, `${r3(lamp.ratio)}`); }
    const pid2 = new Int32Array(N); for (let i = 0; i < N; i++) pid2[i] = parts2.data[i * 3] + 256 * parts2.data[i * 3 + 1];
    let moved = 0; for (let i = 0; i < N; i++) if (key[i] && pid[i] === pid2[i] && clear(i) && clear(i, pid2) && wm.data[i * 3 + 1] === wm2.data[i * 3 + 1] && (f.data[i * 3] !== f2.data[i * 3] || f.data[i * 3 + 1] !== f2.data[i * 3 + 1] || f.data[i * 3 + 2] !== f2.data[i * 3 + 2])) moved++;
    say('§1 t4, §5 a held frame: washed pixels that differ 0.5 s apart (0 asked)', moved === 0, `${moved}`);
    // §2
    const glass = hx(pal.glass), jade = hx(pal.jade); let gj = 0; for (let i = 0; i < N; i++) if ((hex[i] === glass || hex[i] === jade) && washIds.has(pid[i])) gj++;
    say('§2 glass or jade pixels on slab, legs, stretcher, plinth, tray, crate, tea set (0 asked)', gj === 0, `${gj}`);
    const br = bones.map(c => { const ring = []; for (const j of c.px) for (const n of [j - 3, j + 3, j - 3 * W, j + 3 * W]) if (n >= 0 && n < N && !isBone[n] && !isLine[n]) ring.push(hex[n]); return ratio(modeOf(c.px.map(j => hex[j])), modeOf(ring)); });
    say('§2 a bone stroke to the face it lies on (by night 1.9 asked)', dark ? br.length > 0 && br.every(v => v >= 1.9) : null, br.join(' ') || 'none');
    if (dark) for (const fc of faces.filter(q => /^leg/.test(q.o) && q.face === 'pz')) { const P = fc.p, dx = P[3][0] - P[0][0], dy = P[3][1] - P[0][1], l2 = dx * dx + dy * dy, l = Math.sqrt(l2), foot = [], body = [], floor = []; for (const i of fc.px) { const x = i % W, y = (i - x) / W, v = ((x - P[0][0]) * dx + (y - P[0][1]) * dy) / l2; if (isBone[i]) continue; if (v * l < 60 * u) { if (clear(i)) foot.push(hex[i]); } else if (v > .4 && v < .7) body.push(hex[i]); } for (let y = Math.round(Math.max(P[0][1], P[1][1])) + 4; y < Math.min(H, Math.round(Math.max(P[0][1], P[1][1])) + 30 * u); y++) for (let x = Math.round(Math.min(P[0][0], P[1][0])); x <= Math.max(P[0][0], P[1][0]); x++) if (pid[y * W + x] === 0) floor.push(hex[y * W + x]); const fh = modeOf(foot), fo = modeOf(floor), rowShare = foot.filter(h => h === hx(pal.row)).length / (foot.length || 1); say(`§2 night ${fc.o}: foot to floor (2.2), body to floor (1.7), its foot whole in row (0.95; read 8u clear of other parts)`, ratio(fh, fo) >= 2.2 && ratio(modeOf(body), fo) >= 1.7 && rowShare >= .95, `${ratio(fh, fo)} ${ratio(modeOf(body), fo)} ${r3(rowShare)}`); }
    // contours (the line mask less the bone strokes): their width as the lesser of the runs across and down, pairs within 5u, a bone stroke within 24u
    let cn = 0, cw = 0, wide = 0, dbl = 0, nearBone = 0, boneN = 0;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (isLine[i]) { let a = 1, b = 1; for (let k = 1; isLine[i + k] && k < 9; k++) a++; for (let k = 1; isLine[i - k] && k < 9; k++) a++; for (let k = 1; isLine[i + k * W] && k < 9; k++) b++; for (let k = 1; i - k * W >= 0 && isLine[i - k * W] && k < 9; k++) b++; const w = Math.min(a, b); cn++; cw += w; if (w > 3 * u) wide++; for (const d of [1, W]) if (!isLine[i + d]) for (let k = 2; k <= 5 * u + 1 && i + k * d < N; k++) if (isLine[i + k * d]) { dbl++; break; } } else if (isBone[i]) { boneN++; let hit = false; for (let k = 2; k <= 24 * u && !hit; k += 2) hit = (x + k < W && isLine[i + k]) || (x - k >= 0 && isLine[i - k]) || (y + k < H && isLine[i + k * W]) || (y - k >= 0 && isLine[i - k * W]); if (hit) nearBone++; } }
    say('§2 contour width (mean 1.5 to 2u as read; share over 3u)', cn > 0 && cw / cn / u >= 1.25 && cw / cn / u <= 2.5 && wide / cn < .02, `${r3(cw / cn / u)}u, ${r3(wide / cn)}`);
    say('§2 contour pixels with another contour within 5u across or down (under 24u of them asked)', dbl <= 24 * u, `${dbl}`);
    say('§2 bone pixels with a contour within 24u across or down (under 160u2 asked)', nearBone <= 160 * u * u, `${nearBone} of ${boneN}`);
    report.frames[tag].strokes = rows; report.frames[tag].renderer = info.renderer;
  };
  try {
    for (const [theme, w, h, tag, url, shot] of [['light', 1920, 1080, 'E3-V16-light', '/', 'MAIN'], ['dark', 1920, 1080, 'E3-V16-dark', '/', 'MAIN'], ['dark', 3440, 1440, 'E3-V21-dark', '/', 'MAIN'], ['dark', 1920, 1080, 'E5c-V16-dark', '/?record=songofmaka', 'DECK'], ['light', 1920, 1080, 'E5a-V16-light', '/?view=crate', 'CRATE'], ['dark', 1920, 1080, 'E5a-V16-dark', '/?view=crate', 'CRATE']]) {
      if (one && one !== tag) continue;
      const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); await p.addInitScript(t => localStorage.setItem('nd-theme', t), theme);
      p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && /shader|WebGL|GLSL|program/i.test(m.text())) errors.push(m.text().slice(0, 600)); });
      await p.goto('http://localhost:3000' + url); await p.waitForSelector('[data-ready="true"]', { timeout: 60000 }); await p.evaluate(() => document.fonts.ready); await p.evaluate(() => window.__nd.scene.setWeather('clear', { instant: true }));
      await p.mouse.move(4, h - 4); await p.waitForFunction(() => document.querySelector('[data-nd-stage]')?.dataset.busy === 'false'); await sleep(1500);
      try { await measure(p, theme, tag, shot, w === 1920); } catch (e) { errors.push(`${tag}: ${e.stack}`); }
      await p.screenshot({ path: path.join(dir, `${tag}-${label}.png`), style: 'nextjs-portal{display:none!important}' }); await p.close();
    }
  } finally { await browser.close(); }
  for (const e of [...new Set(errors)]) console.log('ERROR', e.slice(0, 400));
  if (!one) { report.errors = [...new Set(errors)]; fs.writeFileSync(file, JSON.stringify(report)); fs.writeFileSync(path.join(dir, isHead ? 'checks-head.txt' : 'checks.txt'), lines.join('\n') + '\n'); }
  console.log(`${lines.filter(l => l.startsWith('pass')).length} pass, ${lines.filter(l => l.startsWith('FAIL')).length} fail`);
}

// --r11 --ink=<0|a|c|d> (D: C-prime, C laid as dry strokes against the paper's fibre; B, wash on paper, is not built; brief r11-scene-bakeoff; direction-03-amendment-11 §2): one set of the ink bake-off from the scene harness
// (/v4-scene?ink=<s>, canvas only, reduced motion, weather clear) into captures/r11-bakeoff/src-<s>/: crop-1..6.png (640 x 480 at 100%),
// E3-light.png, E3-dark.png (1920 x 1080), E3-light-320.png, E3-dark-320.png, rects.json, and the gate, one line a clause, in gate.txt.
// The rects are the same for every switch. Crops 1, 5: E3 light; 2, 6: E3 dark; 3, 4: E5c light.
const R11_RECTS = {
  'crop-1': { frame: 'E3-light', x: 860, y: 560, w: 640, h: 480, holds: 'table legs, stretcher and the floor wash under the table' },
  'crop-2': { frame: 'E3-dark', x: 860, y: 560, w: 640, h: 480, holds: 'the same rect by night' },
  'crop-3': { frame: 'E5c-light', x: 700, y: 440, w: 640, h: 480, holds: 'slab front, plinth side and the disc\'s near rim' },
  'crop-4': { frame: 'E5c-light', x: 1270, y: 400, w: 640, h: 480, holds: 'kettle, cup and steam' },
  'crop-5': { frame: 'E3-light', x: 230, y: 420, w: 640, h: 480, holds: 'crate, sleeve tops and the front cover\'s top edge' },
  'crop-6': { frame: 'E3-dark', x: 1100, y: 150, w: 640, h: 480, holds: 'lantern, post, halo and the wall behind' },
};
// the site's words over the canvas at 1920 x 1080 (x, y, w, h), measured from its DOM on 2026-11-23; the bar paints its own ground and is left out
const R11_WORDS = {
  E3: { han: [48, 168, 184, 60], name: [48, 222, 352, 95], role: [48, 331, 360, 29], cue: [293, 398, 115, 9] },
  E5c: { title: [48, 168, 517, 65], seal: [581, 172, 57, 56], credits: [48, 280, 359, 22], tagline: [48, 325, 590, 36], liner: [280, 461, 120, 18], bands: [48, 507, 352, 336], now: [48, 1022, 204, 18] },
};
// The paper's no-period test (11 §1 B) on the fibre field alone (the scene's mask 'fibre', grey = its value): its autocorrelation along x, y and both
// diagonals at every lag from 4u to 400u (every second pixel). A peak is a local maximum: the fall from lag 0 is none (a fibre 2 to 5u wide and 12 to
// 60u long lies on itself at 4u, so the value there is given beside it).
async function r11Fibre(url64, u) {
  const d = await fromUrl(url64), W = d.w, H = d.h, N = W * H, v = new Float32Array(N); let m = 0, var0 = 0;
  for (let i = 0; i < N; i++) m += v[i] = d.data[i * 3]; m /= N; for (let i = 0; i < N; i++) { v[i] -= m; var0 += v[i] * v[i]; } var0 /= N;
  let peak = { r: -1, lag: 0 }, at4 = -1, from12 = -1, under = 0;
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const step = Math.hypot(dx, dy), rs = [];
    for (let k = 1; k * step <= 400 * u + step; k++) {
      let s = 0, n = 0; for (let y = Math.max(0, -k * dy); y < Math.min(H, H - k * dy); y += 2) for (let x = 0; x < W - k * dx; x += 2) { s += v[y * W + x] * v[(y + k * dy) * W + x + k * dx]; n++; }
      rs.push([k * step / u, s / n / var0]);
    }
    for (let i = 0; i < rs.length; i++) {
      const [lag, r] = rs[i]; if (lag < 4 || lag > 400) continue;
      if (lag < 4 + step / u) at4 = Math.max(at4, r); if (lag >= 12) from12 = Math.max(from12, r); if (r > .2) under = Math.max(under, lag);
      if (i > 0 && i < rs.length - 1 && r > rs[i - 1][1] && r >= rs[i + 1][1] && r > peak.r) peak = { r, lag };
    }
  }
  const r3 = x => Math.round(x * 1000) / 1000;
  return { pass: peak.r <= .2, text: `largest peak ${r3(peak.r)} at ${r3(peak.lag)}u; value at 4u ${r3(at4)}, last lag over 0.2 ${r3(under)}u, largest from 12u on ${r3(from12)}; mean ${r3(m / 255)}, sd ${r3(Math.sqrt(var0) / 255)}` };
}
async function round11() {
  const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').slice(k.length + 3), ink = arg('ink') || '0';
  if (!['0', 'a', 'c', 'd'].includes(ink)) throw new Error('--ink=0|a|c|d (B is not built: captures/r11-bakeoff/PROGRESS.md)');
  const paper = ink === 'd';
  const dir = path.resolve(__dirname, '../captures/r11-bakeoff/src-' + ink); fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const errors = [], lines = [], pngOf = url64 => Buffer.from(url64.split(',')[1], 'base64'), r3 = v => Math.round(v * 1000) / 1000;
  const say = (clause, pass, num) => { const l = `${pass === null ? 'info' : pass ? 'pass' : 'FAIL'} | ${clause} | ${num}`; lines.push(l); console.log(l); };
  const linc = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  const open = async (s, theme, shot) => {
    const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && /shader|WebGL|GLSL|program/i.test(m.text())) errors.push(m.text().slice(0, 900)); });
    await p.goto(`http://localhost:3000/v4-scene?${s === '0' ? '' : `ink=${s}&`}theme=${theme}&shot=${shot}${shot === 'DECK' ? '&record=0' : ''}&labels=0&rm=1&weather=clear`);
    await p.waitForFunction(() => window.__feedScene?.ready && window.__feedScene.events.some(e => e.type === 'ready'), null, { timeout: 120000 }); await sleep(1500);
    return p;
  };
  const shoot = (p, kinds) => p.evaluate(kinds => { const s = window.__feedScene.scene, c = document.querySelector('canvas'), out = {}; s.mask(false); out.picture = c.toDataURL(); for (const k of kinds) { s.mask(k); out[k] = c.toDataURL(); } s.mask(false); return out; }, kinds);
  const pictures = {}, sum = { l2: {}, held: {}, prot: {}, words: {}, set: {}, mass: {} };
  let renderer = '';
  try {
    for (const [tag, theme, shot] of [['E3-light', 'light', 'MAIN'], ['E3-dark', 'dark', 'MAIN'], ['E5c-light', 'light', 'DECK'], ['E5c-dark', 'dark', 'DECK']]) {
      const p = await open(ink, theme, shot), g = await shoot(p, ['parts', 'slab', 'slab-lit', ...(paper && tag === 'E3-light' ? ['fibre'] : [])]); await sleep(500); const again = await shoot(p, []);
      const info = await p.evaluate(() => { const i = window.__feedScene.scene.info(); return { renderer: i.renderer, objects: i.brush.objects }; }); renderer = info.renderer; await p.close();
      const control = async () => { const p0 = await open('0', theme, shot), g0 = await shoot(p0, []); await p0.close(); return fromUrl(g0.picture); };
      let f0 = await control(); const [f, f2, parts] = await Promise.all([g.picture, again.picture, g.parts].map(fromUrl)), W = f.w, H = f.h, N = W * H;
      pictures[tag] = pngOf(g.picture);
      const hex = (d, i) => (d.data[i * 3] << 16) | (d.data[i * 3 + 1] << 8) | d.data[i * 3 + 2], pid = new Int32Array(N); for (let i = 0; i < N; i++) pid[i] = parts.data[i * 3] + 256 * parts.data[i * 3 + 1];
      // a mask grown by r px (a square)
      const grow = (m, r) => { const a = new Uint8Array(N), b = new Uint8Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let on = 0; for (let d = -r; d <= r && !on; d++) on = x + d >= 0 && x + d < W ? m[y * W + x + d] : 0; a[y * W + x] = on; } for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let on = 0; for (let d = -r; d <= r && !on; d++) on = y + d >= 0 && y + d < H ? a[(y + d) * W + x] : 0; b[y * W + x] = on; } return b; };
      if (g.fibre) sum.fibre = await r11Fibre(g.fibre, W / 1920);
      // D: the share of each unprotected object's pixels that hold its stroke's token (ink; by night ink or top): the least
      if (paper) { const tk = require('./make-plate.cjs').tokens(theme), on = new Set([tk.ink, ...(theme === 'dark' ? [tk.top] : [])].map(t => (t[0] << 16) | (t[1] << 8) | t[2])); let least = null; for (const [name, o] of Object.entries(info.objects)) { if (o.protect) continue; const ids = new Set(o.ids); let n = 0, k = 0; for (let i = 0; i < N; i++) if (ids.has(pid[i])) { n++; if (on.has(hex(f, i))) k++; } if (n > 400 && (!least || k / n < least[1])) least = [name, k / n]; } sum.mass[tag] = least ? `${least[0]} ${r3(least[1])}` : 'none'; }
      // held 0.5 s
      let held = 0; for (let i = 0; i < N; i++) if (hex(f, i) !== hex(f2, i)) held++; sum.held[tag] = held;
      // the protected parts, 4 px in from their own edges (their contours may differ), against ink=0
      const protIds = new Set(Object.values(info.objects).filter(o => o.protect).flatMap(o => o.ids)), notProt = new Uint8Array(N); for (let i = 0; i < N; i++) notProt[i] = protIds.has(pid[i]) ? 0 : 1;
      const out4 = grow(notProt, 4), protOf = ref => { let n = 0, diff = 0; const pb = [W, H, 0, 0]; for (let i = 0; i < N; i++) if (!out4[i]) { n++; if (hex(f, i) !== hex(ref, i)) { diff++; const x = i % W, y = (i - x) / W; pb[0] = Math.min(pb[0], x); pb[1] = Math.min(pb[1], y); pb[2] = Math.max(pb[2], x); pb[3] = Math.max(pb[3], y); } } return { n, diff, pb }; };
      // (two loads of ink=0 differ by a few px inside the front cover's painted art now and then: the least of up to three control loads counts)
      let pr = protOf(f0); for (let k = 0; k < 2 && pr.diff; k++) { const next = protOf(await control()); if (next.diff < pr.diff) pr = next; } sum.prot[tag] = `${pr.diff} of ${pr.n}${pr.diff ? ` in ${pr.pb.join(',')}` : ''}`;
      // L2 (rubric H3), by the evidence set's own measure (capture-v4/lamp.cjs) from the scene's slab masks; its work files stay out of the set
      if (shot === 'MAIN') {
        const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'r11-l2-')), file = k => path.join(tmp, k + '.png'); fs.writeFileSync(file('picture'), pngOf(g.picture)); fs.writeFileSync(file('slab'), pngOf(g.slab)); fs.writeFileSync(file('slab-lit'), pngOf(g['slab-lit']));
        try { sum.l2[theme] = r3((await require('../capture-v4/lamp.cjs').measure(file('picture'), file('mask'), theme, { masks: { slab: file('slab'), 'slab-lit': file('slab-lit') } })).ratio); } catch (e) { sum.l2[theme] = NaN; errors.push(`L2 ${theme}: ${e.message}`); }
        fs.rmSync(tmp, { recursive: true, force: true });
      }
      // one hex under every word
      const bad = []; for (const [name, [x, y, w, h]] of Object.entries(R11_WORDS[tag.split('-')[0]])) { const seen = new Set(); for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) seen.add(hex(f, yy * W + xx)); if (seen.size > 1) bad.push(`${name} ${seen.size}`); } sum.words[tag] = bad;
      // every pixel off the protected parts: a hex of the fixed set, or within 1.5 px of an edge (a neighbour that differs by over 4/255: day's bed and row stand 13 apart, and a pixel between them 6 or 7 from each)
      const pal = require('./make-plate.cjs').tokens(theme), set = new Set(Object.values(pal).map(t => (t[0] << 16) | (t[1] << 8) | t[2]));
      const isProt = new Uint8Array(N); for (let i = 0; i < N; i++) isProt[i] = 1 - notProt[i]; const near4 = grow(isProt, 4), edge = new Uint8Array(N);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (x + ox < 0 || x + ox >= W || y + oy < 0 || y + oy >= H) continue; const o = oy * W + ox; if (Math.max(Math.abs(f.data[i * 3] - f.data[(i + o) * 3]), Math.abs(f.data[i * 3 + 1] - f.data[(i + o) * 3 + 1]), Math.abs(f.data[i * 3 + 2] - f.data[(i + o) * 3 + 2])) > 4) { edge[i] = 1; break; } } }
      const byEdge = grow(edge, 1); let off = 0, free = 0, first = ''; for (let i = 0; i < N; i++) if (!near4[i] && i % W > 0 && i % W < W - 1 && i >= W && i < N - W) { free++; if (!set.has(hex(f, i)) && !byEdge[i]) { off++; first ||= ` first at ${i % W},${Math.floor(i / W)} #${hex(f, i).toString(16).padStart(6, '0')}`; } } sum.set[tag] = `${off} of ${free}${first}`;
    }
  } finally { await browser.close(); }
  for (const [name, r] of Object.entries(R11_RECTS)) await sharp(pictures[r.frame]).extract({ left: r.x, top: r.y, width: r.w, height: r.h }).png().toFile(path.join(dir, name + '.png'));
  for (const theme of ['light', 'dark']) { fs.writeFileSync(path.join(dir, `E3-${theme}.png`), pictures[`E3-${theme}`]); await sharp(pictures[`E3-${theme}`]).resize({ width: 320, kernel: 'lanczos3' }).png().toFile(path.join(dir, `E3-${theme}-320.png`)); }
  fs.writeFileSync(path.join(dir, 'rects.json'), JSON.stringify(R11_RECTS, null, 1));
  const each = o => Object.entries(o).map(([k, v]) => `${k} ${Array.isArray(v) ? (v.length ? v.join(', ') : 'all') : v}`).join('; '), zero = o => Object.values(o).every(v => (typeof v === 'number' ? v : Array.isArray(v) ? v.length : parseInt(v, 10)) === 0);
  say('L2 at 1.6 or less in both themes (E3)', Object.values(sum.l2).every(v => v <= 1.6), each(sum.l2));
  say('0 px change in a frame held 0.5 s (reduced motion, as captured)', zero(sum.held), each(sum.held));
  say('protected masks pixel-equal to ink=0 but for contours (4 px in; px that differ, least of up to 3 control loads)', zero(sum.prot), each(sum.prot));
  say('one hex under every word (the site\'s word rects; those on more than one, with their count)', zero(sum.words), each(sum.words));
  say('every pixel a hex of the fixed set or within 1.5 px of an edge (off the protected parts and the outermost pixel of the frame; px that fail)', zero(sum.set), each(sum.set));
  if (sum.fibre) say('the paper: no autocorrelation peak over 0.2 at any lag from 4u to 400u (the fibre field alone, x, y and both diagonals)', sum.fibre.pass, sum.fibre.text);
  if (paper) say('60% or more of every mass holds the token of its stroke (the least object a frame; by night ink or top)', Object.values(sum.mass).every(v => !(parseFloat(v.split(' ')[1]) < .6)), each(sum.mass));
  say('renderer', null, renderer);
  for (const e of [...new Set(errors)]) say('error', false, e.slice(0, 400));
  fs.writeFileSync(path.join(dir, 'gate.txt'), `ink=${ink}\n` + lines.join('\n') + '\n');
}


// The vinyl road on the site's own `/`, real inputs (keys and a click on the canvas), frames into <dir>/road/ (b2 run 2; b4 runs it after items 2 and 6 and at the end).
async function road(browser, dir, say, errors) {
  const rawOf = async file => sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    // Run 2: the vinyl road on the site's own `/`, real inputs (keys and a click on the canvas), frames into road/.
    const rd = path.join(dir, 'road'); fs.mkdirSync(rd, { recursive: true });
    // the site takes its theme from the system when nothing is stored (app/layout.tsx): the road is run by night
    const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, colorScheme: 'dark' });
    p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    const st = () => p.evaluate(() => { const r = document.querySelector('[data-nd-stage]'); return { shot: r.dataset.shot, busy: r.dataset.busy, url: location.pathname + location.search, notes: r.dataset.notes ?? '' }; });
    const rest = async (ms = 250) => { await p.waitForFunction(() => document.querySelector('[data-nd-stage]').dataset.busy !== 'true', null, { timeout: 15000 }).catch(() => {}); await sleep(ms); };
    const shotTo = async name => { await p.screenshot({ path: path.join(rd, name) }); return path.join(rd, name); };
    const NAMES = ['crate', 'deck', 'gourd', 'tea', 'lantern'];
    const cutOf = () => p.evaluate(names => { const o = window.__nd.scene.anchors().objects, inf = window.__nd.scene.info?.() ?? {}, drawn = inf.crateDrawn !== false, hid = inf.hidden ?? []; return names.map(n => { const a = o[n + 'Min'], b = o[n + 'Max']; if (!a || !b) return n + ':?'; if ((n === 'crate' && !drawn) || hid.includes(n)) return n + ':not drawn'; const inX = b.x > 0 && a.x < innerWidth, inY = b.y > 0 && a.y < innerHeight; return !(inX && inY) ? n + ':out' : a.x < 0 || b.x > innerWidth || a.y < 0 || b.y > innerHeight ? n + ':CUT' : n + ':whole'; }).join(' '); }, NAMES);
    const step = async (name, wantShot, wantUrl, file) => { await rest(); const s = await st(), c = await cutOf(); if (file) await shotTo(file); say(`road ${name}`, s.shot === wantShot && (!wantUrl || wantUrl.test(s.url)) && !c.includes('CUT'), `shot ${s.shot}, url ${s.url}, busy ${s.busy}; ${c}`); return s; };
    await p.goto('http://localhost:3000/');
    await p.waitForFunction(() => window.__nd?.scene, null, { timeout: 90000 });
    await sleep(350); await shotTo('01-arrive-350ms.png');
    await sleep(3200); await step('MAIN after Arrive', 'MAIN', /^\/$/, '02-MAIN.png');
    const crate = await p.evaluate(() => window.__nd.scene.anchors().objects.crate);
    await p.mouse.move(crate.x, crate.y); await sleep(200); await p.mouse.click(crate.x, crate.y);
    await step('click on the crate', 'CRATE', /view=crate/, '03-CRATE.png');
    await p.keyboard.press('ArrowDown'); await sleep(500); await p.keyboard.press('ArrowDown');
    await step('two arrows down', 'CRATE', /view=crate/, '04-CRATE-raised.png');
    await p.keyboard.press('ArrowUp'); await sleep(300); await p.keyboard.press('ArrowUp'); await rest(400);
    await p.keyboard.press('Enter'); await sleep(280); await shotTo('05-flight-280ms.png');
    const deck = await step('Enter: the flight to the platter', 'DECK', /record=/, '06-DECK.png');
    const loaded = await p.evaluate(() => window.__nd.scene.info?.().loaded ?? window.__nd.scene.info?.().record ?? null);
    say('road disc on the platter', null, `info().loaded ${JSON.stringify(loaded)}`);
    await p.keyboard.press('ArrowDown'); await sleep(400); await p.keyboard.press('ArrowUp'); await rest(300);
    await p.keyboard.press('Enter');
    for (let n = 1; n <= 5; n++) { await step(`T${n}`, `T${n}`, new RegExp(`track=${n}`), `07-T${n}.png`); if (n < 5) await p.keyboard.press('ArrowRight'); }
    await p.keyboard.press('Escape'); await step('Escape: back to the deck', 'DECK', /record=/, null);
    const before = await shotTo('08-DECK-before-notes.png');
    await p.keyboard.press('f'); await sleep(450); await shotTo('09-notes-opening-450ms.png');
    await p.waitForFunction(() => document.querySelector('[data-nd-stage]').dataset.notes === 'open', null, { timeout: 15000 }).catch(() => {}); await sleep(500);
    const ns = await st(); await shotTo('10-NOTES.png');
    say('road F: the notes', ns.shot === 'NOTES' && /^\/projects\//.test(ns.url), `shot ${ns.shot}, url ${ns.url}, notes ${ns.notes}; handoff error ${await p.evaluate(() => window.__nd.handoff?.error ?? 'none')} px`);
    await p.keyboard.press('Escape'); await sleep(1800); await step('Escape: the deck restored', 'DECK', /record=/, null);
    const after = await shotTo('11-DECK-after-notes.png');
    { const [a, b] = [await rawOf(before), await rawOf(after)]; let n = 0; for (let i = 0; i < a.data.length; i += 3) if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 24) n++; say('road deck before and after the notes', null, `${n} px differ (the disc, the steam and the lantern's light move; no test is ruled on this number: the handoff error above is the measure)`); }
    await p.keyboard.press('Escape'); await step('Escape: the crate', 'CRATE', /view=crate/, null);
    await p.keyboard.press('Escape'); await step('Escape: MAIN', 'MAIN', /^\/$/, '12-MAIN-return.png');
    await p.goto('http://localhost:3000/?ask=1'); await p.waitForFunction(() => window.__nd?.scene, null, { timeout: 90000 }); await sleep(2500);
    await step('/?ask=1 loaded', 'ASK', /ask=1/, '13-ASK-direct.png');
    await p.keyboard.press('Escape'); await sleep(1500); await step('Escape from ASK', 'MAIN', /^\/$/, '14-MAIN-after-ask.png');
    const g = await p.evaluate(() => window.__nd.scene.anchors().objects.gourd);
    await p.mouse.move(g.x, g.y); await sleep(200); await p.mouse.click(g.x, g.y); await sleep(2800);
    await step('click on the gourd', 'ASK', /ask=1/, '15-ASK-click.png');
    await p.close();
}

// Run B, step B2 (direction 04, the first cut's scene): `--b2 [--only=main,push,crop,crate,deck,ask,ratios]` -> captures/b2-scene/.
// Harness frames (canvas only, `labels=0&weather=clear`), 1920 x 1080. One line per test, appended to checks.txt.
async function b2() {
  const dir = path.resolve(__dirname, '../captures/b2-scene'); fs.mkdirSync(dir, { recursive: true });
  const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').slice(k.length + 3), only = arg('only').split(',').filter(Boolean), want = k => !only.length || only.includes(k);
  const lines = [], say = (name, ok, note) => { const l = `${ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'} ${name}: ${note}`; lines.push(l); console.log(l); };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const errors = [];
  const open = async (theme, q = '', w = 1920, h = 1080) => {
    const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto(`http://localhost:3000/v4-scene?labels=0&weather=clear&theme=${theme}${q}`);
    await p.waitForFunction(() => window.__feedScene?.ready, null, { timeout: 90000 });
    await sleep(900);
    return p;
  };
  const grabTo = async (p, file) => { const url = await p.evaluate(() => document.querySelector('canvas').toDataURL()); fs.writeFileSync(path.join(dir, file), Buffer.from(url.split(',')[1], 'base64')); return path.join(dir, file); };
  const sc = (p, fn, a) => p.evaluate(`(${fn})(window.__feedScene.scene, ${JSON.stringify(a ?? null)})`);
  const rawOf = async file => sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const lin = v => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }, lum = (d, i) => 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
  try {
    if (want('main')) {
      for (const theme of ['dark', 'light']) {
        const p = await open(theme, '&rm=1');
        const file = await grabTo(p, `MAIN-V16-${theme}.png`);
        if (theme === 'dark') {
          say('renderer', null, await sc(p, s => s.info().renderer));
          await sharp(file).resize(320).png().toFile(path.join(dir, 'MAIN-320-dark.png'));
          // L2 (rubric H3, capture-v4/lamp.cjs's method on the scene's own mask of the slab's top): A = mean of the brightest 5% of the visible desk top, B = its median
          const mask = await p.evaluate(() => { const s = window.__feedScene.scene; s.mask('slab'); const d = document.querySelector('canvas').toDataURL(); s.mask(false); return d; });
          const m = await sharp(Buffer.from(mask.split(',')[1], 'base64')).removeAlpha().raw().toBuffer({ resolveWithObject: true }), f = await rawOf(file), v = [];
          let clip = 0;
          for (let i = 0, n = f.info.width * f.info.height; i < n; i++) { if (m.data[i * 3] > 127) v.push(lum(f.data, i * 3)); if (Math.max(f.data[i * 3], f.data[i * 3 + 1], f.data[i * 3 + 2]) >= 250) clip++; }
          v.sort((a, b) => a - b);
          const top = v.slice(Math.floor(v.length * 0.95)), A = top.reduce((a, b) => a + b, 0) / Math.max(1, top.length), B = v[Math.floor(v.length / 2)];
          // run 2: L2 by the rubric's own method (capture-v4/lamp.cjs: A = the brightest square patch of about 5% of the desk top, B = the median of the top outside objects and their shadows), on the scene's `slab` and `slab-lit` masks.
          // The line above is run 1's shortcut (brightest 5% of single pixels, the 1.5u line among them, over the median of all, shadows included): kept as INFO.
          say('L2 shortcut of run 1 (dark, MAIN)', null, `A:B ${(A / B).toFixed(2)} (A ${A.toFixed(4)}, B ${B.toFixed(4)}, ${v.length} px of desk top; brightest 5% of pixels, the line among them : median of all, shadows among them)`);
          const lit = await p.evaluate(() => { const s = window.__feedScene.scene; s.mask('slab-lit'); const d = document.querySelector('canvas').toDataURL(); s.mask(false); return d; });
          fs.writeFileSync(path.join(dir, 'L2-slab-dark.png'), Buffer.from(mask.split(',')[1], 'base64')); fs.writeFileSync(path.join(dir, 'L2-slab-lit-dark.png'), Buffer.from(lit.split(',')[1], 'base64'));
          const lamp = await require('../capture-v4/lamp.cjs').measure(file, path.join(dir, 'L2-mask-dark.png'), 'dark', { masks: { slab: path.join(dir, 'L2-slab-dark.png'), 'slab-lit': path.join(dir, 'L2-slab-lit-dark.png') } });
          say('L2 (dark, MAIN)', lamp.ratio <= 2.6, `A:B ${lamp.ratio.toFixed(2)} by capture-v4/lamp.cjs on the scene's slab and slab-lit masks (2.6 asked; cap 3:1)`);
          say('clipping (dark, MAIN)', clip / (f.info.width * f.info.height) <= 0.001, `${clip} px within 5/255 of clipping (0.1% of the frame is ${Math.round(f.info.width * f.info.height / 1000)})`);
        }
        await p.close();
      }
    }
    if (want('ratios')) {
      const p = await open('dark', '&rm=1');
      const r = await sc(p, s => { const o = s.anchors().objects, w = n => o[n + 'Max'].x - o[n + 'Min'].x, h = n => o[n + 'Max'].y - o[n + 'Min'].y; const T = Math.hypot(o.tableR.x - o.tableL.x, o.tableR.y - o.tableL.y); const i = s.info(); return { T, frame: innerWidth, plinth: Math.hypot(o.plinthR.x - o.plinthL.x, o.plinthR.y - o.plinthL.y), crate: Math.hypot(o.sleeveR.x - o.sleeveL.x, o.sleeveR.y - o.sleeveL.y), kettle: o.kettleFoot.y - o.kettleTop.y, gourd: o.gourdFoot.y - o.gourdTop.y, plinthBox: w('deck'), crateBox: w('crate'), boxes: ['crate', 'deck', 'gourd', 'tea'].map(n => [o[n + 'Min'].x, o[n + 'Max'].x]), ends: [o.tableL.x, o.tableR.x], shards: i.figure?.count }; });
      const pct = v => (100 * v).toFixed(1) + '%', within = (v, a, b) => v >= a && v <= b;
      say('T of the frame', within(r.T / r.frame, 0.58, 0.64), `${pct(r.T / r.frame)} (58 to 64% asked; T ${r.T.toFixed(0)} px)`);
      say('plinth : T', within(r.plinth / r.T, 0.30, 0.34), `${(r.plinth / r.T).toFixed(3)} along its near edge (0.30 to 0.34); its box on the frame, depth included: ${(r.plinthBox / r.T).toFixed(3)}`);
      say('front sleeve : T', within(r.crate / r.T, 0.20, 0.24), `${(r.crate / r.T).toFixed(3)} along its foot (0.20 to 0.24); the crate's box on the frame: ${(r.crateBox / r.T).toFixed(3)}`);
      say('kettle height : plinth width', r.kettle / r.plinth >= 0.36, `${(r.kettle / r.plinth).toFixed(3)} (0.36 or more)`);
      say('gourd height : kettle height', within(r.gourd / r.kettle, 1.15, 1.35), `${(r.gourd / r.kettle).toFixed(3)} (1.25 asked)`);
      const gaps = r.boxes.slice(1).map((b, i) => (b[0] - r.boxes[i][1]) / r.T);
      say('air between neighbours', gaps.every(g => g >= 0.06), `${gaps.map(g => g.toFixed(3)).join(', ')} of T (crate-player, player-gourd, gourd-tea; 0.06 or more)`);
      say('ends', (r.boxes[0][0] - r.ends[0]) / r.T >= 0.03 && (r.ends[1] - r.boxes[3][1]) / r.T >= 0.03, `${((r.boxes[0][0] - r.ends[0]) / r.T).toFixed(3)}, ${((r.ends[1] - r.boxes[3][1]) / r.T).toFixed(3)} of T (0.03 or more)`);
      say('shards', within(r.shards, 1200, 2400), `${r.shards} (1,200 to 2,400)`);
      await p.close();
    }
    if (want('push') || want('crop')) {
      // E13: the lantern held at -7 and +7 degrees: the pool's centroid on the table top moves 24 px or more
      const p = await open('dark', '');
      const cent = async (deg, file) => {
        await sc(p, (s, d) => s.holdLantern(d), deg); await sleep(500);
        const f = await grabTo(p, file), d = await rawOf(f);
        const mask = await p.evaluate(() => { const s = window.__feedScene.scene; s.mask('slab'); const u = document.querySelector('canvas').toDataURL(); s.mask(false); return u; });
        const m = await sharp(Buffer.from(mask.split(',')[1], 'base64')).removeAlpha().raw().toBuffer();
        const v = []; for (let i = 0, n = d.info.width * d.info.height; i < n; i++) if (m[i * 3] > 127) v.push([lum(d.data, i * 3), i % d.info.width]);
        // the pool: what the desk top holds over its own median, weighed by how far over
        const med = v.map(q => q[0]).sort((a, b) => a - b)[Math.floor(v.length / 2)]; let [sw, sx] = [0, 0];
        for (const [l, x] of v) { const k = Math.max(0, l - med); sw += k; sx += k * x; }
        return sx / Math.max(1e-9, sw);
      };
      if (want('push')) {
        const [a, b] = [await cent(-7, 'MAIN-push-left.png'), await cent(7, 'MAIN-push-right.png')];
        say('E13 pool centroid', Math.abs(b - a) >= 24, `${Math.abs(b - a).toFixed(1)} px between -7 and +7 degrees (24 or more)`);
      }
      if (want('crop')) {
        await sc(p, s => s.holdLantern(0)); await sleep(500);
        const f = await grabTo(p, 'tmp-crop.png'), o = await sc(p, s => s.anchors().objects);
        const x0 = Math.max(0, Math.round(o.deckMin.x - 40)), y0 = Math.max(0, Math.round(o.lanternMin.y - 110)), x1 = Math.min(1920, Math.round(o.lanternMax.x + 260)), y1 = Math.min(1080, Math.round(o.deckMax.y + 60));
        await sharp(f).extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 }).png().toFile(path.join(dir, 'crop-disc-lantern-top.png')); fs.unlinkSync(f);
        say('crop', null, `crop-disc-lantern-top.png ${x1 - x0} x ${y1 - y0} at 100%`);
      }
      await sc(p, s => s.holdLantern(null)); await p.close();
    }
    if (want('crate')) {
      const p = await open('dark', '&rm=1&shot=CRATE');
      await sc(p, s => { s.setFan(true); s.setHighlight(2); }); await sleep(700);
      await grabTo(p, 'CRATE-lifted.png'); say('crate', null, 'CRATE-lifted.png (sleeve 3 lifted)'); await p.close();
    }
    if (want('deck')) {
      const p = await open('dark', '&rm=1&shot=DECK&record=2'); await sleep(400);
      await grabTo(p, 'DECK.png');
      const cut = await sc(p, s => { const o = s.anchors().objects; return ['gourd', 'tea', 'deck'].filter(n => { const a = o[n + 'Min'], b = o[n + 'Max']; const inX = b.x > 0 && a.x < innerWidth, inY = b.y > 0 && a.y < innerHeight; return inX && inY && (a.x < 0 || b.x > innerWidth || a.y < 0 || b.y > innerHeight); }); });
      say('DECK: no neighbour cut', cut.length === 0, cut.length ? `cut by the frame: ${cut.join(', ')}` : 'deck, gourd and tea whole or out'); await p.close();
    }
    if (want('ask')) {
      const p = await open('dark', '');
      const t0 = Date.now();
      await sc(p, s => { window.__ask = []; const t = performance.now(); s.setShot('ASK'); s.setAsk(true, { over: null }); const poll = () => { if (s.askReady()) window.__ask.push(performance.now() - t); else requestAnimationFrame(poll); }; poll(); });
      await sleep(Math.max(0, 1000 - (Date.now() - t0))); await grabTo(p, 'ASK-1000ms.png');
      await p.waitForFunction(() => window.__ask.length > 0, null, { timeout: 8000 }); const ms = await p.evaluate(() => window.__ask[0]);
      say('ASK ready', ms + 400 <= 2300 + 60, `the figure stands ${ms.toFixed(0)} ms after the call (1,900 asked; the questions' 400 ms are the stage's: 2,300)`);
      await sleep(900); await grabTo(p, 'ASK-ready.png');
      const a = await sc(p, s => { const o = s.anchors().objects; return { x: o.gourdMouth.x / innerWidth, y: o.gourdMouth.y / innerHeight, top: o.figureMin.y }; });
      say('ASK pose', Math.abs(a.x - 0.6) < 0.02 && Math.abs(a.y - 0.72) < 0.02, `the mouth at ${(100 * a.x).toFixed(1)}% of the width and ${(100 * a.y).toFixed(1)}% of the height (60, 72); the figure's top at y ${a.top.toFixed(0)} px`);
      await sc(p, s => s.setQuestion(1)); await sleep(250); await grabTo(p, 'ASK-scatter.png');
      await sc(p, s => { s.setAsk(false); s.setShot('MAIN'); }); await sleep(1500); await grabTo(p, 'ASK-closed-MAIN.png');
      // a key during the rise: an instant call gives ready within a frame
      await sc(p, s => { s.setShot('ASK'); s.setAsk(true, { over: null }); }); await sleep(300);
      const cutNow = await sc(p, s => { s.setAsk(true, { over: null, instant: true }); return s.askReady(); });
      say('ASK cut to ready', cutNow === true, `askReady() ${cutNow} in the same task as the instant call, 300 ms into the rise`);
      await p.close();
    }
    if (want('measure')) {
      // Run 2: the tests run 1 left unmeasured, as far as a script can read them.
      const NAMES = ['crate', 'deck', 'gourd', 'tea', 'lantern'];
      const cutOf = p => p.evaluate(names => { const s = window.__feedScene.scene, o = s.anchors().objects, drawn = s.info().crateDrawn !== false; return names.map(n => { const a = o[n + 'Min'], b = o[n + 'Max']; if (n === 'crate' && !drawn) return n + ':not drawn'; const inX = b.x > 0 && a.x < innerWidth, inY = b.y > 0 && a.y < innerHeight; return !(inX && inY) ? n + ':out' : a.x < 0 || b.x > innerWidth || a.y < 0 || b.y > innerHeight ? n + ':CUT' : n + ':whole'; }).join(' '); }, NAMES);
      const maskOf = async (p, k) => { const u = await p.evaluate(k => { const s = window.__feedScene.scene; s.mask(k); const d = document.querySelector('canvas').toDataURL(); s.mask(false); return d; }, k); return sharp(Buffer.from(u.split(',')[1], 'base64')).removeAlpha().raw().toBuffer({ resolveWithObject: true }); };
      for (const [vp, w] of [['V16', 1920], ['V21', 2520], ['V32', 3840]]) for (const shot of ['MAIN', 'CRATE', 'DECK', 'ASK']) {
        const p = await open('dark', `&rm=1&shot=${shot}${shot === 'DECK' ? '&record=0' : ''}`, w, 1080);
        if (shot === 'CRATE') await sc(p, s => { s.setFan(true); s.setHighlight(5); });
        if (shot === 'ASK') await sc(p, s => s.setAsk(true, { over: null, instant: true }));
        await sleep(600);
        const c = await cutOf(p), wall = await maskOf(p, 'wall'), W = wall.info.width, H = wall.info.height;
        // §2: the screen meets the left and right frame edges (a lens that looks steeply down sees no screen: DECK)
        const rows = [0, W - 1].map(x => { let n = 0; for (let y = 0; y < H; y++) if (wall.data[(y * W + x) * 3] > 127) n++; return n; });
        say(`${vp} ${shot}: nothing cut`, !c.includes('CUT'), c);
        say(`${vp} ${shot}: the screen at both frame edges`, shot === 'DECK' ? null : rows.every(n => n > 0), `${rows[0]} and ${rows[1]} px of screen in the left and right edge columns`);
        if (vp !== 'V16') await grabTo(p, `${shot}-${vp}.png`);
        if (vp === 'V16' && shot === 'MAIN') {
          // §2: floor pixels outside pool and shadows are one hex within 2/255 (the floor's mask, 5 px inside its own edge: the line lies on that edge; a pixel darker than bed in every channel is the brushed stroke's ink under the table's near edge, counted apart)
          const f = await rawOf(await grabTo(p, 'tmp-floor.png')), fl = await maskOf(p, 'field'), bed = [0x0A, 0x13, 0x10]; let n = 0, off = 0, ink = 0;
          const isF = (x, y) => x >= 0 && y >= 0 && x < W && y < H && fl.data[(y * W + x) * 3] > 127;
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!isF(x, y) || !isF(x - 5, y) || !isF(x + 5, y) || !isF(x, y - 5) || !isF(x, y + 5)) continue; n++; const i = (y * W + x) * 3; if (f.data[i] < bed[0] - 2 && f.data[i + 1] < bed[1] - 2 && f.data[i + 2] < bed[2] - 2) ink++; else if (Math.max(Math.abs(f.data[i] - bed[0]), Math.abs(f.data[i + 1] - bed[1]), Math.abs(f.data[i + 2] - bed[2])) > 2) off++; }
          fs.unlinkSync(path.join(dir, 'tmp-floor.png'));
          say('floor one hex (dark, MAIN)', n > 0 && off === 0, `${off} of ${n} floor px over 2/255 from bed #0A1310 (and ${ink} px of stroke ink lying over the floor)`);
        }
        await p.close();
      }
      // E13's second half: line pixels do not move between -7 and +7 degrees (pixels of the line's own hex, `row`, outside the lantern's swept box)
      { const [a, b] = [await rawOf(path.join(dir, 'MAIN-push-left.png')), await rawOf(path.join(dir, 'MAIN-push-right.png'))], row = [0x43, 0x5A, 0x4D], is = (d, i) => Math.abs(d[i] - row[0]) <= 1 && Math.abs(d[i + 1] - row[1]) <= 1 && Math.abs(d[i + 2] - row[2]) <= 1;
        const p = await open('dark', '&rm=1'), o = await sc(p, s => s.anchors().objects); await p.close(); let n = 0, moved = 0;
        for (let y = 0; y < a.info.height; y++) for (let x = 0; x < a.info.width; x++) { if (x > o.lanternMin.x - 70 && x < o.lanternMax.x + 70 && y > o.lanternMin.y - 200 && y < o.lanternMax.y + 40) continue; const i = (y * a.info.width + x) * 3; if (is(a.data, i)) { n++; if (!is(b.data, i)) moved++; } }
        say('E13 line pixels', n > 0 && moved / n <= 0.01, `${moved} of ${n} line px (hex row, outside the lantern's swept box) are not line px in the other push frame`); }
    }
    if (want('road')) await road(browser, dir, say, errors);
  } finally { await browser.close(); }
  for (const e of [...new Set(errors)]) say('page error', false, e.slice(0, 300));
  fs.appendFileSync(path.join(dir, 'checks.txt'), `-- ${new Date().toISOString()} --only=${only.join(',') || 'all'}\n` + lines.join('\n') + '\n');
}

// Run B, step B4 (direction 04 amendment 01, scene side): `--b4 [--only=main,wide,room,table,light,pool,push,...]` -> captures/b4-scene/.
// Harness frames (canvas only, `labels=0&weather=clear`) unless a part says otherwise. One line per test, appended to checks.txt.
async function b4() {
  const dir = path.resolve(__dirname, '../captures/b4-scene'); fs.mkdirSync(dir, { recursive: true });
  const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').slice(k.length + 3), only = arg('only').split(',').filter(Boolean), want = k => !only.length || only.includes(k);
  const lines = [], say = (name, ok, note) => { const l = `${ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'} ${name}: ${note}`; lines.push(l); console.log(l); };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const errors = [];
  const open = async (theme, q = '', w = 1920, h = 1080, weather = 'clear') => {
    const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: 'dark' });
    p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto(`http://localhost:3000/v4-scene?labels=0&weather=${weather}&theme=${theme}${q}`);
    await p.waitForFunction(() => window.__feedScene?.ready, null, { timeout: 90000 });
    await sleep(900);
    return p;
  };
  const grabTo = async (p, file) => { const url = await p.evaluate(() => document.querySelector('canvas').toDataURL()); fs.writeFileSync(path.join(dir, file), Buffer.from(url.split(',')[1], 'base64')); return path.join(dir, file); };
  const sc = (p, fn, a) => p.evaluate(`(${fn})(window.__feedScene.scene, ${JSON.stringify(a ?? null)})`);
  const rawOf = async file => sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const maskOf = async (p, k) => { const u = await p.evaluate(k => { const s = window.__feedScene.scene; s.mask(k); const d = document.querySelector('canvas').toDataURL(); s.mask(false); return d; }, k); return sharp(Buffer.from(u.split(',')[1], 'base64')).removeAlpha().raw().toBuffer({ resolveWithObject: true }); };
  const lin = v => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }, lum = (d, i) => 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
  const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), BED = lum([0x0A, 0x13, 0x10], 0);
  const NAMES = ['crate', 'deck', 'gourd', 'tea', 'lantern'];
  const cutOf = p => p.evaluate(names => { const s = window.__feedScene.scene, o = s.anchors().objects, i = s.info(), drawn = i.crateDrawn !== false, hid = i.hidden ?? []; return names.map(n => { const a = o[n + 'Min'], b = o[n + 'Max']; if ((n === 'crate' && !drawn) || hid.includes(n)) return n + ':not drawn'; const inX = b.x > 0 && a.x < innerWidth, inY = b.y > 0 && a.y < innerHeight; return !(inX && inY) ? n + ':out' : a.x < 0 || b.x > innerWidth || a.y < 0 || b.y > innerHeight ? n + ':CUT' : n + ':whole'; }).join(' '); }, NAMES);
  try {
    if (want('main')) {
      for (const theme of ['dark', 'light']) {
        const p = await open(theme, '&rm=1');
        const file = await grabTo(p, `MAIN-V16-${theme}.png`);
        if (theme === 'dark') { say('renderer', null, await sc(p, s => s.info().renderer)); await sharp(file).resize(320).png().toFile(path.join(dir, 'MAIN-320-dark.png')); }
        // L2 (rubric H3) by capture-v4/lamp.cjs on the scene's own slab and slab-lit masks; clipping
        const [slab, lit] = [await p.evaluate(() => { const s = window.__feedScene.scene; s.mask('slab'); const d = document.querySelector('canvas').toDataURL(); s.mask(false); return d; }), await p.evaluate(() => { const s = window.__feedScene.scene; s.mask('slab-lit'); const d = document.querySelector('canvas').toDataURL(); s.mask(false); return d; })];
        fs.writeFileSync(path.join(dir, `L2-slab-${theme}.png`), Buffer.from(slab.split(',')[1], 'base64')); fs.writeFileSync(path.join(dir, `L2-slab-lit-${theme}.png`), Buffer.from(lit.split(',')[1], 'base64'));
        const lamp = await require('../capture-v4/lamp.cjs').measure(file, path.join(dir, `L2-mask-${theme}.png`), theme, { masks: { slab: path.join(dir, `L2-slab-${theme}.png`), 'slab-lit': path.join(dir, `L2-slab-lit-${theme}.png`) } });
        say(`L2 (${theme}, MAIN)`, theme === 'dark' ? lamp.ratio >= 2.4 && lamp.ratio <= 2.8 : lamp.ratio <= 3, `A:B ${lamp.ratio.toFixed(2)} by capture-v4/lamp.cjs on the scene's slab and slab-lit masks (${theme === 'dark' ? '2.4 to 2.8 asked' : 'day: constants only'}; cap 3:1)`);
        const f = await rawOf(file); let clip = 0; const o = await sc(p, s => s.anchors().objects);
        for (let y = 0; y < f.info.height; y++) for (let x = 0; x < f.info.width; x++) { const i = (y * f.info.width + x) * 3; if (Math.max(f.data[i], f.data[i + 1], f.data[i + 2]) >= 250 && !(x > o.lanternMin.x - 8 && x < o.lanternMax.x + 8 && y > o.lanternMin.y - 8 && y < o.lanternMax.y + 8)) clip++; }
        say(`clipping (${theme}, MAIN)`, clip / (f.info.width * f.info.height) <= 0.001, `${clip} px within 5/255 of clipping outside the lantern's box (0.1% of the frame is ${Math.round(f.info.width * f.info.height / 1000)})`);
        if (theme === 'dark') {
          // §2 the eye: of the frame's brightest 1% of pixels, 80% lie in the box from the lantern's top to the plinth's foot, widened by 0.1 T each side
          const T = Math.hypot(o.tableR.x - o.tableL.x, o.tableR.y - o.tableL.y), n = f.info.width * f.info.height, L = new Float32Array(n); for (let i = 0; i < n; i++) L[i] = lum(f.data, i * 3);
          const cutL = Float32Array.from(L).sort()[Math.floor(n * 0.99)]; let [inB, all] = [0, 0];
          const bx0 = Math.min(o.lanternMin.x, o.deckMin.x) - 0.1 * T, bx1 = Math.max(o.lanternMax.x, o.deckMax.x) + 0.1 * T;
          for (let i = 0; i < n; i++) if (L[i] >= cutL) { all++; const x = i % f.info.width, y = (i / f.info.width) | 0; if (x >= bx0 && x <= bx1 && y >= o.lanternMin.y && y <= o.deckMax.y) inB++; }
          say('§2 the eye lands on the player', inB / all >= 0.8, `${(100 * inB / all).toFixed(1)}% of the brightest 1% of pixels lie in the box lantern top to plinth foot, 0.1 T each side (80% asked)`);
          // §2 three planes: the mean of the bottom 12% of the frame within 1.3:1 of bed
          let s = 0, c = 0; for (let y = Math.floor(f.info.height * 0.88); y < f.info.height; y++) for (let x = 0; x < f.info.width; x++) { s += L[y * f.info.width + x]; c++; }
          say('§2 the frame\'s foot', ratio(s / c, BED) <= 1.3, `the mean of the bottom 12% of the frame is ${ratio(s / c, BED).toFixed(2)}:1 against bed (1.3 or less)`);
          // §2 the screen at the frame's edges and top corners: within 1.5:1 of bed
          const wall = await maskOf(p, 'wall'), W = f.info.width, at = (x0, y0, w, h) => { let s2 = 0, c2 = 0; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (wall.data[(y * W + x) * 3] > 127) { s2 += L[y * W + x]; c2++; } return c2 ? ratio(s2 / c2, BED) : 0; };
          let foot = 0; for (let y = 0; y < f.info.height; y++) if (wall.data[(y * W + 2) * 3] > 127) foot = y;
          const edges = [at(0, Math.max(0, foot - 40), 12, 40), at(W - 12, Math.max(0, foot - 40), 12, 40), at(0, 0, 40, 40), at(W - 40, 0, 40, 40)];
          say('§2 the screen at the frame edges and top corners', edges.every(r => r > 0 && r <= 1.5), `${edges.map(r => r.toFixed(2)).join(', ')}:1 against bed (left and right edge at the wall's foot, top-left and top-right corners; 1.5 or less)`);
          // §4 the bamboo: its cover of the wall in view; its contrast against the wall beside it (the same frame printed without it is not to hand: the worst darkening inside the mask against the wall's row median outside it)
          const bam = await maskOf(p, 'bamboo'); let [wn, bn] = [0, 0]; for (let i = 0; i < n; i++) { if (wall.data[i * 3] > 127) wn++; if (bam.data[i * 3] > 127) bn++; }
          say('§4 bamboo cover', bn / wn >= 0.12 && bn / wn <= 0.22, `${(100 * bn / wn).toFixed(1)}% of the wall in view (12 to 22%)`);
          const boxes = ['crate', 'deck', 'gourd', 'tea', 'lantern'].map(k => [o[k + 'Min'].x - 60, o[k + 'Min'].y - 220, o[k + 'Max'].x + 60, o[k + 'Max'].y + 20]);
          let worst = 1; for (let y = 4; y < f.info.height; y += 3) { for (let x = 30; x < W - 30; x++) { const i = y * W + x; if (bam.data[i * 3] < 128 || wall.data[i * 3] < 128 || boxes.some(b => x > b[0] - 30 && x < b[2] + 30 && y > b[1] && y < b[3])) continue; if (f.data[i * 3] > f.data[i * 3 + 1]) continue; let ref = 0; for (const dx of [-28, -20, 20, 28]) { const j = i + dx; if (wall.data[j * 3] > 127 && bam.data[j * 3] < 128 && f.data[j * 3] <= f.data[j * 3 + 1] - 4) ref = Math.max(ref, L[j]); } if (ref > 0) worst = Math.max(worst, ratio(ref, L[i])); } }
          say('§4 bamboo tone', worst <= 1.5, `the darkest bamboo pixel stands ${worst.toFixed(2)}:1 against bare wall 20 to 28 px beside it (1.5 or less; 1.45 asked of the nearest sprays)`);
          // §4 no pane: along the rows of the wall no step of 1.08:1 or more within 2 px outside the objects' boxes
          let steps = 0;
          for (let y = 2; y < f.info.height; y += 4) for (let x = 2; x < W - 2; x++) { const i = y * W + x; if (wall.data[i * 3] < 128 || wall.data[(i + 2) * 3] < 128 || wall.data[(i - 2) * 3] < 128 || bam.data[i * 3] > 127 || bam.data[(i + 2) * 3] > 127 || bam.data[(i - 3) * 3] > 127 || bam.data[(i + 5) * 3] > 127) continue; if (boxes.some(b => x > b[0] && x < b[2] && y > b[1] && y < b[3])) continue; if (f.data[i * 3] > f.data[i * 3 + 1] - 4 || f.data[(i + 2) * 3] > f.data[(i + 2) * 3 + 1] - 4) continue; if (ratio(L[i], L[i + 2]) >= 1.08) steps++; }
          say('§4 no pane', steps === 0, `${steps} steps of 1.08:1 or more within 2 px along the wall's rows, outside the objects' boxes, the bamboo's own mask (a near spray's 8 mm ramp is a step of its own) and the far lamps' warm discs`);
        }
        await p.close();
      }
    }
    if (want('wide')) {
      for (const [vp, w] of [['V21', 2520], ['V32', 3840]]) { const p = await open('dark', '&rm=1', w, 1080); await grabTo(p, `MAIN-${vp}-dark.png`); say(`${vp} MAIN: nothing cut`, !(await cutOf(p)).includes('CUT'), await cutOf(p)); await p.close(); }
    }
    if (want('frame')) {
      // a frame at V16 inside 16.7 ms: the scene's own clock over the frames of a few seconds at rest (the lantern sways: every frame is baked and printed)
      const p = await open('dark', ''); await sleep(4000);
      const m = await sc(p, s => { const f = s.info().frameMs; return { mean: f.mean, p95: f.p95, gap: f.interval.mean, gap95: f.interval.p95, n: f.frames, calls: s.info().calls }; });
      // the frame's whole cost: a baked print (shadow map, masks, aux with the mirror image, lines, print) and a 1 px read-back, which waits for the GPU; 40 of them
      const time = on => p.evaluate(on => { const s = window.__feedScene.scene, gl = document.querySelector('canvas').getContext('webgl2'), t = [], px = new Uint8Array(4); for (let i = 0; i < 40; i++) { const t0 = performance.now(); s.mirror(on); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - t0); } t.sort((a, b) => a - b); return { med: t[20], p95: t[37] }; }, on);
      const [off, on] = [await time(false), await time(true)];
      say('frame at V16 (MAIN, dark)', on.p95 <= 16.7, `a baked print with a 1 px read-back: median ${on.med.toFixed(2)} ms, p95 ${on.p95.toFixed(2)} with the mirror image (16.7 or less); ${off.med.toFixed(2)} and ${off.p95.toFixed(2)} without it; ${JSON.stringify(m.calls)} draw calls; the scene's own clock (script and GL calls, no GPU wait) ${m.mean.toFixed(2)} ms mean, ${m.p95.toFixed(2)} p95`);
      say('frame interval in this headless run', null, `${m.gap.toFixed(1)} ms mean, ${m.gap95.toFixed(1)} p95 over ${m.n} frames (requestAnimationFrame under a headless browser with another capture run on the same GPU: not the frame's cost)`);
      await p.close();
    }
    if (want('push') || want('pool')) {
      // E13: the lantern held at -7 and +7 degrees: the pool of light's centroid on the table top moves 24 px or more; its reflection in the water moves
      const p = await open('dark', '');
      const hold = async (deg, file) => {
        await sc(p, (s, d) => s.holdLantern(d), deg); await sleep(500);
        const f = await grabTo(p, file), d = await rawOf(f), m = await maskOf(p, 'slab');
        const v = []; for (let i = 0, n = d.info.width * d.info.height; i < n; i++) if (m.data[i * 3] > 127) v.push([lum(d.data, i * 3), i % d.info.width]);
        const med = v.map(q => q[0]).sort((a, b) => a - b)[Math.floor(v.length / 2)]; let [sw, sx] = [0, 0];
        for (const [l, x] of v) { const k = Math.max(0, l - med); sw += k; sx += k * x; }
        return { x: sx / Math.max(1e-9, sw), d, mir: await maskOf(p, 'mirror') };
      };
      const [a, b] = [await hold(-7, 'MAIN-push-left.png'), await hold(7, 'MAIN-push-right.png')];
      say('E13 pool centroid', Math.abs(b.x - a.x) >= 24, `${Math.abs(b.x - a.x).toFixed(1)} px between -7 and +7 degrees (24 or more)`);
      let [mn, moved, warm] = [0, 0, 0]; for (let i = 0, n = a.d.info.width * a.d.info.height; i < n; i++) { if (a.mir.data[i * 3] > 127 || b.mir.data[i * 3] > 127) { mn++; if (a.mir.data[i * 3] !== b.mir.data[i * 3] || Math.abs(a.d.data[i * 3] - b.d.data[i * 3]) > 3) moved++; if (a.d.data[i * 3] > a.d.data[i * 3 + 1] + 6) warm++; } }
      say('§3 the lantern\'s reflection moves in E13', moved > 0, `${moved} of ${mn} mirrored px differ between the two push frames (${warm} mirrored px are warm in the first)`);
      await sc(p, s => s.holdLantern(0)); await sleep(400);
      // §3: the mirror image exists; the floor's foot is bed; no reflection brighter than 0.45 of the brightest thing above the water
      const f = await rawOf(await grabTo(p, 'tmp-pool.png')), mir = await maskOf(p, 'mirror'), field = await maskOf(p, 'field'), W = f.info.width, H = f.info.height; fs.unlinkSync(path.join(dir, 'tmp-pool.png'));
      let [mirN, mirMax, srcMax, footN, footOff, edge] = [0, 0, 0, 0, 0, 0];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, l = lum(f.data, i * 3); if (mir.data[i * 3] > 127) { mirN++; mirMax = Math.max(mirMax, l); } else if (field.data[i * 3] < 128) srcMax = Math.max(srcMax, l); if (field.data[i * 3] > 127 && mir.data[i * 3] < 128 && y > H * 0.94) { footN++; if (Math.max(Math.abs(f.data[i * 3] - 0x0A), Math.abs(f.data[i * 3 + 1] - 0x13), Math.abs(f.data[i * 3 + 2] - 0x10)) > 2) footOff++; } }
      // the floor's mask has no edge inside the frame: it reaches the left, right and bottom edges
      for (const [x, y] of [[0, H - 1], [W - 1, H - 1], [W >> 1, H - 1], [0, H - 80], [W - 1, H - 80]]) if (field.data[(y * W + x) * 3] > 127 || mir.data[(y * W + x) * 3] > 127) edge++;
      say('§3 the mirror image', mirN > 2000, `${mirN} px of the frame are mirrored fragments (the scene drawn a second time under the water)`);
      say('§3 no reflection over 0.45 of its source', mirMax <= 0.45 * srcMax, `the brightest mirrored px has luminance ${mirMax.toFixed(4)}, the brightest thing over the water ${srcMax.toFixed(4)} (ratio ${(mirMax / srcMax).toFixed(2)}; the mirror's strength is 0.42 at most by construction)`);
      say('§3 the floor outside reflections (the frame\'s bottom 6%)', footOff / Math.max(1, footN) <= 0.01, `${footOff} of ${footN} floor px in the bottom 6% of the frame are over 2/255 from bed (the wall's own mirrored glow fades by height: this replaces the one-hex floor)`);
      // run 3, the waterline: wherever a thing over the water stands directly on its own mirror image (a sled's lower bar, a foot), a line in the line's token (#435A4D by night) lies on the join
      { let [cols, lined] = [0, 0]; const isObj = i => field.data[i * 3] < 128 && mir.data[i * 3] < 128, near = i => f.data[i * 3 + 1] > f.data[i * 3] && ratio(lum(f.data, i * 3), BED) >= 1.3;
        for (let x = 2; x < W - 2; x++) for (let y = Math.floor(H * 0.5); y < H - 4; y++) { const i = y * W + x; if (isObj(i) && isObj(i - W) && mir.data[(i + W) * 3] > 127 && mir.data[(i + 2 * W) * 3] > 127) { cols++; if ([-2, -1, 0, 1, 2].some(k => near(i + k * W))) lined++; } }
        say('§3 the waterline', cols > 40 && lined / cols >= 0.8, `${cols} columns of the frame hold a thing standing on its own mirror image (the sleds' lower bars and whatever else meets the water in view); on ${lined} of them (${(100 * lined / Math.max(1, cols)).toFixed(0)}%) a line pixel lies on the join (not warm, 1.3:1 or more over bed: the line's token #435A4D over all or part of a pixel; 80% asked by this script; the thing's lowest 1u is the line's token by rule, light.ts)`); }
      say('§3 the floor runs off the frame', edge === 5, `${edge} of 5 probes on the left, right and bottom edges are floor (no rim, bank or edge inside the frame)`);
      await sc(p, s => s.holdLantern(null)); await p.close();
    }
    if (want('strokes')) {
      // §5: ink forms wider than 6u number six, each 12u or more at its widest (the brushed strokes' own mask; connected forms; a form's width = the widest of its narrower runs, row or column)
      const p = await open('dark', '&rm=1'), m = await maskOf(p, 'strokes'), W = m.info.width, H = m.info.height, seen = new Uint8Array(W * H), forms = [];
      const on = i => m.data[i * 3] > 127;
      for (let s0 = 0; s0 < W * H; s0++) { if (!on(s0) || seen[s0]) continue; const stack = [s0]; seen[s0] = 1; let [n, wide] = [0, 0];
        while (stack.length) { const i = stack.pop(), x = i % W, y = (i / W) | 0; n++; let [a, b, c, d] = [x, x, y, y]; while (a > 0 && on(i - (x - a) - 1)) a--; while (b < W - 1 && on(i + (b - x) + 1)) b++; while (c > 0 && on(i - (y - c + 1) * W)) c--; while (d < H - 1 && on(i + (d - y + 1) * W)) d++; wide = Math.max(wide, Math.min(b - a + 1, d - c + 1));
          for (const j of [i - 1, i + 1, i - W, i + W, i - W - 1, i - W + 1, i + W - 1, i + W + 1]) if (j >= 0 && j < W * H && on(j) && !seen[j] && Math.abs((j % W) - x) <= 1) { seen[j] = 1; stack.push(j); } }
        if (n > 120) forms.push([n, wide]); }
      const big = forms.filter(f => f[1] > 6);
      say('§5 strokes', big.length === 6 && big.every(f => f[1] >= 12), `${big.length} ink forms wider than 6u in MAIN (six asked), widths ${big.map(f => f[1]).join(', ')} u by the narrower run (12 or more asked; a slanted stroke reads wider this way); ${forms.length - big.length} further pieces of dry tail`);
      await p.close();
    }
    if (want('crop')) {
      const p = await open('dark', '&rm=1'), f = await grabTo(p, 'tmp-crop.png'), o = await sc(p, s => s.anchors().objects);
      const x0 = Math.max(0, Math.round(o.tableL.x - 60)), y0 = Math.max(0, Math.round(o.deckMin.y + 60)), x1 = Math.min(1920, Math.round(o.tableR.x + 40)), y1 = Math.min(1080, Math.round(o.tableL.y + 260));
      await sharp(f).extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 }).png().toFile(path.join(dir, 'crop-table-front.png')); fs.unlinkSync(f);
      say('crop', null, `crop-table-front.png ${x1 - x0} x ${y1 - y0} at 100% (the table's front with the valves, its sleds and their mirror image)`); await p.close();
    }
    if (want('deck')) {
      const p = await open('dark', '&rm=1&shot=DECK&record=2'); await sleep(400);
      const f = await rawOf(await grabTo(p, 'DECK.png')), field = await maskOf(p, 'field'), mir = await maskOf(p, 'mirror'); let [n, over] = [0, 0];
      for (let i = 0; i < f.info.width * f.info.height; i++) if (field.data[i * 3] > 127 && mir.data[i * 3] < 128) { n++; if (ratio(lum(f.data, i * 3), BED) > 1.3) over++; }
      say('§3 DECK: the floor a plain field', over / Math.max(1, n) <= 0.002, `${over} of ${n} floor px stand over 1.3:1 against bed (the lines that stand on the floor are among them)`);
      say('DECK: nothing cut', !(await cutOf(p)).includes('CUT'), await cutOf(p)); await p.close();
    }
    if (want('ask')) {
      const p = await open('dark', '');
      const t0 = Date.now();
      await sc(p, s => { window.__ask = []; const t = performance.now(); s.setShot('ASK'); s.setAsk(true, { over: null }); const poll = () => { if (s.askReady()) window.__ask.push(performance.now() - t); else requestAnimationFrame(poll); }; poll(); });
      await sleep(Math.max(0, 1000 - (Date.now() - t0))); await grabTo(p, 'ASK-1000ms.png');
      await p.waitForFunction(() => window.__ask.length > 0, null, { timeout: 8000 }); const ms = await p.evaluate(() => window.__ask[0]);
      say('§9 ASK ready', ms + 400 <= 2300 + 60, `the figure stands ${ms.toFixed(0)} ms after the call (1,900 asked; the questions' 400 ms are the stage's: 2,300)`);
      await sleep(900); const file = await grabTo(p, 'ASK-ready.png'); await sharp(file).resize(320).png().toFile(path.join(dir, 'ASK-ready-320.png'));
      const i = await sc(p, s => { const o = s.anchors().objects, f = s.info().figure; return { f, min: o.figureMin, max: o.figureMax, hMin: o.figureHeadMin, hMax: o.figureHeadMax, mouth: o.gourdMouth, cut: ['figure', 'figureHead', 'gourd'].filter(n => o[n + 'Min'].x < 0 || o[n + 'Min'].y < 0 || o[n + 'Max'].x > innerWidth || o[n + 'Max'].y > innerHeight) }; });
      say('§9 fragments', i.f.fragments >= 7000 && i.f.fragments <= 12000 && i.f.motes >= 30 && i.f.motes <= 50, `${i.f.fragments} fragments (7,000 to 12,000), ${i.f.head} of them the head; ${i.f.motes} free motes (30 to 50)`);
      say('§9 ASK pose', Math.abs(i.mouth.x / 1920 - 0.6) < 0.02 && Math.abs(i.mouth.y / 1080 - 0.72) < 0.02 && !i.cut.length, `the mouth at ${(100 * i.mouth.x / 1920).toFixed(1)}% / ${(100 * i.mouth.y / 1080).toFixed(1)}% (60, 72); figure box y ${i.min.y.toFixed(0)} to ${i.max.y.toFixed(0)}; cut by the frame: ${i.cut.join(', ') || 'nothing'}`);
      // from the figure's own mask (the marks inside its box): row widths at the head's middle, the neck and the shoulders; cover inside its rows; contrast of its lit fragments on the field beside it
      const f = await rawOf(file), m = await maskOf(p, 'marks'), W = f.info.width, Hh = (i.max.y - i.min.y) / 4.6;
      const row = y => { const xs = [], x0 = Math.round(i.min.x - 60), x1 = Math.round(i.max.x + 60), on = x => m.data[(Math.round(y) * W + x) * 3] > 127; for (let x = x0; x < x1; x++) { let c = 0; for (let k = -6; k <= 6; k++) if (on(x + k)) c++; if (c >= 7) xs.push(x); } if (xs.length < 4) return { w: 0, cover: 0, a: 0, b: 0 }; const a = xs[0], b = xs[xs.length - 1]; /* the row's span: where over half of a 13 px window is fragment; run 3: the row's runs apart (an arm hangs clear of the chest: the gap between them is outside the silhouette), the core is what lies more than 0.12 H inside each run */ let c = 0, n = 0; const runs = []; for (const x of xs) { const r = runs[runs.length - 1]; if (r && x - r[1] <= 4) r[1] = x; else runs.push([x, x]); } for (const [ra, rb] of runs) for (let x = ra + Math.round(0.12 * Hh); x <= rb - Math.round(0.12 * Hh); x++) { n++; if (m.data[(Math.round(y) * W + x) * 3] > 127) c++; } return { w: b - a, cover: n ? c / n : 0, a, b }; };
      const avg = (y0, y1) => { const r = []; for (let y = y0; y <= y1; y += 2) r.push(row(y)); return { w: r.reduce((s2, q) => s2 + q.w, 0) / r.length, cover: r.reduce((s2, q) => s2 + q.cover, 0) / r.length }; };
      const top = i.min.y, head = avg(top + 0.35 * Hh, top + 0.6 * Hh), neck = avg(top + 1.08 * Hh, top + 1.22 * Hh), sh = avg(top + 1.55 * Hh, top + 1.7 * Hh), chest = avg(top + 1.9 * Hh, top + 2.7 * Hh);
      say('§9 neck : head', neck.w / head.w <= 0.6, `${(neck.w / head.w).toFixed(2)} (0.6 or less; head ${head.w.toFixed(0)} px, neck ${neck.w.toFixed(0)} px across, from the fragments' mask)`);
      say('§9 shoulders : head', sh.w / head.w >= 1.9, `${(sh.w / head.w).toFixed(2)} (1.9 or more; shoulders ${sh.w.toFixed(0)} px)`);
      say('§9 cover in the core', Math.min(head.cover, chest.cover) >= 0.85, `head ${(100 * head.cover).toFixed(0)}%, chest and arms ${(100 * chest.cover).toFixed(0)}% of the pixels more than 0.12 H inside each row (85% or more; the holes are among the chest's)`);
      // the field: the wall beside the head, within 1.6:1 of bed; the lit fragments 6:1 or more on it
      const fl = []; for (let y = Math.round(top + 0.2 * Hh); y < top + 1.2 * Hh; y += 3) for (const x of [Math.round(i.min.x - 1.4 * Hh), Math.round(i.max.x + 1.4 * Hh)]) if (x > 0 && x < W) fl.push(lum(f.data, (y * W + x) * 3)); fl.sort((a, b) => a - b); const field = fl[fl.length >> 1];
      const fr = []; for (let y = Math.round(top + 0.3 * Hh); y < top + 0.7 * Hh; y++) { const r = row(y); for (let x = r.a; x <= r.b; x++) if (m.data[(y * W + x) * 3] > 127) fr.push(lum(f.data, (y * W + x) * 3)); } fr.sort((a, b) => a - b);
      say('§9 the field', ratio(field, BED) <= 1.6, `the wall 1.4 H beside the head stands ${ratio(field, BED).toFixed(2)}:1 against bed (1.6 or less)`);
      say('§9 fragments on the field', ratio(fr[fr.length >> 1] ?? 0, field) >= 6, `the head's median fragment stands ${ratio(fr[fr.length >> 1] ?? 0, field).toFixed(1)}:1 on the field (6 or more)`);
      await sc(p, s => s.setAskHover(1)); await sleep(700); await grabTo(p, 'ASK-hover.png');
      await sc(p, s => { s.setAskHover(null); s.setQuestion(1); }); await sleep(250); await grabTo(p, 'ASK-answered.png');
      await sc(p, s => { s.setAsk(false); s.setShot('MAIN'); }); await sleep(1500);
      await sc(p, s => { s.setShot('ASK'); s.setAsk(true, { over: null }); }); await sleep(300);
      const cutNow = await sc(p, s => { s.setAsk(true, { over: null, instant: true }); return s.askReady(); });
      say('§9 ASK cut to ready', cutNow === true, `askReady() ${cutNow} in the same task as the instant call, 300 ms into the rise`);
      // the frame's cost with the figure held (9,000 fragments placed in script every frame)
      await sleep(1200); const fm = await sc(p, s => s.info().frameMs);
      say('§9 frame with the figure held', fm.p95 <= 16.7, `script and GL calls ${fm.mean.toFixed(2)} ms mean, ${fm.p95.toFixed(2)} p95 over ${fm.frames} frames (no GPU wait)`);
      await p.close();
      const r = await open('dark', '&rm=1&shot=ASK'); await sc(r, s => s.setAsk(true, { over: null, instant: true })); await sleep(500); await grabTo(r, 'ASK-reduced.png');
      say('§9 reduced motion', await sc(r, s => s.askReady()), 'formed and still at once (ASK-reduced.png)'); await r.close();
    }
    if (want('crate')) {
      // §6: the lens square to the covers, the chosen sleeve the front one, the ring (from the anchors; frames CRATE.png, CRATE-320.png, CRATE-browse.png)
      const p = await open('dark', '&shot=CRATE'); await sc(p, s => { s.setFan(true); s.setHighlight(0); }); await sleep(900);
      const file = await grabTo(p, 'CRATE.png'); await sharp(file).resize(320).png().toFile(path.join(dir, 'CRATE-320.png'));
      const sq = async () => { const o = await sc(p, s => s.anchors().objects), d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), ang = (a, b, c) => Math.acos(((a.x - b.x) * (c.x - b.x) + (a.y - b.y) * (c.y - b.y)) / (d(a, b) * d(c, b))) * 180 / Math.PI;
        const [tl, tr, br, bl] = [o.coverTL, o.coverTR, o.coverBR, o.coverBL], e = [d(tl, tr), d(bl, br), d(tl, bl), d(tr, br)], c = [ang(bl, tl, tr), ang(tl, tr, br), ang(tr, br, bl), ang(br, bl, tl)];
        return { e, c, opp: Math.max(Math.abs(e[0] / e[1] - 1), Math.abs(e[2] / e[3] - 1), Math.abs(e[0] / e[2] - 1)), off: Math.max(...c.map(v => Math.abs(v - 90))), cx: (tl.x + tr.x) / 2, cy: (tl.y + bl.y) / 2, o }; };
      const a = await sq();
      say('§6 the chosen cover a true square', a.opp <= 0.02 && a.off <= 1.5 && Math.min(...a.e) >= 400, `sides ${a.e.map(v => v.toFixed(1)).join(', ')} px at V16 (440u asked, never under 400), opposite and adjacent edges within ${(100 * a.opp).toFixed(2)}% (2%), corners within ${a.off.toFixed(2)} degrees of 90 (1.5); from the cover* anchors`);
      say('§6 the crate\'s place', a.cx / 1920 >= 0.46 && a.cx / 1920 <= 0.5 && Math.abs(a.cy / 1080 - 0.6) <= 0.03, `the front cover's middle at ${(100 * a.cx / 1920).toFixed(1)}% of the width (46 to 50) and ${(100 * a.cy / 1080).toFixed(1)}% of the height (60)`);
      const pose = await sc(p, s => { const i = s.info(); return { front: s.crateFront(), hidden: i.hidden }; });
      say('§6 the chosen sleeve is the front one', pose.front === 0, `crateFront() ${pose.front} after setHighlight(0); not drawn in CRATE at V16: ${pose.hidden.join(', ') || 'nothing'}`);
      // Next: one frame mid-browse, then the ring as it lands; Previous; a jump
      await sc(p, s => s.setHighlight(1)); await sleep(230); await grabTo(p, 'CRATE-browse.png'); await sleep(800);
      const n1 = await sc(p, s => s.crateFront()), b = await sq(); await grabTo(p, 'CRATE-next.png');
      await sc(p, s => s.setHighlight(0)); await sleep(900); const n2 = await sc(p, s => s.crateFront());
      await sc(p, s => s.setHighlight(4)); await sleep(900); const n3 = await sc(p, s => s.crateFront()), c = await sq();
      say('§6 the ring', n1 === 1 && n2 === 0 && n3 === 4 && b.opp <= 0.02 && c.opp <= 0.02 && Math.abs(b.cx - a.cx) < 1 && Math.abs(c.cy - a.cy) < 1, `front ${n1} after Next, ${n2} after Previous, ${n3} after a jump to 4; the front cover's square stands in the same place each time (${b.cx.toFixed(1)}, ${b.cy.toFixed(1)} and ${c.cx.toFixed(1)}, ${c.cy.toFixed(1)} against ${a.cx.toFixed(1)}, ${a.cy.toFixed(1)})`);
      await p.close();
      const r = await open('dark', '&rm=1&shot=CRATE'); await sc(r, s => { s.setFan(true); s.setHighlight(3); });
      const cut = await sc(r, s => s.crateFront()); await sleep(300); await grabTo(r, 'CRATE-reduced.png');
      say('§6 reduced motion', cut === 3, `crateFront() ${cut} in the same task as setHighlight(3) (a cut: CRATE-reduced.png)`); await r.close();
    }
    if (want('rain')) {
      // §7: streaks and rings, no glyph (the weather's own counts of the frame it last laid out; RAIN-V16.png and its 320 px copy)
      const p = await open('dark', '', 1920, 1080, 'rain'); await sleep(2500);
      const file = await grabTo(p, 'RAIN-V16.png'); await sharp(file).resize(320).png().toFile(path.join(dir, 'RAIN-V16-320.png'));
      const w = await sc(p, s => s.info().weather), r = w.rain;
      say('§7 no glyph', r.glyphs === '' && !(await p.evaluate(() => [...document.querySelectorAll('canvas')].length > 1)), `the weather's atlas is gone (info().weather.rain.glyphs '${r.glyphs}'); one canvas in the page; state ${w.state}, awning ${w.awning}`);
      say('§7 counts by layer', r.far >= 150 && r.far <= 200 && r.mid >= 60 && r.mid <= 90 && r.near >= 6 && r.near <= 10, `far ${r.far} (150 to 200), mid ${r.mid} (60 to 90), near ${r.near} (6 to 10) streaks in the frame; one sample of a moving count`);
      say('§7 one slant', r.slant === 7, `every streak is laid along one direction on the frame, ${r.slant} degrees from upright toward the lower right (by construction: one vector for all three layers; not measured from pixels)`);
      say('§7 rings on the pool', r.rings >= 40 && r.rings <= 70, `${r.rings} rings alive on water in view (40 to 70); ${r.splashes} splashes on the awning's roof (10 to 16); ${r.drips} drips falling from the valance`);
      say('§7 frame in rain', null, `${w.quads} quads in one draw call; the scene's own clock ${(await sc(p, s => s.info().frameMs.mean)).toFixed(2)} ms mean (script and GL calls, no GPU wait)`);
      await p.close();
      const q = await open('dark', '&rm=1', 1920, 1080, 'rain'); await sleep(600); const a = await q.evaluate(() => document.querySelector('canvas').toDataURL()); await sleep(700); const b2 = await q.evaluate(() => document.querySelector('canvas').toDataURL());
      say('§7 reduced motion', a === b2, 'two frames 700 ms apart are the same picture: one held still of streaks and rings'); await q.close();
    }
    if (want('awning')) {
      // §8: the drafted build (six frames as one sheet, AWNING-build.png; the segment count every 100 ms), and the lantern under the raised eaves
      const p = await open('dark', '', 1920, 1080, 'rain'); await sleep(1500);
      const segs = []; for (let ms = 0; ms <= 2600; ms += 100) segs.push(await sc(p, (s, ms) => { s.roofAt(ms); return s.info().weather.roof.segments; }, ms));
      const upTo = segs.slice(0, 21), peak = Math.max(...segs);
      say('§8 the drawing', peak >= 44 && upTo.every((n, k) => !k || n >= upTo[k - 1]), `segments every 100 ms: ${segs.join(' ')} (44 or more at its fullest: ${peak}; none lost before 2,000 ms)`);
      const tiles = [];
      for (const ms of [300, 800, 1300, 1800, 2150, 2450]) { await sc(p, (s, ms) => s.roofAt(ms), ms); await sleep(350); const f = await grabTo(p, `AWNING-build-${ms}.png`); tiles.push(await sharp(f).resize(960).png().toBuffer()); }
      await sharp({ create: { width: 2880, height: 1080, channels: 3, background: '#000' } }).composite(tiles.map((input, k) => ({ input, left: (k % 3) * 960, top: Math.floor(k / 3) * 540 }))).png().toFile(path.join(dir, 'AWNING-build.png'));
      await sc(p, s => s.roofAt(null)); await sleep(500);
      const i = await sc(p, s => { const o = s.anchors().objects, w = s.info(), c = w.awningShape?.canopy; return { lMin: o.lanternMin, lMax: o.lanternMax, c, u: innerHeight / 1080, hidden: w.hidden }; });
      if (i.c) { const [nl, nr] = [i.c[3], i.c[2]], x = (i.lMin.x + i.lMax.x) / 2, y = nl.y + (nr.y - nl.y) * (x - nl.x) / (nr.x - nl.x);
        say('§8 the lantern under the valance', i.lMin.y - y >= 16 * i.u || i.lMax.y < y, `the near valance's foot stands at y ${y.toFixed(0)} over the lantern's middle; the lantern's box runs y ${i.lMin.y.toFixed(0)} to ${i.lMax.y.toFixed(0)} (${(i.lMin.y - y).toFixed(0)} px clear; 16u asked, or wholly behind it)`); }
      await grabTo(p, 'AWNING-up.png');
      // run 3: the anchors and the solids the stage reads
      const an = await sc(p, s => { const a = s.anchors(); return { min: a.objects.awningMin, max: a.objects.awningMax, solids: (a.solids ?? []).filter(q => q.name === 'awning').length, old: (a.solids ?? []).filter(q => q.name.startsWith('roof-')).length }; });
      say('§8 awningMin / awningMax and the awning solids', !!an.min && !!an.max && an.solids >= 6 && an.min.x >= 0 && an.min.y >= 0 && an.max.x <= 1920 && an.max.y <= 1080, an.min ? `the awning's box x ${an.min.x.toFixed(0)} to ${an.max.x.toFixed(0)}, y ${an.min.y.toFixed(0)} to ${an.max.y.toFixed(0)} at V16 (whole in the frame); ${an.solids} solids named 'awning' (a box per side of the edge and per pole; the same ${an.old} boxes are still sent as 'roof-eave' / 'roof-post')` : 'no awningMin anchor while the awning stands');
      await p.close();
      // run 3: the outer-face mask (cloth turned away from the lantern), the awning standing whole in clear weather (no streak before it), the lantern held still: no warm or glow pixel on it
      const c = await open('dark', '', 1920, 1080, 'clear'); await sc(c, s => { s.holdLantern(0); s.roofAt(2600); }); await sleep(700);
      const fr = await rawOf(await grabTo(c, 'AWNING-clear.png')), om = await maskOf(c, 'awning-out'), W = fr.info.width, H = fr.info.height; let [mN, warm] = [0, 0];
      for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { const i = y * W + x; if (om.data[i * 3] < 128 || om.data[(i - 2) * 3] < 128 || om.data[(i + 2) * 3] < 128 || om.data[(i - 2 * W) * 3] < 128 || om.data[(i + 2 * W) * 3] < 128) continue; mN++; if (fr.data[i * 3] > fr.data[i * 3 + 1] + 6) warm++; }
      say('§8 no warm or glow on the outer faces', mN > 5000 && warm === 0, `${warm} of ${mN} px of the outer-face mask (the cloth where the face the lens sees is turned away from the lantern; 2 px in from its edge, so the valance's red edge, a mark, is not in it) are of warm or glow hue (red over green by more than 6/255)`);
      const none = await sc(c, s => { s.roofAt(0); return s.anchors().objects.awningMin ?? null; });
      say('§8 no awning anchor while none stands', none === null, `awningMin is ${none === null ? 'absent' : 'present'} with the awning at 0 ms`);
      // run 3: the wipe: frames every 100 ms of the build; the share of the canopy's hull on the frame that differs between neighbours (4% asked; 12% during the wipe, 1,900 to 2,600 ms)
      const hullOf = pts => { const s2 = [...pts].sort((a, b) => a.x - b.x || a.y - b.y), cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), half = l => { const h = []; for (const q of l) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; return [...half(s2), ...half(s2.reverse())]; };
      // (the lens is held at the pose it rests in under the awning: its travel during the build would move every pixel of the frame)
      await sc(c, s => { s.roofAt(2600); const f = s.info().roofFit.pose; s.tryPose(f.c, f.t, f.fov, f.up); s.holdLantern(0); s.roofAt(2600); }); await sleep(300);
      const hp = hullOf(await sc(c, s => s.info().awningShape.canopy)), inH = (x, y) => { let inside = false; for (let i = 0, j = hp.length - 1; i < hp.length; j = i++) if ((hp[i].y > y) !== (hp[j].y > y) && x < (hp[j].x - hp[i].x) * (y - hp[i].y) / (hp[j].y - hp[i].y) + hp[i].x) inside = !inside; return inside; };
      const region = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inH(x, y)) region.push(y * W + x);
      let prev = null; const diffs = [];
      for (let ms = 0; ms <= 2600; ms += 100) { await sc(c, (s, ms) => s.roofAt(ms), ms); await sleep(220); const u2 = await c.evaluate(() => document.querySelector('canvas').toDataURL()), d = (await sharp(Buffer.from(u2.split(',')[1], 'base64')).removeAlpha().raw().toBuffer()); if (prev) { let n = 0; for (const i of region) if (Math.abs(d[i * 3] - prev[i * 3]) + Math.abs(d[i * 3 + 1] - prev[i * 3 + 1]) + Math.abs(d[i * 3 + 2] - prev[i * 3 + 2]) > 18) n++; diffs.push(100 * n / region.length); } prev = d; }
      const before = Math.max(...diffs.slice(0, 19)), during = Math.max(...diffs.slice(19));
      say('§8 frame to frame', before <= 4 && during <= 12, `of the canopy's hull on the frame (${region.length} px) the most that differs between two frames 100 ms apart is ${before.toFixed(1)}% before 1,900 ms (4 asked) and ${during.toFixed(1)}% during the cloth's wipe (12 asked): ${diffs.map(v => v.toFixed(1)).join(' ')}`);
      for (const ms of [2000, 2150, 2300, 2450]) { await sc(c, (s, ms) => s.roofAt(ms), ms); await sleep(300); await grabTo(c, `AWNING-wipe-${ms}.png`); }
      { const ts = []; for (const ms of [2000, 2150, 2300, 2450]) ts.push(await sharp(path.join(dir, `AWNING-wipe-${ms}.png`)).extract({ left: 600, top: 100, width: 1320, height: 560 }).resize(960).png().toBuffer()); await sharp({ create: { width: 1920, height: 816, channels: 3, background: '#000' } }).composite(ts.map((input, k) => ({ input, left: (k % 2) * 960, top: Math.floor(k / 2) * 408 }))).png().toFile(path.join(dir, 'AWNING-wipe.png')); }
      await c.close();
      // run 3: CRATE in rain: the cover square to the lens at 440u, the awning wholly out
      const k = await open('dark', '&shot=CRATE', 1920, 1080, 'rain'); await sc(k, s => { s.setFan(true); s.setHighlight(0); }); await sleep(2500);
      const ci = await sc(k, s => { const o = s.anchors().objects, i = s.info(); return { tl: o.coverTL, tr: o.coverTR, bl: o.coverBL, br: o.coverBR, awn: i.awning, min: o.awningMin ?? null, state: i.weather.state }; });
      const side = Math.hypot(ci.tr.x - ci.tl.x, ci.tr.y - ci.tl.y), tall = Math.hypot(ci.bl.x - ci.tl.x, ci.bl.y - ci.tl.y);
      say('CRATE in rain', Math.abs(side - 440) <= 2 && Math.abs(tall - 440) <= 2 && Math.abs(ci.tl.y - ci.tr.y) < 1 && ci.awn === 'none' && ci.min === null, `weather ${ci.state}: the front cover ${side.toFixed(1)} x ${tall.toFixed(1)} px, its top edge level within ${Math.abs(ci.tl.y - ci.tr.y).toFixed(2)} px (the square pose, not pulled back); the awning is ${ci.awn === 'none' ? 'not drawn (wholly out)' : 'drawn: ' + ci.awn}; frame CRATE-rain.png`);
      await grabTo(k, 'CRATE-rain.png'); await k.close();
      // run 3: on the site's own `/` in rain, with the stage's lettering: the awning whole at V16, V21, V32, its box 32c or more under the bar's row, the lantern under the valance
      for (const [vp, w] of [['V16', 1920], ['V21', 2520], ['V32', 3840]]) {
        const r = await browser.newPage({ viewport: { width: w, height: 1080 }, deviceScaleFactor: 1, colorScheme: 'dark' });
        await r.goto('http://localhost:3000/'); await r.waitForFunction(() => window.__nd?.scene, null, { timeout: 90000 }); await sleep(3600);
        await r.evaluate(() => window.__nd.scene.setWeather('rain', { instant: true })); await sleep(2200);
        const q = await r.evaluate(() => { const s = window.__nd.scene, o = s.anchors().objects, row = Math.max(0, ...[...document.querySelectorAll('[data-bar-word]')].map(n => n.getBoundingClientRect()).filter(b => b.width > 0 && b.top < 200).map(b => b.bottom)); return { min: o.awningMin ?? null, max: o.awningMax ?? null, row, lMin: o.lanternMin, lMax: o.lanternMax, w: innerWidth, h: innerHeight, state: document.querySelector('[data-nd-stage]').dataset.weather }; });
        await r.screenshot({ path: path.join(dir, `RAIN-site-${vp}.png`) });
        const whole = q.min && q.min.x >= 0 && q.min.y >= 0 && q.max.x <= q.w && q.max.y <= q.h;
        say(`§8 ${vp} on /: the awning whole and clear of the bar's row`, !!whole && q.row > 0 && q.min.y - q.row >= 32, q.min ? `weather ${q.state}; the awning's box x ${q.min.x.toFixed(0)} to ${q.max.x.toFixed(0)}, y ${q.min.y.toFixed(0)} to ${q.max.y.toFixed(0)} of ${q.w} x ${q.h}; the bar's words end at y ${q.row.toFixed(0)}: ${(q.min.y - q.row).toFixed(0)} px clear (32c asked); the lantern's box y ${q.lMin.y.toFixed(0)} to ${q.lMax.y.toFixed(0)}` : `weather ${q.state}: no awningMin anchor`);
        await r.close();
      }
    }
    if (want('cuts')) {
      // nothing cut at V16, V21, V32 in MAIN, CRATE, DECK and ASK (from the anchors; the figure's box in ASK)
      for (const [vp, w] of [['V16', 1920], ['V21', 2520], ['V32', 3840]]) for (const shot of ['MAIN', 'CRATE', 'DECK', 'ASK']) {
        const p = await open('dark', `&rm=1&shot=${shot}${shot === 'DECK' ? '&record=0' : ''}`, w, 1080);
        if (shot === 'CRATE') await sc(p, s => { s.setFan(true); s.setHighlight(5); });
        if (shot === 'ASK') await sc(p, s => s.setAsk(true, { over: null, instant: true }));
        await sleep(600);
        let c = await cutOf(p);
        if (shot === 'ASK') c += await sc(p, s => { const o = s.anchors().objects; return ' figure:' + (o.figureMin.x < 0 || o.figureMin.y < 0 || o.figureMax.x > innerWidth || o.figureMax.y > innerHeight ? 'CUT' : 'whole'); });
        say(`${vp} ${shot}: nothing cut`, !c.includes('CUT'), c);
        if (vp !== 'V16' && shot !== 'MAIN') await grabTo(p, `${shot}-${vp}.png`);
        await p.close();
      }
    }
    if (want('light')) {
      // run 3: the light theme once over: MAIN, CRATE, DECK, ASK ready and a rain still, and the five as one sheet (LIGHT-sheet.png, 960 px a frame)
      const tiles = [];
      for (const [name, q, weather, set, wait] of [['MAIN', '&rm=1', 'clear', null, 600], ['CRATE', '&shot=CRATE', 'clear', s => { s.setFan(true); s.setHighlight(0); }, 1200], ['DECK', '&rm=1&shot=DECK&record=2', 'clear', null, 600], ['ASK', '&shot=ASK', 'clear', s => s.setAsk(true, { over: null, instant: true }), 1500], ['RAIN', '', 'rain', null, 2800]]) {
        const p = await open('light', q, 1920, 1080, weather); if (set) await sc(p, set); await sleep(wait);
        const file = await grabTo(p, `LIGHT-${name}.png`); tiles.push(await sharp(file).resize(960).png().toBuffer());
        if (name === 'ASK') {
          // the figure standing out from its field by day: its head's median fragment against the wall 1.4 H beside it
          const i = await sc(p, s => { const o = s.anchors().objects; return { min: o.figureMin, max: o.figureMax }; }), f = await rawOf(file), m = await maskOf(p, 'marks'), W = f.info.width, Hh = (i.max.y - i.min.y) / 4.6, fr = [], fl = [];
          for (let y = Math.round(i.min.y + 0.3 * Hh); y < i.min.y + 0.7 * Hh; y++) for (let x = Math.round(i.min.x); x < i.max.x; x++) if (m.data[(y * W + x) * 3] > 127) fr.push(lum(f.data, (y * W + x) * 3));
          for (let y = Math.round(i.min.y + 0.2 * Hh); y < i.min.y + 1.2 * Hh; y += 3) for (const x of [Math.round(i.min.x - 1.4 * Hh), Math.round(i.max.x + 1.4 * Hh)]) if (x > 0 && x < W) fl.push(lum(f.data, (y * W + x) * 3));
          fr.sort((a, b) => a - b); fl.sort((a, b) => a - b);
          say('light theme: the figure on its field', null, `by day the head's median fragment stands ${ratio(fr[fr.length >> 1] ?? 0, fl[fl.length >> 1] ?? 0).toFixed(2)}:1 against the wall 1.4 H beside it (no number is asked of the day: 6:1 is asked by night)`);
        }
        if (name === 'RAIN') { const w = await sc(p, s => s.info().weather); say('light theme: rain', w.rain.far > 100 && w.rain.mid > 40, `state ${w.state}; far ${w.rain.far}, mid ${w.rain.mid}, near ${w.rain.near} streaks, ${w.rain.rings} rings (their tone against the day's ground is for the eye: LIGHT-RAIN.png)`); }
        await p.close();
      }
      await sharp({ create: { width: 2880, height: 1080, channels: 3, background: '#000' } }).composite(tiles.map((input, k) => ({ input, left: (k % 3) * 960, top: Math.floor(k / 3) * 540 }))).png().toFile(path.join(dir, 'LIGHT-sheet.png'));
    }
    if (want('cost')) {
      // run 3: the frame's whole cost in four states, three runs of 40 baked prints each with a 1 px read-back (the read-back waits for the GPU, so
      // whatever else works on the GPU is in the number: its load is read from nvidia-smi and named in every line)
      const gpu = () => { try { const cp = require('child_process'), u = cp.execSync('nvidia-smi --query-gpu=utilization.gpu --format=csv,noheader,nounits').toString().trim(), top = cp.execSync('nvidia-smi pmon -c 1').toString().split(/\r?\n/).map(l => l.trim().split(/\s+/)).filter(c => +c[3] > 20).map(c => `${c[c.length - 1]} ${c[3]}%`).join(', '); return `${u}%${top ? ' (' + top + ')' : ''}`; } catch { return 'unknown'; } };
      const time = (p, on) => p.evaluate(on => { const s = window.__feedScene.scene, gl = document.querySelector('canvas').getContext('webgl2'), t = [], px = new Uint8Array(4); for (let i = 0; i < 40; i++) { const t0 = performance.now(); s.mirror(on); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - t0); } t.sort((a, b) => a - b); return { med: t[20], p95: t[37] }; }, on);
      for (const [name, q, weather, set] of [['MAIN clear', '', 'clear', null], ['MAIN rain, awning up', '', 'rain', null], ['CRATE', '&shot=CRATE', 'clear', s => { s.setFan(true); s.setHighlight(0); }], ['ASK ready', '&shot=ASK', 'clear', s => s.setAsk(true, { over: null, instant: true })]]) {
        const p = await open('dark', q, 1920, 1080, weather); if (set) await sc(p, set); await sleep(2500);
        const load = gpu(), runs = []; for (let k = 0; k < 3; k++) { runs.push(await time(p, true)); await sleep(300); }
        const off = await time(p, false), calls = await sc(p, s => s.info().calls), own = await sc(p, s => s.info().frameMs);
        say(`frame cost at V16, dark: ${name}`, Math.max(...runs.map(r => r.med)) <= 16.7, `median ${runs.map(r => r.med.toFixed(1)).join(', ')} ms and p95 ${runs.map(r => r.p95.toFixed(1)).join(', ')} over three runs of 40 baked prints with a 1 px read-back (median 16.7 or less asked); without the mirror image ${off.med.toFixed(1)} / ${off.p95.toFixed(1)}; ${JSON.stringify(calls)} draw calls; script and GL calls alone ${own.mean.toFixed(2)} ms mean, ${own.p95.toFixed(2)} p95; GPU load from other work as the page was measured: ${load}`);
        await p.close();
      }
    }
    if (want('theme')) {
      // run 3: a theme change while Arrive runs (a rebuild of the scene): the stage's busy must come to match the scene's, in both orders
      for (const [from, to] of [['dark', 'light'], ['light', 'dark']]) {
        const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, colorScheme: from });
        p.on('pageerror', e => errors.push(String(e)));
        await p.goto('http://localhost:3000/');
        const mid = await p.waitForFunction(() => window.__nd?.scene?.busy?.() && document.querySelector('[data-nd-stage]')?.dataset.busy === 'true', null, { timeout: 90000, polling: 16 }).then(() => true, () => false);
        await p.evaluate(t => { document.documentElement.dataset.theme = t; }, to);
        await sleep(5000);
        const s = await p.evaluate(() => { const r = document.querySelector('[data-nd-stage]'); return { dom: r.dataset.busy, scene: window.__nd.scene.busy(), shot: r.dataset.shot, theme: document.documentElement.dataset.theme }; });
        const c = await p.evaluate(() => window.__nd.scene.anchors().objects.crate); await p.mouse.move(c.x, c.y); await sleep(200); await p.mouse.click(c.x, c.y); await sleep(2500);
        const after = await p.evaluate(() => document.querySelector('[data-nd-stage]').dataset.shot + ' ' + location.search);
        say(`theme change during Arrive (${from} to ${to})`, mid && s.dom !== 'true' && s.scene === false && after.startsWith('CRATE'), `the change was made ${mid ? 'while the stage said busy' : 'WITHOUT catching Arrive busy'}; 5 s later the stage says data-busy="${s.dom}", scene.busy() ${s.scene}, shot ${s.shot}, theme ${s.theme}; a click on the crate after it: ${after}`);
        await p.close();
      }
    }
    if (want('road')) await road(browser, dir, say, errors);
  } finally { await browser.close(); }
  for (const e of [...new Set(errors)]) say('page error', false, e.slice(0, 300));
  fs.appendFileSync(path.join(dir, 'checks.txt'), `-- ${new Date().toISOString()} --only=${only.join(',') || 'all'}\n` + lines.join('\n') + '\n');
}


// Run B, step B5 (direction 04 amendments 03 and 04, scene side): `--b5 [--only=sleeve,tea,faults,book,look,r4,r5,road]` -> captures/b5-scene/.
// Harness frames (canvas only, `labels=0&weather=clear`) unless a part says otherwise. One line per test, appended to checks.txt.
async function b5() {
  const dir = path.resolve(__dirname, '../captures/b5-scene'); fs.mkdirSync(dir, { recursive: true });
  const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').slice(k.length + 3), only = arg('only').split(',').filter(Boolean), want = k => !only.length || only.includes(k);
  const lines = [], say = (name, ok, note) => { const l = `${ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'} ${name}: ${note}`; lines.push(l); console.log(l); };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const errors = [];
  const open = async (theme, q = '', w = 1920, h = 1080, weather = 'clear') => {
    const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: 'dark' });
    p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto(`http://localhost:3000/v4-scene?labels=0&weather=${weather}&theme=${theme}${q}`);
    await p.waitForFunction(() => window.__feedScene?.ready, null, { timeout: 90000 });
    await sleep(900);
    return p;
  };
  const grabTo = async (p, file) => { const url = await p.evaluate(() => document.querySelector('canvas').toDataURL()); fs.writeFileSync(path.join(dir, file), Buffer.from(url.split(',')[1], 'base64')); return path.join(dir, file); };
  const small = file => sharp(file).resize(320).png().toFile(file.replace(/\.png$/, '-320.png'));
  const sc = (p, fn, a) => p.evaluate(`(${fn})(window.__feedScene.scene, ${JSON.stringify(a ?? null)})`);
  const rawOf = async file => sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const NAMES = ['crate', 'deck', 'gourd', 'tea', 'lantern'];
  const cutOf = p => p.evaluate(names => { const s = window.__feedScene.scene, o = s.anchors().objects, i = s.info(), drawn = i.crateDrawn !== false, hid = i.hidden ?? []; return names.map(n => { const a = o[n + 'Min'], b = o[n + 'Max']; if ((n === 'crate' && !drawn) || hid.includes(n)) return n + ':not drawn'; const inX = b.x > 0 && a.x < innerWidth, inY = b.y > 0 && a.y < innerHeight; return !(inX && inY) ? n + ':out' : a.x < 0 || b.x > innerWidth || a.y < 0 || b.y > innerHeight ? n + ':CUT' : n + ':whole'; }).join(' '); }, NAMES);
  // frames of a change in flight, by the wall clock: each named by the ms it was taken at
  const seq = async (p, name, start, ms, every) => {
    const sub = path.join(dir, name); fs.mkdirSync(sub, { recursive: true });
    await p.evaluate(`(${start})(window.__feedScene.scene); window.__t0 = performance.now()`);
    const got = [];
    for (let k = 0; ; k++) {
      const r = await p.evaluate(async at => { while (performance.now() - window.__t0 < at) await new Promise(f => requestAnimationFrame(f)); await new Promise(f => requestAnimationFrame(f)); return { t: Math.round(performance.now() - window.__t0), url: document.querySelector('canvas').toDataURL() }; }, k * every);
      fs.writeFileSync(path.join(sub, `${String(r.t).padStart(4, '0')}ms.png`), Buffer.from(r.url.split(',')[1], 'base64')); got.push(r.t);
      if (r.t >= ms) break;
    }
    return got;
  };
  try {
    if (want('sleeve')) {
      // §1: the sleeve view at rest (part 1), V16 dark; its 320 px copy; the two squares from the anchors
      const p = await open('dark', '&rm=1&record=2&shot=SLEEVE&band=0');
      say('renderer', null, await sc(p, s => s.info().renderer));
      const file = await grabTo(p, 'SLEEVE-V16-dark.png'); await small(file);
      const o = await sc(p, s => s.anchors().objects), inf = await sc(p, s => s.info());
      const sq = (a, b) => `${(b.x - a.x).toFixed(1)} x ${(b.y - a.y).toFixed(1)} at ${a.x.toFixed(0)}, ${a.y.toFixed(0)}`;
      const lTop = o.insertMin.y - o.sleeveMin.y, lLeft = o.insertMin.x - o.sleeveMin.x;
      // (amendment 05 §2: the L is gone: `sleeve*` equal `insert*`, the back panel at rest)
      say('§1 squares from the anchors (amendment 05: one box, no L)', Math.abs((o.sleeveMax.x - o.sleeveMin.x) - (o.sleeveMax.y - o.sleeveMin.y)) < 0.5 && Math.abs((o.insertMax.x - o.insertMin.x) - (o.insertMax.y - o.insertMin.y)) < 0.5 && Math.abs(lTop) < 0.01 && Math.abs(lLeft) < 0.01, `sleeve ${sq(o.sleeveMin, o.sleeveMax)}; insert ${sq(o.insertMin, o.insertMax)}; the L's strips ${lTop.toFixed(0)}u over, ${lLeft.toFixed(0)}u left (90 asked); both ride the lens (0 degrees by construction)`);
      // the drawn squares against the anchors: the insert's flat hex inside its box, the cover inside the sleeve's
      { const f = await rawOf(file), at = (x, y) => { const i = (Math.round(y) * f.info.width + Math.round(x)) * 3; return [f.data[i], f.data[i + 1], f.data[i + 2]]; }; const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
        const pts = [[o.insertMin.x + 8, o.insertMin.y + 8], [o.insertMax.x - 8, o.insertMax.y - 8], [(o.insertMin.x + o.insertMax.x) / 2, (o.insertMin.y + o.insertMax.y) / 2], [o.insertMin.x + 8, o.insertMax.y - 8]].map(q => hex(at(...q)));
        say('§1 the insert is one flat hex', pts.every(h => h === inf.sleeve.sheetHex.toUpperCase()), `four points inside insertMin/Max read ${[...new Set(pts)].join(', ')}; the sheet's hex is ${inf.sleeve.sheetHex}`); }
      say('§1 R at part 1 (V16)', !(await cutOf(p)).includes('not drawn'), `(r26, his point 7: every object drawn, one may run off the frame's edge; none cut was asked before) ${await cutOf(p)}; arc ${inf.sleeve.arc} degrees; plinth ${(o.plinthR.x - o.plinthL.x).toFixed(0)}u wide (355 to 375 asked); crate's left edge ${o.crateMin.x.toFixed(0)}u (1,000 or more asked)`);
      await sc(p, s => s.setBand(4)); await sleep(300);
      await grabTo(p, 'SLEEVE-V16-dark-part5.png');
      const i5 = await sc(p, s => s.info());
      say('§1 R at part 5 (V16)', !(await cutOf(p)).includes('not drawn'), `(r26, his point 7: every object drawn) ${await cutOf(p)}; arc ${i5.sleeve.arc} degrees`);
      await sc(p, s => s.setBand(2)); await sleep(300); await grabTo(p, 'SLEEVE-V16-dark-part3.png');
      await p.close();
      for (const [theme, w, tag] of [['light', 1920, 'V16-light'], ['dark', 2560, 'V21-dark'], ['dark', 3840, 'V32-dark'], ['light', 2560, 'V21-light'], ['light', 3840, 'V32-light']]) {
        const q = await open(theme, '&rm=1&record=2&shot=SLEEVE&band=0', w, 1080);
        await grabTo(q, `SLEEVE-${tag}.png`);
        const c1 = await cutOf(q); await sc(q, s => s.setBand(4)); await sleep(300); const c5 = await cutOf(q);
        const oo = await sc(q, s => s.anchors().objects);
        say(`§1 nothing cut in R (${tag})`, !c1.includes('not drawn') && !c5.includes('not drawn'), `(r26, his point 7: nothing is removed: every object drawn, one may run off the frame's edge) part 1: ${c1}; part 5: ${c5}; crate to the insert ${(oo.crateMin.x - oo.insertMax.x).toFixed(0)}u (64 asked past V16)`);
        await q.close();
      }
    }
    // (run 2: amendment 05 §4 replaced these tests: `book` takes the opening, the change and the closing on the scene's own clock. This part runs only when named.)
    if (only.includes('sleeveseq')) {
      // the opening from CRATE, frame by frame; the insert's box always touches the sleeve's
      const p = await open('dark', '&shot=CRATE');
      await sc(p, s => { s.setFan(true); s.setHighlight(2); }); await sleep(900);
      const boxes = [];
      const got = await seq(p, 'SEQ-sleeve-open', s => { s.setState({ view: 'desk', record: 2 }); s.setFan(false); s.setHighlight(null); s.setBand(0); s.setShot('SLEEVE'); }, 2400, 100);
      say('SEQ-sleeve-open', null, `${got.length} frames at ${got.join(', ')} ms (wall clock)`);
      const busy = await sc(p, s => ({ busy: s.busy(), home: s.insertHome(), info: s.info().sleeve }));
      say('§1 the opening ends at rest', !busy.busy && busy.home && busy.info.phase === 'home', `busy ${busy.busy}, insertHome ${busy.home}, phase ${busy.info.phase} after ${got[got.length - 1]} ms`);
      // the slide alone, sampled without a frame: every 20 ms the two boxes
      await sc(p, s => { s.setShot('CRATE'); s.setFan(true); s.setHighlight(2); s.setState({ view: 'crate', record: null }); }); await sleep(1600);
      const tr = await p.evaluate(async () => { const s = window.__feedScene.scene; s.setState({ view: 'desk', record: 2 }); s.setFan(false); s.setHighlight(null); s.setBand(0); s.setShot('SLEEVE'); const t0 = performance.now(), out = []; let done = null; while (performance.now() - t0 < 2600) { await new Promise(f => requestAnimationFrame(f)); const i = s.info().sleeve; out.push([Math.round(performance.now() - t0), i.phase, ...i.boxU.sleeve.map(Math.round), ...i.boxU.insert.map(Math.round)]); if (done === null && !s.busy()) done = Math.round(performance.now() - t0); } return { out, done }; });
      const apart = tr.out.filter(r => r[1] === 'slide' && (r[5] > r[2] + r[4] || r[5] + r[7] < r[2] || r[6] > r[3] + r[4] || r[6] + r[7] < r[3]));
      say('§1 the insert always touches the sleeve in the slide', apart.length === 0, `${tr.out.filter(r => r[1] === 'slide').length} sampled frames of the slide, ${apart.length} with the two boxes apart; busy fell at ${tr.done} ms (2,020 asked)`);
      await sleep(300);
      const part = await seq(p, 'SEQ-part', s => s.setBand(2), 600, 120);
      say('SEQ-part (1 to 3)', null, `${part.length} frames at ${part.join(', ')} ms; arc now ${(await sc(p, s => s.info().sleeve.arc)).toFixed(2)} degrees (0 asked at part 3)`);
      const nxt = await seq(p, 'SEQ-record-next', s => { s.setState({ view: 'desk', record: 3 }); s.setBand(0); }, 1800, 150);
      const after = await sc(p, s => ({ busy: s.busy(), i: s.info().sleeve, front: s.info().crateFront }));
      say('§1 next record', !after.busy && after.i.record === 3 && after.i.phase === 'home', `${nxt.length} frames to ${nxt[nxt.length - 1]} ms; record ${after.i.record}, phase ${after.i.phase}, the crate's front sleeve ${after.front} (1,400 asked; built at 1,600: PROGRESS)`);
      const back = await seq(p, 'SEQ-sleeve-crate', s => { s.setState({ view: 'crate', record: null }); s.setFan(true); s.setHighlight(3); s.setShot('CRATE'); }, 1000, 120);
      const home = await sc(p, s => ({ shot: s.info().shot, i: s.info().sleeve, front: s.info().crateFront, busy: s.busy() }));
      say('§1 back to the crate', home.shot === 'CRATE' && home.i.phase === 'none' && home.front === 3, `${back.length} frames; shot ${home.shot}, phase ${home.i.phase}, front ${home.front}, busy ${home.busy}`);
      await p.close();
      // reduced motion: one cut each way
      const q = await open('dark', '&rm=1&shot=CRATE');
      const cut = await q.evaluate(() => { const s = window.__feedScene.scene; s.setState({ view: 'desk', record: 1 }); s.setBand(0); s.setShot('SLEEVE'); return { busy: s.busy(), home: s.insertHome(), phase: s.info().sleeve.phase }; });
      say('§1 reduced motion: a cut', !cut.busy && cut.home && cut.phase === 'home', `in the same task: busy ${cut.busy}, insertHome ${cut.home}, phase ${cut.phase}`);
      await q.close();
    }
    if (want('tea')) await tea6(browser, dir, say, errors);
    if (want('faults')) {
      // run 3, three faults the stage measured in `setContact` (each line fails without its fix in feed-scene.ts)
      const p = await open('dark', '');
      const f1 = await p.evaluate(async () => { const s = window.__feedScene.scene; s.setContact(true); await new Promise(r => setTimeout(r, 1250)); const mid = s.info().contact.phase; s.setContact(true, { instant: true }); return { mid, phase: s.info().contact.phase, busy: s.busy(), shot: s.info().shot }; });
      say('run 3 B1 a key during the card\'s flight', f1.phase === 'handed' && !f1.busy && f1.shot === 'CONTACT', `at 1,250 ms the phase was ${f1.mid}; after setContact(true, { instant: true }), in the same task: phase ${f1.phase}, busy ${f1.busy}, shot ${f1.shot} (handed, false, CONTACT asked)`);
      const f2 = await p.evaluate(async () => { const s = window.__feedScene.scene; s.setTheme('light'); const a = { phase: s.info().contact.phase, busy: s.busy(), shot: s.info().shot }; await new Promise(r => setTimeout(r, 400)); return { ...a, later: s.info().contact.phase, busy2: s.busy() }; });
      say('run 3 B2 Night to Day with the card open', f2.phase === 'handed' && !f2.busy && f2.shot === 'CONTACT' && f2.later === 'handed' && !f2.busy2, `after setTheme, in the same task: phase ${f2.phase}, busy ${f2.busy}, shot ${f2.shot}; 400 ms on: phase ${f2.later}, busy ${f2.busy2} (handed and not busy asked: no flight is played again)`);
      await p.close();
      const q = await open('dark', '&record=2&shot=SLEEVE&band=0');
      await q.waitForFunction(() => window.__feedScene.scene.insertHome(), null, { timeout: 8000 });
      const f3 = await q.evaluate(async () => { const s = window.__feedScene.scene; s.setContact(true, { instant: true }); const open = s.info().shot; s.setContact(false); const t0 = performance.now(); let home = null; while (performance.now() - t0 < 2600 && home === null) { await new Promise(r => requestAnimationFrame(r)); if (s.insertHome()) home = Math.round(performance.now() - t0); } return { open, home, shot: s.info().shot, phase: s.info().sleeve.phase }; });
      say('run 3 B3 back to the sleeve view after contact', f3.open === 'CONTACT' && f3.home !== null && f3.home <= 1100 && f3.shot === 'SLEEVE', `contact opened (${f3.open}) from the sleeve view at rest, then closed: insertHome() true again at ${f3.home ?? 'never in 2,600'} ms (1,100 or less asked); shot ${f3.shot}, phase ${f3.phase}`);
      await q.close();
    }
    if (want('book')) await book5(browser, dir, say, errors, arg('seq').split(',').filter(Boolean));
    if (want('look')) {
      // run 2, items C to H: MAIN at rest and what a stranger is asked about, as few sheets as will do: LOOK-jade (the disc and the gourd at 200% beside the
      // owner's photograph), LOOK-main (MAIN, its 320 px copy at 3x, the stems and the water at 100%), LOOK-tea (the tea view and its 320 px copy at 3x)
      const row = async (tiles, out, h) => { const bufs = await Promise.all(tiles.map(t => sharp(t).resize({ height: h }).png().toBuffer({ resolveWithObject: true }))); let x = 0; const comp = bufs.map(b => { const c = { input: b.data, left: x, top: 0 }; x += b.info.width + 8; return c; }); await sharp({ create: { width: x - 8, height: h, channels: 3, background: '#000' } }).composite(comp).png().toFile(out); };
      const cut = (file, a, b, pad) => { const l = Math.max(0, Math.round(a.x - pad)), t = Math.max(0, Math.round(a.y - pad)); return sharp(file).extract({ left: l, top: t, width: Math.min(1920 - l, Math.round(b.x - a.x + 2 * pad)), height: Math.min(1080 - t, Math.round(b.y - a.y + 2 * pad)) }).png().toBuffer(); };
      for (const theme of arg('theme') ? [arg('theme')] : ['dark', 'light']) {
        const p = await open(theme, '&rm=1');
        say('renderer', null, await sc(p, s => s.info().renderer));
        const file = await grabTo(p, `MAIN-V16-${theme}.png`); await small(file);
        const o = await sc(p, s => s.anchors().objects);
        const disc = await cut(file, { x: o.platter.x - 150, y: o.platter.y - 70 }, { x: o.platter.x + 150, y: o.platter.y + 70 }, 16), gourd = await cut(file, o.gourdMin, o.gourdMax, 14);
        await row([disc, gourd, path.resolve(__dirname, '../refs/owner/d09-2-jade-vinyl-material.png')], path.join(dir, `LOOK-jade-${theme}.png`), 520);
        const water = await cut(file, { x: 560, y: 760 }, { x: 1500, y: 1070 }, 0);
        await row([file, await sharp(file).resize(320).resize(960, null, { kernel: 'nearest' }).png().toBuffer()], path.join(dir, `LOOK-main-${theme}.png`), 760);
        await row([water], path.join(dir, `LOOK-water-${theme}.png`), 760); // (r26: the three real stems are removed by the owner's direction 13, point 9: the sheet was LOOK-stems-water)
        // run 3: L2 on the scene's own masks (the slab's top by part id, and its unshadowed part), not on token classification, which took its brightest window on the wall
        await sc(p, s => s.mask('slab')); const mSlab = await grabTo(p, `L2-slab-${theme}.png`); await sc(p, s => s.mask('slab-lit')); const mLit = await grabTo(p, `L2-slab-lit-${theme}.png`); await sc(p, s => s.mask(false));
        await p.close();
        const q = await open(theme, '&rm=1&shot=TEA');
        const tf = await grabTo(q, `TEA-V16-${theme}.png`); if (theme === 'dark') await small(tf);
        await row([tf, await sharp(tf).resize(320).resize(960, null, { kernel: 'nearest' }).png().toBuffer()], path.join(dir, `LOOK-tea-${theme}.png`), 760);
        await q.close();
        // L2 (rubric H3, 3:1 or less) by capture-v4/lamp.cjs on this canvas frame of MAIN (no DOM over it)
        const l2 = (await require('../capture-v4/lamp.cjs').measure(file, path.join(dir, `L2-${theme}-out.png`), theme, { masks: { slab: mSlab, 'slab-lit': mLit } })).lines.join('\n');
        const ab = Number((l2.match(/A:B = ([\d.]+):1/) || [])[1]), clip = (l2.match(/Clipping: (.+)/) || [])[1] || '?';
        say(`L2 the lamp (${theme})`, ab > 0 && ab <= 3 && (theme !== 'dark' || (ab >= 2.2 && ab <= 2.7)), `A:B = ${ab}:1 on the scene's slab masks (3:1 or less asked; by night amendment 03 §4 aims at 2.2 to 2.7); ${clip}`);
      }
    }
    if (want('r4')) {
      // run 4 (amendment 02 §3 and §4 as carried by 03 §6; 03 §4's table; 03 §5b): the lantern's shape, the front cover, the sleds, the water, the materials,
      // rain, and the light theme once over. Sheets: R4-main-sheet.png, R4-materials.png, R4-rain-MAIN.png, R4-light-sheet.png, R4-ask-lantern.png
      const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, L = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
      const tile = async (file, c, sc2 = 2) => sharp(await sharp(file).extract({ left: Math.max(0, Math.round(c[0])), top: Math.max(0, Math.round(c[1])), width: Math.round(c[2]), height: Math.round(c[3]) }).png().toBuffer()).resize(Math.round(c[2] * sc2)).png().toBuffer();
      const rows = async (list, out, h) => { const bufs = await Promise.all(list.map(t => sharp(t).resize({ height: h }).png().toBuffer({ resolveWithObject: true }))); let x = 0; const comp = bufs.map(bf => { const c = { input: bf.data, left: x, top: 0 }; x += bf.info.width + 8; return c; }); await sharp({ create: { width: x - 8, height: h, channels: 3, background: '#303030' } }).composite(comp).png().toFile(out); };
      // the lantern from a frame: its shade is the warm pixels in its box above the tassel; core mean : limb ring mean, and the ribs crossed on its middle row
      const lanternOf = async (file, o) => { const f = await rawOf(file), at = (x, y) => { const i = (y * f.info.width + x) * 3; return [f.data[i], f.data[i + 1], f.data[i + 2]]; };
        const x0 = Math.floor(o.lantern.x - 0.42 * (o.lanternMax.x - o.lanternMin.x)), x1 = Math.ceil(o.lantern.x + 0.42 * (o.lanternMax.x - o.lanternMin.x)), y0 = Math.floor(o.lanternMin.y), yT = Math.round(o.lanternMin.y + 0.62 * (o.lanternMax.y - o.lanternMin.y)); let a = 1e9, b = 0, t = 1e9, u = 0;
        for (let y = y0; y < yT; y++) for (let x = x0; x < x1; x++) { const c = at(x, y); if (c[0] > c[1] + 30 && c[0] > 60) { a = Math.min(a, x); b = Math.max(b, x); t = Math.min(t, y); u = Math.max(u, y); } }
        const cx = (a + b) / 2, cy = (t + u) / 2, rx = (b - a) / 2, ry = (u - t) / 2; let core = [0, 0], limb = [0, 0];
        for (let y = t; y <= u; y++) for (let x = a; x <= b; x++) { const c = at(x, y); if (!(c[0] > c[1] + 30 && c[0] > 60)) continue; const r = Math.hypot((x - cx) / rx, (y - cy) / ry), rc = Math.hypot((x - cx) / rx, (y - cy - 0.16 * ry) / ry); if (rc < 0.3) { core[0] += L(c); core[1]++; } if (r > 0.82) { limb[0] += L(c); limb[1]++; } }
        const row = []; for (let x = a; x <= b; x++) row.push(L(at(x, Math.round(cy)))); let ribs = 0; for (let k = 3; k < row.length - 3; k++) if (row[k] < 0.9 * row[k - 2] && row[k] < 0.9 * row[k + 2] && row[k] <= row[k - 1] && row[k] < row[k + 1]) ribs++;
        return { ratio: (core[0] / core[1] + 0.05) / (limb[0] / limb[1] + 0.05), ribs, box: [a, t, b, u] }; };
      const p = await open('dark', '&rm=1');
      say('renderer', null, await sc(p, s => s.info().renderer));
      const file = await grabTo(p, 'R4-MAIN-V16-dark.png'); await small(file);
      const o = await sc(p, s => s.anchors().objects), f = await rawOf(file), at = (x, y) => { const i = (Math.round(y) * f.info.width + Math.round(x)) * 3; return [f.data[i], f.data[i + 1], f.data[i + 2]]; };
      const lan = await lanternOf(file, o);
      say('02 §3 the lantern (MAIN): core to limb, ribs', lan.ratio >= 1.8 && lan.ribs === 0, `core mean to limb-ring mean ${lan.ratio.toFixed(2)}:1 (1.8 or more asked: not a flat shape); ${lan.ribs} rib crossings found inside its middle row (r26, the owner's direction 13, point 4, "the lines on the lantern make it less realistic": none asked; seven were asked on the near face before; run 5: twenty-four meridians are built, twelve ruled: of sixteen two of the seven stood in the limb's dark red); shade ${lan.box.join(', ')}`);
      // the front cover: its paper (the palest tenth of its face) against the painter's sheet, and its lettering (the darkest twentieth)
      { const xs = [o.sleeveL.x, o.sleeveR.x], top = o['sleeveTop-0'].y, foot = Math.min(o.sleeveL.y, o.sleeveR.y), px = []; for (let y = Math.round(top + 30); y < foot - 12; y += 2) for (let x = Math.round(xs[0] + 14); x < xs[1] - 14; x += 2) px.push(at(x, y)); px.sort((m, n) => L(m) - L(n));
        const paper = px[Math.floor(px.length * 0.9)], ink = px[Math.floor(px.length * 0.05)], sheet = [0xCF, 0xCB, 0xB8], bed = [0x0A, 0x13, 0x10], lvl = paper.reduce((m, v, k) => m + (v - bed[k]) / (sheet[k] - bed[k]), 0) / 3, cr = (L(paper) + 0.05) / (L(ink) + 0.05);
        const dm = o.platter, disc = []; for (let y = -30; y <= 30; y += 3) for (let x = -90; x <= 90; x += 3) disc.push(L(at(dm.x + x, dm.y + y))); const mean = a2 => a2.reduce((m, v) => m + v, 0) / a2.length;
        say('02 §4 the front cover (MAIN, dark)', lvl >= 0.45 && lvl <= 0.6 && cr >= 4.5, `paper #${paper.map(v => v.toString(16).padStart(2, '0')).join('')} stands ${lvl.toFixed(2)} of the way from bed to the painter's sheet (0.45 to 0.55 asked), lettering to paper ${cr.toFixed(2)}:1 (4.5 or more asked); the cover's mean ${(mean(px.map(L)) / mean(disc)).toFixed(2)} of the disc's (0.6 or less asked)`); }
      // the sleds' two tones (exact tokens below the table's front edge), the lantern's path (warm runs on the water in one column), the dark's hold
      { let shade = 0, ink = 0; const y0 = Math.round(o.tableL.y); for (let y = y0; y < 1000; y++) for (let x = 380; x < 1500; x++) { const c = at(x, y); if (c[0] === 0x1B && c[1] === 0x2A && c[2] === 0x24) shade++; if (c[0] === 4 && c[1] === 8 && c[2] === 7) ink++; }
        say('02 §4 the sleds in two tones', shade > 300 && ink > 300, `${shade} px of topShade (1.26:1 over bed by arithmetic; 1.25 to 1.35 asked) and ${ink} px of ink on and under the sleds; material tag legL / legR: blackened steel`);
        const runs = []; for (let y = y0 + 20; y < 1080; y++) { let n = 0; for (let x = Math.round(o.lantern.x - 160); x < o.lantern.x + 160; x++) { const c = at(x, y); if (c[0] > c[1] + 12) n++; } if (n > 8) { const l = runs[runs.length - 1]; if (l && y - l[1] <= 1) l[1] = y; else runs.push([y, y]); } }
        say('03 §5b (1) the lantern\'s path on the water', runs.length >= 5 && runs.length <= 9, `${runs.length} separate level runs of warm in the lantern's column under the table (5 to 9 asked), each ${runs.map(r => r[1] - r[0] + 1).join(', ')}u deep (2 to 6 asked)`);
        let sum = 0, n = 0; for (let y = Math.round(1080 * 0.88); y < 1080; y += 2) for (let x = 0; x < 1920; x += 2) { sum += L(at(x, y)); n++; } const bedL = L([0x0A, 0x13, 0x10]);
        say('03 §5b the bottom 12% of the frame', (sum / n + 0.05) / (bedL + 0.05) <= 1.3, `mean ${((sum / n + 0.05) / (bedL + 0.05)).toFixed(3)}:1 of bed (1.3 or less asked)`); }
      // the sheets: MAIN with its 320 px copy; the lantern at 200% beside the owner's picture, the cover, the sleds and the water
      const ref = path.resolve(__dirname, '../refs/owner/owner-8-red-lantern-interior.png');
      await rows([file, await sharp(file).resize(320).resize(960, null, { kernel: 'nearest' }).png().toBuffer()], path.join(dir, 'R4-main-320.png'), 720);
      await rows([await tile(file, [o.lanternMin.x - 34, o.lanternMin.y - 30, 170, 220]), ref, await tile(file, [o.crateMin.x - 10, o.crateMin.y - 16, 300, 350], 1.26), await tile(file, [380, o.tableL.y - 70, 1000, 300], 1.5)], path.join(dir, 'R4-main-sheet.png'), 440);
      // amendment 03 §4: one sheet of the eleven objects at 200%: top, body, window and valves, sleds and post, plinth, arm, kettle, cup, tray, crate, sleeves
      const T = (x, y, w2, h2) => tile(file, [x, y, w2, h2]);
      await rows([await T(o.gourdMin.x - 110, o.gourdMax.y - 60, 220, 110), await T(o.tableL.x + 40, o.tableL.y - 40, 220, 110), await T(o.platter.x - 150, o.tableL.y - 95, 300, 60), await T(o.tableL.x + 110, o.tableL.y + 10, 150, 130), await T(o.lantern.x - 75, o.lantern.y - 120, 60, 330)], path.join(dir, 'R4-materials-a.png'), 300);
      await rows([await T(o.deckMin.x, o.deckMax.y - 80, 190, 80), await T(o.deckMin.x - 6, o.deckMin.y - 6, 150, 130), await T(o.kettleMin.x - 10, o.kettleMin.y - 10, o.kettleMax.x - o.kettleMin.x + 20, o.kettleMax.y - o.kettleMin.y + 20), await T(o.cupRimMin.x - 16, o.cupRimMin.y - 14, 90, 80), await T(o.teaMin.x, o.teaMax.y - 70, 215, 80), await T(o.crateMin.x - 6, o.crateMax.y - 110, 150, 120), await T(o.crateMin.x + 60, o.crateMin.y - 8, 220, 130)], path.join(dir, 'R4-materials-b.png'), 300);
      { const [ma, mb] = await Promise.all(['a', 'b'].map(k => sharp(path.join(dir, `R4-materials-${k}.png`)).metadata())); await sharp({ create: { width: Math.max(ma.width, mb.width), height: 608, channels: 3, background: '#303030' } }).composite([{ input: path.join(dir, 'R4-materials-a.png'), left: 0, top: 0 }, { input: path.join(dir, 'R4-materials-b.png'), left: 0, top: 308 }]).png().toFile(path.join(dir, 'R4-materials.png')); }
      say('R4-materials.png', null, 'at 200%, in order: the top (under the gourd), the top\'s edge and the body\'s lacquer, the window and valves, a sled, the post; then the plinth\'s front, the arm, the kettle, the cup, the tray, the crate, the sleeves');
      // ASK: the lantern dimmed to 40% keeps its shape
      await sc(p, s => { s.setShot('ASK'); s.setAsk(true, { over: null, instant: true }); }); await sleep(700);
      const af = await grabTo(p, 'R4-ASK-V16-dark.png'), ao = await sc(p, s => s.anchors().objects), al = await lanternOf(af, ao);
      say('02 §3 (6) the lantern dimmed (ASK)', al.ratio >= 1.5, `core to limb ${al.ratio.toFixed(2)}:1 (1.5 or more asked); ${al.ribs} rib crossings on its middle row; level ${(await sc(p, s => s.info().lantern.level)).toFixed(2)}`);
      await p.close();
      // rain in MAIN with the new water, table and stems: the awning whole, rings on the water
      const r = await open('dark', '&rm=1', 1920, 1080, 'rain'); await sleep(1500);
      const rf = await grabTo(r, 'R4-rain-MAIN.png'), ro = await sc(r, s => s.anchors().objects);
      say('rain in MAIN: the awning whole', !!ro.awningMin && ro.awningMin.x >= 0 && ro.awningMax.x <= 1920 && ro.awningMin.y >= 0, ro.awningMin ? `awning x ${ro.awningMin.x.toFixed(0)} to ${ro.awningMax.x.toFixed(0)}, y ${ro.awningMin.y.toFixed(0)} to ${ro.awningMax.y.toFixed(0)} of 1920 x 1080; ${(await sc(r, s => JSON.stringify(s.info().weather ?? {}))).slice(0, 160)}` : 'no awning anchor'); void rf;
      await r.close();
      // the light theme once over: MAIN, the sleeve view, the tea view, ASK, contact
      const tiles = [];
      for (const [tag, q, act] of [['MAIN', '', null], ['SLEEVE', '&record=2&shot=SLEEVE&band=0', null], ['TEA', '&shot=TEA', null], ['ASK', '', s => { s.setShot('ASK'); s.setAsk(true, { over: null, instant: true }); }], ['CONTACT', '', s => s.setContact(true, { instant: true })]]) {
        const l = await open('light', '&rm=1' + q); if (act) { await sc(l, act); await sleep(700); }
        tiles.push(await grabTo(l, `R4-light-${tag}.png`)); await l.close();
      }
      await rows(tiles.slice(0, 3), path.join(dir, 'R4-light-a.png'), 540); await rows(tiles.slice(3), path.join(dir, 'R4-light-b.png'), 540);
      { const [ma, mb] = await Promise.all(['a', 'b'].map(k => sharp(path.join(dir, `R4-light-${k}.png`)).metadata())); await sharp({ create: { width: Math.max(ma.width, mb.width), height: 1088, channels: 3, background: '#303030' } }).composite([{ input: path.join(dir, 'R4-light-a.png'), left: 0, top: 0 }, { input: path.join(dir, 'R4-light-b.png'), left: 0, top: 548 }]).png().toFile(path.join(dir, 'R4-light-sheet.png')); }
      say('R4-light-sheet.png', null, 'the light theme: MAIN, the sleeve view, the tea view; then ASK and contact (canvas only)');
    }
    if (want('r5')) {
      // run 5: the rain at amendment 03 §5's counts (amendment 02 §2), nothing of it inside the awning's outline; CRATE, the sleeve view and contact in the dark
      // theme after the under-water discard. Frames: R5-rain-MAIN.png (and its 320 px copy), R5-awning-clear.png, R5-dark-views.png. (The tea view's opening: --only=tea.)
      const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, L = (d, i) => 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
      const RULED = { far: [80, 110], mid: [28, 40], near: [2, 4], rings: [14, 22] }, inR = r => Object.entries(RULED).every(([k, [a, b]]) => r[k] >= a && r[k] <= b);
      const r = await open('dark', '&rm=1', 1920, 1080, 'rain'); await sleep(1500);
      const rf = await grabTo(r, 'R5-rain-MAIN.png'); await small(rf);
      const still = (await sc(r, s => s.info().weather)).rain, shape = await sc(r, s => s.info().awningShape); await r.close();
      const m = await open('dark', '', 1920, 1080, 'rain'); await sleep(2500);
      const rows = []; for (let k = 0; k < 30; k++) { rows.push((await sc(m, s => s.info().weather)).rain); await sleep(137); } await m.close();
      const span = k => `${Math.min(...rows.map(x => x[k]))} to ${Math.max(...rows.map(x => x[k]))}`;
      say('03 §5 the rain\'s counts (MAIN, awning up)', inR(still) && rows.every(inR), `the held still: far ${still.far}, mid ${still.mid}, near ${still.near} streaks in the frame, ${still.rings} rings alive; thirty samples of the falling rain over 4 s: far ${span('far')} (80 to 110), mid ${span('mid')} (28 to 40), near ${span('near')} (2 to 4), rings ${span('rings')} (14 to 22); ${still.splashes} splashes on the roof and ${still.drips} drips in the still (as built; a drip shows only off the awning's outline)`);
      // the same lens with the awning stood up in clear weather: what differs is the rain. None of it inside the awning's outline (canopy and poles) but on the roof's own planes (its splashes)
      const c = await open('dark', '&rm=1'); await sc(c, s => s.roofAt(2600)); await sleep(900); const cf = await grabTo(c, 'R5-awning-clear.png'); await c.close();
      const [fa, fb] = [await rawOf(rf), await rawOf(cf)], W = fa.info.width, H = fa.info.height;
      const hullOf = pts => { const p = [...pts].sort((a, b) => a.x - b.x || a.y - b.y), t = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), half = l => { const out = []; for (const q of l) { while (out.length > 1 && t(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop(); out.push(q); } return out.slice(0, -1); }; return [...half(p), ...half(p.reverse())]; };
      const inside = (h, x, y, pad) => h.every((a, i) => { const b = h[(i + 1) % h.length], len = Math.hypot(b.x - a.x, b.y - a.y) || 1; return ((b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x)) / len >= -pad; });
      const out = hullOf(shape.outline), top = hullOf(shape.top); let under = 0, roof = 0, n = 0; const ratios = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 3; if (Math.max(Math.abs(fa.data[i] - fb.data[i]), Math.abs(fa.data[i + 1] - fb.data[i + 1]), Math.abs(fa.data[i + 2] - fb.data[i + 2])) <= 6) continue; n++;
        if (inside(out, x, y, 0)) { if (inside(top, x, y, 4)) roof++; else under++; } else if (!inside(out, x, y, 6)) { const [a, b] = [L(fa.data, i) + 0.05, L(fb.data, i) + 0.05]; ratios.push(Math.max(a, b) / Math.min(a, b)); } }
      ratios.sort((a, b) => a - b);
      say('01 §7 nothing of the rain inside the awning (MAIN)', under === 0, `${n} px of the rain still differ from the same lens with the awning up in clear weather by more than 6/255; inside the awning's outline (the hull of canopy and poles) and off its roof's planes: ${under}; on the roof's planes (its splashes): ${roof}`);
      say('02 §2 the rain\'s tones on what is behind', ratios.length > 0 && ratios[ratios.length - 1] <= 2.05, `${ratios.length} rain px more than 6 px outside the awning's outline (a roof splash at the roof's edge lies across it: the first run of this line read those as the layers' and failed at 2.18:1): on the same px of the clear frame the strongest stands ${ratios.length ? ratios[ratios.length - 1].toFixed(2) : '?'}:1, the median ${ratios.length ? ratios[ratios.length >> 1].toFixed(2) : '?'}:1 (ruled: mid 2:1 or less, rings from 1.8:1, near 1.4:1, far 1.3:1; the layers are not told apart here; each tone is its token drawn toward bed until it stands at its ratio on ink, the darkest ground: weather.ts toward)`);
      // CRATE, the sleeve view at rest and contact at the handoff, dark, V16
      const tiles = [];
      for (const [tag, q, act] of [['CRATE', '&rm=1&shot=CRATE', s => { s.setFan(true); s.setHighlight(0); }], ['SLEEVE', '&rm=1&record=2&shot=SLEEVE&band=0', null], ['CONTACT', '&rm=1', s => s.setContact(true, { instant: true })]]) {
        const p = await open('dark', q); if (act) { await sc(p, act); await sleep(900); }
        tiles.push(await sharp(await grabTo(p, `R5-dark-${tag}.png`)).resize(960, 540).png().toBuffer());
        say(`run 5: ${tag} dark at V16`, null, `${await cutOf(p)}; shot ${await sc(p, s => s.info().shot)}; frame R5-dark-${tag}.png`); await p.close();
      }
      await sharp({ create: { width: 3 * 960 + 16, height: 540, channels: 3, background: '#303030' } }).composite(tiles.map((input, k) => ({ input, left: k * 968, top: 0 }))).png().toFile(path.join(dir, 'R5-dark-views.png'));
    }
    if (want('road')) await road5(browser, dir, say, errors);
  } finally { await browser.close(); }
  if (errors.length) say('page errors', false, [...new Set(errors)].slice(0, 4).join(' | ').slice(0, 400));
  fs.appendFileSync(path.join(dir, 'checks.txt'), `-- ${new Date().toISOString()} --only=${only.join(',') || 'all'}\n` + lines.join('\n') + '\n');
}

// Direction 04 amendment 06 §6 (`--b5 --only=tea`), the scene's half: the tea view from on top of the cup. T1 the pitch and no horizon, T2 the lip and the
// inner wall, T3 (the scene's part) the flat field under the box grown by 16u, T6 the cup's and the tea's tone, T7 R's picture, T8 the opening on the scene's own
// clock (the page's clock slowed to a thirty-second). Frames: SHEET-tea-open.png (ordered), TEA-rest-sheet.png (rest, its 320 px copy, the lip at 200%), TEA-<tag>.png.
async function tea6(browser, dir, say, errors) {
  const SLOW = () => { const real = performance.now.bind(performance); let scale = 1, r0 = 0, v0 = 0; const now = () => v0 + (real() - r0) * scale; window.__slow = k => { v0 = now(); r0 = real(); scale = k; }; performance.now = now; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = cb => raf(() => cb(now())); };
  const open = async (theme, q = '', w = 1920, h = 1080) => {
    const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: 'dark' });
    p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.addInitScript(SLOW);
    await p.goto(`http://localhost:3000/v4-scene?labels=0&weather=clear&theme=${theme}${q}`);
    await p.waitForFunction(() => window.__feedScene?.ready, null, { timeout: 90000 });
    await sleep(900);
    return p;
  };
  const sc = (p, fn, a) => p.evaluate(`(${fn})(window.__feedScene.scene, ${JSON.stringify(a ?? null)})`);
  const grabTo = async (p, file) => { const url = await p.evaluate(() => document.querySelector('canvas').toDataURL()); fs.writeFileSync(path.join(dir, file), Buffer.from(url.split(',')[1], 'base64')); return path.join(dir, file); };
  const rawOf = async file => sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const lum = (r, g, b) => { const l = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * l(r) + 0.7152 * l(g) + 0.0722 * l(b); };
  for (const [theme, w, h, tag] of [['dark', 1920, 1080, 'V16-dark'], ['light', 1920, 1080, 'V16-light'], ['dark', 2560, 1080, 'V21-dark'], ['dark', 3840, 1080, 'V32-dark'], ['dark', 1366, 768, '1366-dark'], ['light', 2560, 1080, 'V21-light'], ['light', 3840, 1080, 'V32-light']]) {
    const p = await open(theme, '&rm=1&shot=TEA', w, h);
    if (tag === 'V16-dark') say('renderer', null, await sc(p, s => s.info().renderer));
    const file = await grabTo(p, `TEA-${tag}.png`);
    const u = Math.min(h / 1080, w / 1500), o = await sc(p, s => s.anchors().objects), inf = await sc(p, s => s.info());
    const [cx, cy, rt, rl] = [o.roundCentre.x, o.roundCentre.y, o.roundRadius.x, o.roundRadius.y];
    // T1: the pitch, and no horizon (no pixel of the frame shows the wall)
    const wall = await p.evaluate(() => { const s = window.__feedScene.scene; s.mask('wall'); const c = document.createElement('canvas'), src = document.querySelector('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d'); g.drawImage(src, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data.slice(); let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 127) n++; s.mask(false); g.drawImage(src, 0, 0); const pic = g.getImageData(0, 0, c.width, c.height).data; let seen = 0; const b0 = [pic[0], pic[1], pic[2]]; for (let i = 0; i < d.length; i += 4) if (d[i] > 127 && Math.max(Math.abs(pic[i] - b0[0]), Math.abs(pic[i + 1] - b0[1]), Math.abs(pic[i + 2] - b0[2])) > 2) seen++; s.mask('field'); g.drawImage(src, 0, 0); const e = g.getImageData(0, 0, c.width, c.height).data; const x0 = Math.round(964 * Math.min(innerHeight / 1080, innerWidth / 1500)); let m = 0, all = 0; for (let y = 0; y < c.height; y++) for (let x = x0; x < c.width; x++) { all++; if (e[(y * c.width + x) * 4] > 127) m++; } s.mask(false); return { wall: n, seen, water: m / all }; });
    say(`06 T1 the pitch, no horizon (${tag})`, inf.tea.pitch >= 62 && inf.tea.pitch <= 78 && wall.seen === 0, `pitch ${inf.tea.pitch} degrees (72 to 78 asked; 62 or more after the Fallback, which was taken: one step of 4); the wall stands behind ${wall.wall} px of the frame's top, and ${wall.seen} of them differ from the frame's first pixel by more than 2/255 (under a lens this steep the wall is not lit: it prints the water's own hex, so no line shows where they meet)`);
    // T2: the lip's circle inside the frame, 20u under the bar (its lowest box taken at 150u: the bar is the stage's); lip and wall at eight bearings from the frame
    const f = await rawOf(file), px = (x, y) => { const i = (Math.round(y) * f.info.width + Math.round(x)) * 3; return [f.data[i], f.data[i + 1], f.data[i + 2]]; };
    const mask = await p.evaluate(id => { const m = window.__feedScene.scene.idMask([id]); return { w: m.w, h: m.h, data: Array.from(m.data) }; }, inf.tea.id);
    const inCup = (x, y) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < mask.w && y < mask.h && mask.data[y * mask.w + x] > 0; };
    const jade = c => c[1] > c[0] + 40 && c[1] > c[2] + 20 && c[1] > 120;
    const walls = [];
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.2, [dx, dy] = [Math.cos(a), -Math.sin(a)]; let rm = 0, ro = 0; for (let r = rt - 12 * u; r < rl + 14 * u; r += 0.5) { if (r < rt + 3 * u && jade(px(cx + dx * r, cy + dy * r))) rm = r; if (inCup(cx + dx * r, cy + dy * r)) ro = r; } walls.push(((ro - rm) / u - 18).toFixed(0)); }
    const lipOk = cx - rl >= 0 && cy - rl >= (150 + 20) * u - 0.5 && cy + rl <= h;
    say(`06 T2 the lip and the inner wall (${tag})`, lipOk && walls.every(v => +v >= 26 && +v <= 46), `lip x ${((cx - rl) / u).toFixed(0)} to ${((cx + rl) / u).toFixed(0)}u, y ${((cy - rl) / u).toFixed(0)} to ${((cy + rl) / u).toFixed(0)}u (whole, 20u under a bar ending at 150u); from the meniscus' outer edge to the silhouette less the lip's 18u, at eight bearings: ${walls.join(', ')}u (26 to 46 asked)`);
    // T3 (scene): the box 480 x 470 grown by 16 is one flat hex; T6: the tea outside it, and the cup's three tones
    const want = inf.tea.fieldHex.toUpperCase(), fh = [1, 3, 5].map(i => parseInt(want.slice(i, i + 2), 16));
    let off = 0, n3 = 0, seg = 0, segOff = 0; const cupL = [];
    for (let y = Math.floor(cy - rl); y <= cy + rl; y++) for (let x = Math.floor(cx - rl); x <= cx + rl; x++) {
      if (x < 0 || y < 0 || x >= f.info.width || y >= f.info.height) continue;
      const r = Math.hypot(x - cx, y - cy), c = px(x, y), isField = Math.max(...c.map((v, i) => Math.abs(v - fh[i]))) <= 1;
      if (Math.abs(x - cx) <= 256 * u && Math.abs(y - cy) <= 251 * u) { n3++; if (!isField) off++; }
      else if (r < rt - 5 * u) { seg++; if (!isField) segOff++; }
      else if (r > rt + 1.5 * u && inCup(x, y)) cupL.push(lum(...c));
    }
    cupL.sort((a, b) => a - b);
    const [lo, hi] = [cupL[Math.floor(cupL.length * 0.03)], cupL[Math.floor(cupL.length * 0.97)]], third = v => v < lo + (hi - lo) / 3 ? 0 : v < lo + 2 * (hi - lo) / 3 ? 1 : 2, share = [0, 0, 0], sum = [0, 0, 0];
    for (const v of cupL) { share[third(v)]++; sum[third(v)] += v; }
    const sh = share.map(v => v / cupL.length), ratio = (sum[0] / share[0]) / (sum[2] / share[2]);
    say(`06 T3 the field under the box + 16 (${tag})`, off === 0, `${off} of ${n3} px inside 512u x 502u about the tea's middle are off ${want} by more than 1/255`);
    say(`06 T6 the cup's tones and the tea (${tag})`, sh.every(v => v >= 0.08) && ratio >= 0.36 && ratio <= 0.6 && segOff / seg >= 0.12, `lip and wall: three luminance levels over ${sh.map(v => (v * 100).toFixed(0) + '%').join(', ')} of the mask (8% each asked), shade mean ${ratio.toFixed(2)} of the lit (0.36 to 0.6 asked: amendment 07 §2 replaced amendment 06's even ring, of which this line asked 0.5 or more, by a lit and a dark side: the lip falls to 0.45 of its lit tone, the wall's dark side is the darker glaze at 0.4 of a wall lit at 0.9 of the lip, so 0.36 is the floor; linear luminance, the darkest third's mean over the lightest third's); tea outside the box: ${(100 * segOff / seg).toFixed(0)}% off the field's hex (12% or more asked)`);
    // T7: R's picture
    const inR = n => { const a = o[n + 'Min'], b = o[n + 'Max']; return !!a && a.x >= 964 * u && b.x <= w && a.y >= 0 && b.y <= h; };
    const names = ['lantern', 'gourd', 'tea', 'kettle'], kw = (o.kettleMax.x - o.kettleMin.x) / u;
    say(`06 T7 R (${tag})`, names.every(inR) && !inf.hidden.includes('tea') && !inf.hidden.includes('gourd') && wall.water >= 0.3, `${names.map(n => `${n} ${inR(n) ? 'whole' : 'NOT whole in R'}`).join(', ')}; the kettle with spout and bail ${kw.toFixed(0)}u across (its body 150u or more asked: the pose is solved for 150 to 190); water over ${(100 * wall.water).toFixed(0)}% of R (30% or more asked); the table's end ${((w - o.tableR.x) / u).toFixed(0)}u inside the right edge (140 or more asked); not drawn: ${[...inf.hidden, ...(inf.crateDrawn ? [] : ['crate'])].join(' ') || 'none'}`);
    if (tag === 'V16-dark') {
      // the rest frame, its 320 px copy at three times, the lip at three o'clock at 200%
      const small = await sharp(file).resize(320).png().toBuffer();
      fs.writeFileSync(path.join(dir, 'TEA-V16-dark-320.png'), small);
      const lip = await sharp(file).extract({ left: Math.round(cx + rl - 150), top: Math.round(cy - 135), width: 240, height: 270 }).resize(480, 540, { kernel: 'nearest' }).png().toBuffer();
      const a = await sharp(file).resize(1152, 648).png().toBuffer(), b = await sharp(small).resize(960, 540, { kernel: 'nearest' }).png().toBuffer();
      await sharp({ create: { width: 1152 + 8 + 960, height: 648 + 8 + 540, channels: 3, background: '#000' } }).composite([{ input: a, left: 0, top: 0 }, { input: b, left: 0, top: 656 }, { input: lip, left: 968, top: 656 }, { input: await sharp(path.join(dir, 'TEA-V16-dark.png')).extract({ left: 964, top: 300, width: 956, height: 648 }).png().toBuffer(), left: 1160, top: 0 }]).png().toFile(path.join(dir, 'TEA-rest-sheet.png'));
    }
    await p.close();
  }
  // T8 and the ordered sheet: the opening on the scene's own clock
  const p = await open('dark', '');
  await sc(p, s => s.fx?.(true));
  const at = async (ms, shot) => p.evaluate(async ({ ms, shot }) => { while (performance.now() - window.__t0 < ms) await new Promise(f => requestAnimationFrame(f)); await new Promise(f => requestAnimationFrame(f)); const s = window.__feedScene.scene, inf = s.info(), i = inf.tea;
    // run 5: what is left of the player and the crate on the frame (their part ids on the id target), and whether their ink strokes are drawn
    let left = null; if (shot) { const ids = inf.partIds, list = [...ids.objects.crate]; for (let k = ids.deck[0]; k <= ids.deck[1]; k++) list.push(k); const m = s.idMask(list); left = 0; for (let k = 0; k < m.data.length; k++) if (m.data[k] > 0) left++; }
    return { t: Math.round(performance.now() - window.__t0), pitch: i.pitch, r: i.boxU.r, phase: i.phase, busy: s.busy(), home: s.roundHome(), left, wiping: i.wiping, url: shot ? document.querySelector('canvas').toDataURL() : null }; }, { ms, shot });
  await p.evaluate('window.__slow(0.03125); window.__feedScene.scene.setShot("TEA"); window.__t0 = performance.now()');
  const rows = [], tiles = [], SHOTS = [0, 300, 450, 700, 900, 1000, 1100, 1150, 1250, 1300, 1350, 1400, 1500];
  for (let ms = 0; ms <= 1500; ms += 50) { const r = await at(ms, SHOTS.includes(ms)); if (r.url) tiles.push([ms, Buffer.from(r.url.split(',')[1], 'base64')]); delete r.url; rows.push(r); }
  const falls = rows.filter((r, i) => i > 0 && r.pitch < rows[i - 1].pitch - 0.01).length, lift = rows.filter(r => r.phase === 'grow' && r.t >= 700);
  const rFalls = lift.filter((r, i) => i > 0 && r.r < lift[i - 1].r - 0.01 && r.t < 1300).length, busyEnd = rows.find(r => !r.busy), homeAt = rows.find(r => r.home);
  say('06 T8 the opening', falls === 0 && rFalls === 0 && !!homeAt && homeAt.t >= 1380 && homeAt.t <= 1460, `${rows.length} samples every 50 ms of the scene's clock: the pitch fell in ${falls}; the cup's radius fell in ${rFalls} before the last 100 ms; pitch at 150, 450, 900: ${[150, 450, 900].map(t => rows.find(r => r.t >= t).pitch).join(', ')}; the cup's radius at 700, 1,000, 1,300, 1,400: ${[700, 1000, 1300, 1400].map(t => rows.find(r => r.t >= t).r.toFixed(0)).join(', ')}u; roundHome at ${homeAt ? homeAt.t : '?'} ms, busy fell at ${busyEnd ? busyEnd.t : '?'} ms (1,400 asked)`);
  // run 5: from 1,100 ms to the landing nothing of the player or the crate shows beside the cup, and their ink strokes are gone with them (R5-tea-open.png: 1,150, 1,250, 1,350 ms)
  { const late = rows.filter(r => r.left !== null && r.t >= 1090 && r.t < 1400);
    say('run 5: the tea view, its opening from 1,100 to 1,400 ms', late.length >= 4 && late.every(r => r.left > 0 && !r.wiping.deck && !r.wiping.crate), `(r26, his point 7: the round's wipe of the player and the crate is withdrawn: they stay drawn beside the cup; nothing of them was asked before) px of the player and the crate left on the frame (their part ids on the id target) at ${late.map(r => `${r.t} ms: ${r.left}`).join(', ')}; before the round opens, at ${rows.filter(r => r.left !== null && r.t < 900).map(r => `${r.t} ms: ${r.left}`).join(', ')}; the plinth's and the crate's ink strokes are not laid while the round stands over them (info().tea.wiping ${JSON.stringify(late[0]?.wiping)})`);
    const three = await Promise.all([1150, 1250, 1350].map(ms => sharp(tiles.find(t => t[0] === ms)[1]).resize(960, 540).png().toBuffer()));
    await sharp({ create: { width: 3 * 960 + 16, height: 540, channels: 3, background: '#303030' } }).composite(three.map((input, k) => ({ input, left: k * 968, top: 0 }))).png().toFile(path.join(dir, 'R5-tea-open.png')); }
  // the return at 400, then at rest in MAIN
  await p.evaluate('window.__feedScene.scene.setShot("MAIN"); window.__t0 = performance.now()');
  const back = []; for (let ms = 0; ms <= 900; ms += 50) { const r = await at(ms, ms === 400 || ms === 900); if (r.url) tiles.push([2000 + ms, Buffer.from(r.url.split(',')[1], 'base64')]); delete r.url; back.push(r); }
  await p.evaluate('window.__slow(1)'); await sleep(300);
  const end = await sc(p, s => ({ shot: s.info().shot, phase: s.info().tea.phase, busy: s.busy(), pitch: s.info().tea.pitch }));
  say('06 the return', end.shot === 'MAIN' && end.phase === 'none' && !end.busy && back.find(r => !r.busy)?.t <= 860, `shot ${end.shot}, phase ${end.phase}, busy fell at ${back.find(r => !r.busy)?.t} ms (800 asked), pitch back at ${end.pitch} degrees`);
  for (const [ms, buf] of tiles) fs.writeFileSync(path.join(dir, `TEA-${ms >= 2000 ? 'back' : 'open'}-${String(ms % 2000).padStart(4, '0')}ms.png`), buf);
  { const cols = 4, [cw, ch] = [640, 360], t = await Promise.all(tiles.map(([, b]) => sharp(b).resize(cw, ch).png().toBuffer()));
    await sharp({ create: { width: cols * cw, height: Math.ceil(t.length / cols) * ch, channels: 3, background: '#000' } }).composite(t.map((input, k) => ({ input, left: (k % cols) * cw, top: Math.floor(k / cols) * ch }))).png().toFile(path.join(dir, 'SHEET-tea-open.png'));
    say('SHEET-tea-open.png', null, `tiles, in order: the opening at ${SHOTS.join(', ')} ms; the return at 400 and 900 ms (the scene's own clock)`); }
  // a key at 300 gives the resting frame in the same task
  await p.evaluate('window.__slow(0.03125); window.__feedScene.scene.setShot("TEA"); window.__t0 = performance.now()');
  await at(300, false);
  const key = await p.evaluate(() => { const s = window.__feedScene.scene; s.setShot('TEA', { instant: true }); const i = s.info().tea; return { home: s.roundHome(), busy: s.busy(), pitch: i.pitch, r: i.boxU.r, phase: i.phase }; });
  await p.evaluate('window.__slow(1)');
  say('06 T8 a key at 300', key.home && !key.busy && key.phase === 'home' && key.r === 436, `in the same task: roundHome ${key.home}, busy ${key.busy}, phase ${key.phase}, pitch ${key.pitch}, the lip ${key.r}u`);
  await p.close();
  const q = await open('dark', '&rm=1');
  const cut = await q.evaluate(() => { const s = window.__feedScene.scene; s.setShot('TEA'); const a = { busy: s.busy(), home: s.roundHome() }; s.setShot('MAIN'); return { ...a, back: s.info().shot, busy2: s.busy(), phase: s.info().tea.phase }; });
  say('06 reduced motion: a cut each way', !cut.busy && cut.home && cut.back === 'MAIN' && !cut.busy2 && cut.phase === 'none', `in: busy ${cut.busy}, roundHome ${cut.home}; back: shot ${cut.back}, busy ${cut.busy2}, phase ${cut.phase}`);
  const k = await sc(q, s => s.anchors().objects.kettleFoot); await q.mouse.move(k.x, k.y - 30); await sleep(300);
  say('§2 the kettle is a target in MAIN', (await q.evaluate(() => document.querySelector('canvas').style.cursor)) === 'pointer', `cursor over the kettle: ${await q.evaluate(() => document.querySelector('canvas').style.cursor) || 'default'}`);
  await q.close();
}

// Direction 04 amendment 05 §4 (`--b5 --only=book [--seq=open,swap,next,crate,rm]`): the book and the disc. The page's clock runs at an
// thirty-second of the wall's (performance.now and the frame callback's time are scaled), so every frame is taken at its own scene time, every 60 ms
// (the tests' samples every 20). Per sample: the disc's id mask against the sleeve's quad (2 px inside it), one disc, the cover's angle, the anchors.
async function book5(browser, dir, say, errors, which) {
  const wantSeq = k => !which.length || which.includes(k);
  const SLOW = () => { const real = performance.now.bind(performance); let scale = 1, r0 = 0, v0 = 0; const now = () => v0 + (real() - r0) * scale; window.__slow = k => { v0 = now(); r0 = real(); scale = k; }; performance.now = now; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = cb => raf(() => cb(now())); };
  const open = async (q = '', w = 1920, theme = 'dark') => {
    const p = await browser.newPage({ viewport: { width: w, height: 1080 }, deviceScaleFactor: 1, colorScheme: 'dark' });
    p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.addInitScript(SLOW);
    await p.goto(`http://localhost:3000/v4-scene?labels=0&weather=clear&theme=${theme}${q}`);
    await p.waitForFunction(() => window.__feedScene?.ready, null, { timeout: 90000 });
    await sleep(900);
    return p;
  };
  // one sample of the scene at its time `at` (ms after `__t0`): numbers always, the frame when `shot`
  const sample = (p, at, shot) => p.evaluate(async ({ at, shot }) => {
    while (performance.now() - window.__t0 < at) await new Promise(f => requestAnimationFrame(f));
    await new Promise(f => requestAnimationFrame(f));
    const s = window.__feedScene.scene, i = s.info(), sl = i.sleeve, o = s.anchors().objects, t = Math.round(performance.now() - window.__t0), url = shot ? document.querySelector('canvas').toDataURL() : null;
    const disc = s.idMask(sl.discIds), w = disc.w, h = disc.h;
    const inQuad = (q, x, y) => { let inside = true; for (let k = 0; k < 4; k++) { const [ax, ay] = q[k], [bx, by] = q[(k + 1) % 4]; if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) < 2 * Math.hypot(bx - ax, by - ay)) inside = false; } return inside; };
    let n = 0, inside = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (disc.data[y * w + x]) { n++; if (sl.quads.some(q => inQuad(q.pts, x + 0.5, y + 0.5))) inside++; }
    // one disc: the disc's mask joined by what may stand before it (the arm, the spindle, the sleeve at the lens) is one connected piece
    const all = s.idMask([...sl.discIds, ...sl.armIds, ...sl.platterIds.slice(-1), sl.ids.sleeve, sl.ids.insert]).data, seen = new Uint8Array(w * h); let parts = 0, least = 0;
    for (let k = 0; k < w * h; k++) if (disc.data[k] && !seen[k]) { parts++; let m = 0; const st = [k]; seen[k] = 1; while (st.length) { const c = st.pop(); if (disc.data[c]) m++; const x = c % w; for (const d of [c - w, c + w, ...(x > 0 ? [c - 1, c - w - 1, c + w - 1] : []), ...(x < w - 1 ? [c + 1, c - w + 1, c + w + 1] : [])]) if (d >= 0 && d < w * h && all[d] && !seen[d]) { seen[d] = 1; st.push(d); } } least = parts === 1 ? m : Math.min(least, m); }
    return { t, busy: s.busy(), home: s.insertHome(), phase: sl.phase, theta: sl.theta, back: sl.back, lead: sl.lead, discs: sl.discs, marks: sl.marks, n, inside, parts, least, part: s.part(), box: o.insertMin ? [o.insertMin.x, o.insertMin.y, o.insertMax.x, o.insertMax.y, o.sleeveMin.x, o.sleeveMin.y, o.sleeveMax.x, o.sleeveMax.y] : null, plat: [o.platter?.x ?? 0, o.platter?.y ?? 0], crate: [o.crateMin.x, o.crateMin.y, o.crateMax.x, o.crateMax.y], quads: sl.quads, url };
  }, { at, shot });
  // a run: `start` is called at t = 0 on the slowed clock; frames every `every` ms to `ms`, samples every 20
  const run = async (p, name, start, ms, every = 60) => {
    const sub = path.join(dir, name); fs.mkdirSync(sub, { recursive: true });
    for (const f of fs.readdirSync(sub)) if (/ms\.png$/.test(f)) fs.rmSync(path.join(sub, f));
    await p.evaluate(`window.__slow(0.03125); (${start})(window.__feedScene.scene); window.__t0 = performance.now()`);
    const rows = [], files = [];
    for (let at = 0; at <= ms; at += 20) {
      const shot = at % every === 0, r = await sample(p, at, shot);
      if (r.url) { const f = path.join(sub, `${String(r.t).padStart(4, '0')}ms.png`); fs.writeFileSync(f, Buffer.from(r.url.split(',')[1], 'base64')); files.push([at, f, r]); }
      delete r.url; rows.push(r);
    }
    await p.evaluate('window.__slow(1)');
    return { rows, files, sub };
  };
  // an ordered sheet of whole frames (480 wide, six a row), and one of 100% crops round the sleeve and the disc
  const sheet = async (files, out, pick = () => true) => {
    const use = files.filter(([at]) => pick(at)), cols = 6, [cw, ch] = [480, 270];
    const tiles = await Promise.all(use.map(async ([, f]) => sharp(f).resize(cw, ch).png().toBuffer()));
    await sharp({ create: { width: cols * cw, height: Math.ceil(use.length / cols) * ch, channels: 3, background: '#000' } }).composite(tiles.map((input, k) => ({ input, left: (k % cols) * cw, top: Math.floor(k / cols) * ch }))).png().toFile(out);
    return use.map(([at]) => at);
  };
  const crops = async (files, out, to = 1100) => {
    const use = files.filter(([at]) => at <= to), cols = 5, [cw, ch] = [760, 520];
    const tiles = await Promise.all(use.map(async ([, f, r]) => {
      // round the crate and the platter as the frame has them
      const x0 = Math.max(0, Math.min(1920 - cw, Math.round((Math.min(r.crate[0], r.plat[0]) + Math.max(r.crate[2], r.plat[0])) / 2 - cw / 2 + 60))), y0 = Math.max(0, Math.min(1080 - ch, Math.round((r.crate[1] + r.crate[3]) / 2 - ch / 2 - 40)));
      return sharp(f).extract({ left: x0, top: y0, width: cw, height: ch }).png().toBuffer();
    }));
    await sharp({ create: { width: cols * cw, height: Math.ceil(use.length / cols) * ch, channels: 3, background: '#000' } }).composite(tiles.map((input, k) => ({ input, left: (k % cols) * cw, top: Math.floor(k / cols) * ch }))).png().toFile(out);
  };
  // the tests of one run (amendment 05 §4: 1 the disc and the sleeve, 2 one disc, 4 the turn, 5 the box, 6 no specks, 7 the times)
  const judge = (tag, rows, P, opens) => {
    const bad1 = rows.filter(r => r.inside > 0), worst = bad1.reduce((a, r) => (r.inside > (a?.inside ?? 0) ? r : a), null);
    say(`05 §4(1) ${tag}: no disc pixel inside the sleeve's quad`, bad1.length === 0, `${rows.length} samples every 20 ms; ${bad1.length} with a visible disc pixel inside the picked sleeve's face (2 px in from its edges)${worst ? `; worst ${worst.inside} px at ${worst.t} ms` : ''}`);
    const bad2 = rows.filter(r => r.discs > 1 || r.parts > 1);
    say(`05 §4(2) ${tag}: one disc`, bad2.length === 0, `${bad2.length} samples with two disc objects shown or the disc's mask in two pieces (the arm, the spindle and the sleeve at the lens added back)${bad2.length ? `: at ${bad2.slice(0, 6).map(r => `${r.t} ms (${r.discs} shown, ${r.parts} pieces, least ${r.least} px)`).join(', ')}` : ''}`);
    say(`05 §4(6) ${tag}: nothing is emitted`, rows.every(r => r.marks === 0), `loose marks and mark quads on the frame, greatest over the run: ${Math.max(...rows.map(r => r.marks))} (the flight's echoes, ring and 48 specks were devices.ts's; they are not asked for in the sleeve view)`);
    if (!opens) return;
    const turn = rows.filter(r => r.theta > 0), falls = turn.filter((r, k) => k > 0 && r.theta < turn[k - 1].theta - 0.01), drop = falls.length ? Math.max(...turn.map(r => r.theta)) - Math.min(...falls.map(r => r.theta)) : 0;
    const first = turn[0]?.t ?? -1, rest = rows.find(r => r.home)?.t ?? -1, fell = rows.find((r, k) => k > 0 && !r.busy && rows[k - 1].busy)?.t ?? -1;
    say(`05 §4(4) ${tag}: the turn`, falls.every(r => r.t >= first + 480) && drop <= 8 && turn.length > 0, `theta rises from ${first} ms to its greatest ${Math.max(...turn.map(r => r.theta)).toFixed(1)} degrees and falls only in the settle (${falls.length} falling samples, ${drop.toFixed(1)} degrees in all; 8 at most asked), resting at ${rows[rows.length - 1].theta.toFixed(1)}`);
    const boxes = rows.filter(r => r.box), b0 = boxes[0]?.box, moved = boxes.filter(r => r.box.some((v, k) => Math.abs(v - b0[k]) > 0.5)).length, same = boxes.every(r => [0, 1, 2, 3].every(k => Math.abs(r.box[k] - r.box[k + 4]) < 0.01));
    const early = rows.filter(r => r.home && r.busy).length;
    say(`05 §4(5) ${tag}: the box`, !!b0 && moved === 0 && same && early === 0, `insertMin/Max ${b0 ? b0.slice(0, 4).map(v => v.toFixed(1)).join(', ') : '?'} in every sample (${moved} moved over 0.5 px); sleeve* equal insert*: ${same}; insertHome true while busy in ${early} samples`);
    say(`05 §4(7) ${tag}: the times`, Math.abs(fell - (2020 + P)) <= 60 && Math.abs(rest - (2020 + P)) <= 60, `busy fell at ${fell} ms and insertHome rose at ${rest} ms on the scene's clock (2,020 + P = ${2020 + P} asked; P = ${P}); the cover begins to turn at ${first} ms (1,400 + P = ${1400 + P})`);
  };
  const cover = async (files, tag, from, to) => {
    // 05 §4(4), from the frames: in the turn no cover pixel above y 160u and none right of x 912u: the cover's id mask is not read here; the frame's own top band is compared with the frame before the turn
    const base = files.find(([at]) => at >= from - 60)?.[1]; if (!base) return;
    const a = await sharp(base).removeAlpha().raw().toBuffer({ resolveWithObject: true }); let worst = 0, when = 0;
    for (const [at, f] of files) { if (at < from || at > to) continue; const b = await sharp(f).removeAlpha().raw().toBuffer(); let n = 0; for (let y = 0; y < 160; y++) for (let x = 0; x < 912; x++) { const k = (y * a.info.width + x) * 3; if (Math.abs(a.data[k] - b[k]) + Math.abs(a.data[k + 1] - b[k + 1]) + Math.abs(a.data[k + 2] - b[k + 2]) > 60) n++; } if (n > worst) { worst = n; when = at; } }
    say(`05 §4(4) ${tag}: no cover pixel above y 160u in the turn`, worst <= 40, `the frame's band above y 160 (x 0 to 912) against the frame before the turn: ${worst} changed pixels at the most (at ${when} ms; 40 let pass for the bamboo's sway)`);
  };
  const enter = `s => { s.setState({ view: 'desk', record: 2 }); s.setFan(false); s.setHighlight(null); s.setBand(0); s.setShot('SLEEVE'); }`;
  if (wantSeq('open')) {
    // the pick from CRATE with its own record on the platter (nothing flies), then with another (it goes home first: P)
    const p = await open('&shot=CRATE');
    try {
      say('renderer', null, await p.evaluate(() => window.__feedScene.scene.info().renderer));
      await p.evaluate(() => { const s = window.__feedScene.scene; s.setPlayed(0); s.setFan(true); s.setHighlight(2); }); await sleep(1200);
      const r = await run(p, 'SEQ-sleeve-open-swap', enter, 2020 + 552 + 400);
      const P = r.rows.find(x => x.lead > 0)?.lead ?? 0;
      judge('swap (record 1 on the platter, record 3 picked)', r.rows, P, true);
      await sheet(r.files, path.join(dir, 'SEQ-sleeve-open-swap-sheet.png'), at => at % 120 === 0);
      await crops(r.files, path.join(dir, 'SEQ-sleeve-open-swap-crops.png'), 1100 + P);
      await cover(r.files, 'swap', 1400 + P, 2020 + P);
      // back to the crate, then the same record again: its disc is on the platter, nothing flies
      const c = await run(p, 'SEQ-sleeve-crate', `s => { s.setState({ view: 'crate', record: null }); s.setFan(true); s.setHighlight(2); s.setBand(null); s.setShot('CRATE'); }`, 900);
      judge('closing to the crate', c.rows, 0, false);
      const end = c.rows[c.rows.length - 1], fell = c.rows.find((x, k) => k > 0 && !x.busy && c.rows[k - 1].busy)?.t ?? -1;
      say('05 §1 closing', !end.busy && end.phase === 'none' && end.discs === 1 && c.rows.every(x => !x.home), `busy fell at ${fell} ms (700 asked); phase ${end.phase}; ${end.discs} disc shown (it stays on the platter); insertHome false throughout: ${c.rows.every(x => !x.home)}`);
      await sheet(c.files, path.join(dir, 'SEQ-sleeve-crate-sheet.png'));
      await sleep(600);
      const o = await run(p, 'SEQ-sleeve-open', enter, 2400);
      judge('open (its own record on the platter)', o.rows, 0, true);
      await sheet(o.files, path.join(dir, 'SEQ-sleeve-open-sheet.png'), at => at % 120 === 0);
      await cover(o.files, 'open', 1400, 2020);
      // the next record
      const n = await run(p, 'SEQ-record-next', `s => { s.setState({ view: 'desk', record: 3 }); s.setBand(0); }`, 2800);
      judge('record change (3 to 4)', n.rows, 0, false);
      const nf = n.rows.find((x, k) => k > 0 && !x.busy && n.rows[k - 1].busy)?.t ?? -1, ne = n.rows[n.rows.length - 1];
      say('05 §1 the next record', nf > 0 && nf <= 2600 && ne.home && ne.phase === 'home' && n.rows.filter(x => x.busy).every(x => !x.home), `busy fell at ${nf} ms (2,600 at most asked); at the end phase ${ne.phase}, insertHome ${ne.home}, theta ${ne.theta.toFixed(1)}, needle on part ${ne.part}; insertHome false throughout the change: ${n.rows.filter(x => x.busy).every(x => !x.home)}`);
      await sheet(n.files, path.join(dir, 'SEQ-record-next-sheet.png'), at => at % 120 === 0);
      await crops(n.files, path.join(dir, 'SEQ-record-next-crops.png'), 2000);
    } finally { await p.close(); }
  }
  if (wantSeq('rest')) {
    for (const [theme, w, tag] of [['dark', 1920, 'V16-dark'], ['light', 1920, 'V16-light'], ['dark', 2560, 'V21-dark'], ['dark', 3840, 'V32-dark']]) {
      const p = await open('&rm=1&record=2&shot=SLEEVE&band=0', w, theme);
      try {
        const url = await p.evaluate(() => document.querySelector('canvas').toDataURL()), file = path.join(dir, `SLEEVE-${tag}.png`); fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
        if (tag === 'V16-dark') await sharp(file).resize(320).png().toFile(file.replace(/\.png$/, '-320.png'));
        const r = await p.evaluate(() => { const s = window.__feedScene.scene, o = s.anchors().objects, i = s.info().sleeve; return { u: innerHeight / 1080, a: [o.insertMin.x, o.insertMin.y, o.insertMax.x, o.insertMax.y], b: [o.sleeveMin.x, o.sleeveMin.y, o.sleeveMax.x, o.sleeveMax.y], hex: i.sheetHex, home: s.insertHome(), busy: s.busy(), phase: i.phase, theta: i.theta }; });
        const f = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true }), want = [1, 3, 5].map(k => parseInt(r.hex.slice(k, k + 2), 16)); let off = 0, n = 0;
        for (let y = Math.ceil(r.a[1]) + 3; y < r.a[3] - 3; y += 2) for (let x = Math.ceil(r.a[0]) + 3; x < r.a[2] - 3; x += 2) { n++; const k = (y * f.info.width + x) * 3; if (Math.abs(f.data[k] - want[0]) > 1 || Math.abs(f.data[k + 1] - want[1]) > 1 || Math.abs(f.data[k + 2] - want[2]) > 1) off++; }
        say(`05 §4(5) the box at rest (${tag})`, [136, 260, 912, 1036].every((v, k) => Math.abs(r.a[k] / r.u - v) <= 0.5) && r.a.every((v, k) => Math.abs(v - r.b[k]) < 0.01) && off === 0 && r.home && !r.busy, `insertMin/Max ${r.a.map(v => (v / r.u).toFixed(1)).join(', ')}u (136, 260, 912, 1,036 asked); sleeve* equal: ${r.a.every((v, k) => Math.abs(v - r.b[k]) < 0.01)}; ${off} of ${n} sampled pixels inside it (3 px in) off ${r.hex} by more than 1/255; a cut under reduced motion: insertHome ${r.home}, busy ${r.busy}, phase ${r.phase}, theta ${r.theta}`);
      } finally { await p.close(); }
    }
  }
}

// The vinyl road on the site's own `/` after amendments 03 and 04, real inputs; frames into <dir>/road/. Each step reports what the stage shows; a step the stage has not built yet FAILS and is kept.
// Run B, step B6 (direction 04 amendment 07, scene side): `--b6 [--only=link,jade,field,tea,figure,strip,road] [--theme=dark]` -> captures/b6-scene/.
// Harness frames (canvas only, `labels=0&weather=clear`) unless a part says otherwise. One line per test, appended to checks.txt; a fail is kept as a fail.
// Tones on the stone are read as the amendment reads them, off the picture: "n B" and "n:1" are ratios of gamma luma (0.2126 R' + 0.7152 G' + 0.0722 B' of the bytes).
async function b6() {
  const dir = path.resolve(__dirname, '../captures/b6-scene'); fs.mkdirSync(dir, { recursive: true });
  const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').slice(k.length + 3), only = arg('only').split(',').filter(Boolean), want = k => !only.length || only.includes(k);
  const lines = [], say = (name, ok, note) => { const l = `${ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'} ${name}: ${note}`; lines.push(l); console.log(l); };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const errors = [];
  const open = async (theme, q = '', w = 1920, h = 1080) => {
    const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: 'dark' });
    p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await p.goto(`http://localhost:3000/v4-scene?labels=0&weather=clear&theme=${theme}${q}`);
    await p.waitForFunction(() => window.__feedScene?.ready, null, { timeout: 90000 });
    await sleep(900);
    return p;
  };
  const grabTo = async (p, file) => { const url = await p.evaluate(() => document.querySelector('canvas').toDataURL()); fs.writeFileSync(path.join(dir, file), Buffer.from(url.split(',')[1], 'base64')); return path.join(dir, file); };
  const sc = (p, fn, a) => p.evaluate(`(${fn})(window.__feedScene.scene, ${JSON.stringify(a ?? null)})`);
  const rawOf = async file => sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const maskOf = (p, ids) => sc(p, (s, ids) => { const m = s.idMask(ids); return { w: m.w, h: m.h, data: Array.from(m.data) }; }, ids);
  const row = async (tiles, out, h) => { const bufs = await Promise.all(tiles.map(t => sharp(t).resize({ height: h, kernel: 'cubic' }).png().toBuffer({ resolveWithObject: true }))); let x = 0; const comp = bufs.map(b => { const c = { input: b.data, left: x, top: 0 }; x += b.info.width + 8; return c; }); await sharp({ create: { width: x - 8, height: h, channels: 3, background: '#000' } }).composite(comp).png().toFile(out); return out; };
  const cut = (file, a, b, pad = 0) => { const l = Math.max(0, Math.round(a.x - pad)), t = Math.max(0, Math.round(a.y - pad)); return sharp(file).extract({ left: l, top: t, width: Math.round(b.x - a.x + 2 * pad), height: Math.round(b.y - a.y + 2 * pad) }).png().toBuffer(); };
  const ctx = { dir, arg, say, open, grabTo, sc, rawOf, maskOf, row, cut, errors, browser };
  try {
    say('renderer', null, await (async () => { const p = await open('dark', '&rm=1'); const r = await sc(p, s => s.info().renderer); await p.close(); return r; })());
    if (want('link')) await link8(ctx);
    if (want('jade')) await jade7(ctx);
    if (want('field')) await field7(ctx);
    if (want('tea')) await tea7(ctx);
    if (want('figure')) await figure7(ctx);
    if (want('strip')) await strip7(ctx);
    if (want('road')) await road5(browser, dir, say, errors);
  } finally { await browser.close(); }
  say('page errors', errors.length === 0, errors.length ? errors.slice(0, 4).join(' | ') : 'none');
  fs.appendFileSync(path.join(dir, 'checks.txt'), `-- ${new Date().toISOString()} --only=${only.join(',') || 'all'}\n` + lines.join('\n') + '\n');
}

// Run 8 (`--b6 --only=link`): the print pass links and a frame is drawn within a bound, in a browser that has never compiled it (a new launch is a new
// profile: no program is cached). Per theme: the print program's and the bamboo pass's link status and time (from linkProgram to the first status read),
// the print fragment's size as three hands it over, the time from navigation to the scene's first frame (`__feedScene.ready`), and that the frame is a
// picture (the canvas is not one colour). Bounds: ready within 8 s (3.5 s by night and 1.7 s by day on the build machine; 51 s and 35 s before run 8),
// the print fragment under 60,000 characters (54,499 now; 70,341 before).
async function link8({ say, errors }) {
  const HOOK = () => {
    const P = WebGL2RenderingContext.prototype, S = (window.__gl = { links: [] }), src = new WeakMap(), kind = new WeakMap(), att = new WeakMap(), rec = new WeakMap();
    const cs = P.createShader; P.createShader = function (t) { const s = cs.call(this, t); kind.set(s, t); return s; };
    const ss = P.shaderSource; P.shaderSource = function (s, x) { src.set(s, x); return ss.call(this, s, x); };
    const at = P.attachShader; P.attachShader = function (p, s) { if (!att.has(p)) att.set(p, []); att.get(p).push(s); return at.call(this, p, s); };
    const lp = P.linkProgram; P.linkProgram = function (p) { rec.set(p, { t0: performance.now() }); return lp.call(this, p); };
    const gp = P.getProgramParameter; P.getProgramParameter = function (p, n) {
      const r = gp.call(this, p, n), q = rec.get(p);
      if (n === this.LINK_STATUS && q && q.ms === undefined) {
        const f = (att.get(p) || []).find(s => kind.get(s) === this.FRAGMENT_SHADER), text = f ? src.get(f) : '';
        q.ms = Math.round(performance.now() - q.t0); q.ok = r; q.chars = text.length; q.log = r ? '' : String(this.getProgramInfoLog(p)).slice(0, 300);
        q.name = /uniform sampler2D tBam;/.test(text) && /sampleAt/.test(text) ? 'print' : /float twig\(int i, vec2 w\)/.test(text) ? (/float vTwig;/.test(text) ? 'twigs' : 'bamboo') : ''; S.links.push(q);
      }
      return r;
    };
  };
  for (const theme of ['dark', 'light']) {
    const fresh = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
    try {
      const p = await fresh.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, colorScheme: 'dark' });
      p.on('pageerror', e => errors.push(String(e))); await p.addInitScript(HOOK);
      const t0 = Date.now(); await p.goto(`http://localhost:3000/v4-scene?labels=0&weather=clear&rm=1&theme=${theme}`);
      const ready = await p.waitForFunction(() => window.__feedScene?.ready, null, { timeout: 180000 }).then(() => Date.now() - t0, () => null);
      const links = await p.evaluate(() => window.__gl.links), print = links.find(l => l.name === 'print'), bams = links.filter(l => l.name === 'bamboo' || l.name === 'twigs'), bam = bams.length === 2 ? { ok: bams.every(l => l.ok), ms: Math.max(...bams.map(l => l.ms)), log: bams.map(l => l.log).join(' ') } : null;
      const tones = ready === null ? 0 : await p.evaluate(() => { const c = document.querySelector('canvas'), k = document.createElement('canvas'); k.width = 96; k.height = 54; const x = k.getContext('2d'); x.drawImage(c, 0, 0, 96, 54); const d = x.getImageData(0, 0, 96, 54).data, set = new Set(); for (let i = 0; i < d.length; i += 4) set.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); return set.size; });
      say(`run 8 the print pass links (${theme}, a new profile)`, !!print && print.ok && !!bam && bam.ok, print ? `print: ${print.ok ? 'linked' : 'NOT LINKED ' + print.log} in ${print.ms} ms, ${print.chars} characters; the bamboo's two programs (r26: the culms, and a quad a twig): ${bam ? (bam.ok ? 'linked' : 'NOT LINKED ' + bam.log) + ` in ${bam.ms} ms` : `${bams.length} found (2 asked)`}; ${links.length} programs in all` : `no print program was linked (${links.length} programs)`);
      say(`run 8 the print fragment's size (${theme})`, !!print && print.chars < 60000, print ? `${print.chars} characters (under 60,000 asked; 70,341 before run 8)` : 'no print program');
      say(`run 8 a frame within the bound (${theme}, a new profile)`, ready !== null && ready <= 8000 && tones > 50, ready === null ? 'no frame in 180 s' : `the first frame ${ready} ms after navigation (8,000 or less asked); ${tones} tones on its 96 px copy (over 50: a picture, not a blank canvas)`);
    } finally { await fresh.close(); }
  }
}

// Run 8, the jade's bake-off (brief r25 item 3; direction 04 amendment 08): `--b7 --only=jade [--letters=0,a]` -> captures/b7-jade/src-<letter>/. Per candidate of
// `/v4-scene?jade=0|a|b|c` (scene/jade.ts: each its own variant of the print program, chosen when the scene is made): the whole frame, and the disc and the gourd
// at 200% (nearest: no pixel invented), in MAIN and in the sleeve view (record 3 on the platter, band 1 under the stylus), by night and by day. The gourd is
// cut only where the frame holds it whole (the sleeve view does not draw it where its lens would cut it). One line a frame says whether the candidate differs from `0`.
async function b7() {
  const dir = path.resolve(__dirname, '../captures/b7-jade'); fs.mkdirSync(dir, { recursive: true });
  const arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').slice(k.length + 3), only = arg('only').split(',').filter(Boolean), want = k => !only.length || only.includes(k);
  const lines = [], say = (name, ok, note) => { const l = `${ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'} ${name}: ${note}`; lines.push(l); console.log(l); };
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), errors = [];
  try {
    if (want('jade')) {
      const first = {}, W = 1920, H = 1080;
      for (const letter of (arg('letters') || '0,a,b,c').split(',')) {
        const out = path.join(dir, `src-${letter}`); fs.mkdirSync(out, { recursive: true });
        for (const theme of ['dark', 'light']) for (const [view, q] of [['MAIN', '&rm=1'], ['SLEEVE', '&rm=1&record=2&shot=SLEEVE&band=0']]) {
          const p = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, colorScheme: 'dark' });
          p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
          try {
            await p.goto(`http://localhost:3000/v4-scene?labels=0&weather=clear&theme=${theme}&jade=${letter}${q}`);
            await p.waitForFunction(() => window.__feedScene?.ready, null, { timeout: 90000 }); await sleep(900);
            const png = Buffer.from((await p.evaluate(() => document.querySelector('canvas').toDataURL())).split(',')[1], 'base64'), tag = `${view}-${theme}`;
            const st = await p.evaluate(() => { const s = window.__feedScene.scene, i = s.info(), o = s.anchors().objects; return { made: i.look.jade, renderer: i.renderer, j: i.jade, gMin: o.gourdMin, gMax: o.gourdMax }; });
            fs.writeFileSync(path.join(out, `frame-${tag}.png`), png);
            const crop = async (name, x0, y0, x1, y1) => { const l = Math.max(0, Math.round(x0)), t = Math.max(0, Math.round(y0)), w = Math.min(W, Math.round(x1)) - l, h = Math.min(H, Math.round(y1)) - t; await sharp(await sharp(png).extract({ left: l, top: t, width: w, height: h }).png().toBuffer()).resize({ width: w * 2, kernel: 'nearest' }).png().toFile(path.join(out, `${name}-${tag}-200.png`)); };
            const c = st.j.centre, r = 1.12 * Math.max(Math.hypot(st.j.x.x - c.x, st.j.x.y - c.y), Math.hypot(st.j.z.x - c.x, st.j.z.y - c.y)) + 12; await crop('disc', c.x - r, c.y - r, c.x + r, c.y + r);
            const whole = st.gMin && st.gMax && st.gMin.x >= 0 && st.gMin.y >= 0 && st.gMax.x <= W && st.gMax.y <= H; if (whole) await crop('gourd', st.gMin.x - 12, st.gMin.y - 12, st.gMax.x + 12, st.gMax.y + 12);
            const raw = (await sharp(png).removeAlpha().raw().toBuffer()); let n = 0, mx = 0;
            if (letter === '0') first[tag] = raw; else if (first[tag]) for (let i = 0; i < raw.length; i += 3) { const d = Math.max(Math.abs(raw[i] - first[tag][i]), Math.abs(raw[i + 1] - first[tag][i + 1]), Math.abs(raw[i + 2] - first[tag][i + 2])); if (d) { n++; if (d > mx) mx = d; } }
            say(`b7 jade ${letter} ${view} ${theme}`, st.made === letter ? null : false, `the scene was made with candidate ${st.made}; src-${letter}/frame-${tag}.png, disc-${tag}-200.png${whole ? `, gourd-${tag}-200.png` : ' (no gourd: this lens does not hold it whole)'}; ${letter === '0' ? 'the present build' : !first[tag] ? 'not compared (0 was not taken in this run)' : n ? `differs from 0 in ${n} px, ${mx}/255 at most` : 'a placeholder: equal to 0 pixel for pixel'}; ${st.renderer}`);
          } finally { await p.close(); }
        }
      }
    }
  } finally { await browser.close(); }
  say('page errors', errors.length === 0, errors.length ? errors.slice(0, 4).join(' | ') : 'none');
  fs.appendFileSync(path.join(dir, 'checks.txt'), `-- ${new Date().toISOString()} --only=${only.join(',') || 'all'}\n` + lines.join('\n') + '\n');
}

const Y7 = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
const hsv7 = ([r, g, b]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn || 1e-9; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: (h * 60 + 360) % 360, s: mx ? (mx - mn) / mx : 0, v: mx / 255 }; };
const f2 = n => Number(n).toFixed(2);
// Amendment 07 §1 (`--b6 --only=jade`): the disc and the gourd. E3 is MAIN at rest, E5c the sleeve view with band 1 under the stylus; E13 the lantern held at -8 and +8 degrees.
async function jade7({ dir, say, open, grabTo, sc, rawOf, maskOf, row, cut }) {
  const TOK = hsv7([0x58, 0xD9, 0xA0]);
  // the disc's top by its part id, each px placed on the disc by the frame's own anchors: its radius (0..1 of the disc's) and its bearing from the lantern's (degrees)
  const disc = async (p, file) => {
    const j = await sc(p, s => { const i = s.info(); return { ...i.jade, discIds: i.sleeve.discIds, armIds: i.sleeve.armIds }; });
    const m = await maskOf(p, j.discIds), arm = await maskOf(p, j.armIds), { data, info } = await rawOf(file), W = info.width;
    const ax = [j.x.x - j.centre.x, j.x.y - j.centre.y], az = [j.z.x - j.centre.x, j.z.y - j.centre.y], det = ax[0] * az[1] - ax[1] * az[0];
    const uv = (x, y) => { const dx = x - j.centre.x, dy = y - j.centre.y; return [(dx * az[1] - dy * az[0]) / det, (ax[0] * dy - ax[1] * dx) / det]; };
    const [lu, lv] = uv(j.lantern.x, j.lantern.y), la = Math.atan2(lv, lu);
    const px = [];
    for (let y = 2; y < m.h - 2; y++) for (let x = 2; x < W - 2; x++) {
      if (!m.data[y * W + x]) continue;
      let nearArm = false; for (let dy = -8; dy <= 8 && !nearArm; dy += 4) for (let dx = -8; dx <= 8; dx += 4) if (arm.data[(y + dy) * W + x + dx]) { nearArm = true; break; }
      const [u, v] = uv(x + 0.5, y + 0.5), r = Math.hypot(u, v); let a = (Math.atan2(v, u) - la) * 180 / Math.PI; a = ((a + 540) % 360) - 180;
      const i = (y * W + x) * 3; px.push({ x, y, r, a, nearArm, rgb: [data[i], data[i + 1], data[i + 2]], Y: Y7(data, i) });
    }
    return { j, px, W };
  };
  const mean = l => l.length ? l.reduce((s, v) => s + v, 0) / l.length : NaN, meanRgb = l => [0, 1, 2].map(k => mean(l.map(q => q.rgb[k])));
  const mm = r => r * 157.5, inSheen = a => Math.abs(a) < 45 || Math.abs(a) > 135;
  const grooved = q => { const R = mm(q.r), kb = (146 - R) / 16; return R > 80 && R < 143 && Math.abs((kb + 0.5) % 1 - 0.5) * 16 > 3; };
  const tiles = [];
  for (const [name, q] of [['E3 MAIN', '&rm=1'], ['E5c sleeve view', '&rm=1&record=2&shot=SLEEVE&band=0']]) {
    const p = await open('dark', q), tag = name.slice(0, 3).trim(), file = await grabTo(p, `JADE-${tag}-dark.png`), { j, px } = await disc(p, file);
    const top = px.filter(q => q.r <= 0.985 && q.r > j.label + 0.02 && !q.nearArm), rim = px.filter(q => q.r > 1.012 && q.a === q.a), all = px.filter(q => q.r > j.label + 0.02);
    const body = top.filter(q => grooved(q) && !inSheen(q.a) && (tag !== 'E5c' || mm(q.r) < 128)), B = mean(body.map(q => q.Y)), bh = hsv7(meanRgb(body));
    say(`07 §1 ${name}: the body's three numbers (grooved stone over the mat, outside the sheen)`, Math.abs(bh.h - TOK.h) <= 4 && bh.s / TOK.s >= 0.65 && bh.s / TOK.s <= 0.78 && bh.v / TOK.v >= 0.66 && bh.v / TOK.v <= 0.76, `hue ${bh.h.toFixed(1)} (token ${TOK.h.toFixed(1)}; within 4 asked), saturation ${f2(bh.s / TOK.s)} of the token's (0.65 to 0.78), value ${f2(bh.v / TOK.v)} of it (0.66 to 0.76); mean ${meanRgb(body).map(Math.round)}; B (luma) ${B.toFixed(1)}; ${body.length} px`);
    const ys = top.map(q => q.Y).sort((a, b) => a - b), p5 = ys[Math.floor(ys.length * 0.05)], p95 = ys[Math.floor(ys.length * 0.95)], mx = ys[ys.length - 1];
    say(`07 §1 ${name}: the top's 5th to 95th percentile`, p95 / p5 >= 1.6 && p95 / p5 <= 2.1, `${f2(p95 / p5)}:1 (1.6 to 2.1 asked); ${f2(p5 / B)} B to ${f2(p95 / B)} B`);
    say(`07 §1 ${name}: no pixel of the top over 1.35 B`, mx / B <= 1.35, `the brightest ${f2(mx / B)} B; ${top.filter(q => q.Y / B > 1.35).length} px of ${top.length} over`);
    const clear = top.filter(q => mm(q.r) > 62 && mm(q.r) < 73), cl = mean(clear.map(q => q.Y)), ch = hsv7(meanRgb(clear)), inner = top.filter(q => mm(q.r) > 82 && mm(q.r) < 96 && grooved(q));
    say(`07 §1 ${name}: the clear ring against the grooved stone`, cl / mean(inner.map(q => q.Y)) >= 0.74 && cl / mean(inner.map(q => q.Y)) <= 0.82 && ch.s / TOK.s >= 0.9, `${f2(cl / mean(inner.map(q => q.Y)))} of the grooved band beside it (0.74 to 0.82 asked), ${f2(cl / B)} B; its saturation ${f2(ch.s / TOK.s)} of the token's (0.9 or more asked)`);
    // radial steps: the mean by 2 mm ring outside the sheen and the arm; a step is a ratio of two rings 4 mm apart
    const rings = Array.from({ length: 48 }, (_, k) => mean(top.filter(q => mm(q.r) >= 60 + 2 * k && mm(q.r) < 62 + 2 * k && !inSheen(q.a)).map(q => q.Y))), steps = [];
    for (let k = 2; k < rings.length; k++) { const s = Math.max(rings[k] / rings[k - 2], rings[k - 2] / rings[k]); if (s > 1.15 && !(steps.length && 60 + 2 * k - steps[steps.length - 1].at <= 6)) steps.push({ at: 60 + 2 * k, s }); }
    say(`07 §1 ${name}: at most two radial steps over 1.15:1 (the ring's edge, the mat's edge)`, steps.length <= 2, steps.length ? steps.map(s => `${f2(s.s)}:1 at ${s.at} mm`).join(', ') : 'none over 1.15:1');
    const ov = top.filter(q => mm(q.r) > 149 && mm(q.r) < 155), near = mean(ov.filter(q => Math.abs(q.a) < 45).map(q => q.Y)), far = mean(ov.filter(q => Math.abs(q.a) > 135).map(q => q.Y));
    say(`07 §1 ${name}: the overhang, the lantern's side over the far side`, near / far >= 1.15, `${f2(near / far)}:1 (1.15 or more asked); the lantern's arc ${f2(near / B)} B (1.15 to 1.3 ruled), the far arc ${f2(far / B)} B (0.85 to 0.95)`);
    const cx = Math.round(j.centre.x), col = px.filter(q => q.r > 1.0 && Math.abs(q.x - cx) <= 1 && q.y > j.centre.y), rh = col.length / 3, nearRim = px.filter(q => q.r > 1.0 && q.y > j.centre.y && Math.abs(q.x - cx) < 40).map(q => q.Y).sort((a, b) => b - a), rimY = mean(nearRim.slice(0, Math.ceil(nearRim.length / 2)));
    say(`07 §1 ${name}: the rim at the near edge`, rh >= 3 && rimY / B >= 1.3, `${rh.toFixed(1)} px high under the disc's middle, its contour line included (3u or more asked; u is 1 px here), ${f2(rimY / B)} B over its brighter half (the rim proper, not the line under it; 1.3 or more asked)`);
    const bright = all.filter(q => { const h = hsv7(q.rgb); return h.s >= 0.9 * TOK.s && h.v >= 0.95 * TOK.v; });
    say(`07 §1 ${name}: the token's bright green where the light comes through`, bright.length / all.length >= 0.08, `${(100 * bright.length / all.length).toFixed(1)}% of the stone at 0.9 of the token's saturation and 0.95 of its value or more (8% or more asked)`);
    if (tag === 'E5c') { const play = top.filter(q => mm(q.r) > 132 && mm(q.r) < 143 && !inSheen(q.a)), rest = top.filter(q => mm(q.r) > 100 && mm(q.r) < 127 && grooved(q) && !inSheen(q.a)); say('07 §1 E5c: the playing band over the others', mean(play.map(q => q.Y)) / mean(rest.map(q => q.Y)) >= 1.12 && mean(play.map(q => q.Y)) / mean(rest.map(q => q.Y)) <= 1.2, `${f2(mean(play.map(q => q.Y)) / mean(rest.map(q => q.Y)))}:1 (1.12 to 1.2 asked)`); }
    if (tag === 'E3') {
      // E13: the overhang's brightest bearing follows the lantern (held at -8 and +8 degrees)
      const peak = async deg => { await sc(p, (s, d) => s.holdLantern(d), deg); await sleep(500); const f = await grabTo(p, `JADE-E13-${deg < 0 ? 'm' : 'p'}${Math.abs(deg)}.png`), d = await disc(p, f), o = d.px.filter(q => mm(q.r) > 149 && mm(q.r) < 155 && q.r <= 0.985 && !q.nearArm); let best = [0, -1]; for (let a = -180; a < 180; a += 5) { const v = mean(o.filter(q => Math.abs(((q.a - a + 540) % 360) - 180) < 12).map(q => q.Y)); if (v > best[1]) best = [a, v]; } const [lu, lv] = [d.j.lantern.x - d.j.centre.x, d.j.lantern.y - d.j.centre.y]; return { rel: best[0], lvl: best[1], frame: Math.atan2(lv, lu) * 180 / Math.PI }; };
      const a = await peak(-8), b = await peak(8); await sc(p, s => s.holdLantern(null));
      say('07 §1 E13: the brightest bearing of the overhang moves 5 degrees or more', Math.abs((b.rel + b.frame) - (a.rel + a.frame)) >= 5, `it moves ${f2(Math.abs((b.rel + b.frame) - (a.rel + a.frame)))} degrees on the frame between the lantern held at -8 and at +8 (the lantern hangs on the disc's own x line and swings along it, so its bearing from the disc does not turn: ${f2(Math.abs(b.frame - a.frame))} degrees); the brightest bearing stands ${a.rel} and ${b.rel} degrees off the lantern's; the lantern's arc reads ${f2(a.lvl)} and ${f2(b.lvl)} luma: its level answers, its bearing cannot`);
      // the gourd: its body's px split by the lantern's bearing on the frame
      await sleep(300); const gfile = await grabTo(p, 'JADE-E3-dark.png'), g = await sc(p, s => s.info().jade), gm = await maskOf(p, [g.gourdBody]), { data, info } = await rawOf(gfile), W = info.width;
      const dir2 = [g.gourdLantern.x - g.gourdMid.x, g.gourdLantern.y - g.gourdMid.y], dl = Math.hypot(...dir2), top2 = g.gourdAxis[1].y, foot = g.gourdAxis[0].y, hgt = foot - top2, lit = [], shade = [], neck = [], belly = [], limb = [], inner = [];
      const rowsX = {}; for (let y = 0; y < gm.h; y++) for (let x = 0; x < W; x++) if (gm.data[y * W + x]) { const r = rowsX[y] || (rowsX[y] = [x, x]); r[0] = Math.min(r[0], x); r[1] = Math.max(r[1], x); }
      for (const ys of Object.keys(rowsX)) { const y = +ys, [x0, x1] = rowsX[y], half = (x1 - x0) / 2, mid = (x0 + x1) / 2, t = (foot - y) / hgt; for (let x = x0; x <= x1; x++) { if (!gm.data[y * W + x]) continue; const i = (y * W + x) * 3, q = { rgb: [data[i], data[i + 1], data[i + 2]], Y: Y7(data, i) }, s = ((x - mid) * dir2[0]) / dl / Math.max(half, 1); if (half < 14 && t > 0.3) neck.push(q); else { (s > 0.15 ? lit : s < -0.15 ? shade : inner).push(q); if (t < 0.4 && Math.abs(s) < 0.25) belly.push(q); if (s > 0.72 && s < 0.92) limb.push(q); } } }
      const sat = l => hsv7(meanRgb(l)).s, yl = mean(lit.map(q => q.Y)), ysd = mean(shade.map(q => q.Y)), litIn = lit.filter((_, k) => k % 1 === 0);
      say('07 §1 the gourd: its shade side against its lit side', ysd / yl >= 0.55 && ysd / yl <= 0.8 && sat(shade) / sat(lit) >= 1.15, `shade mean ${f2(ysd / yl)} of lit (0.55 to 0.8 asked); its saturation ${f2(sat(shade) / sat(lit))} times the lit side's (1.15 or more asked); lit ${meanRgb(lit).map(Math.round)}, shade ${meanRgb(shade).map(Math.round)}`);
      say('07 §1 the gourd: the neck and waist over the lower bulb\'s middle', mean(neck.map(q => q.Y)) / mean(belly.map(q => q.Y)) >= 1.15, `${f2(mean(neck.map(q => q.Y)) / mean(belly.map(q => q.Y)))}:1 (1.15 or more asked; ${neck.length} and ${belly.length} px)`);
      say('07 §1 the gourd: no pale rim on its lit side', Math.max(mean(limb.map(q => q.Y)) / yl, yl / mean(limb.map(q => q.Y))) <= 1.1, `the lit-side limb (0.72 to 0.92 of the half width: its contour line left out) ${f2(mean(limb.map(q => q.Y)) / yl)} of the lit side's mean (within 1.1:1 asked; ${litIn.length} px lit)`);
      // its shadow carries its light: jade-hue px on the top within 60 px of its foot (the slab's top by the scene's mask)
      await sc(p, s => s.mask('slab')); const sm = await rawOf(await grabTo(p, 'JADE-slab-mask.png')); await sc(p, s => s.mask(false));
      let patch = 0; for (let y = Math.round(foot - 30); y < Math.round(foot + 50); y++) for (let x = Math.round(g.gourdMid.x - 110); x < Math.round(g.gourdMid.x + 110); x++) { const i = (y * W + x) * 3; if (sm.data[i] < 128) continue; const h = hsv7([data[i], data[i + 1], data[i + 2]]); if (h.h > 140 && h.h < 170 && h.s > 0.45 && h.v > 0.2) patch++; }
      say('07 §1 the gourd: a jade patch in its shadow', patch >= 40, `${patch} px of jade hue (140 to 170 degrees, saturation over 0.45) on the top round its foot (40 or more asked)`);
      // the sheet a reviewer is shown: round 12's disc and gourd, this build's, the owner's photograph, at 200% and more
      const o = await sc(p, s => s.anchors().objects), r12 = path.resolve(__dirname, '../captures/round-12/E3-main-V16-dark.png');
      const a2 = { x: j.centre.x - 135, y: j.centre.y - 66 }, b2 = { x: j.centre.x + 135, y: j.centre.y + 66 };
      tiles.push(...(fs.existsSync(r12) ? [await cut(r12, a2, b2)] : []), await cut(gfile, a2, b2), ...(fs.existsSync(r12) ? [await cut(r12, o.gourdMin, o.gourdMax, 12)] : []), await cut(gfile, o.gourdMin, o.gourdMax, 12));
    } else tiles.push(await cut(file, { x: j.centre.x - 1.08 * Math.abs(j.x.x - j.centre.x) - 20, y: j.centre.y - 150 }, { x: j.centre.x + 1.08 * Math.abs(j.x.x - j.centre.x) + 20, y: j.centre.y + 150 }));
    await p.close();
  }
  await row([...tiles, path.resolve(__dirname, '../refs/owner/d09-2-jade-vinyl-material.png')], path.join(dir, 'JADE-beside-d09-2.png'), 400);
  say('07 §1 the sheet', null, 'JADE-beside-d09-2.png: round 12 and this build, the disc; round 12 and this build, the gourd; this build, the disc in the sleeve view; the photograph of the owner (the question put to the reviewer decides, not these lines)');
}

// Amendment 07 §4 (`--b6 --only=field`): MAIN's field. The measure on the 320 px copy (luma): E the mean Sobel magnitude (the 3 x 3 kernel over 4, in 1/255),
// b the share of px over 10/255. S: the boxes of crate, player and lantern joined, grown 48u. F: the frame less every object's box grown 16u (crate, player,
// gourd, tea, lantern by the anchors; the table with its sleds and their mirror by the scene's own ground mask). A harness frame holds no DOM; the baseline is
// the same harness frame of round 12's scene (BASE-round12-harness-MAIN-V16-dark.png, taken before this run's first edit).
async function field7({ dir, say, open, grabTo, sc, rawOf, row }) {
  const edge = async (file, F, S) => {
    const { data, info } = await sharp(file).removeAlpha().resize(320).greyscale().raw().toBuffer({ resolveWithObject: true }), [w, h] = [info.width, info.height], k = w / (await sharp(file).metadata()).width;
    const at = (x, y) => data[y * w + x], acc = { F: [0, 0, 0], S: [0, 0, 0] };
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const gx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1), gy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1), m = Math.hypot(gx, gy) / 4;
      const X = (x + 0.5) / k, Y = (y + 0.5) / k;
      for (const [name, inside] of [['F', F(X, Y)], ['S', S(X, Y)]]) if (inside) { acc[name][0] += m; acc[name][1] += m > 10 ? 1 : 0; acc[name][2]++; }
    }
    return { EF: acc.F[0] / acc.F[2], bF: acc.F[1] / acc.F[2], ES: acc.S[0] / acc.S[2], nF: acc.F[2] };
  };
  const inBox = (b, g) => (X, Y) => X >= b[0] - g && X <= b[2] + g && Y >= b[1] - g && Y <= b[3] + g;
  let base = null;
  for (const [vp, w] of [['V16', 1920], ['V21', 2520], ['V32', 3840]]) {
    const p = await open('dark', '&rm=1', w, 1080), file = await grabTo(p, `FIELD-MAIN-${vp}-dark.png`); await sharp(file).resize(320).png().toFile(file.replace(/\.png$/, '-320.png'));
    const o = await sc(p, s => s.anchors().objects), f = await sc(p, s => s.info().field), u = Math.min(1, w / 1500);
    await sc(p, s => s.mask('wall')); const mw = await rawOf(await grabTo(p, `FIELD-mask-wall-${vp}.png`)); await sc(p, s => s.mask('field')); const mf = await rawOf(await grabTo(p, `FIELD-mask-floor-${vp}.png`)); await sc(p, s => s.mask('slab')); const ms = await rawOf(await grabTo(p, `FIELD-mask-slab-${vp}.png`)); await sc(p, s => s.mask(false));
    // the table's box: the slab's top by its mask, and under it every px that is not ground (its body, its sleds, their mirror), inside the slab's width
    const sb = [1e9, 1e9, -1, -1]; for (let y = 0; y < 1080; y++) for (let x = 0; x < w; x++) if (ms.data[(y * w + x) * 3] > 128) { sb[0] = Math.min(sb[0], x); sb[1] = Math.min(sb[1], y); sb[2] = Math.max(sb[2], x); sb[3] = Math.max(sb[3], y); }
    for (let y = sb[3]; y < 1080; y++) { let any = false; for (let x = sb[0]; x <= sb[2]; x += 2) if (mw.data[(y * w + x) * 3] < 128 && mf.data[(y * w + x) * 3] < 128) { any = true; break; } if (any) sb[3] = y; }
    // the lantern's post and arm are the lantern's: every px over its shade that is not ground, in the band from 80u left of it to 20u right
    const mast = [1e9, 1e9, -1, -1]; for (let y = 0; y < o.lanternMin.y; y++) for (let x = Math.max(0, Math.round(o.lanternMin.x - 80 * u)); x < o.lanternMax.x + 20 * u; x++) if (mw.data[(y * w + x) * 3] < 128 && mf.data[(y * w + x) * 3] < 128) { mast[0] = Math.min(mast[0], x); mast[1] = Math.min(mast[1], y); mast[2] = Math.max(mast[2], x); mast[3] = Math.max(mast[3], y); }
    const boxes = ['crate', 'deck', 'gourd', 'tea', 'lantern'].map(n => [o[n + 'Min'].x, o[n + 'Min'].y, o[n + 'Max'].x, o[n + 'Max'].y]), sub = [0, 1, 4].map(i => boxes[i]), Sb = [Math.min(...sub.map(b => b[0])), Math.min(...sub.map(b => b[1])), Math.max(...sub.map(b => b[2])), Math.max(...sub.map(b => b[3]))];
    const S = inBox(Sb, 48 * u), ins = [...boxes, sb, ...(mast[2] > 0 ? [mast] : [])].map(b => inBox(b, 16 * u)), F = (X, Y) => !ins.some(fn => fn(X, Y));
    const m = await edge(file, F, S);
    if (vp === 'V16') {
      const b0 = path.join(dir, 'BASE-round12-harness-MAIN-V16-dark.png'); base = fs.existsSync(b0) ? await edge(b0, F, S) : null;
      const r12 = path.resolve(__dirname, '../captures/round-12/E3-main-V16-dark.png'), own = path.resolve(__dirname, '../refs/owner/owner-6-glass-pagoda-silhouette.png');
      // round 12's own E3 (the site, with its DOM): the bar's band and the name block left out of F as well; owner-6: outside its subject's box (the pagoda: the middle 44% of its width, from 12% to 80% of its height, by eye)
      const e12 = fs.existsSync(r12) ? await edge(r12, (X, Y) => F(X, Y) && Y > 150 && !(X < 440 && Y < 340) && Y < 1000, S) : null;
      const om = await sharp(own).metadata(), e6 = await edge(own, (X, Y) => !(X > 0.28 * om.width && X < 0.72 * om.width && Y > 0.12 * om.height && Y < 0.8 * om.height), () => false);
      say('07 §4 the measure, V16: b in F', m.bF <= 0.05, `${(100 * m.bF).toFixed(2)}% of F's px over 10/255 (5% or less asked); round 12's scene in the same harness frame ${base ? (100 * base.bF).toFixed(2) : '?'}%; round 12's E3 (with its DOM left out by zone) ${e12 ? (100 * e12.bF).toFixed(2) : '?'}%`);
      say('07 §4 the measure, V16: E in F against round 12', base && m.EF / base.EF <= 0.55, `E in F ${m.EF.toFixed(3)}; round 12's scene in the same harness frame ${base ? base.EF.toFixed(3) : '?'}: ${base ? f2(m.EF / base.EF) : '?'} of it (0.55 or less asked); round 12's E3 capture ${e12 ? e12.EF.toFixed(3) : '?'}`);
      say('07 §4 the measure, V16: E in F against owner-6', m.EF / e6.EF <= 1.6, `${f2(m.EF / e6.EF)} times owner-6's outside its subject's box (${e6.EF.toFixed(3)}; 1.6 or less asked; the box is set by eye)`);
      // counts, sizes and places from the handle
      const inView = f.lamps.filter(l => l.at.x > 0 && l.at.x < w && l.at.y > 0), xs = inView.map(l => l.at.x).sort((a, b) => a - b), gaps = xs.slice(1).map((x, i) => x - xs[i]), alike = gaps.some((g, i) => gaps.some((h, j) => j > i && Math.max(g, h) / Math.min(g, h) < 1.15));
      const sizes = inView.map(l => 2 * Math.hypot(l.edge.x - l.at.x, l.edge.y - l.at.y) / u), up = inView.map(l => (l.foot.y - l.at.y) / u), halo = Math.hypot(o.lanternMax.x - o.lanternMin.x, o.lanternMax.y - o.lanternMin.y) * 0.6;
      const near = inView.filter(l => [...boxes, [48 * u, 84 * u, 420 * u, 320 * u]].some(b => inBox(b, 32 * u)(l.at.x, l.at.y)) || Math.hypot(l.at.x - (o.lanternMin.x + o.lanternMax.x) / 2, l.at.y - (o.lanternMin.y + o.lanternMax.y) / 2) < halo + 32 * u);
      // (run 7: the line as amendment 07 §4 wrote it asked 9u ramps on one line sagging 20u at most; nine such read as red specks on a ruled line, and the owner's "more, smaller lighting sources, also warm lighting like the lantern" asks for lamps. Now: seven to nine, soft discs of unequal size (each 13u across or less, the largest 1.5 times the smallest or more), at unequal heights inside the 40 to 110u band (30u or more between the lowest and the highest), no two gaps alike, none near an object, the name block or the lantern's halo)
      say('07 §4 the far lamps (run 7: small lamps in a band, not points on a line)', inView.length >= 7 && inView.length <= 9 && sizes.every(v => v <= 13) && Math.max(...sizes) / Math.min(...sizes) >= 1.5 && !alike && !near.length && Math.max(...up) - Math.min(...up) >= 30 && up.every(v => v >= 40 && v <= 110), `${inView.length} in view (7 to 9 asked); soft discs ${sizes.map(v => v.toFixed(1)).join(', ')}u across (13u or less, unequal by 1.5 or more), a bloom about four radii round each; ${up.map(v => Math.round(v)).join(', ')}u over the waterline (40 to 110, 30u or more apart in height); gaps ${gaps.map(v => Math.round(v)).join(', ')} px${alike ? ' (two within 15%)' : ''}; ${near.length} within 32u of an object's box, the name block or the lantern's halo`);
      const dist = (q, b) => Math.hypot(Math.max(b[0] - q.x, 0, q.x - b[2]), Math.max(b[1] - q.y, 0, q.y - b[3])), leafD = f.leaves.map(q => Math.min(...[...boxes, sb].map(b => dist(q, b))) / u);
      say('07 §4 the leaves afloat', f.leaves.length === 2 && leafD.every(d => d >= 160) && f.leaves.every(q => q.x > 0 && q.x < w && q.y < 1080), `${f.leaves.length} (two asked), at ${f.leaves.map(q => `${Math.round(q.x)}, ${Math.round(q.y)}`).join(' and ')}; ${leafD.map(d => Math.round(d)).join(' and ')}u from the nearest object's box, the table's included (160 or more asked); no ring, no outline`);
      const tea = boxes[3], litD = f.stemsLit.map(q => dist(q, tea) / u), inW = f.stemsLit.every(q => q.x >= o.stemsMin.x - 60 * u && q.x <= o.stemsMax.x + 60 * u);
      say('07 §4 the stems\' lit leaves', f.stemsLit.length === 0 && !o.stemsMin && inW && litD.length === 0, `(r26: the owner's direction 13, point 9: the three real stems are removed, so none is asked; 4 to 6 before) ${f.stemsLit.length} lit, ${o.stemsMin ? 'and the stems still have a box in the anchors' : 'no stems in the anchors'}, springing at ${f.stemsLit.map(q => `${Math.round(q.x)}, ${Math.round(q.y)}`).join('; ')}; ${litD.map(d => Math.round(d)).join(', ')}u from the tea's box (120 or more asked); ${inW ? 'within' : 'NOT within'} the stems' own width grown 60u`);
      const o6 = await sharp(own).resize({ height: 760 }).png().toBuffer();
      await row([file, await sharp(file).resize(320).resize(960, null, { kernel: 'nearest' }).png().toBuffer(), ...(fs.existsSync(r12) ? [await sharp(r12).resize(320).resize(960, null, { kernel: 'nearest' }).png().toBuffer()] : []), o6], path.join(dir, 'FIELD-main-sheet.png'), 620);
    }
    say(`07 §4 the measure, ${vp}: E in S over E in F`, m.ES / m.EF >= 3 && m.bF <= 0.05, `${f2(m.ES / m.EF)} (3 or more asked): E in S ${m.ES.toFixed(3)}, in F ${m.EF.toFixed(3)}; b in F ${(100 * m.bF).toFixed(2)}% (5% or less)${base && vp === 'V16' ? `; round 12's scene: ${f2(base.ES / base.EF)}` : ''}`);
    await p.close();
  }
}

// Amendment 07 §2 (`--b6 --only=tea`), the scene's half: the ring's two sides and its mean against round 12's, the band at eight bearings, the lens,
// the kettle, the boxes, R's water. The text's tests are the stage's.
async function tea7({ dir, say, open, grabTo, sc, rawOf, row }) {
  const lum = (d, i) => { const l = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * l(d[i]) + 0.7152 * l(d[i + 1]) + 0.0722 * l(d[i + 2]); };
  for (const [vp, w, h, themes] of [['V16', 1920, 1080, ['dark', 'light']], ['V21', 2520, 1080, ['dark']], ['V32', 3840, 1080, ['dark']], ['1366', 1366, 768, ['dark']]]) for (const theme of themes) {
    const p = await open(theme, '&rm=1&shot=TEA', w, h), tag = `${vp} ${theme}`, file = await grabTo(p, `TEA-${vp}-${theme}.png`), u = Math.min(h / 1080, w / 1500);
    const inf = await sc(p, s => s.info()), o = await sc(p, s => s.anchors().objects), { data } = await rawOf(file), cx = 488 * u, cy = 606 * u;
    // by clock bearing (0 at twelve, clockwise) and radius (u): the mean luminance of an arc of the ring
    const arc = (h0, h1, r0, r1, img = data, W = w, k = u) => { let s = 0, n = 0; for (let a = h0 * 30; a <= h1 * 30; a += 1) for (let r = r0; r <= r1; r += 1) { const x = Math.round(488 * k + r * k * Math.sin(a * Math.PI / 180)), y = Math.round(606 * k - r * k * Math.cos(a * Math.PI / 180)); s += lum(img, (y * W + x) * 3); n++; } return s / n; };
    const pitch = inf.tea.pitch; await sc(p, s => s.mask('wall')); const mw = await rawOf(await grabTo(p, `TEA-mask-wall-${vp}-${theme}.png`)); await sc(p, s => s.mask(false)); let wallPx = 0, seen = 0; for (let i = 0; i < mw.data.length; i += 3) if (mw.data[i] > 128) { wallPx++; if (Math.max(Math.abs(data[i] - data[0]), Math.abs(data[i + 1] - data[1]), Math.abs(data[i + 2] - data[2])) > 2) seen++; }
    say(`07 §2 the lens (${tag})`, pitch >= 62 && pitch <= 66 && seen === 0, `pitch ${pitch} degrees (62 to 66 asked); the wall stands behind ${wallPx} px of the frame's top and ${seen} of them differ from the frame's first px by more than 2/255 (under a lens this steep the wall is not lit and prints the water's hex: no horizon)`);
    if (theme === 'dark') {
      const lipLit = arc(1, 5, 420, 434), lipFar = arc(7, 11, 420, 434), wallLit = arc(7, 11, 386, 412), wallFar = arc(1, 5, 386, 412);
      say(`07 §2 the ring's two sides (${tag})`, lipLit / lipFar >= 1.8 && wallLit / wallFar >= 1.8, `the lip from one to five o'clock ${f2(lipLit / lipFar)} times its seven to eleven arc (1.8 or more asked); the wall the reverse, ${f2(wallLit / wallFar)} times (1.8 or more asked)`);
      const r12 = path.resolve(__dirname, `../captures/round-12/EX-tea-${vp === '1366' ? '1366' : vp + '-dark'}.png`);
      if (fs.existsSync(r12)) { const b = await rawOf(r12), mine = arc(0, 12, 384, 434), was = arc(0, 12, 384, 434, b.data, b.info.width, b.info.width === w ? u : b.info.width / w * u); say(`07 §2 the ring's mean against round 12's (${tag})`, mine / was >= 0.45 && mine / was <= 0.6, `${f2(mine / was)} of it (0.45 to 0.6 asked): ${mine.toFixed(4)} against ${was.toFixed(4)}, linear luminance over the lip and the wall, all round`); }
      // the band: at eight bearings, how far inside the meniscus (376u) the tea differs from the field's hex by more than 3/255
      const fh = inf.tea.fieldHex, fr = [1, 3, 5].map(i => parseInt(fh.slice(i, i + 2), 16)), widths = [0, 1.5, 3, 4.5, 6, 7.5, 9, 10.5].map(hr => { let n = 0; for (let r = 375; r > 250; r--) { const a = hr * 30 * Math.PI / 180, x = Math.round(cx + r * u * Math.sin(a)), y = Math.round(cy - r * u * Math.cos(a)), i = (y * w + x) * 3; if (Math.max(Math.abs(data[i] - fr[0]), Math.abs(data[i + 1] - fr[1]), Math.abs(data[i + 2] - fr[2])) > 3) n = 376 - r; else if (376 - r > n + 6) break; } return n; });
      say(`07 §2 the band's width at eight bearings (${tag})`, widths[2] <= 14 && widths[6] >= 50 && widths[6] <= 64 && widths.every((v, i) => i === 6 || i === 2 || i === 0 || v <= 26), `twelve ${widths[0]}u (with the wall's stroke), half past one ${widths[1]}, three ${widths[2]} (10 asked; the slits lie beside it), half past four ${widths[3]}, six ${widths[4]}, half past seven ${widths[5]}, nine ${widths[6]} (60 asked), half past ten ${widths[7]}`);
    }
    const names = ['lantern', 'gourd', 'tea', 'kettle'], rim = (488 + 436) * u, whole = n => { const a = o[n + 'Min'], b = o[n + 'Max']; return a && b && a.x >= rim && b.x <= w && a.y >= 0 && b.y <= h; }, kw = (o.kettleMax.x - o.kettleMin.x) / u, end = (w - o.tableR.x) / u;
    say(`07 §2 R (${tag})`, names.every(whole) && kw >= 200 && o.lanternMin.x / u >= 1000 && end >= 80 && (vp !== 'V16' || end <= 160), `${names.map(n => `${n} ${whole(n) ? 'whole' : 'NOT whole in R'}`).join(', ')}; the kettle with spout and bail ${kw.toFixed(0)}u across (its body 200u or more asked); the lantern from x ${(o.lanternMin.x / u).toFixed(0)}u (1,000 or more and 30u clear of the lip at ${((488 + 436)).toFixed(0)}u); the table's end ${end.toFixed(0)}u inside the right edge (80 to 160 asked at V16); not drawn: ${[...inf.hidden, ...(inf.crateDrawn ? [] : ['crate'])].join(' ') || 'none'}`);
    if (theme === 'dark') {
      // R's water: the px right of the lip that the scene's own floor mask calls water, and the share of them that differ from bed by more than 3/255
      await sc(p, s => s.mask('field')); const mf = await rawOf(await grabTo(p, `TEA-mask-floor-${vp}.png`)); await sc(p, s => s.mask(false)); let wat = 0, dif = 0, tot = 0;
      for (let y = 0; y < h; y++) for (let x = Math.ceil(rim); x < w; x++) { tot++; const i = (y * w + x) * 3; if (mf.data[i] < 128) continue; wat++; if (Math.max(Math.abs(data[i] - 0x0A), Math.abs(data[i + 1] - 0x13), Math.abs(data[i + 2] - 0x10)) > 3) dif++; }
      say(`07 §2 R's water (${tag})`, dif / wat >= 0.04 && dif / wat <= 0.12, `water over ${(100 * wat / tot).toFixed(0)}% of R; ${(100 * dif / wat).toFixed(1)}% of its px differ from bed (4 to 12% asked: not dead, not busy)`);
    }
    if (vp === 'V16') await sharp(file).resize(320).png().toFile(file.replace(/\.png$/, '-320.png'));
    // (run 7) the sheet: the rest frame by night; under it the day's frame at half size and the night's 320 px copy, doubled
    if (vp === 'V16' && theme === 'light') { const d = path.join(dir, 'TEA-V16-dark.png'); await sharp({ create: { width: 1920, height: 1080 + 8 + 540, channels: 3, background: '#000' } }).composite([{ input: d, left: 0, top: 0 }, { input: await sharp(file).resize(960).png().toBuffer(), left: 0, top: 1088 }, { input: await sharp(d).resize(320).resize(640, null, { kernel: 'nearest' }).png().toBuffer(), left: 1000, top: 1088 }]).png().toFile(path.join(dir, 'TEA-sheet.png')); }
    await p.close();
  }
}

// Amendment 07 §3 (`--b6 --only=figure`), the scene's half: ASK ready (the form held at 2 s), dark and light, their 320 px copies, the sheet beside the
// Guide and round 12's frame; from the handle the three sizes' shares and the layers'; from the frame the pale tone, the dark tone and the field about the head.
async function figure7({ dir, say, open, grabTo, sc, rawOf, row, cut }) {
  const tiles = [], lum = (d, i) => { const l = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * l(d[i]) + 0.7152 * l(d[i + 1]) + 0.0722 * l(d[i + 2]); };
  for (const theme of ['dark', 'light']) {
    const p = await open(theme, ''); await sc(p, s => { s.setShot('ASK', { instant: true }); s.setAsk(true, { over: null, instant: true }); }); await sleep(2600); await sc(p, s => s.holdFigure(2)); await sleep(500);
    const file = await grabTo(p, `ASK-ready-V16-${theme}.png`); await sharp(file).resize(320).png().toFile(file.replace(/\.png$/, '-320.png'));
    const inf = await sc(p, s => s.info()), o = await sc(p, s => s.anchors().objects), c = inf.figure.classes ?? {} /* r27 run 4: amendment 09 §3 replaced the three sizes: these 07 §3 lines are stale and fail as they stand (tools/figcheck.cjs holds 09 §3's) */, n = c.core + c.body + c.rim, gh = o.gourdFoot.y - o.gourdTop.y;
    const a = { x: Math.max(0, o.gourd.x - 2.1 * gh), y: Math.max(0, o.gourdTop.y - 2.75 * gh) }, b = { x: Math.min(1920, o.gourd.x + 2.6 * gh), y: Math.min(1080, o.gourdFoot.y + 30) };
    if (theme === 'dark') {
      say('07 §3 three sizes, three depths (the handle)', c.core / n >= 0.4 && c.core / n <= 0.5 && c.body / n >= 0.35 && c.body / n <= 0.45 && c.rim / n >= 0.1 && c.rim / n <= 0.2 && c.back > 0 && c.front > 0, `${inf.figure.count} pieces (${(inf.figure.count / 10540).toFixed(2)} times round 12's; 1.6 to 2.2 asked); core ${(100 * c.core / n).toFixed(0)}% (40 to 50), body ${(100 * c.body / n).toFixed(0)}% (35 to 45), rim plates ${(100 * c.rim / n).toFixed(0)}% (10 to 20); back layer ${(100 * c.back / n).toFixed(0)}% (a quarter asked), front ${(100 * c.front / n).toFixed(0)}%; glints ${(100 * c.glints / n).toFixed(1)}% of all, held still (the Fallback)`);
      const r12 = path.resolve(__dirname, '../captures/round-12/E11-3-ready-V16-dark.png'); if (fs.existsSync(r12)) tiles.push(await cut(r12, a, b));
    }
    // the marks' mask (the figure's pieces): their px in the frame by luminance; the field about them
    await sc(p, s => s.mask('marks')).catch(() => {}); await sc(p, s => s.mask(false));
    const { data } = await rawOf(file); const ys = []; for (let y = Math.round(a.y); y < Math.round(o.gourdTop.y); y += 2) for (let x = Math.round(a.x); x < Math.round(b.x); x += 2) ys.push(lum(data, (y * 1920 + x) * 3)); ys.sort((p, q) => p - q);
    say(`07 §3 the frame about the figure (${theme})`, null, `luminance in its box over the gourd: 5th percentile ${ys[Math.floor(ys.length * 0.05)].toFixed(3)}, median ${ys[Math.floor(ys.length * 0.5)].toFixed(3)}, 95th ${ys[Math.floor(ys.length * 0.95)].toFixed(3)}, 99th ${ys[Math.floor(ys.length * 0.99)].toFixed(3)} (the three ratios by mask are not measured in this run)`);
    tiles.push(await cut(file, a, b));
    if (theme === 'dark') tiles.push(await sharp(await cut(file, a, b)).resize({ width: Math.round((b.x - a.x) / 6) }).png().toBuffer());
    if (theme === 'dark') {
      // (run 7) measured on a still frame (reduced motion: the pieces do not wander between the frame and its masks)
      const p2 = await open('dark', '&rm=1'); await sc(p2, s => { s.setShot('ASK', { instant: true }); s.setAsk(true, { over: null, instant: true }); }); await sleep(1500);
      const still = (await rawOf(await grabTo(p2, 'ASK-ready-V16-dark-still.png'))).data, inf2 = await sc(p2, s => s.info());
      // (run 7) the halo's profile, read up the frame from the face's middle over the wall alone (the handle gives its centre and the px of 1.08 H): linear luminance over the wall's own at 2.1 H, as a share of the pale core (the 99th percentile of the figure's box)
      const [hx, hyB, hz] = inf2.figure.halo[0], hy = 1080 - hyB, H = hz / 1.08, core = ys[Math.floor(ys.length * 0.99)];
      await sc(p2, s => s.mask('wall')); const mw = await rawOf(await grabTo(p2, 'ASK-mask-wall.png')); await sc(p2, s => s.mask('marks')); const mk = await rawOf(await grabTo(p2, 'ASK-mask-marks.png')); await sc(p2, s => s.mask(false));
      // (bare wall: the wall's mask, and none of the figure's pieces within 3 px)
      const bare = i => mw.data[i] > 128 && [-3, 0, 3].every(dx => [-3, 0, 3].every(dy => mk.data[i + (dy * 1920 + dx) * 3] < 128));
      const up = r => { const y = Math.round(hy - r * H), x = Math.round(hx); return y > 4 && bare((y * 1920 + x) * 3) ? lum(still, (y * 1920 + x) * 3) : NaN; }, base = up(2.1);
      const rs = [0.8, 1.0, 1.2, 1.4, 1.6, 1.85], prof = rs.map(r => (up(r) - base) / core), seen = prof.filter(v => v === v);
      let step = 1, stepAt = ''; for (let y = Math.round(hy - 1.9 * H); y < Math.round(hy - 0.8 * H) - 2; y++) { const i = (y * 1920 + Math.round(hx)) * 3, j = i + 1920 * 3; if (y > 4 && bare(i) && bare(j)) { const r = Math.max(Y7(still, i), Y7(still, j)) / Math.max(1, Math.min(Y7(still, i), Y7(still, j))); if (Math.abs(Y7(still, i) - Y7(still, j)) > 1.5 && r > step) { step = r; stepAt = `x ${Math.round(hx)}, y ${y}: ${[still[i], still[i + 1], still[i + 2]]} and ${[still[j], still[j + 1], still[j + 2]]}`; } } }
      say('07 §3 the profile of the halo (run 7)', seen.length >= 3 && seen.every((v, i) => i === 0 || v <= seen[i - 1] + 0.004) && seen[seen.length - 1] <= 0.02 && step <= 1.04, `over the wall above the face, as a share of the pale core's luminance (${core.toFixed(3)}): ${rs.map((r, i) => `${r} H ${prof[i] === prof[i] ? prof[i].toFixed(3) : 'hidden'}`).join(', ')} (falling all the way to nothing at 1.9 H asked; 0.30 at 0.75 H ruled, 0.5 of the halo's tone laid: see light.ts); the largest step between two px, one under the other, ${step.toFixed(3)}:1 (1.04 or less asked; a difference of 1/255 is the byte's own step and is not counted; at ${stepAt || 'none'}; face at ${Math.round(hx)}, ${Math.round(hy)}, H ${Math.round(H)} px)`);
      // (run 7) the thrown light: each place's px that the figure's light changes (held at nothing, then as it stands), their mean gamma luma with it over without
      await sc(p2, s => s.holdFigureLight(0)); await sleep(400); const off = await rawOf(await grabTo(p2, 'ASK-ready-V16-dark-nolight.png')); await sc(p2, s => s.holdFigureLight(null)); await sleep(300);
      await sc(p2, s => s.mask('slab')); const ms = await rawOf(await grabTo(p2, 'ASK-mask-slab.png')); await sc(p2, s => s.mask(false));
      const gw = o.gourdMax.x - o.gourdMin.x, box = (n, g = 6) => o[n + 'Min'] && [o[n + 'Min'].x - g, o[n + 'Min'].y - g, o[n + 'Max'].x + g, o[n + 'Max'].y + g];
      const places = { 'the gourd (its shoulders and stopper)': [box('gourd'), false], 'the top within 1.2 W of the gourd': [[o.gourd.x - 1.7 * gw, o.gourdMax.y - 0.5 * gw, o.gourd.x + 1.7 * gw, o.gourdMax.y + 0.9 * gw], true], 'the lantern (its flank toward the figure)': [box('lantern'), false], 'the kettle (lid and shoulder)': [box('kettle') || box('tea'), false] } /* (r26: the stems, the fifth place, are removed by the owner's direction 13, point 9) */;
      for (const [name, [bx, top]] of Object.entries(places)) {
        if (!bx) { say(`07 §3 thrown light on ${name}`, false, 'no box in the anchors'); continue; }
        let n = 0, a1 = 0, b1 = 0; const gb = box('gourd');
        for (let y = Math.max(0, Math.round(bx[1])); y < Math.min(1080, bx[3]); y++) for (let x = Math.max(0, Math.round(bx[0])); x < Math.min(1920, bx[2]); x++) { const i = (y * 1920 + x) * 3; if (top && (ms.data[i] < 128 || (x > gb[0] && x < gb[2] && y < gb[3]))) continue; if (Math.max(Math.abs(still[i] - off.data[i]), Math.abs(still[i + 1] - off.data[i + 1]), Math.abs(still[i + 2] - off.data[i + 2])) <= 10) continue; n++; a1 += Y7(off.data, i); b1 += Y7(still, i); }
        say(`07 §3 thrown light on ${name}`, n >= 20 && b1 / a1 >= 1.15, `${n} px change by more than 10/255 with the figure's light (the mark itself, not the general wash); over them ${n ? f2(b1 / a1) : '?'}:1 with it against without (1.15 or more asked; gamma luma; the same frame with the light held at nothing)`);
      }
      await p2.close();
    }
    await p.close();
  }
  await row([...tiles, path.resolve(__dirname, '../refs/owner/d07-3-animus-guide-b.jpg')], path.join(dir, 'FIGURE-beside-d07-3.png'), 560);
  { const d = path.join(dir, 'ASK-ready-V16-dark.png'), g = await sharp(path.resolve(__dirname, '../refs/owner/d07-3-animus-guide-b.jpg')).resize({ height: 760 }).png().toBuffer({ resolveWithObject: true }); await sharp({ create: { width: 880 + 8 + g.info.width + 8 + 320, height: 760, channels: 3, background: '#000' } }).composite([{ input: await sharp(d).extract({ left: 880, top: 180, width: 880, height: 760 }).png().toBuffer(), left: 0, top: 0 }, { input: g.data, left: 888, top: 0 }, { input: await sharp(d).resize(320).png().toBuffer(), left: 896 + g.info.width, top: 0 }]).png().toFile(path.join(dir, 'ASK-beside-d07-3.png')); }
  say('07 §3 the sheet', null, 'FIGURE-beside-d07-3.png: round 12 (dark), this build (dark), its 320 px copy enlarged, this build (light), the Guide');
}

// Amendment 07 §5 (`--b6 --only=strip`), the scene's half: the opened cover's inside face in the sleeve view of each of the six records. The strip on the
// frame: left of the spine (the sleeve's left anchor), over the sleeve's height. Its mean by record, pairwise; a sheet of the six and a sheet of two frames.
async function strip7({ dir, say, open, grabTo, sc, rawOf, row }) {
  const means = [], crops = [], files = [];
  for (let k = 0; k < 6; k++) {
    const p = await open('dark', `&rm=1&record=${k}&shot=SLEEVE&band=0`); await sleep(700);
    const file = await grabTo(p, `STRIP-${k + 1}-V16-dark.png`), o = await sc(p, s => s.anchors().objects), { data, info } = await rawOf(file), W = info.width;
    const x1 = Math.floor(o.sleeveMin.x) - 3, y0 = Math.ceil(o.sleeveMin.y) + 4, y1 = Math.floor(o.sleeveMax.y) - 4, sum = [0, 0, 0]; let n = 0;
    for (let y = y0; y < y1; y++) for (let x = 0; x < x1; x++) { const i = (y * W + x) * 3; sum[0] += data[i]; sum[1] += data[i + 1]; sum[2] += data[i + 2]; n++; }
    means.push(sum.map(v => v / n)); files.push(file);
    crops.push(await sharp(file).extract({ left: 0, top: Math.max(0, y0 - 44), width: Math.round(o.sleeveMin.x) + 250, height: Math.min(1080 - Math.max(0, y0 - 44), y1 - y0 + 88) }).png().toBuffer());
    await p.close();
  }
  let least = 1e9, pair = ''; for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) { const d = Math.max(...[0, 1, 2].map(c => Math.abs(means[a][c] - means[b][c]))); if (d < least) { least = d; pair = `${a + 1} and ${b + 1}`; } }
  say('07 §5 the six strips differ pairwise by 8/255 or more in the mean', least >= 8, `the nearest two (records ${pair}) differ by ${least.toFixed(1)}/255 in their mean's farthest channel (8 or more asked); means ${means.map(m => m.map(Math.round).join(' ')).join(' | ')} (the frame left of the spine over the sleeve's height; records 1 to 6)`);
  await row(crops, path.join(dir, 'STRIP-six.png'), 780); await row([files[0], files[4]], path.join(dir, 'STRIP-two.png'), 700);
  say('07 §5 the sheets', null, 'STRIP-six.png: the strip and the page\'s left edge of records 1 to 6; STRIP-two.png: the sleeve view of records 1 and 5, whole');
}

async function road5(browser, dir, say, errors) {
  const rd = path.join(dir, 'road'); fs.mkdirSync(rd, { recursive: true });
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, colorScheme: 'dark' });
  p.on('pageerror', e => errors.push(String(e))); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const st = () => p.evaluate(() => { const r = document.querySelector('[data-nd-stage]'); return { shot: r.dataset.shot, busy: r.dataset.busy, url: location.pathname + location.search, scene: window.__nd?.scene?.info?.().shot }; });
  const rest = async (ms = 250) => { await p.waitForFunction(() => document.querySelector('[data-nd-stage]').dataset.busy !== 'true', null, { timeout: 15000 }).catch(() => {}); await sleep(ms); };
  const step = async (name, wantShot, wantUrl, file) => { await rest(); const s = await st(); if (file) await p.screenshot({ path: path.join(rd, file) }); say(`road ${name}`, wantShot.test(s.shot) && (!wantUrl || wantUrl.test(s.url)), `data-shot ${s.shot}, the scene's shot ${s.scene}, url ${s.url}, busy ${s.busy}`); return s; };
  await p.goto('http://localhost:3000/');
  await p.waitForFunction(() => window.__nd?.scene, null, { timeout: 90000 });
  await sleep(3500); await step('MAIN after Arrive', /^MAIN$/, /^\/$/, '01-MAIN.png');
  const crate = await p.evaluate(() => window.__nd.scene.anchors().objects.crate);
  await p.mouse.move(crate.x, crate.y); await sleep(200); await p.mouse.click(crate.x, crate.y);
  await step('click on the crate', /^CRATE$/, /view=crate/, '02-CRATE.png');
  await p.keyboard.press('ArrowDown'); await rest(500);
  await p.keyboard.press('Enter'); await sleep(1200); await p.screenshot({ path: path.join(rd, '03-cover-alone-1200ms.png') });
  await sleep(1600); await step('Enter: the disc flies, the sleeve view opens', /^(SLEEVE|DECK)$/i, /record=/, '04-SLEEVE.png');
  for (const n of [2, 3, 4, 5]) { await p.keyboard.press(String(n)); await sleep(700); }
  await step('keys 2 to 5: the five parts by the needle', /^(SLEEVE|DECK)$/i, /record=/, '05-SLEEVE-part5.png');
  say('road part 5 in the scene', (await p.evaluate(() => window.__nd.scene.part?.())) === 4, `scene.part() ${await p.evaluate(() => window.__nd.scene.part?.())} (4 asked), url ${(await st()).url}`);
  await p.keyboard.press('ArrowRight'); await sleep(2200); await step('Right: the next record', /^(SLEEVE|DECK)$/i, /record=/, '06-SLEEVE-next.png');
  await p.keyboard.press('Escape'); await step('Escape: back to the crate', /^CRATE$/, /view=crate|record=/, '07-CRATE-back.png');
  await p.keyboard.press('Escape'); await step('Escape: MAIN', /^MAIN$/, /^\/$/, '08-MAIN-return.png');
  await p.goto('http://localhost:3000/?ask=1'); await p.waitForFunction(() => window.__nd?.scene, null, { timeout: 90000 }); await sleep(2500);
  await step('/?ask=1 loaded', /^ASK$/, /ask=1/, '09-ASK-direct.png');
  await p.keyboard.press('Escape'); await sleep(1500); await step('Escape from ASK', /^MAIN$/, /^\/$/, null);
  const g = await p.evaluate(() => window.__nd.scene.anchors().objects.gourdTop);
  await p.mouse.move(g.x, g.y + 20); await sleep(200); await p.mouse.click(g.x, g.y + 20); await sleep(2800);
  await step('click on the gourd', /^ASK$/, /ask=1/, '10-ASK-click.png');
  await p.keyboard.press('Escape'); await sleep(1500);
  await p.goto('http://localhost:3000/?about=1'); await p.waitForFunction(() => window.__nd?.scene, null, { timeout: 90000 }).catch(() => {}); await sleep(3000);
  await step('/?about=1 loaded', /^(TEA|ABOUT)$/i, /about=1/, '11-TEA-direct.png');
  await p.goto('http://localhost:3000/?contact=1'); await p.waitForFunction(() => window.__nd?.scene, null, { timeout: 90000 }).catch(() => {}); await sleep(3000);
  await step('/?contact=1 loaded', /^CONTACT$/i, /contact=1/, '12-CONTACT-direct.png');
  await p.goto('http://localhost:3000/?record=songofmaka'); await p.waitForFunction(() => window.__nd?.scene, null, { timeout: 90000 }); await sleep(3500);
  await step('/?record=songofmaka loaded', /^(SLEEVE|DECK)$/i, /record=songofmaka/, '13-SLEEVE-direct.png');
  await p.close();
}

if (require.main === module) (process.argv.includes('--b7') ? b7() : process.argv.includes('--b6') ? b6() : process.argv.includes('--b5') ? b5() : process.argv.includes('--b4') ? b4() : process.argv.includes('--b2') ? b2() : process.argv.includes('--r11') ? round11() : process.argv.includes('--r10') ? round10() : process.argv.includes('--r8') ? round8() : process.argv.includes('--r7') ? round7() : process.argv.includes('--r6') ? round6() : process.argv.includes('--r5') ? round5() : process.argv.includes('--r4s') ? round3Fix(true, true) : process.argv.includes('--r4') ? round3Fix(true) : process.argv.includes('--r3fix') ? round3Fix() : process.argv.includes('--d03f') ? secondTurn() : main()).catch(error => { console.error(error); process.exitCode = 1; });
