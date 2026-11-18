// Redesign v4 capture script. Re-run every round:
//   node docs/redesign-v4/capture.cjs <name> [baseUrl]
// Writes JPEGs + INDEX.md to docs/redesign-v4/captures/<name>/. Reuses the dev
// server (default http://localhost:3000: Next dev refuses its /_next assets to
// the 127.0.0.1 origin, so the page never hydrates there); needs the dev-only
// __COCKPIT_TEST_HOOKS__, so it does not work against a production build.
// Exit codes: 0 ok, 1 usage/server, 2 software renderer, 3 a step failed.
const fs = require('fs');
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));

const name = process.argv[2];
const BASE = (process.argv[3] || process.env.CAPTURE_URL || 'http://localhost:3000').replace(/\/$/, '');
if (!name || !/^[\w.-]+$/.test(name)) {
  console.error('usage: node docs/redesign-v4/capture.cjs <name> [baseUrl]   (name: letters, digits, . _ -)');
  process.exit(1);
}
const OUT = path.join(__dirname, 'captures', name);
const FULL = [1920, 1080];
const WIDE = [[3440, 1440], [3840, 1080]];
const THEMES = ['light', 'dark'];
const PROJECT_ROUTE = '/projects/songofmaka';
const WARP_SCALE = 6; // 2.5s warp stretched to 15s so mid-transition frames are reachable

const index = [];      // { file, state, how }
const unreached = [];  // { view, why }
const errors = new Map(); // message -> Set(label)
const vinyl = [];      // { step, ok, note }
let rendererString = 'unknown';

const sleep = (page, ms) => page.waitForTimeout(ms);
const tag = (theme, [w, h]) => `${theme}-${w}x${h}`;

async function shot(page, view, theme, vp, state, how, fullPage = false) {
  const file = `${view}-${tag(theme, vp)}.jpg`;
  await page.screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: 80, fullPage });
  index.push({ file, state, how });
  console.log('  captured', file);
}

// One step failing must not lose the rest of the run.
async function step(view, fn) {
  try { await fn(); } catch (e) {
    const why = String(e && e.message || e).split('\n')[0];
    unreached.push({ view, why });
    console.log('  NOT CAPTURED', view, '-', why);
  }
}

async function open(browser, vp, theme, { skipIntro = false, noWebgl = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: 1, colorScheme: theme });
  await ctx.addInitScript(({ theme, skipIntro, noWebgl }) => {
    try {
      localStorage.setItem('cockpit-theme', theme);
      if (skipIntro) sessionStorage.setItem('cockpit-intro-complete-v1', 'true');
    } catch {}
    if (noWebgl) {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (id, ...args) {
        return id === 'webgl2' || id === 'webgl' ? null : getContext.call(this, id, ...args);
      };
    }
    // Hide the Next.js dev indicator: it is tooling, not the site.
    document.addEventListener('DOMContentLoaded', () => {
      const s = document.createElement('style');
      s.textContent = 'nextjs-portal{display:none!important}';
      document.head.appendChild(s);
    });
  }, { theme, skipIntro, noWebgl });
  const page = await ctx.newPage();
  const label = `${tag(theme, vp)}${noWebgl ? ' no-webgl' : ''}`;
  const note = (msg) => {
    const m = msg.slice(0, 300);
    if (!errors.has(m)) errors.set(m, new Set());
    errors.get(m).add(label);
  };
  page.on('pageerror', (e) => note('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') note('console.error: ' + m.text()); });
  return { ctx, page };
}

const goto = (page, route) => page.goto(BASE + route, { waitUntil: 'load', timeout: 120000 });

// Scene built, textures loaded, camera settled; then outlast the ~3s (180
// frame) authored-transform guard in cockpit-app.tsx before trusting a frame.
async function sceneReady(page) {
  await page.waitForFunction(() => {
    const h = window.__COCKPIT_TEST_HOOKS__;
    if (!h || !window.__cockpitRenderer || !window.__setCockpitViewMode) return false;
    return h.getRendererState().status === 'ready' && h.getVisualAssetState().pending === 0 && h.isSettled();
  }, null, { timeout: 120000 });
  await sleep(page, 4000);
}

const settled = (page) => page.waitForFunction(
  () => window.__COCKPIT_TEST_HOOKS__.isSettled(), null, { timeout: 30000 });

