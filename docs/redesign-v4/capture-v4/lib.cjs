// Redesign v4 "Needle Drop" capture: shared helpers for capture-v4.cjs.
// Reuses the dev server (never starts one). Real GPU only. Every frame goes through `shot`, which
// waits out `data-busy`, files the frame under the theme the page really shows, and scans the DOM
// (data-fact strings, print-era nodes, data-device rects).
const path = require('path');
const fs = require('fs');

const root = path.join(__dirname, '..', '..', '..');
const { chromium } = require(path.join(root, 'node_modules', 'playwright'));
const sharp = require(path.join(root, 'node_modules', 'sharp'));

const MARKER = 'capture-v4.cjs'; // INDEX.md carries it; only a folder with it is ever wiped
const HIDE = 'nextjs-portal{display:none!important}'; // the Next.js dev indicator, nothing else
const SIZES = { V16: [1920, 1080], V21: [3440, 1440], V32: [3840, 1080], '1024x768': [1024, 768] };
const THEMES = ['dark', 'light'];
const STAGE = '[data-nd-stage]';
const SOFTWARE = /swiftshader|software|llvmpipe|basic render/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const line = (e) => String(e && e.message ? e.message : e).split('\n')[0].slice(0, 300);

/** Thrown when the build has no such view or hook: the item is recorded "absent", not "missing". */
class Absent extends Error {}

/** One run: every required item with its status, and what the scans found. */
function createRun(name, { base, only, allowAbsent }) {
  if (!/^[a-z0-9][a-z0-9-]*$/i.test(name || '')) throw new Error('usage: node docs/redesign-v4/capture-v4.cjs <name> [--allow-absent] [--only=E3,E9] [--base=http://localhost:3000]   (name: letters, digits, dashes)');
  const out = path.join(__dirname, '..', 'captures', name);
  if (fs.existsSync(out)) {
    const index = path.join(out, 'INDEX.md');
    // other engineers' evidence (baseline, stage1..8, the spikes) has no marker and is never touched
    if (!fs.existsSync(index) || !fs.readFileSync(index, 'utf8').includes(MARKER)) throw new Error(`refusing to overwrite ${out}: it was not written by ${MARKER}`);
    // Re-runs overwrite their own evidence; never delete files from the shared tree.
  }
  fs.mkdirSync(out, { recursive: true });
  // the marker goes down first, so a run that dies half way can still be re-run over
  fs.writeFileSync(path.join(out, 'INDEX.md'), `# Captures: ${name}\n\nRun in progress or aborted (${MARKER}).\n`);
  return { name, out, base, only, allowAbsent, started: new Date(), items: new Map(), extras: [], scans: {}, errors: [], notes: [], unthemed: new Set(), l2: {}, l5: [], renderer: null, software: false, stage: null, stageWhy: '', facts: new Map(), slugs: [], titles: {}, profileName: '' };
}

const group = (id) => id.split('-')[0];
/** `--only=E5,L2` selects by ID group; E5 covers E5a to E5d. */
const wanted = (run, id) => !run.only || id === 'contact-sheet' || run.only.some((t) => id.startsWith(`${t}-`) || id === t || group(id) === t || group(id).replace(/[a-d]$/, '') === t || (t === 'E9' && /^(EX|T17-EX)-summary-/.test(id)));
const need = (run, ...ids) => { for (const id of ids) run.items.set(id, { id, status: 'pending' }); };
function set(run, id, status, fields) {
  const item = run.items.get(id);
  if (!item) throw new Error(`${id} is not in the capture manifest`);
  return Object.assign(item, wanted(run, id) ? { status, ...fields } : { status: 'skipped' });
}
/** `file` is a name in the run folder, or a list of names (a sequence of bars). */
const done = (run, id, file, meta = {}) => set(run, id, 'captured', { file, why: undefined, ...meta });
const absent = (run, id, why) => { console.log(`  absent  ${id}: ${line(why)}`); return set(run, id, 'absent', { why: line(why) }); };
const missing = (run, id, why) => { console.log(`  MISSING ${id}: ${line(why)}`); return set(run, id, 'missing', { why: line(why) }); };
const note = (run, text) => { run.notes.push(text); console.log(`  note: ${text}`); };
const captured = (run, id) => { const item = run.items.get(id); return item && item.status === 'captured' ? item : null; };

/**
 * Run one section that owns `ids`. It runs when any of them is selected. What it throws settles
 * every ID it has not written: an `Absent` marks them absent, anything else missing.
 */
