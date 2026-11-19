// Amendment 04 prototype only. Reuses localhost:3000; never starts a server.
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { launch, V16, V21, settleDoc } = require('../capture-v4/lib.cjs');
const out = path.join(__dirname, '../captures/stage7');
const sizes = { '720': [1280, 720], V16, V21 };
const limits = { '720': 14, V16: 10, V21: 7 };
const HIDE = 'nextjs-portal{display:none!important}';
const fmt = n => n.toFixed(2);

function complete(cut, crop, u) {
  const overlap = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c));
  const x = overlap(cut.x, cut.x + cut.width, crop.x, crop.x + crop.width);
  const y = overlap(cut.y, cut.y + cut.height, crop.y, crop.y + crop.height);
  return cut.vertical ? x >= cut.width - .01 && y >= 48 * u : y >= cut.height - .01 && x >= 48 * u;
}
assert(complete({ x: 0, y: 0, width: 704, height: 24 }, { x: 100, y: 0, width: 400, height: 300 }, 1));
assert(!complete({ x: 0, y: 0, width: 704, height: 24 }, { x: 100, y: 1, width: 400, height: 300 }, 1));
assert(complete({ x: 260, y: 24, width: 24, height: 240, vertical: true }, { x: 0, y: 30, width: 400, height: 300 }, 1));
assert(!complete({ x: 260, y: 24, width: 24, height: 240, vertical: true }, { x: 261, y: 30, width: 400, height: 300 }, 1));

const rect = (page, selector, text = false) => page.locator(selector).first().evaluate((el, textOnly) => {
  let target = el;
  if (textOnly) { target = document.createRange(); target.selectNodeContents(el); }
  const r = target.getBoundingClientRect();
  return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height };
}, text);

async function measure(page, name, size) {
  const result = await page.evaluate(() => {
    const sheet = document.querySelector('.document-frame > .print-sheet');
    const box = sheet.getBoundingClientRect();
    const u = box.width / (sheet.classList.contains('print-sheet-wide') ? 1120 : 760);
    const cuts = [...sheet.querySelectorAll('.cut')].map(el => ({ el, r: el.getBoundingClientRect() })).filter(({ r }) => r.width && r.height).sort((a, b) => a.r.top - b.r.top);
    let previous = box.top, longest = 0, between = '', last = 'row 0';
    for (const { el, r } of cuts) {
      const label = el.textContent.trim() || el.className;
      if (r.top - previous > longest) { longest = r.top - previous; between = `${last} -> ${label}`; }
      previous = Math.max(previous, r.bottom); last = label;
    }
    if (box.bottom - previous > longest) { longest = box.bottom - previous; between = `${last} -> sheet foot`; }
    const paragraphs = [...sheet.querySelectorAll('p')].map(el => {
      const range = document.createRange(); range.selectNodeContents(el);
      return { chars: el.textContent.length, height: el.getBoundingClientRect().height, textHeight: range.getBoundingClientRect().height, selector: el.className };
    }).sort((a, b) => b.height - a.height);
    return { u, longest, rows: longest / (24 * u), between, cuts: cuts.length, paragraph: paragraphs[0], screens: document.documentElement.scrollHeight / innerHeight, h1: document.querySelectorAll('h1').length, head: document.querySelector('.project-head')?.getBoundingClientRect().height };
  });
  assert.equal(result.h1, 1, `${name} ${size}: one h1`);
  const max = limits[size] * 24 * result.u;
  assert(result.paragraph.height <= max + .1, `${name} ${size}: L4 paragraph exceeds the cap; stop this item`);
  const line = `${name} | ${size} | ${fmt(result.longest)} px | ${fmt(result.rows)} rows | R ${limits[size]} (${fmt(max)} px) | ${result.longest <= max + .1 ? 'OK' : 'OVER'}`;
  console.log(`L6 ${line} [${result.between}; ${result.cuts} cuts]`);
  console.log(`L4 ${name} ${size}: ${result.paragraph.chars} chars, ${fmt(result.paragraph.height)} px (${result.paragraph.selector || 'p'}); document ${result.screens.toFixed(3)} screens${result.head ? `; head ${fmt(result.head / result.u)}u` : ''}`);
  return { line, over: result.longest > max + .1, ...result };
}

