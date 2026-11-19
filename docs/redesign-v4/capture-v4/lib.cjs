// Redesign v4 capture engineer: shared helpers for capture-v4.cjs.
// Reuses the dev server on http://localhost:3000 (never starts one). Real GPU only.
const path = require('path');
const fs = require('fs');

const root = path.join(__dirname, '..', '..', '..');
const { chromium } = require(path.join(root, 'node_modules', 'playwright'));
const sharp = require(path.join(root, 'node_modules', 'sharp'));

const BASE = 'http://localhost:3000';
const SOFTWARE = /swiftshader|software|llvmpipe|basic render|no webgl|no debug/i;
const MARKER = 'capture-v4.cjs'; // INDEX.md carries it; only a folder with it is ever wiped
const HIDE = 'nextjs-portal{display:none!important}'; // the Next.js dev indicator, nothing else
const V16 = [1920, 1080];
const V21 = [3440, 1440];
const V32 = [3840, 1080];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** One run's manifest: every file written, every item missed, every error seen. */
function createRun(name) {
  if (!/^[a-z0-9][a-z0-9-]*$/i.test(name || '')) throw new Error('usage: node docs/redesign-v4/capture-v4.cjs <name>   (letters, digits, dashes)');
  const out = path.join(__dirname, '..', 'captures', name);
  if (fs.existsSync(out)) {
    const index = path.join(out, 'INDEX.md');
    // other engineers' evidence (baseline, stage1..3, spike-b) has no marker and is never touched
    if (!fs.existsSync(index) || !fs.readFileSync(index, 'utf8').includes(MARKER)) throw new Error(`refusing to overwrite ${out}: it was not written by ${MARKER}`);
    fs.rmSync(out, { recursive: true, force: true });
  }
  fs.mkdirSync(out, { recursive: true });
  // the marker goes down first, so a run that dies half way can still be re-run over
  fs.writeFileSync(path.join(out, 'INDEX.md'), `# Captures: ${name}\n\nRun in progress or aborted (${MARKER}).\n`);
  return { name, out, started: new Date(), files: [], missing: [], optional: [], offline: [], errors: [], notes: [], steps: [], renderer: null, software: false };
}

// a file written twice (a retried section) keeps only its last entry
const record = (run, file, id, state, how) => { run.files = run.files.filter((f) => f.file !== file); run.files.push({ file, id, state, how }); return file; };
const miss = (run, id, why) => { run.missing = run.missing.filter((m) => m.id !== id); run.missing.push({ id, why: String(why).split('\n')[0].slice(0, 300) }); console.log(`  MISSING ${id}: ${why}`); };
const note = (run, text) => { run.notes.push(text); console.log(`  note: ${text}`); };
/** A vinyl-road step and whether it worked (the manifest lists them; a failure exits 3). */
const step = (run, name, ok, detail) => { run.steps.push({ name, ok: Boolean(ok), detail }); console.log(`  ${ok ? 'WORKED' : 'FAILED'}: ${name} (${detail})`); };

function launch() {
  return chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
}

/** A fresh context (empty sessionStorage, so a first visit) at w x h. `init` runs before any page script. */
async function open(run, browser, [w, h], { init, where = '' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const seen = (type, text) => {
    const entry = { where: `${where} ${w}x${h}`.trim(), type, text: text.replace(/\s+/g, ' ').slice(0, 300) };
    if (!run.errors.some((e) => e.type === entry.type && e.text === entry.text && e.where === entry.where)) run.errors.push(entry);
  };
  page.on('pageerror', (e) => seen('pageerror', e.message));
  page.on('console', (m) => { if (m.type() === 'error') seen('console.error', m.text()); });
  page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(BASE)) seen(`http ${r.status()}`, r.url().replace(BASE, '')); });
  return { ctx, page };
}

/** goto that waits out a dev server mid-edit: a 5xx or a failed navigation is retried a few times. */
async function goto(page, url, { waitUntil = 'load', tries = 5 } = {}) {
  let last = '';
  for (let i = 0; i < tries; i++) {
    try {
      const res = await page.goto(BASE + url, { waitUntil, timeout: 120000 });
      if (!res || res.status() < 500) return res;
      last = `HTTP ${res.status()}`;
    } catch (e) {
      last = e.message.split('\n')[0];
    }
    console.log(`  ${url}: ${last}; retry ${i + 1}/${tries - 1}`);
    await sleep(4000);
  }
  throw new Error(`${url} did not load: ${last}`);
}