const glRenderer = (page) => page.evaluate(() => {
  const gl = window.__cockpitRenderer ? window.__cockpitRenderer.getContext()
    : (() => { const c = document.createElement('canvas'); return c.getContext('webgl2') || c.getContext('webgl'); })();
  if (!gl) return 'no webgl';
  const e = gl.getExtension('WEBGL_debug_renderer_info');
  return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'no debug ext';
});

// The click arbiter's own hit-test, sampled on a grid: returns the sampled
// point nearest the centroid of everything that would activate `key`.
const findPoint = (page, key) => page.evaluate((key) => {
  const h = window.__COCKPIT_TEST_HOOKS__;
  const stepPx = Math.max(16, Math.round(innerWidth / 96));
  const pts = [];
  for (let y = stepPx; y < innerHeight; y += stepPx) {
    for (let x = stepPx; x < innerWidth; x += stepPx) {
      const c = h.getPointerActivationCandidate({ x, y });
      if (c && c.key === key) pts.push([x, y]);
    }
  }
  if (!pts.length) return null;
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  pts.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy));
  return { x: pts[0][0], y: pts[0][1] };
}, key);

const keyAt = (page, p) => page.evaluate(
  (p) => window.__COCKPIT_TEST_HOOKS__.getPointerActivationCandidate(p)?.key ?? null, p);

// Free-look follows the pointer, so the target drifts as the mouse arrives:
// move, let the camera ease, re-find, repeat.
async function hoverOn(page, key) {
  let p = null;
  for (let i = 0; i < 4; i++) {
    p = await findPoint(page, key);
    if (!p) throw new Error(`no on-screen point activates "${key}"`);
    await page.mouse.move(p.x, p.y, { steps: 20 });
    await sleep(page, 900);
    if (await keyAt(page, p) === key) return p;
  }
  throw new Error(`pointer never came to rest on "${key}"`);
}

// ── flows ────────────────────────────────────────────────────────────────

async function bootAndWarp(browser, vp, theme, { warp }) {
  const { ctx, page } = await open(browser, vp, theme);
  try {
    await goto(page, '/');
    await step('boot-typing', async () => {
      await page.waitForSelector('[data-layout-region="boot"]', { timeout: 60000 });
      if (!warp) return; // reduced set: ready state only
      await sleep(page, 650);
      await shot(page, 'boot-typing', theme, vp,
        'Boot terminal mid-typewriter: log stream scrolling, [LOADING_] centre word.',
        'Fresh tab, goto /, ~0.65s after the boot screen mounts.');
    });
    await step('boot-ready', async () => {
      await page.waitForSelector('[data-hud="boot-enter"]', { state: 'visible', timeout: 30000 });
      await sleep(page, 1200);
      await shot(page, 'boot-ready', theme, vp,
        'Boot terminal ready state with the [ENTER THE ROOM] confirm button.',
        'Same tab, boot timeline left to finish (~4.3s) plus 1.2s for the scramble/fade.');
    });
    if (!warp) return;
    await step('warp', async () => {
      await page.evaluate((s) => { window.__warpTimeScale = s; }, WARP_SCALE);
      await page.locator('[data-hud="boot-enter"]').click();
      await page.waitForSelector('[data-screen-label="00b Warp"]', { timeout: 15000 });
      const t0 = Date.now();
      const total = 2500 * WARP_SCALE;
      for (const [n, frac, what] of [
        ['a', 0.12, 'doors closed, first scan pulse revealing the wireframe world'],
        ['b', 0.36, 'doors about half open, room visible through the gap, wireframe world turning translucent'],
        ['c', 0.44, 'doors wide apart, wireframe world fading over the room'],
        ['d', 0.56, 'late: scan world dissolving into the room'],
      ]) {
        await sleep(page, Math.max(0, total * frac - (Date.now() - t0)));
        const at = ((Date.now() - t0) / total * 100).toFixed(0);
        await shot(page, `warp-${n}`, theme, vp,
          `Warp/door transition, ${what}.`,
          `Clicked [ENTER THE ROOM] with window.__warpTimeScale=${WARP_SCALE}; frame taken at ~${at}% of the transition.`);
      }
      await page.waitForSelector('[data-screen-label="00b Warp"]', { state: 'detached', timeout: total + 20000 });
      await sceneReady(page);
      await shot(page, 'cockpit-after-warp', theme, vp,
        'Cockpit as a first-time visitor lands in it, straight after the warp.',
        'Same tab, warp left to complete, scene settled; pointer still resting on the ENTER button position.');
    });
  } finally { await ctx.close(); }
}