async function crop(page, name, { selector, text = false, x, y, dx = 0, mask = false, first = false }, probes) {
  const sheet = await rect(page, '.document-frame > .print-sheet');
  const u = sheet.width / (await page.locator('.document-frame > .print-sheet').evaluate(el => el.classList.contains('print-sheet-wide') ? 1120 : 760));
  const target = selector ? await rect(page, selector, text) : sheet;
  const wantX = x === undefined ? target.x + target.width / 2 - 200 + dx * u : sheet.x + x * u;
  const wantY = y === undefined ? target.y + target.height / 2 - 150 : sheet.y + y * u;
  if (!first) await page.evaluate(cy => scrollTo({ top: Math.max(0, cy - innerHeight / 2), behavior: 'instant' }), wantY + 150);
  await page.waitForTimeout(150);
  const sy = await page.evaluate(() => scrollY);
  const viewport = page.viewportSize();
  const clip = { x: Math.round(Math.max(0, Math.min(viewport.width - 400, wantX))), y: Math.round(Math.max(0, Math.min(viewport.height - 300, wantY - sy))), width: 400, height: 300 };
  const cuts = await page.locator('.document-frame > .print-sheet .cut, .document-frame > .print-sheet .cut-v').evaluateAll(elements => elements.map(el => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height, vertical: el.classList.contains('cut-v') };
  }).filter(r => r.width && r.height));
  const found = cuts.filter(cut => complete(cut, clip, u));
  await page.screenshot({ path: path.join(out, `${name}.png`), clip, style: HIDE, ...(mask ? { mask: [page.locator('.summary-profile h1')], maskColor: '#FAF8F0' } : {}) });
  probes.push(`${name} | ${found.length ? 'YES' : 'NO'} | ${found.some(c => !c.vertical) ? 'cut' : found.length ? 'cut-v' : 'none'} | x ${clip.x}, y ${clip.y}, scroll ${sy}`);
}

async function checkFeed(browser, size) {
  const [width, height] = sizes[size];
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    await page.goto('http://localhost:3000/?view=crate');
    await page.waitForSelector('[data-feed-entered]');
    await page.evaluate(() => {
      const stage = document.querySelector('[data-feed-stage]');
      window.__p04Feed = {};
      new MutationObserver(() => {
        const column = stage.querySelector('[class*="__column"]');
        if (stage.dataset.feedStep && column) window.__p04Feed[stage.dataset.feedStep] = parseFloat(getComputedStyle(column).top);
      }).observe(stage, { subtree: true, attributes: true, attributeFilter: ['data-feed-step', 'style'] });
    });
    await page.keyboard.press('2');
    await page.waitForFunction(() => {
      const stage = document.querySelector('[data-feed-stage]');
      return stage.dataset.feedState === 'S2' && stage.dataset.feedStep === undefined;
    });
    const samples = await page.evaluate(() => Object.entries(window.__p04Feed).map(([step, top]) => [Number(step), top]).sort((a, b) => a[0] - b[0]));
    const row = 24 * Math.min(height / 1080, width / 1500);
    // React can publish several feed counters before the next column commit.
    const deltas = samples.slice(1).map(([, top], i) => Math.abs(top - samples[i][1])).filter(delta => delta > .1);
    assert(deltas.filter(delta => Math.abs(delta - row) < .1).length > 5 && deltas.every(delta => Math.abs(delta / row - Math.round(delta / row)) < .01), `${size}: column must stay on the 24u grid: ${JSON.stringify(samples)}`);
    assert(page.url().endsWith('/?record=chuyuhong'));
    console.log(`Feed ${size}: crate -> record -> deck; ${samples.length} sampled steps, ${fmt(row)} px = 24u per row`);
  } finally { await context.close(); }
}

