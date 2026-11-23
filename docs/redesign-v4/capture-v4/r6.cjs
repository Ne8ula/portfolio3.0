// R6 stage checks. Earlier chrome capture modes keep their original measurements.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { root, launch, open, load, calm, sharp, SOFTWARE } = require('./lib.cjs');
const { readFacts } = require('./facts.cjs');
const out = path.join(root, 'docs/redesign-v4/captures/r6-stage');

async function nameCheck(page, id, report) {
  const data = await page.locator('.notes-header-b .notes-silk').first().evaluate(node => {
    const r = node.getBoundingClientRect(), s = getComputedStyle(node);
    return { text: node.textContent, fact: node.closest('[data-fact]')?.dataset.fact, letter: s.color, filter: s.filter, mask: s.maskImage,
      clip: { x: Math.floor(r.x - 16), y: Math.floor(r.y - 16), width: Math.ceil(r.width + 32), height: Math.ceil(r.height + 32) } };
  });
  const buffer = await page.screenshot({ path: path.join(out, `${id}.png`) });
  const crop = await sharp(buffer).extract({ left: data.clip.x, top: data.clip.y, width: data.clip.width, height: data.clip.height }).png().toBuffer();
  await sharp(crop).resize(data.clip.width * 2, data.clip.height * 2, { kernel: 'nearest' }).toFile(path.join(out, `${id}-name-200.png`));
  const { data: pixels, info } = await sharp(crop).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const colors = new Map();
  for (let p = 0; p < pixels.length; p += 3) { const key = [...pixels.subarray(p, p + 3)].join(','); colors.set(key, (colors.get(key) || 0) + 1); }
  const ground = [...colors].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number);
  const letter = data.letter.match(/\d+/g).slice(0, 3).map(Number), axis = letter.map((v, i) => v - ground[i]), length = axis.reduce((s, v) => s + v * v, 0);
  const coverage = [], foreign = [], soft = [];
  for (let p = 0; p < pixels.length; p += 3) {
    const d = [0, 1, 2].map(i => pixels[p + i] - ground[i]), t = d.reduce((s, v, i) => s + v * axis[i], 0) / length;
    coverage.push(t);
    if (t < -.02 || t > 1.02 || Math.hypot(...d.map((v, i) => v - t * axis[i])) > 2) foreign.push(p / 3);
  }
  // Distance to the half-coverage glyph contour, not the far side of its antialias fringe.
  for (let p = 0; p < coverage.length; p++) {
    if (coverage[p] <= .01 || coverage[p] >= .99) continue;
    const x = p % info.width, y = Math.floor(p / info.width);
    let distance = Infinity;
    for (let dy = -2; dy <= 1; dy++) for (let dx = -2; dx <= 1; dx++) for (const [sx, sy] of [[1, 0], [0, 1]]) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx + sx >= info.width || yy + sy >= info.height) continue;
      const a = coverage[yy * info.width + xx], b = coverage[(yy + sy) * info.width + xx + sx];
      if ((a < .5) === (b < .5)) continue;
      const t = (.5 - a) / (b - a);
      distance = Math.min(distance, Math.hypot(dx + sx * t, dy + sy * t));
    }
    if (distance > 1.5) soft.push(p);
  }
  report.names.push({ id, ...data, ground, foreignPixels: foreign.length, offContourPixels: soft.length, examples: { foreign: foreign.slice(0, 8), soft: soft.slice(0, 8) }, pass: data.fact === 'profile.chineseName' && report.facts.has(data.text) && data.filter === 'none' && data.mask === 'none' && !foreign.length && !soft.length });
}