async function cockpitViews(browser, vp, theme, { full }) {
  const { ctx, page } = await open(browser, vp, theme, { skipIntro: true });
  const hooks = (fn, arg) => page.evaluate(fn, arg);
  try {
    await goto(page, '/');
    await sceneReady(page);
    const r = await glRenderer(page);
    if (/swiftshader|software|llvmpipe|basic render/i.test(r)) throw Object.assign(new Error('software renderer: ' + r), { fatal: true });
    rendererString = r;
    const applied = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    if (applied !== theme) throw new Error(`asked for ${theme} theme, page reports data-theme=${applied}`);

    await step('cockpit-rest', () => shot(page, 'cockpit-rest', theme, vp,
      'Cockpit at rest: full desk, no hover, pointer never moved (free-look centred).',
      'Return-visit path (sessionStorage cockpit-intro-complete-v1), scene settled + 4s.'));

    if (full) {
      await step('cockpit-hover', async () => {
        await hoverOn(page, 'crate-entry');
        await page.waitForSelector('[data-hud="object-tag"]', { state: 'visible', timeout: 5000 });
        await sleep(page, 600);
        await shot(page, 'cockpit-hover-crate', theme, vp,
          'Cockpit with the vinyl crate hovered: wireframe highlight + OBJECT · PURPOSE tag.',
          'Real mouse moved onto the crate (point found with the click arbiter hit-test); free-look follows the pointer.');
      });
      await step('cockpit-hover-pc', async () => {
        const p = await hooks(() => window.__COCKPIT_TEST_HOOKS__.getPointerActivationPoint('pc'));
        if (!p) throw new Error('no PC activation point');
        await page.mouse.move(p.x, p.y, { steps: 20 });
        await sleep(page, 1500);
        await shot(page, 'cockpit-hover-pc', theme, vp,
          'Cockpit with the AX-01 PC hovered: hover brackets/tag on the monitor.',
          'Real mouse moved to the PC activation point reported by the test hooks.');
      });
      await step('monitor', async () => {
        await hooks(() => window.__COCKPIT_TEST_HOOKS__.enterView('monitor'));
        await page.waitForSelector('[data-hud="screen-dialog"]', { state: 'visible', timeout: 15000 });
        await sleep(page, 1500);
        await shot(page, 'monitor-dialog', theme, vp,
          'PC/monitor focus: camera on the AX-01 screen with the ScreenDialog laid over it.',
          '__COCKPIT_TEST_HOOKS__.enterView("monitor"), settled + 1.5s.');
        await hooks(() => window.__COCKPIT_TEST_HOOKS__.enterView('cockpit'));
      });
    }

    await step('crate', async () => {
      await hooks(() => window.__COCKPIT_TEST_HOOKS__.enterView('crate'));
      await sleep(page, 1200);
      await shot(page, 'crate', theme, vp,
        'Crate focus: top-down view of the record crate, nothing selected.',
        '__COCKPIT_TEST_HOOKS__.enterView("crate"), settled + 1.2s.');
    });
    await step('deck-playing', async () => {
      await hooks(() => window.__COCKPIT_TEST_HOOKS__.playRecord(0));
      await page.waitForSelector('[data-hud="deck-project-link"]', { state: 'attached', timeout: 20000 });
      await sleep(page, 1500);
      await shot(page, 'deck-playing', theme, vp,
        'Deck focus: record 0 playing on the turntable, jade beam and in-scene project card with VIEW MORE.',
        '__COCKPIT_TEST_HOOKS__.playRecord(0) from crate view (same sendToDeck path as a click), settled + 1.5s.');
    });
  } finally { await ctx.close(); }
}