async function main() {
  fs.mkdirSync(out, { recursive: true });
  const browser = await launch();
  const l6 = [], probes = [], errors = [];
  try {
    for (const [size, [width, height]] of Object.entries(sizes)) {
      for (const [name, url, offline] of [['chuyuhong', '/projects/chuyuhong', false], ['projects', '/projects', false], ['summary-offline', '/', true]]) {
        const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
        if (offline) await context.addInitScript(() => {
          const get = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function(kind, ...args) {
            if (kind === 'webgl' || kind === 'webgl2' || kind === 'experimental-webgl') return null;
            return get.call(this, kind, ...args);
          };
        });
        const page = await context.newPage();
        page.on('pageerror', error => errors.push(`${name} ${size}: ${error.message}`));
        try {
          const res = await settleDoc(page, url);
          assert.equal(res.status(), 200, url);
          if (offline) await page.waitForSelector('.summary-frame');
          if (size === '720' && name === 'chuyuhong') console.log('WebGL renderer:', await page.evaluate(() => {
            const gl = document.createElement('canvas').getContext('webgl2');
            const debug = gl?.getExtension('WEBGL_debug_renderer_info');
            return debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'no WebGL debug renderer';
          }));
          l6.push(await measure(page, name, size));
          if (name === 'chuyuhong') assert(await page.locator('.project-head canvas').evaluate(canvas => {
            const ctx = canvas.getContext('2d');
            return [.02, .335, .665, .98].every(x => [.2, .5, .8].every(y => {
              const pixel = ctx.getImageData(Math.floor(x * canvas.width), Math.floor(y * canvas.height), 1, 1).data;
              return pixel[0] === 19 && pixel[1] === 37 && pixel[2] === 30;
            }));
          }), 'three-slit cover keeps its ink bars and side margins');
          if (size === 'V16') await page.screenshot({ path: path.join(out, `p04-frame-${name}-v16.png`), style: HIDE });
          if (name === 'chuyuhong' && size === 'V16') {
            await crop(page, 'p04-head-cover', { selector: '.project-head .cover-plate', dx: 58, first: true }, probes);
            await crop(page, 'p04-head-title', { selector: '.project-head h1', dx: 102, first: true }, probes);
            await crop(page, 'p04-form01-text', { selector: '.impression-summary', text: true }, probes);
            await crop(page, 'p04-form02-para', { selector: '.problem-pull', text: true }, probes);
          }
          if (name === 'chuyuhong' && size === 'V21') {
            await crop(page, 'p04-v21-head-title', { selector: '.project-head-detail .lead', x: 410, first: true }, probes);
            await crop(page, 'p04-v21-head-cover', { x: 0, y: 30, first: true }, probes);
            await crop(page, 'p04-v21-form05', { selector: '[data-form="05"] .specification', dx: -44 }, probes);
          }
          if (name === 'projects' && size === 'V16') await crop(page, 'p04-list-midrow', { selector: '.listing-table > li:nth-child(3) .listing-description', dx: 100 }, probes);
          if (name === 'projects' && size === '720') await crop(page, 'p04-list-720', { selector: '.listing-table > li:nth-child(3) .listing-copy' }, probes);
          if (name === 'summary-offline' && size === 'V16') {
            await crop(page, 'p04-sum-name', { selector: '.summary-name-slip', mask: true, first: true }, probes);
            await crop(page, 'p04-sum-contact', { selector: '.summary-contact-slip' }, probes);
          }
          if (name === 'summary-offline' && size === '720') await crop(page, 'p04-sum-lead', { selector: '.summary-lead-slip .lead', text: true }, probes);
        } finally { await context.close(); }
      }
      await checkFeed(browser, size);
    }
    const page = await browser.newPage({ viewport: { width: V16[0], height: V16[1] }, deviceScaleFactor: 1 });
    await settleDoc(page, '/projects/tencentgames');
    assert.equal(await page.locator('.project-head .cover-plate').count(), 0, 'Tencent has no head plate');
    await page.screenshot({ path: path.join(out, 'p04-frame-tencent-v16.png'), style: HIDE });
    // Shared callers: render checks only, not a rollout or a visual score.
    for (const url of ['/projects/songofmaka', '/projects/nyuwelcome', '/projects/shanghainoir', '/projects/procgendungeon', '/about', '/summary']) {
      const response = await settleDoc(page, url);
      console.log(`Side effect ${url}: HTTP ${response.status()}, h1 ${await page.locator('h1').count()}`);
    }
    await page.close();
    assert.equal(probes.length, 12);
    console.log('\nL6 TABLE\npage | size | longest run | rows | cap | check');
    l6.forEach(row => console.log(row.line));
    console.log('\nPROBE TABLE\nprobe | complete cut | part | viewport crop origin');
    probes.forEach(line => console.log(line));
    errors.forEach(error => console.error(error));
    if (l6.some(row => row.over) || errors.length) process.exitCode = 1;
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
