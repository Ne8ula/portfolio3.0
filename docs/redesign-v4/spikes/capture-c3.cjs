// Redesign v4, Engineer C: shared helpers for the stage captures (now written to captures/stage6).
// Used by capture-c3-static.cjs, capture-c3-road.cjs, capture-c3-entry.cjs and capture-c3-swap.cjs.
// Reuses the dev server on http://localhost:3000. Real GPU; exits 2 on a software renderer.
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..', '..', '..');
const { chromium } = require(path.join(root, 'node_modules', 'playwright'));

const BASE = 'http://localhost:3000';
const OUT = path.join(__dirname, '..', 'captures', 'stage6');
const SOFTWARE = /swiftshader|software|llvmpipe|basic render|no webgl|no debug/i;

async function launch() {
  fs.mkdirSync(OUT, { recursive: true });
  return chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
}

/** A fresh context (empty sessionStorage) at w x h. `init` runs before any page script. */
async function open(browser, w, h, { init, reducedMotion, js = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: reducedMotion ? 'reduce' : 'no-preference', javaScriptEnabled: js });
  // Hidden: the Next.js dev indicator (tooling, not part of the page).
  await ctx.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style');
    s.textContent = 'nextjs-portal{display:none!important}';
    document.head.appendChild(s);
  }));
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('  pageerror:', e.message.slice(0, 400)));
  page.on('console', (m) => { if (m.type() === 'error') console.log('  console.error:', m.text().slice(0, 400)); });
  return { ctx, page };
}

/** Load `url` and wait until the entry has finished (the stage is at rest and live). */
async function settle(page, url, { entered = true } = {}) {
  await page.goto(BASE + url, { waitUntil: 'load', timeout: 120000 });
  if (entered) await page.waitForSelector('[data-feed-entered]', { timeout: 45000 }).catch(() => console.log('  NOT ENTERED:', url));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
}

const state = (page) => page.evaluate(() => {
  const q = (s) => document.querySelector(s);
  const stage = q('[data-feed-stage]');
  const gl = document.createElement('canvas').getContext('webgl2');
  const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
  const text = (s) => (q(s) ? q(s).textContent.replace(/\s+/g, ' ').trim() : null);
  return {
    url: location.pathname + location.search,
    renderer: gl ? (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'no debug info') : 'no webgl',
    scene: stage && stage.dataset.scene,
    state: stage && stage.dataset.feedState,
    print: stage && (stage.dataset.print || null),
    step: stage && (stage.dataset.feedStep || null),
    h1: [...document.querySelectorAll('h1')].map((h) => h.textContent.replace(/\s+/g, ' ').trim()),
    place: text('.place-marker'),
    back: text('.bail-left > .stub'),
    tab: text('nav[aria-label="Sheets"] [aria-current]'),
    highlighted: text('nav[aria-label="Sheets"] .is-highlighted'),
    cue: text('[data-feed-cue]'),
    // every cue a visitor can see (the old column's copy during a feed is inert), and every return control in the bail
    cues: [...document.querySelectorAll('[data-feed-cue]')].filter((el) => !el.closest('[inert]') && getComputedStyle(el).visibility !== 'hidden').map((el) => el.textContent.replace(/\s+/g, ' ').trim()),
    returns: [...document.querySelectorAll('.bail-left > .stub')].map((el) => el.textContent.replace(/\s+/g, ' ').trim()),
    focus: (() => {
      const a = document.activeElement;
      if (!a || a === document.body) return 'none';
      const label = a.matches('[data-feed-crate]') ? 'crate button' : a.matches('[data-feed-lamp-button]') ? 'lamp button' : a.matches('[data-feed-open]') ? 'OPEN THE SHEET stub' : a.matches('.bail-left > .stub') ? 'return stub' : a.matches('.sheet-tab') ? 'tab' : a.matches('[data-feed-proof]') ? 'proof plate' : a.tagName.toLowerCase();
      const cs = getComputedStyle(a);
      const ring = a.matches(':focus-visible') && cs.outlineStyle === 'solid' && cs.boxShadow !== 'none';
      return `${label} "${a.textContent.replace(/\s+/g, ' ').trim().slice(0, 40)}" (${ring ? `double-struck ring: outline ${cs.outlineWidth} + inset ${cs.boxShadow.match(/[\d.]+px inset|inset/) ? 'shadow' : cs.boxShadow}` : 'NO VISIBLE RING'})`;
    })(),
    lip: text('[data-feed-lip]'),
    proof: text('[data-feed-proof]'),
    lamp: q('[data-feed-lamp-button]') && q('[data-feed-lamp-button]').getAttribute('aria-pressed'),
    scrollY: Math.round(scrollY),
    anchors: stage && stage.dataset.anchors ? JSON.parse(stage.dataset.anchors) : null,
  };
});

const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 80 });

function assertGpu(s) {
  if (SOFTWARE.test(s.renderer)) { console.error('Software/absent WebGL renderer:', s.renderer); process.exit(2); }
}

module.exports = { root, BASE, OUT, launch, open, settle, state, shot, assertGpu };