async function documents(browser, vp, theme, { full }) {
  const routes = full
    ? [['projects-index', '/projects', 'Projects index document page'],
       ['project-page', PROJECT_ROUTE, `Project document page (${PROJECT_ROUTE})`],
       ['about', '/about', 'About document page']]
    : [['projects-index', '/projects', 'Projects index document page']];
  const { ctx, page } = await open(browser, vp, theme);
  try {
    for (const [view, route, what] of routes) {
      await step(view, async () => {
        await goto(page, route);
        await page.evaluate(() => document.fonts.ready);
        await sleep(page, 800);
        await shot(page, view, theme, vp, `${what}, first viewport.`, `goto ${route}, fonts ready.`);
        if (full) await shot(page, `${view}-fullpage`, theme, vp, `${what}, whole page.`, `goto ${route}, full-page screenshot.`, true);
      });
    }
  } finally { await ctx.close(); }

  const nogl = await open(browser, vp, theme, { noWebgl: true });
  try {
    await step('fallback-unavailable', async () => {
      await goto(nogl.page, '/');
      await nogl.page.waitForSelector('.home-cockpit-notice', { timeout: 60000 });
      await nogl.page.evaluate(() => document.fonts.ready);
      await sleep(nogl.page, 800);
      await shot(nogl.page, 'fallback-unavailable', theme, vp,
        'Renderer-failure fallback: the home document shown when WebGL is unavailable, first viewport (the "3D cockpit is unavailable" notice is rendered after the footer; at 1920x1080 see the fullpage file).',
        'goto / with canvas.getContext("webgl"/"webgl2") stubbed to null, so the capability probe fails.');
      if (full) await shot(nogl.page, 'fallback-unavailable-fullpage', theme, vp,
        'Renderer-failure fallback home document, whole page.', 'Same page, full-page screenshot.', true);
    });
  } finally { await nogl.ctx.close(); }
}

// Runtime failure: lose the live context and never restore it; after the 10s
// restore wait the app goes terminal and falls back to the home document.
async function rendererLost(browser, vp, theme) {
  const { ctx, page } = await open(browser, vp, theme, { skipIntro: true });
  try {
    await goto(page, '/');
    await sceneReady(page);
    await step('renderer-recovering', async () => {
      await page.evaluate(() => window.__cockpitRenderer.getContext().getExtension('WEBGL_lose_context').loseContext());
      await page.waitForSelector('[data-hud="renderer-recovery"]', { state: 'visible', timeout: 10000 });
      await sleep(page, 600);
      await shot(page, 'renderer-recovering', theme, vp,
        'Renderer interruption panel shown while the app waits for the graphics context.',
        'WEBGL_lose_context.loseContext() on the live cockpit renderer, no restore.');
    });
    await step('fallback-lost', async () => {
      await page.waitForSelector('[data-hud="cockpit-runtime-notice"]', { state: 'visible', timeout: 30000 });
      await sleep(page, 800);
      await shot(page, 'fallback-lost', theme, vp,
        'Renderer-failure fallback after a runtime loss: home document with the "stopped after a graphics interruption" notice and restart button.',
        'Same tab, ~10s after the context loss when the restore wait times out. The notice is rendered after the footer; see the fullpage file.');
      await shot(page, 'fallback-lost-fullpage', theme, vp,
        'Runtime-loss fallback home document, whole page, including the notice and restart button at the end.', 'Same page, full-page screenshot.', true);
    });
  } finally { await ctx.close(); }
}