async function supplements(env, browser, report) {
  report.captions = []; report.phones = []; report.reducedMotion = [];
  const { settled } = require('./r6-band.cjs');
  for (const theme of ['dark', 'light']) {
    const page = await open(env, browser, 'V16', theme);
    try {
      for (const [name, route, selector] of [['stage', '/?ask=1', '.needle-ask-new'], ['document', '/summary?ask=1#ask', '.notes-ask-new']]) {
        await settled(env, page, route);
        await page.locator(selector).scrollIntoViewIfNeeded();
        const check = await page.locator(selector).evaluate(node => {
          const caption = node.querySelector('.player-caption'), note = node.querySelector('.player-caption-note');
          const c = caption.getBoundingClientRect(), n = note.getBoundingClientRect(), s = node.querySelector('svg').getBoundingClientRect();
          return { inside: caption.contains(note), centreError: Math.abs(c.x + c.width / 2 - s.x - s.width / 2), noteBottom: n.bottom, note: note.textContent };
        });
        report.captions.push({ name, theme, ...check, pass: check.inside && check.centreError < 2 && (name !== 'stage' || check.noteBottom < 780) });
        const image = await page.screenshot({ path: path.join(out, `ask-${name}-V16-${theme}.png`) });
        if (name === 'stage') for (const x of [0, 200]) await sharp(image).extract({ left: x, top: 780, width: 400, height: 300 }).toFile(path.join(out, `ask-tile-${x}-780-${theme}.png`));
      }
      await page.setViewportSize({ width: 390, height: 844 });
      for (const [place, route] of [['SUMMARY', '/summary'], ['NOTES', '/projects/songofmaka']]) {
        await settled(env, page, route);
        const check = await page.evaluate(() => {
          const place = document.querySelector('[data-place]'), box = place.getBoundingClientRect();
          return { place: place.dataset.place, rect: box.toJSON(), viewport: innerWidth, h1: [...document.querySelectorAll('h1')].filter(n => n.checkVisibility()).length };
        });
        report.phones.push({ theme, ...check, pass: check.place === place && check.h1 === 1 && check.rect.left >= 12 && check.rect.right <= check.viewport - 12 });
        await page.screenshot({ path: path.join(out, `phone-${place.toLowerCase()}-${theme}.png`) });
      }
      await page.setViewportSize({ width: 1920, height: 1080 }); await page.emulateMedia({ reducedMotion: 'reduce' });
      await settled(env, page, '/?view=crate');
      for (const [key, place] of [['ArrowDown', 'CRATE'], ['Enter', 'DECK'], ['Escape', 'CRATE'], ['Escape', 'DESK']]) {
        await page.keyboard.press(key); await calm(page);
        const actual = await page.locator('[data-place]:visible').getAttribute('data-place');
        report.reducedMotion.push({ theme, key, actual, pass: actual === place });
      }
    } finally { await page.context().close(); }
  }
}

async function run(legacy) {
  await fs.mkdir(out, { recursive: true });
  try { await fs.copyFile(path.join(out, 'checks.json'), path.join(out, `checks-before-${Date.now()}.json`)); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const report = { renderer: '', names: [], errors: [], facts: readFacts().strings };
  const browser = await launch(), env = { base: 'http://localhost:3000', errors: report.errors, unthemed: new Set() };
  try {
    for (const theme of ['dark', 'light']) for (const state of ['E1', 'E3']) {
      const page = await open(env, browser, 'V16', theme);
      try {
        if (state === 'E1') await page.route('**/*', route => { if (route.request().resourceType() !== 'script') route.continue(); });
        await load(env, page, '/', state === 'E1' ? 'commit' : 'load');
        await page.locator('.notes-header-b .notes-silk').first().waitFor();
        await page.evaluate(() => document.fonts.ready);
        if (state === 'E3') { await page.waitForSelector('[data-nd-stage][data-ready="true"]', { timeout: 45000 }); await calm(page); }
        report.renderer = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return 'unavailable'; const ext = gl.getExtension('WEBGL_debug_renderer_info'), value = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER); gl.getExtension('WEBGL_lose_context')?.loseContext(); return value; });
        assert(!SOFTWARE.test(report.renderer), report.renderer);
        await nameCheck(page, `${state}-V16-${theme}`, report);
      } finally { await page.unrouteAll({ behavior: 'ignoreErrors' }); await page.context().close(); }
    }
    await require('./r6-band.cjs').bands(env, browser, out, report, legacy);
    await require('./r6-crate.cjs').crates(env, browser, out, report, legacy);
    const interactions = require('./interaction-extras.cjs');
    interactions.selfCheck();
    const extras = { ...env, out, only: interactions.groups, items: new Map(), scans: {}, facts: report.facts };
    require('./lib.cjs').need(extras, ...interactions.ids());
    report.interactions = [];
    for (const theme of ['dark', 'light']) report.interactions.push(...await interactions.capture(extras, browser, theme));
    await supplements(env, browser, report);
    for (const group of ['names', 'bands', 'returns', 'crates', 'crateInputs', 'interactions', 'captions', 'phones', 'reducedMotion']) assert(report[group].every(check => check.pass), `${group}: see checks.json`);
    assert(report.chrome.every(check => Object.values(check.tests).every(Boolean)), 'legacy chrome: see checks.json');
    assert(report.scroll.every(check => check.samples.every(s => s.F1 && s.clippedBandF2 && s.relation)), 'scroll: see checks.json (raw unclipped F2 retained separately)');
    assert(report.relations.every(check => check.rows.every(row => row.pass && row.activeContrast.pass)), 'row relations: see checks.json');
    assert.equal(report.errors.length, 0, 'browser errors: see checks.json');
  } catch (error) {
    report.failure = error.message;
    throw error;
  } finally {
    await browser.close();
    delete report.facts;
    await fs.writeFile(path.join(out, 'checks.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({ out, renderer: report.renderer, names: report.names.map(({ id, pass, foreignPixels, offContourPixels }) => ({ id, pass, foreignPixels, offContourPixels })), errors: report.errors }, null, 2));
  }
}
module.exports = { run };