async function section(run, title, ids, fn) {
  if (!ids.some((id) => wanted(run, id))) return;
  const t0 = Date.now();
  console.log(`\n== ${title}`);
  let failure = null;
  try {
    await fn();
  } catch (e) {
    if (run.software) throw e;
    failure = e;
  }
  for (const id of ids) {
    if (run.items.get(id).status !== 'pending' || !wanted(run, id)) continue;
    if (failure instanceof Absent) absent(run, id, failure);
    else missing(run, id, failure || 'the section ended without writing it');
  }
  console.log(`   (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}

function launch() {
  return chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
}

/**
 * A page in a fresh context (empty storage: a first visit) at a named size, with `nd-theme` set
 * before any page script. `noWebgl` refuses WebGL the way E9 asks: getContext returns null.
 */
async function open(run, browser, size, theme, { noWebgl = false, emptyStorage = false, deviceScaleFactor = 1 } = {}) {
  const [width, height] = SIZES[size];
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, colorScheme: 'dark' });
  if (!emptyStorage) await ctx.addInitScript((t) => { try { localStorage.setItem('nd-theme', t); } catch { /* storage refused: the page shows its default */ } }, theme);
  if (noWebgl) {
    await ctx.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /^(webgl2?|experimental-webgl)$/.test(type) ? null : get.call(this, type, ...rest); };
    });
  }
  await ctx.addInitScript(() => {
    const hide = () => { if (document.documentElement && !document.getElementById('capture-hide-dev')) { const style = document.createElement('style'); style.id = 'capture-hide-dev'; style.textContent = 'nextjs-portal{display:none!important}'; document.documentElement.append(style); } };
    new MutationObserver(hide).observe(document, { childList: true, subtree: true }); hide();
  });
  const page = await ctx.newPage();
  page.nd = { size, theme, tag: theme, noWebgl, errors: [] };
  const seen = (type, text, url = page.url()) => {
    const entry = { where: `${size} ${theme}${noWebgl ? ' no-webgl' : ''}`, type, url, text: `${url} | ${text.replace(/\s+/g, ' ').slice(0, 300)}` };
    if (!run.errors.some((e) => e.type === entry.type && e.text === entry.text)) run.errors.push(entry);
  };
  page.on('pageerror', (e) => { page.nd.errors.push(e.message); seen('pageerror', e.message); });
  page.on('console', (m) => { if (m.type() === 'error') seen('console.error', m.text(), m.location().url || page.url()); });
  page.on('response', (r) => { if (r.status() >= 400) seen(`http ${r.status()}`, r.statusText(), r.url()); });
  return page;
}

async function withPage(run, browser, size, theme, options, fn) {
  const page = await open(run, browser, size, theme, options);
  let timer;
  try {
    return await Promise.race([fn(page), new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('capture section exceeded 180 s (including 120 s startup allowance)')), 180000); })]);
  } finally { clearTimeout(timer); await page.context().close().catch(() => {}); }
}

/** goto that waits out a dev server mid-edit: a 5xx or a failed navigation is retried a few times. */
async function goto(run, page, url, waitUntil = 'load') {
  let last = '';
  for (let i = 0; i < 4; i++) {
    try {
      page.nd.errors = [];
      const res = await page.goto(run.base + url, { waitUntil, timeout: 120000 });
      if (!res || res.status() < 500) return res;
      last = `HTTP ${res.status()}`;
    } catch (e) {
      last = line(e);
    }
    if (i === 3) break;
    console.log(`  ${url}: ${last}; retry ${i + 1}/3`);
    await sleep(4000);
  }
  throw new Error(`${url} did not load: ${last}`);
}

/**
 * Which theme the page really shows. Honoured: the frame is filed under it. No `data-theme` at
 * all: the page has one rendering, filed once, as "unthemed", in the dark slot; its light slot is absent.
 */
async function themeTag(run, page, key) {
  const asked = page.nd.theme;
  await page.waitForFunction((t) => document.documentElement && document.documentElement.dataset.theme === t, asked, { timeout: 1000 }).catch(() => {});
  const got = await page.evaluate(() => (document.documentElement && document.documentElement.dataset.theme) || null);
  if (got === asked) { page.nd.tag = asked; return; }
  if (got === null) {
    run.unthemed.add(key);
    if (asked === THEMES[0]) { page.nd.tag = 'unthemed'; return; }
    throw new Absent(`${key} carries no <html data-theme>: it has one rendering, filed in the ${THEMES[0]} slot as "unthemed"`);
  }
  throw new Absent(`nd-theme=${asked} was in localStorage before load, but ${key} says data-theme="${got}"`);
}

/** Load a URL, refuse a 404 as absent, wait for fonts (not on `commit`: a timed frame follows) and settle which theme the page shows. */
async function load(run, page, url, waitUntil = 'load') {
  const key = `${url.split('#')[0]}${page.nd.noWebgl ? ' (WebGL refused)' : ''}`;
  if (page.nd.theme !== THEMES[0] && run.unthemed.has(key)) throw new Absent(`${key} carries no <html data-theme> (seen earlier in this run): no ${page.nd.theme} rendering`);
  const res = await goto(run, page, url, waitUntil);
  if (res && res.status() === 404) throw new Absent(`${url} answers 404`);
  if (res && res.status() >= 400) throw new Error(`${url} answers HTTP ${res.status()}`);
  if (waitUntil !== 'commit') await page.evaluate(() => document.fonts.ready).catch(() => {});
  await healthy(page);
  await themeTag(run, page, key);
  return res;
}

/** Wait until the stage is not busy on two reads 120 ms apart. A page with no stage is never busy. */
async function idle(page, timeout = 120000) {
  const t0 = Date.now();
  let quiet = 0;
  while (Date.now() - t0 < timeout) {
    // a navigation in flight reads as busy
    const busy = await page.evaluate((sel) => {
      const s = document.querySelector(sel), scene = window.__nd?.scene;
      if (!s) return false;
      if (s.dataset.ready !== 'true' || s.dataset.busy === 'true' || scene?.themeInfo?.().change) return true;
      if (s.dataset.shot === 'ASK' && (s.dataset.askPhase !== 'ready' || !scene?.askReady?.())) return true;
      if (s.dataset.shot === 'SLEEVE' && (!scene?.insertHome?.() || !document.querySelector('[data-sleeve-insert][data-home="true"]'))) return true;
      if (s.dataset.shot === 'TEA' && (!scene?.roundHome?.() || !document.querySelector('[data-tea-text][data-home="true"]'))) return true;
      return document.getAnimations().some(a => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime));
    }, STAGE).catch(() => true);
    quiet = busy ? 0 : quiet + 1;
    if (quiet >= 2) return;
    await sleep(120);
  }
  throw new Error(`data-busy stayed "true" for ${timeout / 1000} s`);
}
/** Stills wait for scene home and finite DOM animation completion, not a guessed delay. */
async function calm(page) { await idle(page); }

/** What a visitor could see change, and what the checks need, read from the DOM only. */
const scan = (page) => page.evaluate((sel) => {
  const stage = document.querySelector(sel);
  const text = (n) => n.textContent.replace(/\s+/g, ' ').trim();
  const era = {};
  for (const n of document.querySelectorAll('.sheet-edge, [class*="perf"], [class*="bail"], [class*="stub"]')) {
    for (const c of n.classList) if (c !== 'sleeve-leader-stub' && /sheet-edge|perf|bail|stub/.test(c)) era[c] = (era[c] || 0) + 1;
  }
  const [vw, vh] = [innerWidth, innerHeight];
  return {
    url: location.pathname + location.search + location.hash,
    theme: document.documentElement.dataset.theme || null,
    stage: Boolean(stage),
    shot: stage ? stage.dataset.shot || null : null,
    busy: stage ? stage.dataset.busy || null : null,
    ready: stage?.dataset.ready ?? null,
    pointers: document.querySelectorAll('[data-pointer]').length,
    idleCues: document.querySelectorAll('[data-device="cue"],.needle-cue').length,
    weather: stage ? stage.dataset.weather || null : null,
    h1: [...document.querySelectorAll('h1')].map(text),
    facts: [...document.querySelectorAll('[data-fact]')].map((n) => n.textContent),
    era,
    devices: [...document.querySelectorAll('[data-device], [data-bar], [data-sleeve-insert], [data-tea-text], [data-contact-card]')].map((n) => { const r = n.getBoundingClientRect(); return { device: n.dataset.device || (n.hasAttribute('data-sleeve-insert') ? 'insert' : n.hasAttribute('data-tea-text') ? 'round' : n.hasAttribute('data-contact-card') ? 'card' : 'record-bar'), x: r.left, y: r.top, w: r.width, h: r.height }; }).filter((r) => r.w > 0 && r.h > 0 && r.x < vw && r.y < vh && r.x + r.w > 0 && r.y + r.h > 0),
    scrollY: Math.round(scrollY),
    scrollable: document.documentElement.scrollHeight > innerHeight + 1,
  };
}, STAGE);

const brief = (d) => `url ${d.url} | data-shot ${d.shot} | busy ${d.busy} | weather ${d.weather} | h1 ${JSON.stringify(d.h1)}`;

/** Runtime/build errors are capture failures, not evidence of an absent view. */
async function healthy(page) {
  if (page.nd.errors.length) throw new Error(`page error: ${page.nd.errors[0]}`);
  const error = await page.evaluate(() => Boolean(document.querySelector('nextjs-portal')?.shadowRoot?.querySelector('[data-nextjs-dialog-overlay]')) || /Application error:|Internal Server Error|Build Error/.test(document.body?.innerText || ''));
  if (error) throw new Error('the page shows a Next.js error screen');
}

/** All DOM frames, including logs and bars, use this guard and exact facts scan. */
async function frame(run, page, file, { timed = false, sequence = false, clip } = {}) {
  if (!timed) await calm(page);
  await healthy(page);
  const before = await scan(page);
  if (before.stage && before.ready !== 'true' && !sequence && !/^(E1-|SEQ-loading-held)/.test(file)) throw new Error('data-ready is not true: refused still frame');
  if (before.busy === 'true' && !sequence) throw new Error('data-busy="true": refused still frame');
  const started = Date.now();
  let buffer;
  if (timed) {
    // The init script already hides the dev indicator; avoid screenshot style/layout waits at a timed boundary.
    const session = await page.context().newCDPSession(page);
    try { const shot = await session.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, ...(clip ? { clip: { ...clip, scale: 1 } } : {}) }); buffer = Buffer.from(shot.data, 'base64'); }
    finally { await session.detach(); }
  } else buffer = await page.screenshot({ type: 'png', style: HIDE, ...(clip ? { clip } : {}) });
  const dom = await scan(page);
  await healthy(page);
  if (dom.stage && dom.ready !== 'true' && !sequence && !/^(E1-|SEQ-loading-held)/.test(file)) throw new Error('data-ready changed during still screenshot: discarded frame');
  if (dom.busy === 'true' && !sequence) throw new Error('data-busy became "true" during still screenshot: discarded frame');
  fs.writeFileSync(path.join(run.out, file), buffer);
  run.scans[file] = dom;
  return { dom, meta: { capturedAt: new Date(started).toISOString(), captureMs: Date.now() - started, url: dom.url, shot: dom.shot, busy: dom.busy, weather: dom.weather, h1: dom.h1, theme: dom.theme || 'unthemed', timed: timed || undefined, busyGuard: sequence ? 'exempt: manifest transition frame' : 'still: must be idle', facts: dom.facts.length, factsBad: dom.facts.filter((t) => !run.facts.has(t)), printEra: dom.era, devices: dom.devices.length } };
}

/** Keep old views as diagnostics, never count them as Needle Drop evidence. */
async function shot(run, page, id, how, options = {}) {
  if (!wanted(run, id)) return null;
  const file = `${id.replace(new RegExp(`-${page.nd.theme}(?=$|-)`), `-${page.nd.tag}`)}.png`;
  try {
    const { dom, meta } = await frame(run, page, file, { ...options, sequence: options.sequence ?? /^(SEQ-|E2-|E5b-)/.test(id) });
    run.scans[id] = dom;
    if (!dom.devices.length && !dom.stage) {
      const item = absent(run, id, `${dom.url} has no [data-device] or [data-nd-stage]: the new-system view is not built`);
      Object.assign(item, meta, { diagnosticFile: file, how });
      return item;
    }
    return done(run, id, file, { how, ...meta });
  } catch (e) {
    // A timed frame cannot wait out busy without lying about its time; keep the sequence running.
    if (options.timed) return missing(run, id, e);
    throw e;
  }
}

const raw = async (file) => { const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; };
/** Share of pixels that differ between two frames in the run folder (any channel by more than 8 of 255). */
async function changed(run, a, b) {
  const [p, q] = [await raw(path.join(run.out, a)), await raw(path.join(run.out, b))];
  if (p.w !== q.w || p.h !== q.h) return 1;
  let n = 0;
  for (let i = 0; i < p.data.length; i += 3) if (Math.abs(p.data[i] - q.data[i]) > 8 || Math.abs(p.data[i + 1] - q.data[i + 1]) > 8 || Math.abs(p.data[i + 2] - q.data[i + 2]) > 8) n++;
  return n / (p.w * p.h);
}

module.exports = { root, sharp, MARKER, HIDE, SIZES, THEMES, STAGE, SOFTWARE, sleep, line, Absent, createRun, group, wanted, need, done, absent, missing, note, captured, section, launch, open, withPage, goto, load, idle, calm, scan, brief, healthy, frame, shot, raw, changed };