// The one feature that must survive: driven with real mouse input only.
async function vinylDrive(browser, vp, theme) {
  const { ctx, page } = await open(browser, vp, theme, { skipIntro: true });
  const record = (stepName, ok, note) => { vinyl.push({ step: stepName, ok, note }); console.log('  vinyl', ok ? 'OK  ' : 'FAIL', stepName, '-', note); };
  const mode = () => page.evaluate(() => window.__cockpitViewMode);
  try {
    await goto(page, '/');
    await sceneReady(page);
    await page.evaluate(() => window.addEventListener('cockpit-project-view', (e) => {
      try { sessionStorage.setItem('capture-project-view', JSON.stringify(e.detail)); } catch {}
    }));

    let p = await hoverOn(page, 'crate-entry');
    await shot(page, 'vinyl-1-hover-crate', theme, vp, 'Vinyl step 1: pointer on the crate in the cockpit, before clicking.', 'Real mouse move onto the crate.');
    await page.mouse.click(p.x, p.y);
    await page.waitForFunction(() => window.__cockpitViewMode === 'crate', null, { timeout: 8000 }).catch(() => {});
    await settled(page).catch(() => {});
    await sleep(page, 1200);
    record('1 click crate -> crate view', await mode() === 'crate', `view mode after click: ${await mode()}`);
    await shot(page, 'vinyl-2-crate-open', theme, vp, 'Vinyl step 2: crate view after clicking the crate.', 'Real mouse click on the crate.');

    p = await findPoint(page, 'crate-sleeve');
    if (!p) throw new Error('no clickable record sleeve found in crate view');
    await page.mouse.move(p.x, p.y, { steps: 20 });
    await sleep(page, 1200);
    // Hover = lifted sleeve + pointer cursor (__getCockpitVinylHover only reports a pulled-out record).
    const cursor = await page.evaluate(() => window.__cockpitRenderer.domElement.style.cursor);
    const overSleeve = await keyAt(page, p) === 'crate-sleeve';
    record('2 hover a record', overSleeve && cursor !== '', `arbiter target under pointer: ${overSleeve ? 'crate-sleeve' : 'not a sleeve'}; canvas cursor ${cursor ? 'switched to the pointer hand' : 'unchanged'}`);
    await shot(page, 'vinyl-3-record-hover', theme, vp, 'Vinyl step 3: a record hovered in the crate (sleeve lifted, info card if any).', 'Real mouse move onto a sleeve.');

    await page.mouse.click(p.x, p.y);
    await sleep(page, 300);
    await shot(page, 'vinyl-4-record-flight', theme, vp, 'Vinyl step 4: ~0.3s after clicking the record, disc leaving the sleeve for the deck.', 'Real mouse click on the sleeve.');
    await page.waitForFunction(() => window.__cockpitViewMode === 'deck' && window.__cockpitDeck && !window.__cockpitDeck.busy && window.__cockpitDeck.index >= 0, null, { timeout: 20000 }).catch(() => {});
    await settled(page).catch(() => {});
    await sleep(page, 1500);
    const deck = await page.evaluate(() => ({ mode: window.__cockpitViewMode, index: window.__cockpitDeck?.index ?? null, busy: window.__cockpitDeck?.busy ?? null }));
    const link = page.locator('[data-hud="deck-project-link"]');
    const hasLink = await link.count() > 0;
    record('3 click record -> plays on deck', deck.mode === 'deck' && deck.index >= 0 && !deck.busy, `mode ${deck.mode}, deck index ${deck.index}, busy ${deck.busy}, project card link present: ${hasLink}`);
    await shot(page, 'vinyl-5-deck-playing', theme, vp, 'Vinyl step 5: the clicked record playing on the deck with the in-scene project card.', 'Flight left to finish, settled + 1.5s.');

    if (!hasLink) { record('4 VIEW MORE', false, 'no [data-hud="deck-project-link"] to click'); return; }
    const href = await link.getAttribute('href');
    const box = await link.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 15 });
    await sleep(page, 600);
    await shot(page, 'vinyl-6-view-more-hover', theme, vp, 'Vinyl step 6: pointer on the card\'s VIEW MORE button.', 'Real mouse move onto the VIEW MORE rectangle.');
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    const navigated = await page.waitForURL((u) => u.pathname.startsWith('/projects/'), { timeout: 20000 }).then(() => true, () => false);
    if (navigated) { await page.waitForLoadState('load'); await page.evaluate(() => document.fonts.ready); }
    await sleep(page, 1000);
    const fired = await page.evaluate(() => sessionStorage.getItem('capture-project-view'));
    record('4 VIEW MORE', navigated, `link href ${href}; landed on ${new URL(page.url()).pathname}; cockpit-project-view event ${fired ? 'fired ' + fired : 'not observed'}`);
    await shot(page, 'vinyl-7-view-more-result', theme, vp, 'Vinyl step 7: what the visitor sees after clicking VIEW MORE.', 'Real mouse click on VIEW MORE.');
  } catch (e) {
    record('aborted', false, String(e.message || e).split('\n')[0]);
  } finally { await ctx.close(); }
}

// A flow that dies is recorded and the run goes on; only a software renderer aborts.
async function flow(label, fn) {
  try { await fn(); } catch (e) {
    if (e.fatal) throw e;
    const why = String(e && e.message || e).split('\n')[0];
    unreached.push({ view: label + ' (whole flow)', why });
    console.log('  FLOW FAILED', label, '-', why);
  }
}

// ── run ──────────────────────────────────────────────────────────────────