/** Load a home URL and wait until the entry has finished (stage at rest and live). */
async function settle(page, url) {
  await goto(page, url);
  await page.waitForSelector('[data-feed-entered]', { timeout: 45000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
}

/** Load a document page (no canvas) and wait for its covers and its route print-in. */
async function settleDoc(page, url) {
  const res = await goto(page, url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  // soft waits: the class names are the print engineer's and may change under us
  await page.waitForFunction(() => [...document.querySelectorAll('.cover-plate canvas')].every((c) => c.dataset.painted === 'true'), null, { timeout: 8000 }).catch(() => {});
  await page.waitForFunction(() => !document.querySelector('.route-reveal.is-printing'), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  return res;
}

/** Everything a visitor could see change, read from the DOM (never from the scene's internals). */
const state = (page) => page.evaluate(() => {
  const q = (s) => document.querySelector(s);
  const stage = q('[data-feed-stage]');
  const gl = document.createElement('canvas').getContext('webgl2');
  const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
  const text = (s) => (q(s) ? q(s).textContent.replace(/\s+/g, ' ').trim() : null);
  return {
    url: location.pathname + location.search,
    renderer: gl ? (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'no debug info') : 'no webgl',
    scene: stage && (stage.dataset.scene || null),
    state: stage && stage.dataset.feedState,
    ready: stage && stage.dataset.feedReady,
    print: stage && (stage.dataset.print || null),
    entered: Boolean(stage && stage.dataset.feedEntered !== undefined),
    step: stage && (stage.dataset.feedStep || null),
    lost: Boolean(stage && stage.dataset.feedLost !== undefined),
    // what is hovered: the scene's own report (canvas) and the stage's DOM targets over the crate and the lamp
    hot: stage && (stage.dataset.hot || null),
    hover: [['crate', '[data-feed-crate]'], ['lamp', '[data-feed-lamp-button]']].filter(([, sel]) => q(sel) && q(sel).matches(':hover')).map(([n]) => n).join('+') || null,
    h1: [...document.querySelectorAll('h1')].map((h) => h.textContent.replace(/\s+/g, ' ').trim()),
    place: text('.place-marker'),
    back: text('.bail-left > .stub'),
    tab: text('nav[aria-label="Sheets"] [aria-current]'),
    highlighted: text('nav[aria-label="Sheets"] .is-highlighted'),
    cue: text('[data-feed-cue]'),
    lip: text('[data-feed-lip]'),
    proof: text('[data-feed-proof]'),
    lamp: q('[data-feed-lamp-button]') && q('[data-feed-lamp-button]').getAttribute('aria-pressed'),
    scrollY: Math.round(scrollY),
    anchors: stage && stage.dataset.anchors ? JSON.parse(stage.dataset.anchors) : null,
  };
});

const brief = (s) => `url ${s.url} | state ${s.state} | print ${s.print} | hovered ${s.hover || s.hot} | h1 ${JSON.stringify(s.h1)} | place "${s.place}" | back "${s.back}" | tab "${s.tab}" | highlighted "${s.highlighted}" | cue "${s.cue}" | proof "${s.proof}" | scrollY ${s.scrollY}`;

/** Exits 2 on a software renderer (after the caller's finally has closed the browser). */
function checkGpu(run, s) {
  if (!run.renderer) { run.renderer = s.renderer; console.log(`WebGL renderer: ${s.renderer}`); }
  if (SOFTWARE.test(s.renderer)) { run.software = true; throw new Error(`software or absent WebGL renderer: ${s.renderer}`); }
}

/** A visible element's box in viewport px; waits for it (the page may be re-rendering under us). */
async function boxOf(page, selector, nth = 0) {
  const el = page.locator(selector).nth(nth);
  await el.waitFor({ state: 'visible', timeout: 8000 });
  const box = await el.boundingBox();
  if (!box) throw new Error(`${selector} has no box`);
  return { ...box, cx: box.x + box.width / 2, cy: box.y + box.height / 2 };
}

/**
 * Screenshot into the run folder and enter it in the manifest. `.png` names are lossless.
 * A frame of the home stage must show the printed scene: if the stage is on the page but not
 * `data-print="live"` (a hot reload or a lost context under us), that is recorded as missing
 * evidence. `anyStage` exempts the entry frames; `timed` frames are never delayed.
 */
async function shot(run, page, file, id, stateShown, how, { anyStage = false, timed = false, ...options } = {}) {
  const png = file.endsWith('.png');
  if (!anyStage) {
    const print = () => page.evaluate(() => { const s = document.querySelector('[data-feed-stage]'); return s ? s.dataset.print || 'none' : 'no stage'; });
    let p = await print();
    if (p !== 'live' && p !== 'no stage' && !timed) { await page.waitForSelector('[data-feed-stage][data-print="live"]', { timeout: 6000 }).catch(() => {}); await page.waitForTimeout(400); p = await print(); }
    if (p !== 'live' && p !== 'no stage') { stateShown = `SCENE NOT PRINTED (data-print ${p}): the flat sheet is showing. ${stateShown}`; miss(run, file, `the stage was not live when the frame was taken (data-print ${p})`); }
  }
  await page.screenshot({ path: path.join(run.out, file), type: png ? 'png' : 'jpeg', ...(png ? {} : { quality: 80 }), style: HIDE, ...options });
  return record(run, file, id, stateShown, how);
}

/**
 * A 400x300 crop at 100% around the first selector that exists (scrolled into view first).
 * `at` places the element in the crop: 'center', or 'start' (element's top-left 40 px in).
 */
async function crop(run, page, file, id, selectors, what, how, at = 'center') {
  for (const selector of selectors) {
    const el = page.locator(selector).first();
    if (!(await el.count())) continue;
    const { width: vw, height: vh } = page.viewportSize();
    let box = await el.boundingBox();
    if (!box) continue;
    // a crop of a captured frame stays that frame: scroll only when the element is off screen
    if (box.y < 0 || box.y + Math.min(box.height, 300) > vh) {
      await el.evaluate((node) => node.scrollIntoView({ block: 'center', inline: 'nearest' }));
      await page.waitForTimeout(250);
      box = await el.boundingBox();
    }
    const want = at === 'start' ? { x: box.x - 40, y: box.y - 40 } : { x: box.x + box.width / 2 - 200, y: box.y + box.height / 2 - 150 };
    const clip = { x: Math.round(Math.min(Math.max(0, want.x), vw - 400)), y: Math.round(Math.min(Math.max(0, want.y), vh - 300)), width: 400, height: 300 };
    return shot(run, page, file, id, `${what}; 400x300 at 100%, viewport clip x ${clip.x}, y ${clip.y} (scrollY ${await page.evaluate(() => Math.round(scrollY))}) around \`${selector}\``, how, { clip });
  }
  miss(run, file, `none of ${selectors.join(', ')} is on the page`);
  return null;
}

/** Run one section; a failure is recorded as missing evidence and the run goes on. */
async function section(run, ids, fn) {
  const t0 = Date.now();
  console.log(`\n== ${ids}`);
  try {
    await fn();
  } catch (e) {
    if (run.software) throw e;
    miss(run, ids, e.message);
  }
  console.log(`   (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}

/**
 * A section whose evidence is an amendment probe, not one of the rubric's own E/L items:
 * whatever it throws or reports missing is listed in the manifest but never changes the exit code.
 */
async function probe(run, ids, fn) {
  const before = new Set(run.missing.map((m) => m.id));
  await section(run, ids, fn);
  run.optional.push(...run.missing.filter((m) => !before.has(m.id)));
  run.missing = run.missing.filter((m) => before.has(m.id));
}

module.exports = { root, sharp, BASE, MARKER, V16, V21, V32, sleep, createRun, record, miss, note, step, launch, open, goto, settle, settleDoc, state, brief, checkGpu, boxOf, shot, crop, section, probe };