function writeIndex(started) {
  const files = fs.readdirSync(OUT).filter((f) => f.endsWith('.jpg'));
  const tiny = files.filter((f) => fs.statSync(path.join(OUT, f)).size < 15000);
  const lines = [
    `# Captures: ${name}`, '',
    `- Taken: ${started.toISOString()} against ${BASE} (dev server)`,
    `- WebGL renderer: \`${rendererString}\``,
    `- Files: ${index.length} JPEG (quality 80, device scale factor 1), named \`<view>-<theme>-<WxH>.jpg\``,
    `- Re-run: \`node docs/redesign-v4/capture.cjs ${name}\``, '',
    '## Files', '',
    '| File | State shown | How it was reached |', '|---|---|---|',
    ...index.map((e) => `| ${e.file} | ${e.state} | ${e.how} |`), '',
    "## Reading notes",
    "",
    "- `*-fullpage-*` files: the fixed ACCESSIBILITY button lands mid-page; that is a full-page screenshot artifact, on screen it stays bottom-left.",
    "- The Next.js dev indicator is hidden by the capture script; nothing else on the page is altered.",
    "- Warp frames are real frames of the transition played 6x slower via `window.__warpTimeScale`; percentages are approximate.",
    "- `cockpit-rest`, `monitor-dialog`, `crate`, `deck-playing` are reached through the dev-only test hooks; `vinyl-*`, `cockpit-hover-*`, `boot-*`, `warp-*` use real mouse input.",
    "",
    '## Vinyl interaction, real mouse input at ' + FULL.join('x'), '',
    ...(vinyl.length ? vinyl.map((v) => `- ${v.ok ? 'WORKED' : 'FAILED'}: ${v.step} (${v.note})`) : ['- not run']), '',
    '## Views not captured', '',
    ...(unreached.length ? unreached.map((u) => `- ${u.view}: ${u.why}`) : ['- none']),
    '- Not attempted by design: the small-viewport ResponsiveStage, /responsive-preview, the accessibility dialog and its five accessibility states.', '',
    '## Console and page errors', '',
    ...(errors.size ? [...errors].map(([m, where]) => `- ${m.replace(/\s+/g, ' ')} (${[...where].join(', ')})`) : ['- none']), '',
    ...(tiny.length ? ['## Suspiciously small files (possibly blank)', '', ...tiny.map((f) => `- ${f}`), ''] : []),
  ];
  fs.writeFileSync(path.join(OUT, 'INDEX.md'), lines.join('\n'));
  return tiny;
}

(async () => {
  const started = new Date();
  for (let i = 0; ; i++) { // wait up to ~60s for the shared dev server
    const ok = await fetch(BASE + '/about').then((r) => r.ok, () => false);
    if (ok) break;
    if (i >= 30) { console.error('dev server not responding at ' + BASE); process.exit(1); }
    await new Promise((r) => setTimeout(r, 2000));
  }
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) if (f.endsWith('.jpg')) fs.unlinkSync(path.join(OUT, f)); // no stale frames from an earlier run

  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  let code = 0;
  try {
    const probe = await browser.newPage();
    rendererString = await glRenderer(probe);
    await probe.close();
    console.log('WebGL renderer:', rendererString);
    if (/swiftshader|software|llvmpipe|basic render|no webgl/i.test(rendererString)) {
      console.error('Software/absent WebGL renderer; captures would misrepresent glass and lighting. Stopping.');
      await browser.close(); process.exit(2);
    }

    for (const theme of THEMES) {
      console.log(`[${tag(theme, FULL)}]`);
      const t = tag(theme, FULL);
      await flow('boot+warp ' + t, () => bootAndWarp(browser, FULL, theme, { warp: true }));
      await flow('cockpit views ' + t, () => cockpitViews(browser, FULL, theme, { full: true }));
      await flow('documents ' + t, () => documents(browser, FULL, theme, { full: true }));
      await flow('renderer lost ' + t, () => rendererLost(browser, FULL, theme));
    }
    console.log(`[vinyl real drive ${tag('light', FULL)}]`);
    await vinylDrive(browser, FULL, 'light');
    for (const vp of WIDE) {
      console.log(`[${tag('light', vp)}]`);
      await flow('boot ' + tag('light', vp), () => bootAndWarp(browser, vp, 'light', { warp: false }));
      await flow('documents ' + tag('light', vp), () => documents(browser, vp, 'light', { full: false }));
      for (const theme of THEMES) await flow('cockpit views ' + tag(theme, vp), () => cockpitViews(browser, vp, theme, { full: false }));
    }
  } catch (e) {
    console.error(e.fatal ? 'FATAL: ' + e.message : e);
    code = e.fatal ? 2 : 3;
  }
  await browser.close();

  const tiny = writeIndex(started);
  console.log(`\nrenderer: ${rendererString}\ncaptures: ${index.length} in ${OUT}`);
  console.log('vinyl:', vinyl.map((v) => `${v.step}=${v.ok ? 'ok' : 'FAIL'}`).join('; ') || 'not run');
  console.log('not captured:', unreached.map((u) => u.view).join(', ') || 'none');
  console.log('errors:', errors.size);
  if (tiny.length) console.log('possibly blank:', tiny.join(', '));
  if (!code && (unreached.length || vinyl.some((v) => !v.ok) || tiny.length)) code = 3;
  process.exit(code);
})();
